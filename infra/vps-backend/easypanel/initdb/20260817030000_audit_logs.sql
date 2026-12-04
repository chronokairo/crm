-- ==============================================================================
-- CHRONOKAIRO ERP — AUDIT LOG (persistent, per-tenant)
-- ==============================================================================
-- Substitui/complementa o log file-based por registros no banco.
-- Cada entry inclui userId quando disponível via auth.

BEGIN;

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  target text,
  success boolean NOT NULL DEFAULT true,
  details jsonb,
  ip_address inet,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_org ON public.audit_logs(organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON public.audit_logs(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs(action, created_at DESC);

-- RLS: admins da org veem tudo, operadores veem os próprios
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY audit_logs_read ON public.audit_logs
  FOR SELECT
  USING (
    organization_id IN (SELECT public.get_user_org_ids())
    AND (
      public.is_org_admin(organization_id)
      OR user_id = auth.uid()
    )
  );

CREATE POLICY audit_logs_insert ON public.audit_logs
  FOR INSERT
  WITH CHECK (true);

-- Função helper para inserir audit log
CREATE OR REPLACE FUNCTION public.audit_log_write(
  p_organization_id uuid,
  p_action text,
  p_target text DEFAULT NULL,
  p_success boolean DEFAULT true,
  p_details jsonb DEFAULT NULL,
  p_ip_address inet DEFAULT NULL,
  p_user_agent text DEFAULT NULL
)
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO public.audit_logs (organization_id, user_id, action, target, success, details, ip_address, user_agent)
  VALUES (p_organization_id, auth.uid(), p_action, p_target, p_success, p_details, p_ip_address, p_user_agent)
  RETURNING id;
$$;

-- Retenção: deletar registros com mais de 90 dias (via pg_cron se disponível)
-- Por enquanto, sem automação — pode ser feito via script de manutenção

COMMIT;
