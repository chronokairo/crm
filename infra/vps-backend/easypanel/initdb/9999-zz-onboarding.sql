-- Trigger: ao criar usuário no auth.users, cria organização + membership + pipeline padrão
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  org_id uuid;
  pipe_id uuid;
BEGIN
  INSERT INTO public.organizations (name, slug, status, metadata)
  VALUES (
    coalesce(new.raw_user_meta_data->>'organization', 'Minha Organizacao'),
    'org-' || substr(replace(new.id::text, '-', ''), 1, 12),
    'active',
    '{}'::jsonb
  )
  RETURNING id INTO org_id;

  INSERT INTO public.organization_members (organization_id, user_id, role, status)
  VALUES (org_id, new.id, 'owner', 'active');

  INSERT INTO public.crm_pipelines (organization_id, name, is_default)
  VALUES (org_id, 'Pipeline de Vendas', true)
  RETURNING id INTO pipe_id;

  INSERT INTO public.crm_stages (organization_id, pipeline_id, name, position, default_win_probability) VALUES
    (org_id, pipe_id, 'Lead Novo', 1, 10),
    (org_id, pipe_id, 'Contato Feito', 2, 20),
    (org_id, pipe_id, 'Qualificado', 3, 40),
    (org_id, pipe_id, 'Proposta Enviada', 4, 60),
    (org_id, pipe_id, 'Negociacao', 5, 80),
    (org_id, pipe_id, 'Ganho', 6, 100),
    (org_id, pipe_id, 'Perdido', 7, 0);

  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
