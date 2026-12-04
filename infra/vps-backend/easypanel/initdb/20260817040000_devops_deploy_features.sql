-- ==============================================================================
-- CHRONOKAIRO ERP — DEPLOY: scheduling, rollback, approval
-- ==============================================================================

BEGIN;

-- ==============================================================================
-- 1. DEVOPS_DEPLOY_SCHEDULES — Agendamento cron de pipelines
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.devops_deploy_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pipeline_id uuid NOT NULL REFERENCES public.devops_pipelines(id) ON DELETE CASCADE,
  cron_expression text NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  last_run_at timestamptz,
  next_run_at timestamptz,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_deploy_schedules_next ON public.devops_deploy_schedules(next_run_at) WHERE enabled = true;

-- ==============================================================================
-- 2. DEVOPS_DEPLOY_APPROVALS — Workflow de aprovação
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.devops_deploy_approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pipeline_id uuid NOT NULL REFERENCES public.devops_pipelines(id) ON DELETE CASCADE,
  requested_by uuid NOT NULL REFERENCES auth.users(id),
  approved_by uuid REFERENCES auth.users(id),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_deploy_approvals_pending ON public.devops_deploy_approvals(status) WHERE status = 'pending';

-- ==============================================================================
-- 3. DEVOPS_DEPLOY_ROLLBACKS — Registro de rollbacks
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.devops_deploy_rollbacks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pipeline_id uuid NOT NULL REFERENCES public.devops_pipelines(id) ON DELETE CASCADE,
  run_id uuid REFERENCES public.devops_pipeline_runs(id) ON DELETE SET NULL,
  rollback_commands text NOT NULL,
  executed_by uuid NOT NULL REFERENCES auth.users(id),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'ok', 'error')),
  output text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

-- ==============================================================================
-- 4. RLS
-- ==============================================================================
ALTER TABLE public.devops_deploy_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.devops_deploy_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.devops_deploy_rollbacks ENABLE ROW LEVEL SECURITY;

CREATE POLICY deploy_schedules_read ON public.devops_deploy_schedules
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.devops_pipelines p
      WHERE p.id = pipeline_id
        AND p.organization_id IN (SELECT public.get_user_org_ids())
    )
  );

CREATE POLICY deploy_schedules_write ON public.devops_deploy_schedules
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.devops_pipelines p
      WHERE p.id = pipeline_id
        AND p.organization_id IN (SELECT public.get_user_org_ids())
        AND (p.user_id = auth.uid() OR public.is_org_admin(p.organization_id))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.devops_pipelines p
      WHERE p.id = pipeline_id
        AND p.organization_id IN (SELECT public.get_user_org_ids())
    )
    AND created_by = auth.uid()
  );

CREATE POLICY deploy_approvals_read ON public.devops_deploy_approvals
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.devops_pipelines p
      WHERE p.id = pipeline_id
        AND p.organization_id IN (SELECT public.get_user_org_ids())
    )
  );

CREATE POLICY deploy_approvals_insert ON public.devops_deploy_approvals
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.devops_pipelines p
      WHERE p.id = pipeline_id
        AND p.organization_id IN (SELECT public.get_user_org_ids())
    )
    AND requested_by = auth.uid()
  );

CREATE POLICY deploy_approvals_update ON public.devops_deploy_approvals
  FOR UPDATE
  USING (
    status = 'pending'
    AND EXISTS (
      SELECT 1 FROM public.devops_pipelines p
      WHERE p.id = pipeline_id
        AND p.organization_id IN (SELECT public.get_user_org_ids())
        AND public.is_org_admin(p.organization_id)
    )
  );

CREATE POLICY deploy_rollbacks_read ON public.devops_deploy_rollbacks
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.devops_pipelines p
      WHERE p.id = pipeline_id
        AND p.organization_id IN (SELECT public.get_user_org_ids())
    )
  );

CREATE POLICY deploy_rollbacks_insert ON public.devops_deploy_rollbacks
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.devops_pipelines p
      WHERE p.id = pipeline_id
        AND p.organization_id IN (SELECT public.get_user_org_ids())
    )
    AND executed_by = auth.uid()
  );

-- Trigger updated_at
CREATE OR REPLACE FUNCTION public.devops_deploy_schedules_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER devops_deploy_schedules_set_updated_at
  BEFORE UPDATE ON public.devops_deploy_schedules
  FOR EACH ROW
  EXECUTE FUNCTION public.devops_deploy_schedules_updated_at();

COMMIT;
