-- ==============================================================================
-- CHRONOKAIRO ERP — MIGRATION DA AUDITORIA DE FERRAMENTAS DE IA (AI TOOL AUDIT)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.ai_tool_executions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id),
  tool_name text NOT NULL,
  execution_type text NOT NULL CHECK (execution_type IN ('READ', 'CAPABILITY_PROPOSAL', 'ACTION_EXECUTION')),
  input_hash text,
  execution_status text NOT NULL DEFAULT 'Success' CHECK (execution_status IN ('Success', 'Failed', 'Denied')),
  duration_ms integer NOT NULL DEFAULT 0,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_tool_audit_org ON public.ai_tool_executions(organization_id);
CREATE INDEX IF NOT EXISTS idx_ai_tool_audit_user ON public.ai_tool_executions(user_id);

ALTER TABLE public.ai_tool_executions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins e Operadores podem consultar auditoria de IA"
  ON public.ai_tool_executions FOR SELECT
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator']));

CREATE POLICY "Runtime de IA pode registrar execucoes"
  ON public.ai_tool_executions FOR INSERT
  WITH CHECK (public.is_org_member(organization_id));
