-- ==============================================================================
-- CHRONOKAIRO ERP — HARDENED MULTI-TENANT & RLS SCHEMA MIGRATION
-- ==============================================================================

-- 1. ORGANIZATIONS (Empresas/Tenants)
CREATE TABLE IF NOT EXISTS public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) >= 2),
  slug text UNIQUE NOT NULL CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('provisioning', 'active', 'suspended', 'closed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id)
);

CREATE INDEX IF NOT EXISTS idx_organizations_slug ON public.organizations(slug);

-- 2. ORGANIZATION MEMBERS (Membros & Papéis)
CREATE TABLE IF NOT EXISTS public.organization_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'operator' CHECK (role IN ('owner', 'admin', 'operator', 'viewer', 'billing')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('invited', 'active', 'suspended')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id),
  UNIQUE (organization_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_org_members_user_id ON public.organization_members(user_id);
CREATE INDEX IF NOT EXISTS idx_org_members_org_id ON public.organization_members(organization_id);

-- ==============================================================================
-- 3. FUNÇÕES DE AUTORIZAÇÃO E SEGURANÇA (SECURITY DEFINER COM SEARCH_PATH STRICT)
-- ==============================================================================

-- Retorna a lista de UUIDs de organizações que o usuário atual faz parte
CREATE OR REPLACE FUNCTION public.get_user_org_ids()
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT organization_id
  FROM public.organization_members
  WHERE user_id = auth.uid()
    AND status = 'active';
$$;

-- Verifica se o usuário autenticado é membro ativo da organização
CREATE OR REPLACE FUNCTION public.is_org_member(target_org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members
    WHERE organization_id = target_org_id
      AND user_id = auth.uid()
      AND status = 'active'
  );
$$;

-- Verifica se o usuário autenticado possui algum dos papéis especificados na organização
CREATE OR REPLACE FUNCTION public.has_org_role(target_org_id uuid, required_roles text[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.organization_members
    WHERE organization_id = target_org_id
      AND user_id = auth.uid()
      AND role = ANY(required_roles)
      AND status = 'active'
  );
$$;

-- Helper específico para verificar privilégios de administração (owner ou admin)
CREATE OR REPLACE FUNCTION public.is_org_admin(target_org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_org_role(target_org_id, ARRAY['owner', 'admin']);
$$;

-- ==============================================================================
-- 4. BOOTSTRAP CONTROLADO DA PRIMEIRA ORGANIZAÇÃO
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.create_organization(org_name text, org_slug text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_org_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Operação não permitida: Usuário precisa estar autenticado';
  END IF;

  -- Criar organização
  INSERT INTO public.organizations (name, slug, status, created_by, updated_by)
  VALUES (org_name, org_slug, 'active', auth.uid(), auth.uid())
  RETURNING id INTO new_org_id;

  -- Atribuir usuário criador como Owner
  INSERT INTO public.organization_members (organization_id, user_id, role, status, created_by, updated_by)
  VALUES (new_org_id, auth.uid(), 'owner', 'active', auth.uid(), auth.uid());

  RETURN new_org_id;
END;
$$;

-- ==============================================================================
-- 5. ATIVAÇÃO DE POLÍTICAS DE RLS RESTRETAS (ZERO CONFIAÇÃO NO FRONTEND)
-- ==============================================================================

ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;

-- POLÍTICAS EM ORGANIZATIONS
CREATE POLICY "Membros podem consultar sua organizacao"
  ON public.organizations FOR SELECT
  USING (public.is_org_member(id));

CREATE POLICY "Admins podem atualizar dados da sua organizacao"
  ON public.organizations FOR UPDATE
  USING (public.is_org_admin(id))
  WITH CHECK (public.is_org_admin(id));

-- POLÍTICAS EM ORGANIZATION_MEMBERS
CREATE POLICY "Membros podem consultar membros da sua organizacao"
  ON public.organization_members FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Admins podem adicionar membros na organizacao"
  ON public.organization_members FOR INSERT
  WITH CHECK (public.is_org_admin(organization_id));

CREATE POLICY "Admins podem atualizar papéis e status de membros"
  ON public.organization_members FOR UPDATE
  USING (public.is_org_admin(organization_id))
  WITH CHECK (public.is_org_admin(organization_id));

CREATE POLICY "Admins podem remover membros da organizacao"
  ON public.organization_members FOR DELETE
  USING (public.is_org_admin(organization_id));

-- ==============================================================================
-- 6. TABELAS DE DOMÍNIO EMPRESARIAL HARDENED (COM ORGANIZATION_ID & AUDITORIA)
-- ==============================================================================

-- CRM: CUSTOMERS & LEADS
CREATE TABLE IF NOT EXISTS public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  company text,
  email text,
  phone text,
  status text NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Qualified', 'Negotiation', 'Won', 'Lost', 'At Risk')),
  estimated_value numeric(12,2) DEFAULT 0.00,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id)
);
CREATE INDEX IF NOT EXISTS idx_customers_organization_id ON public.customers(organization_id);
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar clientes"
  ON public.customers FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Operadores podem inserir clientes"
  ON public.customers FOR INSERT
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator']));

CREATE POLICY "Operadores podem atualizar clientes"
  ON public.customers FOR UPDATE
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator']))
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator']));

CREATE POLICY "Admins podem remover clientes"
  ON public.customers FOR DELETE
  USING (public.is_org_admin(organization_id));


-- FINANCEIRO: TRANSAÇÕES & RECORRÊNCIAS
CREATE TABLE IF NOT EXISTS public.financial_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  description text NOT NULL,
  category text NOT NULL,
  amount numeric(12,2) NOT NULL,
  type text NOT NULL CHECK (type IN ('Entrada', 'Saída')),
  status text NOT NULL DEFAULT 'Pendente' CHECK (status IN ('Pago', 'Pendente', 'Atrasado', 'Cancelado')),
  due_date date NOT NULL,
  payment_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id)
);
CREATE INDEX IF NOT EXISTS idx_financial_tx_organization_id ON public.financial_transactions(organization_id);
ALTER TABLE public.financial_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros e Billing podem consultar financeiro"
  ON public.financial_transactions FOR SELECT
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator', 'billing', 'viewer']));

