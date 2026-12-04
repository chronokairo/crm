-- ==============================================================================
-- CHRONOKAIRO ERP — MIGRATION: BANK RECONCILIATION (OFX IMPORT + MATCHING)
-- ==============================================================================

-- 1. EXTRATOS BANCÁRIOS IMPORTADOS (BANK STATEMENT ENTRIES)
-- Armazena linhas importadas de arquivos OFX/CSV de internet banking
CREATE TABLE IF NOT EXISTS public.bank_statement_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  financial_account_id uuid NOT NULL REFERENCES public.financial_accounts(id) ON DELETE CASCADE,
  fit_id text NOT NULL, -- ID do arquivo OFX (FITID)
  transaction_date date NOT NULL,
  description text NOT NULL,
  amount numeric(12,2) NOT NULL,
  entry_type text NOT NULL CHECK (entry_type IN ('CREDIT', 'DEBIT')),
  reconciled boolean NOT NULL DEFAULT false,
  reconciled_at timestamptz,
  reconciled_by uuid REFERENCES auth.users(id),
  imported_at timestamptz NOT NULL DEFAULT now(),
  imported_by uuid REFERENCES auth.users(id),
  raw_ofx_data jsonb, -- dados brutos do OFX para auditoria
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(organization_id, financial_account_id, fit_id) -- idempotência: mesmo OFX não importa duplicado
);

CREATE INDEX IF NOT EXISTS idx_bse_org ON public.bank_statement_entries(organization_id);
CREATE INDEX IF NOT EXISTS idx_bse_account ON public.bank_statement_entries(financial_account_id);
CREATE INDEX IF NOT EXISTS idx_bse_date ON public.bank_statement_entries(organization_id, transaction_date);
CREATE INDEX IF NOT EXISTS idx_bse_unreconciled ON public.bank_statement_entries(organization_id, reconciled) WHERE reconciled = false;

ALTER TABLE public.bank_statement_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar extratos bancários"
  ON public.bank_statement_entries FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Operadores e Billing podem gerenciar extratos bancários"
  ON public.bank_statement_entries FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator', 'billing']));

-- 2. MATCHES DE CONCILIAÇÃO (EXTRATO ↔ PAGAR/RECEBER)
-- Registra o casamento entre um lançamento do extrato e um item do ERP
CREATE TABLE IF NOT EXISTS public.bank_reconciliation_matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  statement_entry_id uuid NOT NULL REFERENCES public.bank_statement_entries(id) ON DELETE CASCADE,
  -- Um match pode ser com PAGAR ou RECEBER (mutualmente exclusivo)
  payable_id uuid REFERENCES public.accounts_payable(id) ON DELETE SET NULL,
  receivable_id uuid REFERENCES public.accounts_receivable(id) ON DELETE SET NULL,
  matched_amount numeric(12,2) NOT NULL CHECK (matched_amount > 0),
  matched_at timestamptz NOT NULL DEFAULT now(),
  matched_by uuid REFERENCES auth.users(id),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (payable_id IS NOT NULL OR receivable_id IS NOT NULL),
  CHECK (payable_id IS NULL OR receivable_id IS NULL) -- mutualmente exclusivo
);

CREATE INDEX IF NOT EXISTS idx_brm_org ON public.bank_reconciliation_matches(organization_id);
CREATE INDEX IF NOT EXISTS idx_brm_statement ON public.bank_reconciliation_matches(statement_entry_id);
CREATE INDEX IF NOT EXISTS idx_brm_payable ON public.bank_reconciliation_matches(payable_id) WHERE payable_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_brm_receivable ON public.bank_reconciliation_matches(receivable_id) WHERE receivable_id IS NOT NULL;

ALTER TABLE public.bank_reconciliation_matches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar matches de conciliação"
  ON public.bank_reconciliation_matches FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Operadores e Billing podem gerenciar matches de conciliação"
  ON public.bank_reconciliation_matches FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator', 'billing']));

