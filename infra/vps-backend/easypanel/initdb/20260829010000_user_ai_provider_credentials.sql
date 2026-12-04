BEGIN;

CREATE TABLE IF NOT EXISTS public.user_ai_provider_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('nvidia_nim')),
  encrypted_secret text NOT NULL CHECK (char_length(encrypted_secret) > 32),
  base_url text NOT NULL DEFAULT 'https://integrate.api.nvidia.com/v1',
  model text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, provider)
);

ALTER TABLE public.user_ai_provider_credentials ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.user_ai_provider_credentials FROM anon, authenticated;
GRANT ALL ON public.user_ai_provider_credentials TO service_role;

CREATE OR REPLACE FUNCTION public.set_user_ai_provider_credentials_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS user_ai_provider_credentials_updated_at
  ON public.user_ai_provider_credentials;
CREATE TRIGGER user_ai_provider_credentials_updated_at
  BEFORE UPDATE ON public.user_ai_provider_credentials
  FOR EACH ROW
  EXECUTE FUNCTION public.set_user_ai_provider_credentials_updated_at();

COMMIT;