CREATE POLICY "Operadores e Billing podem inserir transacoes"
  ON public.financial_transactions FOR INSERT
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator', 'billing']));

CREATE POLICY "Operadores e Billing podem atualizar transacoes"
  ON public.financial_transactions FOR UPDATE
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator', 'billing']))
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator', 'billing']));

CREATE POLICY "Admins podem remover transacoes"
  ON public.financial_transactions FOR DELETE
  USING (public.is_org_admin(organization_id));


-- PROJETOS & TAREFAS
CREATE TABLE IF NOT EXISTS public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text,
  status text NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'On Hold', 'Completed', 'Archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id)
);
CREATE INDEX IF NOT EXISTS idx_projects_organization_id ON public.projects(organization_id);
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar projetos"
  ON public.projects FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Operadores podem gerenciar projetos"
  ON public.projects FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator']));


CREATE TABLE IF NOT EXISTS public.project_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  code text NOT NULL,
  title text NOT NULL,
  column_status text NOT NULL DEFAULT 'To Do' CHECK (column_status IN ('To Do', 'In Progress', 'Testing', 'Done')),
  priority text NOT NULL DEFAULT 'MED' CHECK (priority IN ('HIGH', 'MED', 'LOW')),
  assigned_user_id uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id)
);
CREATE INDEX IF NOT EXISTS idx_project_tasks_organization_id ON public.project_tasks(organization_id);
CREATE INDEX IF NOT EXISTS idx_project_tasks_project_id ON public.project_tasks(project_id);
ALTER TABLE public.project_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar tarefas"
  ON public.project_tasks FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Operadores podem gerenciar tarefas"
  ON public.project_tasks FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator']));

-- TRIGGER AUTOMÁTICO PARA UPDATED_AT
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_organizations_updated BEFORE UPDATE ON public.organizations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER tr_org_members_updated BEFORE UPDATE ON public.organization_members FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER tr_customers_updated BEFORE UPDATE ON public.customers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER tr_fin_tx_updated BEFORE UPDATE ON public.financial_transactions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER tr_projects_updated BEFORE UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER tr_tasks_updated BEFORE UPDATE ON public.project_tasks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