-- 3. FUNÇÃO RPC: IMPORTAR EXTRATO COM IDEMPOTÊNCIA
-- Insere múltiplas linhas de extrato, ignorando duplicatas (mesmo fit_id + conta)
CREATE OR REPLACE FUNCTION public.bank_statement_import(
  p_organization_id uuid,
  p_financial_account_id uuid,
  p_entries jsonb,
  p_imported_by uuid DEFAULT NULL
)
RETURNS TABLE(entry_id uuid, fit_id text, was_inserted boolean)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  entry jsonb;
  v_fit_id text;
  v_date date;
  v_desc text;
  v_amount numeric;
  v_type text;
  v_raw jsonb;
  v_id uuid;
  v_inserted boolean;
BEGIN
  FOR entry IN SELECT * FROM jsonb_array_elements(p_entries)
  LOOP
    v_fit_id := entry->>'fitId';
    v_date := (entry->>'date')::date;
    v_desc := entry->>'description';
    v_amount := (entry->>'amount')::numeric;
    v_type := entry->>'type';
    v_raw := entry;

    INSERT INTO public.bank_statement_entries (
      organization_id, financial_account_id, fit_id,
      transaction_date, description, amount, entry_type,
      imported_by, raw_ofx_data
    )
    VALUES (
      p_organization_id, p_financial_account_id, v_fit_id,
      v_date, v_desc, v_amount, v_type,
      p_imported_by, v_raw
    )
    ON CONFLICT (organization_id, financial_account_id, fit_id) DO NOTHING
    RETURNING id INTO v_id;

    v_inserted := FOUND;

    IF NOT v_inserted THEN
      SELECT id INTO v_id FROM public.bank_statement_entries
      WHERE organization_id = p_organization_id
        AND financial_account_id = p_financial_account_id
        AND fit_id = v_fit_id;
    END IF;

    entry_id := v_id;
    fit_id := v_fit_id;
    was_inserted := v_inserted;
    RETURN NEXT;
  END LOOP;
END;
$$;

