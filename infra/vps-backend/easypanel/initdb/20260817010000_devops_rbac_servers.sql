-- ==============================================================================
-- CHRONOKAIRO ERP — DEVOPS RBAC: servers + server_permissions
-- ==============================================================================
-- Roles: admin (full control), operator (SSH/exec), viewer (read-only)
-- RLS garante que cada usuário só vê servidores que tem permissão.

BEGIN;

-- Tipos de papel por servidor
DO $$ BEGIN
  CREATE TYPE devops_server_role AS ENUM ('admin', 'operator', 'viewer');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- ==============================================================================
-- 1. DEVOPS_SERVERS — Configuração dos servidores gerenciados
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.devops_servers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) >= 1),
  host text NOT NULL CHECK (char_length(btrim(host)) >= 1),
  port integer NOT NULL DEFAULT 22 CHECK (port > 0 AND port < 65536),
  user_name text NOT NULL DEFAULT 'root',
  os text NOT NULL DEFAULT 'linux',
  role_tag text NOT NULL DEFAULT 'server',
  region text NOT NULL DEFAULT 'default',
  public_ip inet,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'maintenance')),
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, host, port)
);

CREATE INDEX IF NOT EXISTS idx_devops_servers_org ON public.devops_servers(organization_id);

-- ==============================================================================
-- 2. DEVOPS_SERVER_PERMISSIONS — Quem acessa o quê
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.devops_server_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  server_id uuid NOT NULL REFERENCES public.devops_servers(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role devops_server_role NOT NULL DEFAULT 'viewer',
  granted_by uuid REFERENCES auth.users(id),
  granted_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (server_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_devops_perms_user ON public.devops_server_permissions(user_id);
CREATE INDEX IF NOT EXISTS idx_devops_perms_server ON public.devops_server_permissions(server_id);

-- ==============================================================================
-- 3. RLS POLICHRONOKAIRO
-- ==============================================================================
ALTER TABLE public.devops_servers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.devops_server_permissions ENABLE ROW LEVEL SECURITY;

-- Servidores: o usuário vê um servidor se tiver qualquer permissão nele OU se for admin da org
CREATE POLICY devops_servers_read ON public.devops_servers
  FOR SELECT
  USING (
    organization_id IN (SELECT public.get_user_org_ids())
    AND (
      EXISTS (
        SELECT 1 FROM public.devops_server_permissions
        WHERE server_id = id AND user_id = auth.uid()
      )
      OR public.is_org_admin(organization_id)
    )
  );

-- Servidores: apenas admins da org podem criar/editar/deletar
CREATE POLICY devops_servers_write ON public.devops_servers
  FOR ALL
  USING (public.is_org_admin(organization_id))
  WITH CHECK (public.is_org_admin(organization_id));

-- Permissões: o usuário vê permissões dos servidores que ele pode acessar
CREATE POLICY devops_perms_read ON public.devops_server_permissions
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.devops_servers s
      WHERE s.id = server_id
        AND s.organization_id IN (SELECT public.get_user_org_ids())
        AND (
          EXISTS (SELECT 1 FROM public.devops_server_permissions p WHERE p.server_id = s.id AND p.user_id = auth.uid())
          OR public.is_org_admin(s.organization_id)
        )
    )
  );

-- Permissões: apenas admins da org podem gerenciar
CREATE POLICY devops_perms_write ON public.devops_server_permissions
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.devops_servers s
      WHERE s.id = server_id AND public.is_org_admin(s.organization_id)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.devops_servers s
      WHERE s.id = server_id AND public.is_org_admin(s.organization_id)
    )
  );

-- ==============================================================================
-- 4. FUNÇÕES AUXILIARES
-- ==============================================================================

-- Verifica se o usuário tem uma role mínima em um servidor
CREATE OR REPLACE FUNCTION public.devops_check_server_permission(
  p_server_id uuid,
  p_min_role devops_server_role DEFAULT 'viewer'
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.devops_server_permissions sp
    JOIN public.devops_servers s ON s.id = sp.server_id
    WHERE sp.server_id = p_server_id
      AND sp.user_id = auth.uid()
      AND s.organization_id IN (SELECT public.get_user_org_ids())
      AND (
        (p_min_role = 'viewer')
        OR (p_min_role = 'operator' AND sp.role IN ('operator', 'admin'))
        OR (p_min_role = 'admin' AND sp.role = 'admin')
      )
  ) OR public.is_org_admin(
    (SELECT organization_id FROM public.devops_servers WHERE id = p_server_id)
  );
$$;

-- Retorna servidores acessíveis ao usuário com sua role
CREATE OR REPLACE FUNCTION public.devops_accessible_servers()
RETURNS TABLE (
  id uuid,
  name text,
  host text,
  port integer,
  user_name text,
  os text,
  role_tag text,
  region text,
  public_ip inet,
  status text,
  user_role devops_server_role
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    s.id, s.name, s.host, s.port, s.user_name, s.os, s.role_tag,
    s.region, s.public_ip, s.status,
    COALESCE(sp.role, 'admin'::devops_server_role) AS user_role
  FROM public.devops_servers s
  LEFT JOIN public.devops_server_permissions sp
    ON sp.server_id = s.id AND sp.user_id = auth.uid()
  WHERE s.organization_id IN (SELECT public.get_user_org_ids())
    AND (
      sp.id IS NOT NULL
      OR public.is_org_admin(s.organization_id)
    )
  ORDER BY s.name;
$$;

-- Trigger para updated_at
CREATE OR REPLACE FUNCTION public.devops_servers_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER devops_servers_set_updated_at
  BEFORE UPDATE ON public.devops_servers
  FOR EACH ROW
  EXECUTE FUNCTION public.devops_servers_updated_at();

CREATE TRIGGER devops_server_permissions_set_updated_at
  BEFORE UPDATE ON public.devops_server_permissions
  FOR EACH ROW
  EXECUTE FUNCTION public.devops_servers_updated_at();

COMMIT;
