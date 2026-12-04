CREATE TABLE IF NOT EXISTS public.transactional_email_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  requested_by uuid NOT NULL REFERENCES auth.users(id),
  module text NOT NULL CHECK (module IN ('finance', 'projects', 'control', 'support', 'nimbus')),
  event_type text NOT NULL,
  entity_id uuid NOT NULL,
  idempotency_key text NOT NULL,
  recipient_email text NOT NULL,
  template_id text NOT NULL,
  provider_email_id text,
  status text NOT NULL CHECK (status IN ('sent', 'failed')),
  error_code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, idempotency_key)
);

ALTER TABLE public.transactional_email_deliveries ENABLE ROW LEVEL SECURITY;

CREATE POLICY transactional_email_deliveries_read
  ON public.transactional_email_deliveries FOR SELECT
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator']));

CREATE INDEX IF NOT EXISTS idx_transactional_email_org_created
  ON public.transactional_email_deliveries (organization_id, created_at DESC);