-- 4. FUNÇÃO RPC: CONCILIAR (MATCH) UM EXTRATO COM PAGAR/RECEBER
-- Atualiza o status do extrato e do item financeiro de forma atômica
CREATE OR REPLACE FUNCTION public.bank_reconcile_match(
  p_organization_id uuid,
  p_statement_entry_id uuid,
  p_payable_id uuid DEFAULT NULL,
  p_receivable_id uuid DEFAULT NULL,
  p_matched_amount numeric DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_matched_by uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_entry RECORD;
  v_final_amount numeric;
  v_result jsonb;
BEGIN
  -- Validação: pelo menos um alvo
  IF p_payable_id IS NULL AND p_receivable_id IS NULL THEN
    RAISE EXCEPTION 'É necessário informar payable_id ou receivable_id.';
  END IF;

  -- Busca o extrato garantindo isolamento
  SELECT * INTO v_entry FROM public.bank_statement_entries
  WHERE id = p_statement_entry_id AND organization_id = p_organization_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Extrato não encontrado ou acesso negado.';
  END IF;

  IF v_entry.reconciled THEN
    RAISE EXCEPTION 'Este lançamento do extrato já foi conciliado.';
  END IF;

  v_final_amount := COALESCE(p_matched_amount, ABS(v_entry.amount));

  -- Insere o match
  INSERT INTO public.bank_reconciliation_matches (
    organization_id, statement_entry_id, payable_id, receivable_id,
    matched_amount, matched_by, notes
  ) VALUES (
    p_organization_id, p_statement_entry_id, p_payable_id, p_receivable_id,
    v_final_amount, p_matched_by, p_notes
  );

  -- Marca o extrato como conciliado
  UPDATE public.bank_statement_entries
  SET reconciled = true, reconciled_at = now(), reconciled_by = p_matched_by
  WHERE id = p_statement_entry_id;

  -- Se é PAGAR e o valor bate, atualiza status
  IF p_payable_id IS NOT NULL THEN
    UPDATE public.accounts_payable
    SET paid_amount = amount,
        status = 'Pago',
        paid_at = now(),
        updated_at = now()
    WHERE id = p_payable_id
      AND organization_id = p_organization_id
      AND status NOT IN ('Pago', 'Cancelado');
  END IF;

  -- Se é RECEBER e o valor bate, atualiza status
  IF p_receivable_id IS NOT NULL THEN
    UPDATE public.accounts_receivable
    SET received_amount = amount,
        status = 'Pago',
        received_at = now(),
        updated_at = now()
    WHERE id = p_receivable_id
      AND organization_id = p_organization_id
      AND status NOT IN ('Pago', 'Cancelado');
  END IF;

  v_result := jsonb_build_object(
    'success', true,
    'statement_entry_id', p_statement_entry_id,
    'matched_amount', v_final_amount,
    'payable_id', p_payable_id,
    'receivable_id', p_receivable_id
  );

  RETURN v_result;
END;
$$;

-- 5. TRIGGER: GUARDA ATÔMICA DE BAIXA (INVARIANTE: NÃO PAGAR MAIS QUE O DEVIDO)
-- Impede que paid_amount > amount ou received_amount > amount no banco
CREATE OR REPLACE FUNCTION public.fn_guard_settle_amount()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_row jsonb := to_jsonb(NEW);
  v_amount numeric := (v_row->>'amount')::numeric;
  v_paid numeric;
  v_received numeric;
BEGIN
  -- O trigger é compartilhado por accounts_payable (paid_amount) e
  -- accounts_receivable (received_amount): só valida a coluna que existe.
  IF v_row ? 'paid_amount' THEN
    v_paid := (v_row->>'paid_amount')::numeric;
    IF v_paid IS NOT NULL AND v_paid > v_amount + 0.001 THEN
      RAISE EXCEPTION ' paid_amount (%) excede o amount (%). Operação rejeitada pelo banco.', v_paid, v_amount;
    END IF;
  END IF;

  IF v_row ? 'received_amount' THEN
    v_received := (v_row->>'received_amount')::numeric;
    IF v_received IS NOT NULL AND v_received > v_amount + 0.001 THEN
      RAISE EXCEPTION ' received_amount (%) excede o amount (%). Operação rejeitada pelo banco.', v_received, v_amount;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Aplica o trigger em accounts_payable
DROP TRIGGER IF EXISTS trg_guard_payable_settle ON public.accounts_payable;
CREATE TRIGGER trg_guard_payable_settle
  BEFORE UPDATE OF paid_amount ON public.accounts_payable
  FOR EACH ROW
  WHEN (NEW.paid_amount IS DISTINCT FROM OLD.paid_amount)
  EXECUTE FUNCTION public.fn_guard_settle_amount();

-- Aplica o trigger em accounts_receivable
DROP TRIGGER IF EXISTS trg_guard_receivable_settle ON public.accounts_receivable;
CREATE TRIGGER trg_guard_receivable_settle
  BEFORE UPDATE OF received_amount ON public.accounts_receivable
  FOR EACH ROW
  WHEN (NEW.received_amount IS DISTINCT FROM OLD.received_amount)
  EXECUTE FUNCTION public.fn_guard_settle_amount();

-- 6. TRIGGER: BAIXA ATÔMICA (idempotência contra baixa duplicada via status)
-- Se status já é Pago, não permite alterar paid_amount novamente
CREATE OR REPLACE FUNCTION public.fn_idempotent_settle()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_old jsonb := to_jsonb(OLD);
  v_new jsonb := to_jsonb(NEW);
BEGIN
  -- Compara apenas a coluna de baixa existente no registro (pagar x receber).
  IF (v_old ? 'paid_amount')
     AND ((v_new->>'paid_amount') IS DISTINCT FROM (v_old->>'paid_amount')) THEN
    RAISE EXCEPTION 'Conta já está Pago. Baixa duplicada bloqueada pelo banco.';
  END IF;

  IF (v_old ? 'received_amount')
     AND ((v_new->>'received_amount') IS DISTINCT FROM (v_old->>'received_amount')) THEN
    RAISE EXCEPTION 'Conta já está Pago. Baixa duplicada bloqueada pelo banco.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_idempotent_payable ON public.accounts_payable;
CREATE TRIGGER trg_idempotent_payable
  BEFORE UPDATE ON public.accounts_payable
  FOR EACH ROW
  WHEN (NEW.status = 'Pago' AND OLD.status = 'Pago')
  EXECUTE FUNCTION public.fn_idempotent_settle();

DROP TRIGGER IF EXISTS trg_idempotent_receivable ON public.accounts_receivable;
CREATE TRIGGER trg_idempotent_receivable
  BEFORE UPDATE ON public.accounts_receivable
  FOR EACH ROW
  WHEN (NEW.status = 'Pago' AND OLD.status = 'Pago')
  EXECUTE FUNCTION public.fn_idempotent_settle();
