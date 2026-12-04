-- ==============================================================================
-- CHRONOKAIRO ERP — MIGRATION: TEAMS, SPRINTS & BI REPORTS (RLS)
-- ==============================================================================

-- 1. TIMES / EQUIPES
CREATE TABLE IF NOT EXISTS public.teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Paused', 'Forming')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_teams_org ON public.teams(organization_id);
CREATE INDEX IF NOT EXISTS idx_teams_project ON public.teams(project_id);
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar times"
  ON public.teams FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Operadores podem gerenciar times"
  ON public.teams FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator']));

CREATE TRIGGER tr_teams_updated BEFORE UPDATE ON public.teams FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. MEMBROS DO TIME
CREATE TABLE IF NOT EXISTS public.team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  role text DEFAULT 'Member',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(team_id, employee_id)
);
CREATE INDEX IF NOT EXISTS idx_team_members_team ON public.team_members(team_id);
CREATE INDEX IF NOT EXISTS idx_team_members_employee ON public.team_members(employee_id);
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar membros de times"
  ON public.team_members FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Operadores podem gerenciar membros de times"
  ON public.team_members FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator']));

-- 3. SPRINTS
CREATE TABLE IF NOT EXISTS public.sprints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  name text NOT NULL,
  goal text,
  start_date date NOT NULL,
  end_date date NOT NULL,
  status text NOT NULL DEFAULT 'Planning' CHECK (status IN ('Planning', 'Active', 'Completed')),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_sprints_org ON public.sprints(organization_id);
CREATE INDEX IF NOT EXISTS idx_sprints_project ON public.sprints(project_id);
ALTER TABLE public.sprints ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar sprints"
  ON public.sprints FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Operadores podem gerenciar sprints"
  ON public.sprints FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator']));

CREATE TRIGGER tr_sprints_updated BEFORE UPDATE ON public.sprints FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 4. RELATÓRIOS DO BI
CREATE TABLE IF NOT EXISTS public.bi_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  report_type text NOT NULL DEFAULT 'Custom' CHECK (report_type IN ('Financial', 'Sales', 'Productivity', 'HR', 'Custom')),
  format text NOT NULL DEFAULT 'PDF' CHECK (format IN ('PDF', 'XLSX', 'CSV')),
  schedule text DEFAULT 'OneTime' CHECK (schedule IN ('Daily', 'Weekly', 'Monthly', 'OneTime')),
  icon text DEFAULT 'description',
  color_class text DEFAULT 'bg-primary/10 text-primary',
  status text NOT NULL DEFAULT 'Scheduled' CHECK (status IN ('Generated', 'Scheduled', 'Error', 'Running')),
  period_start date,
  period_end date,
  generated_at timestamptz,
  generated_by uuid REFERENCES auth.users(id),
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_bi_reports_org ON public.bi_reports(organization_id);
ALTER TABLE public.bi_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar relatorios BI"
  ON public.bi_reports FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Operadores podem gerenciar relatorios BI"
  ON public.bi_reports FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator']));

CREATE TRIGGER tr_bi_reports_updated BEFORE UPDATE ON public.bi_reports FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
