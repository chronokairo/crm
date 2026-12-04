CREATE TABLE IF NOT EXISTS public.marketing_email_subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  email text NOT NULL,
  name text,
  consent_status text NOT NULL DEFAULT 'pending' CHECK (consent_status IN ('pending', 'subscribed', 'unsubscribed', 'bounced', 'complained')),
  consent_source text,
  consented_at timestamptz,
  unsubscribed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, email)
);

CREATE TABLE IF NOT EXISTS public.marketing_email_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  requested_by uuid NOT NULL REFERENCES auth.users(id),
  campaign_key text NOT NULL,
  template_id text NOT NULL,
  resend_email_id text,
  recipient_count integer NOT NULL CHECK (recipient_count > 0 AND recipient_count <= 50),
  status text NOT NULL CHECK (status IN ('sent', 'failed')),
  error_code text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, campaign_key)
);

ALTER TABLE public.marketing_email_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marketing_email_deliveries ENABLE ROW LEVEL SECURITY;

CREATE POLICY marketing_email_subscribers_read
  ON public.marketing_email_subscribers FOR SELECT
  USING (public.is_org_member(organization_id));

CREATE POLICY marketing_email_subscribers_manage
  ON public.marketing_email_subscribers FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin']));

CREATE POLICY marketing_email_deliveries_read
  ON public.marketing_email_deliveries FOR SELECT
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin']));

CREATE INDEX IF NOT EXISTS idx_marketing_subscribers_org_status
  ON public.marketing_email_subscribers (organization_id, consent_status);

CREATE INDEX IF NOT EXISTS idx_marketing_deliveries_org_created
  ON public.marketing_email_deliveries (organization_id, created_at DESC);

CREATE TRIGGER tr_marketing_email_subscribers_updated
  BEFORE UPDATE ON public.marketing_email_subscribers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
