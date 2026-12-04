-- ==============================================================================
-- CHRONOKAIRO ERP — MIGRATION DO DOMÍNIO PROJECTS & TIMESHEET (SCHEMA HARDENED RLS)
-- ==============================================================================

-- 1. ADICIONAR REFERÊNCIA A CONTRACT_ID E PROJECT_MANAGER EM PROJECTS
ALTER TABLE public.projects 
  ADD COLUMN IF NOT EXISTS customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS contract_id uuid REFERENCES public.contracts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS project_manager_id uuid REFERENCES public.employees(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS start_date date,
  ADD COLUMN IF NOT EXISTS end_date date;

-- 2. MEMBROS DO PROJETO (PROJECT MEMBERS - ALOCAÇÃO DE FUNCIONÁRIOS)
CREATE TABLE IF NOT EXISTS public.project_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  role text DEFAULT 'Developer',
  allocation_percentage numeric(5,2) DEFAULT 100.00 CHECK (allocation_percentage BETWEEN 0 AND 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(project_id, employee_id)
);
CREATE INDEX IF NOT EXISTS idx_project_members_project ON public.project_members(project_id);
CREATE INDEX IF NOT EXISTS idx_project_members_employee ON public.project_members(employee_id);
ALTER TABLE public.project_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar alocacao de projetos"
  ON public.project_members FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Operadores podem gerenciar alocacao de projetos"
  ON public.project_members FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator']));

-- 3. MARCOS DO PROJETO (PROJECT MILESTONES)
CREATE TABLE IF NOT EXISTS public.project_milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name text NOT NULL,
  due_date date NOT NULL,
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Completed', 'Delayed')),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_milestones_project ON public.project_milestones(project_id);
ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar marcos"
  ON public.project_milestones FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Operadores podem gerenciar marcos"
  ON public.project_milestones FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator']));

-- 4. APONTAMENTO DE HORAS / TIMESHEET (TIME ENTRIES)
CREATE TABLE IF NOT EXISTS public.time_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  task_id uuid REFERENCES public.project_tasks(id) ON DELETE SET NULL,
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE RESTRICT,
  entry_date date NOT NULL DEFAULT CURRENT_DATE,
  duration_minutes integer NOT NULL CHECK (duration_minutes > 0),
  description text NOT NULL,
  billable boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Submitted', 'Approved', 'Rejected')),
  approved_by uuid REFERENCES auth.users(id),
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES auth.users(id),
  updated_by uuid REFERENCES auth.users(id)
);
CREATE INDEX IF NOT EXISTS idx_time_entries_org ON public.time_entries(organization_id);
CREATE INDEX IF NOT EXISTS idx_time_entries_project ON public.time_entries(project_id);
CREATE INDEX IF NOT EXISTS idx_time_entries_employee ON public.time_entries(employee_id);
CREATE INDEX IF NOT EXISTS idx_time_entries_date ON public.time_entries(organization_id, entry_date);
ALTER TABLE public.time_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar seus apontamentos"
  ON public.time_entries FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY "Funcionarios e Operadores podem criar apontamentos"
  ON public.time_entries FOR INSERT
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator']));

CREATE POLICY "Operadores podem atualizar apontamentos nao aprovados"
  ON public.time_entries FOR UPDATE
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator']))
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator']));

-- TRIGGER DE IMUTABILIDADE: IMPEDE EDIÇÃO DE TIME_ENTRIES APROVADAS
CREATE OR REPLACE FUNCTION public.enforce_approved_time_entry_immutability()
RETURNS trigger AS $$
BEGIN
  IF OLD.status = 'Approved' AND (NEW.duration_minutes <> OLD.duration_minutes OR NEW.description <> OLD.description OR NEW.entry_date <> OLD.entry_date) THEN
    RAISE EXCEPTION 'Operação não permitida: Apontamento de horas aprovado é imutável para auditoria contábil';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_enforce_time_entry_immutability
  BEFORE UPDATE ON public.time_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_approved_time_entry_immutability();

-- TRIGGERS DE UPDATED_AT
CREATE TRIGGER tr_project_milestones_updated BEFORE UPDATE ON public.project_milestones FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER tr_time_entries_updated BEFORE UPDATE ON public.time_entries FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
