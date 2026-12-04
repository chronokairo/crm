-- ==============================================================================
-- CHRONOKAIRO ERP — MIGRATION DO DOMÍNIO CONTRACTS & BILLING (SCHEMA HARDENED RLS)
-- ==============================================================================

-- 1. CONTRATOS MESTRES (CONTRACTS)
CREATE TABLE IF NOT EXISTS public.contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE RESTRICT,
  opportunity_id uuid REFERENCES public.opportunities(id) ON DELETE SET NULL,
  contract_number text NOT NULL,
  title text NOT NULL,
  status text NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'PendingSignature', 'Active', 'Suspended', 'Expired', 'Terminated')),
  start_date date NOT NULL,
  end_date date,
  renewal_date date,
  total_value numeric(12,2) NOT NULL DEFAULT 0.00 CHECK (total_value >= 0),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id),
  UNIQUE (organization_id, contract_number)
);
CREATE INDEX IF NOT EXISTS idx_contracts_org ON public.contracts(organization_id);
CREATE INDEX IF NOT EXISTS idx_contracts_customer ON public.contracts(customer_id);
CREATE INDEX IF NOT EXISTS idx_contracts_opportunity ON public.contracts(opportunity_id);
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros e Billing podem consultar contratos"
  ON public.contracts FOR SELECT
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator', 'billing', 'viewer']));

CREATE POLICY "Operadores e Billing podem gerenciar contratos"
  ON public.contracts FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator', 'billing']));

-- 2. ITENS DO CONTRATO (CONTRACT ITEMS)
CREATE TABLE IF NOT EXISTS public.contract_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  contract_id uuid NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  description text NOT NULL,
  quantity numeric(10,2) NOT NULL DEFAULT 1.00 CHECK (quantity > 0),
  unit_price numeric(12,2) NOT NULL DEFAULT 0.00 CHECK (unit_price >= 0),
  discount numeric(12,2) NOT NULL DEFAULT 0.00 CHECK (discount >= 0),
  total numeric(12,2) NOT NULL DEFAULT 0.00 CHECK (total >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_contract_items_contract ON public.contract_items(contract_id);
ALTER TABLE public.contract_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar itens de contrato"
  ON public.contract_items FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Operadores e Billing podem gerenciar itens de contrato"
  ON public.contract_items FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator', 'billing']));

-- 3. CRONOGRAMAS E AGENDAMENTOS DE COBRANÇA (BILLING SCHEDULES)
CREATE TABLE IF NOT EXISTS public.billing_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  contract_id uuid NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  accounts_receivable_id uuid REFERENCES public.accounts_receivable(id) ON DELETE SET NULL,
  due_date date NOT NULL,
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  recurrence text NOT NULL DEFAULT 'Monthly' CHECK (recurrence IN ('OneTime', 'Monthly', 'Quarterly', 'SemiAnnual', 'Annual')),
  status text NOT NULL DEFAULT 'Scheduled' CHECK (status IN ('Scheduled', 'Generated', 'ReceivableCreated', 'Paid', 'Cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_billing_schedules_org ON public.billing_schedules(organization_id);
CREATE INDEX IF NOT EXISTS idx_billing_schedules_contract ON public.billing_schedules(contract_id);
CREATE INDEX IF NOT EXISTS idx_billing_schedules_due ON public.billing_schedules(organization_id, due_date);
ALTER TABLE public.billing_schedules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros e Billing podem consultar cronograma de cobranca"
  ON public.billing_schedules FOR SELECT
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator', 'billing', 'viewer']));

CREATE POLICY "Billing e Admins podem gerenciar cronograma de cobranca"
  ON public.billing_schedules FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'billing']));

-- 4. RASTREIO DE EVENTOS E ADITIVOS CONTRATUAIS (CONTRACT EVENTS)
CREATE TABLE IF NOT EXISTS public.contract_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  contract_id uuid NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  event_type text NOT NULL CHECK (event_type IN ('Created', 'Signed', 'Renewed', 'Amended', 'Suspended', 'Terminated')),
  description text NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id)
);
CREATE INDEX IF NOT EXISTS idx_contract_events_contract ON public.contract_events(contract_id);
ALTER TABLE public.contract_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar eventos de contrato"
  ON public.contract_events FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Operadores e Billing podem criar eventos de contrato"
  ON public.contract_events FOR INSERT
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator', 'billing']));

-- TRIGGERS DE UPDATED_AT
CREATE TRIGGER tr_contracts_updated BEFORE UPDATE ON public.contracts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER tr_billing_schedules_updated BEFORE UPDATE ON public.billing_schedules FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
