ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.organizations.metadata IS
  'Contexto organizacional versionado consumido por BI, automações e IA autorizada.';
