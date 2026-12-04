-- ==============================================================================
-- CHRONOKAIRO ERP — DEVOPS PERSISTENCE: pipelines, monitors, check results
-- ==============================================================================
-- Migra dados de localStorage para banco. Workers de polling usam estas tabelas.

BEGIN;

-- ==============================================================================
-- 1. DEVOPS_PIPELINES — Pipelines de deploy
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.devops_pipelines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  server_id uuid REFERENCES public.devops_servers(id) ON DELETE SET NULL,
  name text NOT NULL CHECK (char_length(btrim(name)) >= 1),
  commands text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'archived')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_devops_pipelines_org ON public.devops_pipelines(organization_id);
CREATE INDEX IF NOT EXISTS idx_devops_pipelines_user ON public.devops_pipelines(user_id);

-- ==============================================================================
-- 2. DEVOPS_PIPELINE_RUNS — Execuções de pipeline
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.devops_pipeline_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pipeline_id uuid NOT NULL REFERENCES public.devops_pipelines(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id),
  status text NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'ok', 'error')),
  output text NOT NULL DEFAULT '',
  exit_code integer,
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_devops_runs_pipeline ON public.devops_pipeline_runs(pipeline_id);

-- ==============================================================================
-- 3. DEVOPS_MONITORS — Monitores HTTP
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.devops_monitors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) >= 1),
  url text NOT NULL,
  method text NOT NULL DEFAULT 'GET' CHECK (method IN ('GET', 'POST', 'HEAD', 'PUT', 'PATCH', 'DELETE')),
  expected_status integer NOT NULL DEFAULT 200,
  timeout_ms integer NOT NULL DEFAULT 10000,
  interval_seconds integer NOT NULL DEFAULT 60,
  enabled boolean NOT NULL DEFAULT true,
  last_checked_at timestamptz,
  last_ok boolean,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_devops_monitors_org ON public.devops_monitors(organization_id);
CREATE INDEX IF NOT EXISTS idx_devops_monitors_enabled ON public.devops_monitors(enabled) WHERE enabled = true;

-- ==============================================================================
-- 4. DEVOPS_MONITOR_CHECKS — Resultados de check (últimos N por monitor)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.devops_monitor_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  monitor_id uuid NOT NULL REFERENCES public.devops_monitors(id) ON DELETE CASCADE,
  ok boolean NOT NULL,
  status_code integer,
  latency_ms integer,
  error_message text,
  checked_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_devops_checks_monitor ON public.devops_monitor_checks(monitor_id, checked_at DESC);

-- Limitar a 200 checks por monitor (manter apenas os mais recentes via trigger)
CREATE OR REPLACE FUNCTION public.devops_trim_monitor_checks()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  DELETE FROM public.devops_monitor_checks
  WHERE id IN (
    SELECT id FROM public.devops_monitor_checks
    WHERE monitor_id = NEW.monitor_id
    ORDER BY checked_at DESC
    OFFSET 200
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER devops_trim_checks_trigger
  AFTER INSERT ON public.devops_monitor_checks
  FOR EACH ROW
  EXECUTE FUNCTION public.devops_trim_monitor_checks();

-- ==============================================================================
-- 5. RLS POLICHRONOKAIRO
-- ==============================================================================
ALTER TABLE public.devops_pipelines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.devops_pipeline_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.devops_monitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.devops_monitor_checks ENABLE ROW LEVEL SECURITY;

-- Pipelines: leitura para quem tem permissão no servidor associado ou admin da org
CREATE POLICY devops_pipelines_read ON public.devops_pipelines
  FOR SELECT
  USING (
    organization_id IN (SELECT public.get_user_org_ids())
    AND (
      user_id = auth.uid()
      OR public.is_org_admin(organization_id)
      OR (server_id IS NOT NULL AND public.devops_check_server_permission(server_id, 'viewer'))
    )
  );

CREATE POLICY devops_pipelines_write ON public.devops_pipelines
  FOR ALL
  USING (
    organization_id IN (SELECT public.get_user_org_ids())
    AND (
      user_id = auth.uid()
      OR public.is_org_admin(organization_id)
      OR (server_id IS NOT NULL AND public.devops_check_server_permission(server_id, 'operator'))
    )
  )
  WITH CHECK (
    organization_id IN (SELECT public.get_user_org_ids())
    AND user_id = auth.uid()
  );

-- Pipeline runs: herda permissão do pipeline pai
CREATE POLICY devops_runs_read ON public.devops_pipeline_runs
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.devops_pipelines p
      WHERE p.id = pipeline_id
        AND p.organization_id IN (SELECT public.get_user_org_ids())
        AND (p.user_id = auth.uid() OR public.is_org_admin(p.organization_id))
    )
  );

CREATE POLICY devops_runs_insert ON public.devops_pipeline_runs
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.devops_pipelines p
      WHERE p.id = pipeline_id
        AND p.organization_id IN (SELECT public.get_user_org_ids())
        AND (p.user_id = auth.uid() OR public.is_org_admin(p.organization_id))
    )
    AND user_id = auth.uid()
  );

-- Monitors: leitura para quem tem permissão na org
CREATE POLICY devops_monitors_read ON public.devops_monitors
  FOR SELECT
  USING (organization_id IN (SELECT public.get_user_org_ids()));

CREATE POLICY devops_monitors_write ON public.devops_monitors
  FOR ALL
  USING (
    organization_id IN (SELECT public.get_user_org_ids())
    AND (user_id = auth.uid() OR public.is_org_admin(organization_id))
  )
  WITH CHECK (
    organization_id IN (SELECT public.get_user_org_ids())
    AND user_id = auth.uid()
  );

-- Monitor checks: leitura para quem vê o monitor
CREATE POLICY devops_checks_read ON public.devops_monitor_checks
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.devops_monitors m
      WHERE m.id = monitor_id
        AND m.organization_id IN (SELECT public.get_user_org_ids())
    )
  );

CREATE POLICY devops_checks_insert ON public.devops_monitor_checks
  FOR INSERT
  WITH CHECK (true);

-- ==============================================================================
-- 6. UPDATED AT TRIGGERS
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.devops_pipelines_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER devops_pipelines_set_updated_at
  BEFORE UPDATE ON public.devops_pipelines
  FOR EACH ROW
  EXECUTE FUNCTION public.devops_pipelines_updated_at();

CREATE TRIGGER devops_monitors_set_updated_at
  BEFORE UPDATE ON public.devops_monitors
  FOR EACH ROW
  EXECUTE FUNCTION public.devops_pipelines_updated_at();

COMMIT;
