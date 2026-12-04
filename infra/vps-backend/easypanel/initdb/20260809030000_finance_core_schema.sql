-- ==============================================================================
-- CHRONOKAIRO ERP — MIGRATION DO DOMÍNIO FINANCE CORE (SCHEMA HARDENED RLS)
-- ==============================================================================

-- 1. PLANO DE CONTAS (CHART OF ACCOUNTS)
CREATE TABLE IF NOT EXISTS public.chart_of_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  code text NOT NULL, -- Ex: "1.1.01"
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('Asset', 'Liability', 'Equity', 'Revenue', 'Expense')),
  parent_id uuid REFERENCES public.chart_of_accounts(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id),
  UNIQUE(organization_id, code)
);
CREATE INDEX IF NOT EXISTS idx_chart_accounts_org ON public.chart_of_accounts(organization_id);
ALTER TABLE public.chart_of_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar plano de contas"
  ON public.chart_of_accounts FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Admins e Billing podem gerenciar plano de contas"
  ON public.chart_of_accounts FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'billing']));

-- 2. CONTAS FINANCEIRAS / CAIXAS / CARTEIRAS (FINANCIAL ACCOUNTS)
CREATE TABLE IF NOT EXISTS public.financial_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL, -- Ex: "Banco Inter - Conta Corrente"
  type text NOT NULL DEFAULT 'Checking' CHECK (type IN ('Checking', 'Savings', 'Investment', 'Cash', 'CreditCard')),
  currency char(3) NOT NULL DEFAULT 'BRL',
  initial_balance numeric(12,2) NOT NULL DEFAULT 0.00,
  current_balance numeric(12,2) NOT NULL DEFAULT 0.00,
  status text NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id)
);
CREATE INDEX IF NOT EXISTS idx_fin_accounts_org ON public.financial_accounts(organization_id);
ALTER TABLE public.financial_accounts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar contas financeiras"
  ON public.financial_accounts FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Admins e Billing podem gerenciar contas financeiras"
  ON public.financial_accounts FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'billing']));

-- 3. CATEGORIAS FINANCEIRAS
CREATE TABLE IF NOT EXISTS public.financial_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('Revenue', 'Expense')),
  color text DEFAULT '#006a64',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_fin_categories_org ON public.financial_categories(organization_id);
ALTER TABLE public.financial_categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar categorias"
  ON public.financial_categories FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Operadores e Billing podem gerenciar categorias"
  ON public.financial_categories FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator', 'billing']));

-- 4. CENTROS DE CUSTO (COST CENTERS)
CREATE TABLE IF NOT EXISTS public.cost_centers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  code text NOT NULL,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(organization_id, code)
);
CREATE INDEX IF NOT EXISTS idx_cost_centers_org ON public.cost_centers(organization_id);
ALTER TABLE public.cost_centers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar centros de custo"
  ON public.cost_centers FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Admins e Billing podem gerenciar centros de custo"
  ON public.cost_centers FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'billing']));

-- 5. CONTAS A PAGAR (ACCOUNTS PAYABLE — VINCULADAS A FORNECEDOR / SUPPLIER)
CREATE TABLE IF NOT EXISTS public.accounts_payable (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  supplier_id uuid REFERENCES public.suppliers(id) ON DELETE SET NULL,
  financial_account_id uuid REFERENCES public.financial_accounts(id) ON DELETE SET NULL,
  category_id uuid REFERENCES public.financial_categories(id) ON DELETE SET NULL,
  cost_center_id uuid REFERENCES public.cost_centers(id) ON DELETE SET NULL,
  description text NOT NULL,
  document_number text,
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  due_date date NOT NULL,
  competence_date date NOT NULL,
  paid_at timestamptz,
  paid_amount numeric(12,2) DEFAULT 0.00,
  status text NOT NULL DEFAULT 'Pendente' CHECK (status IN ('Pendente', 'Pago', 'Parcial', 'Atrasado', 'Cancelado')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id)
);
CREATE INDEX IF NOT EXISTS idx_payable_org ON public.accounts_payable(organization_id);
CREATE INDEX IF NOT EXISTS idx_payable_supplier ON public.accounts_payable(supplier_id);
CREATE INDEX IF NOT EXISTS idx_payable_due_date ON public.accounts_payable(organization_id, due_date);
ALTER TABLE public.accounts_payable ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar contas a pagar"
  ON public.accounts_payable FOR SELECT
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator', 'billing', 'viewer']));

CREATE POLICY "Operadores e Billing podem gerenciar contas a pagar"
  ON public.accounts_payable FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator', 'billing']));

-- 6. CONTAS A RECEBER (ACCOUNTS RECEIVABLE — VINCULADAS A CLIENTE / CUSTOMER)
CREATE TABLE IF NOT EXISTS public.accounts_receivable (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  financial_account_id uuid REFERENCES public.financial_accounts(id) ON DELETE SET NULL,
  category_id uuid REFERENCES public.financial_categories(id) ON DELETE SET NULL,
  cost_center_id uuid REFERENCES public.cost_centers(id) ON DELETE SET NULL,
  description text NOT NULL,
  invoice_number text,
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  due_date date NOT NULL,
  competence_date date NOT NULL,
  received_at timestamptz,
  received_amount numeric(12,2) DEFAULT 0.00,
  status text NOT NULL DEFAULT 'Pendente' CHECK (status IN ('Pendente', 'Pago', 'Parcial', 'Atrasado', 'Cancelado')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id)
);
CREATE INDEX IF NOT EXISTS idx_receivable_org ON public.accounts_receivable(organization_id);
CREATE INDEX IF NOT EXISTS idx_receivable_customer ON public.accounts_receivable(customer_id);
CREATE INDEX IF NOT EXISTS idx_receivable_due_date ON public.accounts_receivable(organization_id, due_date);
ALTER TABLE public.accounts_receivable ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar contas a receber"
  ON public.accounts_receivable FOR SELECT
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator', 'billing', 'viewer']));

CREATE POLICY "Operadores e Billing podem gerenciar contas a receber"
  ON public.accounts_receivable FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator', 'billing']));

-- 7. TRANSFERÊNCIAS ENTRE CONTAS FINANCIALS
CREATE TABLE IF NOT EXISTS public.financial_transfers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  source_account_id uuid NOT NULL REFERENCES public.financial_accounts(id) ON DELETE RESTRICT,
  destination_account_id uuid NOT NULL REFERENCES public.financial_accounts(id) ON DELETE RESTRICT,
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  transfer_date date NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  CHECK (source_account_id <> destination_account_id)
);
CREATE INDEX IF NOT EXISTS idx_transfers_org ON public.financial_transfers(organization_id);
ALTER TABLE public.financial_transfers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar transferencias"
  ON public.financial_transfers FOR SELECT
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator', 'billing', 'viewer']));

CREATE POLICY "Billing e Admins podem realizar transferencias"
  ON public.financial_transfers FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'billing']));

-- TRIGGERS DE UPDATED_AT
CREATE TRIGGER tr_chart_accounts_updated BEFORE UPDATE ON public.chart_of_accounts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER tr_fin_accounts_updated BEFORE UPDATE ON public.financial_accounts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER tr_fin_categories_updated BEFORE UPDATE ON public.financial_categories FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER tr_cost_centers_updated BEFORE UPDATE ON public.cost_centers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER tr_accounts_payable_updated BEFORE UPDATE ON public.accounts_payable FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER tr_accounts_receivable_updated BEFORE UPDATE ON public.accounts_receivable FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
