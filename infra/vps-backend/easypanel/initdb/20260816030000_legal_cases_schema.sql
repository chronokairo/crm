CREATE TABLE IF NOT EXISTS public.legal_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  case_number text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('PoliceReport', 'Judicial', 'Administrative', 'Contractual')),
  authority text NOT NULL,
  related_party text,
  position text CHECK (position IS NULL OR position IN ('Active', 'Passive', 'Informational')),
  responsible text,
  status text NOT NULL DEFAULT 'Open' CHECK (status IN ('Open', 'Monitoring', 'Closed', 'Archived')),
  claim_amount numeric(12,2),
  next_deadline date,
  summary text,
  source text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, case_number)
);
ALTER TABLE public.legal_cases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Membros autorizados podem consultar casos juridicos"
  ON public.legal_cases FOR SELECT
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator', 'viewer']));
CREATE POLICY "Admins podem gerenciar casos juridicos"
  ON public.legal_cases FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin']))
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin']));
CREATE TRIGGER tr_legal_cases_updated BEFORE UPDATE ON public.legal_cases
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
GRANT SELECT, INSERT, UPDATE, DELETE ON public.legal_cases TO authenticated, service_role;
