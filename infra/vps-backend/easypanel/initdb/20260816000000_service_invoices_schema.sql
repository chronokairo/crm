CREATE TABLE IF NOT EXISTS public.service_invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  access_key text NOT NULL,
  invoice_number text NOT NULL,
  dps_number text,
  dps_series text,
  competence_date date NOT NULL,
  issued_at timestamptz NOT NULL,
  provider_name text NOT NULL,
  provider_document text NOT NULL,
  provider_municipal_registration text,
  provider_address text,
  customer_name text NOT NULL,
  customer_document text NOT NULL,
  customer_address text,
  national_tax_code text,
  municipal_tax_code text,
  service_description text NOT NULL,
  service_location text,
  amount numeric(12,2) NOT NULL CHECK (amount > 0),
  net_amount numeric(12,2) NOT NULL CHECK (net_amount >= 0),
  iss_withheld boolean NOT NULL DEFAULT false,
  tax_regime text,
  status text NOT NULL DEFAULT 'Issued' CHECK (status IN ('Issued', 'Cancelled', 'Replaced')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, access_key)
);

CREATE INDEX IF NOT EXISTS idx_service_invoices_org_competence
  ON public.service_invoices(organization_id, competence_date DESC);

ALTER TABLE public.service_invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros podem consultar notas de servico"
  ON public.service_invoices FOR SELECT
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator', 'billing', 'viewer']));

CREATE POLICY "Billing pode gerenciar notas de servico"
  ON public.service_invoices FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'billing']))
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'billing']));

CREATE TRIGGER tr_service_invoices_updated
  BEFORE UPDATE ON public.service_invoices
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_invoices TO authenticated, service_role;
