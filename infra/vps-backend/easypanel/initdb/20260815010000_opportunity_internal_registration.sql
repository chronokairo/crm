-- Cadastro interno obrigatório e responsáveis multidisciplinares da oportunidade.
ALTER TABLE public.opportunities
  ADD COLUMN IF NOT EXISTS internal_code text,
  ADD COLUMN IF NOT EXISTS lead_source text,
  ADD COLUMN IF NOT EXISTS commercial_owner_id uuid REFERENCES public.employees(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS technical_owner_id uuid REFERENCES public.employees(id) ON DELETE RESTRICT,
  ADD COLUMN IF NOT EXISTS legal_owner_id uuid REFERENCES public.employees(id) ON DELETE RESTRICT;

UPDATE public.opportunities
SET internal_code = 'OPP-' || upper(substr(replace(id::text, '-', ''), 1, 8))
WHERE internal_code IS NULL OR btrim(internal_code) = '';

ALTER TABLE public.opportunities
  ALTER COLUMN internal_code SET DEFAULT ('OPP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  ALTER COLUMN internal_code SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_opportunities_org_internal_code
  ON public.opportunities (organization_id, internal_code);
CREATE INDEX IF NOT EXISTS idx_opportunities_commercial_owner ON public.opportunities(commercial_owner_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_technical_owner ON public.opportunities(technical_owner_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_legal_owner ON public.opportunities(legal_owner_id);

CREATE OR REPLACE FUNCTION public.validate_opportunity_organization_refs()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.crm_pipelines p
    WHERE p.id = NEW.pipeline_id AND p.organization_id = NEW.organization_id
  ) THEN
    RAISE EXCEPTION 'Funil não pertence à organização da oportunidade';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.crm_stages s
    WHERE s.id = NEW.stage_id
      AND s.pipeline_id = NEW.pipeline_id
      AND s.organization_id = NEW.organization_id
  ) THEN
    RAISE EXCEPTION 'Estágio não pertence ao funil e à organização da oportunidade';
  END IF;

  IF NEW.customer_id IS NULL THEN
    RAISE EXCEPTION 'O cliente é obrigatório na oportunidade';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.customers c
    WHERE c.id = NEW.customer_id AND c.organization_id = NEW.organization_id
  ) THEN
    RAISE EXCEPTION 'Cliente não pertence à organização da oportunidade';
  END IF;

  IF NEW.lead_source IS NULL OR btrim(NEW.lead_source) = '' THEN
    RAISE EXCEPTION 'A origem do lead é obrigatória na oportunidade';
  END IF;

  IF NEW.lead_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.leads l
    WHERE l.id = NEW.lead_id AND l.organization_id = NEW.organization_id
  ) THEN
    RAISE EXCEPTION 'Lead não pertence à organização da oportunidade';
  END IF;

  IF NEW.commercial_owner_id IS NULL OR NEW.technical_owner_id IS NULL OR NEW.legal_owner_id IS NULL THEN
    RAISE EXCEPTION 'Os responsáveis comercial, técnico e jurídico são obrigatórios';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM unnest(ARRAY[NEW.commercial_owner_id, NEW.technical_owner_id, NEW.legal_owner_id]) AS responsible(employee_id)
    WHERE NOT EXISTS (
      SELECT 1 FROM public.employees e
      WHERE e.id = responsible.employee_id AND e.organization_id = NEW.organization_id AND e.status = 'Active'
    )
  ) THEN
    RAISE EXCEPTION 'Todos os responsáveis devem ser colaboradores ativos da organização';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS tr_validate_opportunity_organization_refs ON public.opportunities;
CREATE TRIGGER tr_validate_opportunity_organization_refs
  BEFORE INSERT OR UPDATE ON public.opportunities
  FOR EACH ROW EXECUTE FUNCTION public.validate_opportunity_organization_refs();
