ALTER TABLE public.accounts_receivable
  ADD COLUMN IF NOT EXISTS withheld_amount numeric(12,2) NOT NULL DEFAULT 0
    CHECK (withheld_amount >= 0 AND withheld_amount <= amount);

CREATE TABLE IF NOT EXISTS public.service_invoice_receivable_allocations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  service_invoice_id uuid NOT NULL REFERENCES public.service_invoices(id) ON DELETE CASCADE,
  account_receivable_id uuid NOT NULL REFERENCES public.accounts_receivable(id) ON DELETE CASCADE,
  allocated_amount numeric(12,2) NOT NULL CHECK (allocated_amount > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (service_invoice_id, account_receivable_id)
);

ALTER TABLE public.service_invoice_receivable_allocations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Membros podem consultar conciliacao fiscal financeira"
  ON public.service_invoice_receivable_allocations FOR SELECT
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'operator', 'billing', 'viewer']));
CREATE POLICY "Billing pode gerenciar conciliacao fiscal financeira"
  ON public.service_invoice_receivable_allocations FOR ALL
  USING (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'billing']))
  WITH CHECK (public.has_org_role(organization_id, ARRAY['owner', 'admin', 'billing']));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_invoice_receivable_allocations TO authenticated, service_role;
