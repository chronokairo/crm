-- ==============================================================================
-- CHRONOKAIRO ERP — MIGRATION DO DOMÍNIO CRM CORE (SCHEMA HARDENED RLS)
-- ==============================================================================

-- 1. LEADS (POTENCIAIS CLIENTES EM PROSPECÇÃO)
CREATE TABLE IF NOT EXISTS public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  owner_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  name text NOT NULL,
  company text,
  email text,
  phone text,
  source text DEFAULT 'Website' CHECK (source IN ('Website', 'Indicação', 'Outbound', 'Evento', 'Parceiro')),
  status text NOT NULL DEFAULT 'Novo' CHECK (status IN ('Novo', 'Em Contato', 'Qualificado', 'Desqualificado', 'Convertido')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id)
);
CREATE INDEX IF NOT EXISTS idx_leads_organization_id ON public.leads(organization_id);
CREATE INDEX IF NOT EXISTS idx_leads_owner_user_id ON public.leads(owner_user_id);
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar leads"
  ON public.leads FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Operadores podem gerenciar leads"
  ON public.leads FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator']));

-- 2. FUNIS DE VENDAS (CRM PIPELINES)
CREATE TABLE IF NOT EXISTS public.crm_pipelines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_crm_pipelines_org ON public.crm_pipelines(organization_id);
ALTER TABLE public.crm_pipelines ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar pipelines"
  ON public.crm_pipelines FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Admins podem gerenciar pipelines"
  ON public.crm_pipelines FOR ALL
  USING (public.is_org_admin(organization_id));

-- 3. ESTÁGIOS DO FUNIL (CRM STAGES)
CREATE TABLE IF NOT EXISTS public.crm_stages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  pipeline_id uuid NOT NULL REFERENCES public.crm_pipelines(id) ON DELETE CASCADE,
  name text NOT NULL,
  position integer NOT NULL DEFAULT 1,
  default_win_probability integer NOT NULL DEFAULT 20 CHECK (default_win_probability BETWEEN 0 AND 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_crm_stages_pipeline ON public.crm_stages(pipeline_id);
ALTER TABLE public.crm_stages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar estagios"
  ON public.crm_stages FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Admins podem gerenciar estagios"
  ON public.crm_stages FOR ALL
  USING (public.is_org_admin(organization_id));

-- 4. NEGOCIAÇÕES / OPORTUNIDADES (OPPORTUNITIES)
CREATE TABLE IF NOT EXISTS public.opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  pipeline_id uuid NOT NULL REFERENCES public.crm_pipelines(id) ON DELETE RESTRICT,
  stage_id uuid NOT NULL REFERENCES public.crm_stages(id) ON DELETE RESTRICT,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  lead_id uuid REFERENCES public.leads(id) ON DELETE SET NULL,
  owner_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  title text NOT NULL,
  value numeric(12,2) NOT NULL DEFAULT 0.00 CHECK (value >= 0),
  win_probability integer NOT NULL DEFAULT 50 CHECK (win_probability BETWEEN 0 AND 100),
  expected_close_date date,
  closed_at timestamptz,
  status text NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Won', 'Lost')),
  lost_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id)
);
CREATE INDEX IF NOT EXISTS idx_opportunities_org ON public.opportunities(organization_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_stage ON public.opportunities(stage_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_owner ON public.opportunities(owner_user_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_customer ON public.opportunities(customer_id);
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar oportunidades"
  ON public.opportunities FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Operadores podem gerenciar oportunidades"
  ON public.opportunities FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator']));

-- 5. PROPOSTAS COMERCIAIS (COMMERCIAL PROPOSALS)
CREATE TABLE IF NOT EXISTS public.commercial_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  opportunity_id uuid NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  proposal_number text NOT NULL,
  title text NOT NULL,
  total_value numeric(12,2) NOT NULL DEFAULT 0.00,
  status text NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Sent', 'Accepted', 'Rejected', 'Expired')),
  valid_until date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id)
);
CREATE INDEX IF NOT EXISTS idx_proposals_org ON public.commercial_proposals(organization_id);
CREATE INDEX IF NOT EXISTS idx_proposals_opportunity ON public.commercial_proposals(opportunity_id);
ALTER TABLE public.commercial_proposals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar propostas"
  ON public.commercial_proposals FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Operadores podem gerenciar propostas"
  ON public.commercial_proposals FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator']));

-- 6. HISTÓRICO DE ATIVIDADES E NOTAS DO VENDEDOR (CRM ACTIVITIES)
CREATE TABLE IF NOT EXISTS public.crm_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  opportunity_id uuid REFERENCES public.opportunities(id) ON DELETE CASCADE,
  lead_id uuid REFERENCES public.leads(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id),
  type text NOT NULL CHECK (type IN ('Call', 'Meeting', 'Email', 'Note', 'Task')),
  summary text NOT NULL,
  details text,
  due_date timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_activities_org ON public.crm_activities(organization_id);
CREATE INDEX IF NOT EXISTS idx_activities_opp ON public.crm_activities(opportunity_id);
ALTER TABLE public.crm_activities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar atividades"
  ON public.crm_activities FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Operadores podem gerenciar atividades"
  ON public.crm_activities FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator']));

-- TRIGGERS DE UPDATED_AT
CREATE TRIGGER tr_leads_updated BEFORE UPDATE ON public.leads FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER tr_crm_pipelines_updated BEFORE UPDATE ON public.crm_pipelines FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER tr_crm_stages_updated BEFORE UPDATE ON public.crm_stages FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER tr_opportunities_updated BEFORE UPDATE ON public.opportunities FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER tr_proposals_updated BEFORE UPDATE ON public.commercial_proposals FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
