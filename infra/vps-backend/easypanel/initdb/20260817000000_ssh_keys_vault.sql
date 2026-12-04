-- ==============================================================================
-- CHRONOKAIRO ERP — SSH KEYS VAULT (encrypted server-side)
-- ==============================================================================
-- Chaves SSH são criptografadas no banco com pgcrypto symmetric encryption.
-- A master key fica na variável de ambiente SSH_VAULT_MASTER_KEY (server-side only).
-- O conteúdo da chave NUNCA é retornado ao browser após salvamento.

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.ssh_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) >= 1),
  key_type text NOT NULL DEFAULT 'pem' CHECK (key_type IN ('pem', 'ppk', 'ed25519', 'ecdsa', 'other')),
  encrypted_key bytea NOT NULL,
  key_fingerprint text,
  key_comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ssh_keys_org_id ON public.ssh_keys(organization_id);
CREATE INDEX IF NOT EXISTS idx_ssh_keys_user_id ON public.ssh_keys(user_id);
CREATE INDEX IF NOT EXISTS idx_ssh_keys_fingerprint ON public.ssh_keys(key_fingerprint);

-- RLS: cada usuário vê apenas suas próprias chaves dentro da organização
ALTER TABLE public.ssh_keys ENABLE ROW LEVEL SECURITY;

CREATE POLICY ssh_keys_isolation ON public.ssh_keys
  FOR ALL
  USING (
    organization_id IN (SELECT public.get_user_org_ids())
    AND user_id = auth.uid()
  )
  WITH CHECK (
    organization_id IN (SELECT public.get_user_org_ids())
    AND user_id = auth.uid()
  );

-- Função para inserir chave criptografada
CREATE OR REPLACE FUNCTION public.ssh_key_store(
  p_organization_id uuid,
  p_name text,
  p_key_type text,
  p_key_content text,
  p_key_fingerprint text DEFAULT NULL,
  p_key_comment text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_master_key text;
  v_id uuid;
BEGIN
  v_master_key := current_setting('app.settings.ssh_vault_master_key', true);
  IF v_master_key IS NULL OR v_master_key = '' THEN
    RAISE EXCEPTION 'SSH_VAULT_MASTER_KEY is not configured';
  END IF;

  INSERT INTO public.ssh_keys (organization_id, user_id, name, key_type, encrypted_key, key_fingerprint, key_comment)
  VALUES (
    p_organization_id,
    auth.uid(),
    p_name,
    p_key_type,
    pgp_sym_encrypt(p_key_content, v_master_key),
    p_key_fingerprint,
    p_key_comment
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

-- Função para decryptar e retornar o conteúdo da chave (apenas para uso server-side)
CREATE OR REPLACE FUNCTION public.ssh_key_retrieve(
  p_key_id uuid
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_master_key text;
  v_encrypted bytea;
  v_org_check uuid;
BEGIN
  v_master_key := current_setting('app.settings.ssh_vault_master_key', true);
  IF v_master_key IS NULL OR v_master_key = '' THEN
    RAISE EXCEPTION 'SSH_VAULT_MASTER_KEY is not configured';
  END IF;

  -- Verifica ownership via RLS
  SELECT encrypted_key, organization_id INTO v_encrypted, v_org_check
  FROM public.ssh_keys
  WHERE id = p_key_id
    AND user_id = auth.uid()
    AND organization_id IN (SELECT public.get_user_org_ids());

  IF v_encrypted IS NULL THEN
    RAISE EXCEPTION 'Key not found or access denied';
  END IF;

  RETURN pgp_sym_decrypt(v_encrypted, v_master_key);
END;
$$;

-- Trigger para atualizar updated_at
CREATE OR REPLACE FUNCTION public.ssh_keys_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER ssh_keys_set_updated_at
  BEFORE UPDATE ON public.ssh_keys
  FOR EACH ROW
  EXECUTE FUNCTION public.ssh_keys_updated_at();

COMMIT;
