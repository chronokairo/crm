-- ==============================================================================
-- PLATFORM - PERMISSIONS MATRIX & SERVICE VAULT
-- ==============================================================================
-- Persistência da tela "Permissões & Acessos" (src/auth/settings).
-- Antes these collections viviam em Firestore e eram lidas por um componente
-- React (onSnapshot). Agora o componente só conhece a porta
-- `settings/ports/access-control.port.ts` e o Postgres é a fonte de verdade,
-- alinhado com ADR-015 (Platform é o dono de Usuário/RBAC).
--
-- O segredo do cofre NUNCA é gravado em claro: `secret_encrypted` recebe o
-- payload já criptografado pelo módulo `security` (AES-256-GCM), e a política
-- de RLS restringe a leitura a membros da organização.

BEGIN;

CREATE TABLE IF NOT EXISTS public.organization_permissions (
  id text PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  nome text NOT NULL CHECK (char_length(btrim(nome)) >= 1),
  nivel text NOT NULL DEFAULT 'Operador',
  descricao text NOT NULL DEFAULT '',
  usuarios text[] NOT NULL DEFAULT '{}',
  total_usuarios integer NOT NULL DEFAULT 0 CHECK (total_usuarios >= 0),
  permissoes jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'Ativo',
  updated_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_org_permissions_org_id
  ON public.organization_permissions(organization_id);

CREATE TABLE IF NOT EXISTS public.organization_vault (
  id text PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  servico text NOT NULL CHECK (char_length(btrim(servico)) >= 1),
  categoria text NOT NULL DEFAULT 'Geral',
  permissao text NOT NULL DEFAULT 'read',
  rotacao text NOT NULL DEFAULT 'Hoje',
  status_mfa text NOT NULL DEFAULT 'Habilitado & Criptografado',
  tipo_auth text NOT NULL DEFAULT 'api_key',
  -- Payload criptografado pelo módulo security (AES-256-GCM). Nunca texto puro.
  secret_encrypted text,
  encryption_algorithm text,
  updated_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_org_vault_org_id ON public.organization_vault(organization_id);

-- ==============================================================================
-- RLS: isolamento por tenant
-- ==============================================================================

ALTER TABLE public.organization_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organization_vault ENABLE ROW LEVEL SECURITY;

CREATE POLICY organization_permissions_isolation ON public.organization_permissions
  FOR ALL
  USING (organization_id IN (SELECT public.get_user_org_ids()))
  WITH CHECK (organization_id IN (SELECT public.get_user_org_ids()));

CREATE POLICY organization_vault_isolation ON public.organization_vault
  FOR ALL
  USING (organization_id IN (SELECT public.get_user_org_ids()))
  WITH CHECK (organization_id IN (SELECT public.get_user_org_ids()));

COMMIT;