-- ==============================================================================
-- CHRONOKAIRO ERP — MIGRATION DO DOMÍNIO CORE EMPRESARIAL (SCHEMA HARDENED RLS)
-- ==============================================================================

-- 1. DEPARTAMENTOS / SETORES
CREATE TABLE IF NOT EXISTS public.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id)
);
CREATE INDEX IF NOT EXISTS idx_departments_organization_id ON public.departments(organization_id);
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar departamentos"
  ON public.departments FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Admins e Operadores podem gerenciar departamentos"
  ON public.departments FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator']));

-- 2. FORNECEDORES (SUPPLIERS)
CREATE TABLE IF NOT EXISTS public.suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  trade_name text,
  document_number text, -- CNPJ / CPF
  email text,
  phone text,
  status text NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive', 'Blocked')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id)
);
CREATE INDEX IF NOT EXISTS idx_suppliers_organization_id ON public.suppliers(organization_id);
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar fornecedores"
  ON public.suppliers FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Operadores podem gerenciar fornecedores"
  ON public.suppliers FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator', 'billing']));

-- 3. CONTATOS (VINCULADOS A CLIENTES OU FORNECEDORES)
CREATE TABLE IF NOT EXISTS public.contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES public.customers(id) ON DELETE CASCADE,
  supplier_id uuid REFERENCES public.suppliers(id) ON DELETE CASCADE,
  first_name text NOT NULL,
  last_name text,
  email text,
  phone text,
  job_title text,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id),
  CHECK (customer_id IS NOT NULL OR supplier_id IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS idx_contacts_organization_id ON public.contacts(organization_id);
CREATE INDEX IF NOT EXISTS idx_contacts_customer_id ON public.contacts(customer_id);
CREATE INDEX IF NOT EXISTS idx_contacts_supplier_id ON public.contacts(supplier_id);
ALTER TABLE public.contacts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar contatos"
  ON public.contacts FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Operadores podem gerenciar contatos"
  ON public.contacts FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator', 'billing']));

-- 4. FUNCIONÁRIOS / EMPLOYEES (DOMÍNIO EMPRESARIAL — DISTINTO DE AUTH.USERS E ORG_MEMBERS)
CREATE TABLE IF NOT EXISTS public.employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL, -- Vínculo opcional com a conta Auth
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  email text NOT NULL,
  phone text,
  job_title text,
  hire_date date,
  hourly_rate numeric(10,2) DEFAULT 0.00,
  status text NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'On Leave', 'Terminated')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id)
);
CREATE INDEX IF NOT EXISTS idx_employees_organization_id ON public.employees(organization_id);
CREATE INDEX IF NOT EXISTS idx_employees_department_id ON public.employees(department_id);
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar funcionarios"
  ON public.employees FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Admins podem gerenciar funcionarios"
  ON public.employees FOR ALL
  USING (public.is_org_admin(organization_id));

-- 5. ENDEREÇOS REUTILIZÁVEIS
CREATE TABLE IF NOT EXISTS public.addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES public.customers(id) ON DELETE CASCADE,
  supplier_id uuid REFERENCES public.suppliers(id) ON DELETE CASCADE,
  employee_id uuid REFERENCES public.employees(id) ON DELETE CASCADE,
  street text NOT NULL,
  number text,
  complement text,
  neighborhood text,
  city text NOT NULL,
  state text NOT NULL,
  postal_code text NOT NULL,
  country text NOT NULL DEFAULT 'Brasil',
  is_main boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_addresses_organization_id ON public.addresses(organization_id);
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar enderecos"
  ON public.addresses FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Operadores podem gerenciar enderecos"
  ON public.addresses FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator', 'billing']));

-- TRIGGERS DE UPDATED_AT
CREATE TRIGGER tr_departments_updated BEFORE UPDATE ON public.departments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER tr_suppliers_updated BEFORE UPDATE ON public.suppliers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER tr_contacts_updated BEFORE UPDATE ON public.contacts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER tr_employees_updated BEFORE UPDATE ON public.employees FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER tr_addresses_updated BEFORE UPDATE ON public.addresses FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
