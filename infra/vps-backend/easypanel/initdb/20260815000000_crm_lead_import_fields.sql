-- Campos necessários para preservar a base comercial legada durante a migração
-- Firebase -> Supabase. A identidade externa não é usada como autorização.
ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS tax_id text,
  ADD COLUMN IF NOT EXISTS segment text,
  ADD COLUMN IF NOT EXISTS tier text CHECK (tier IN ('A', 'B', 'C')),
  ADD COLUMN IF NOT EXISTS approach text,
  ADD COLUMN IF NOT EXISTS estimated_value numeric(12,2) NOT NULL DEFAULT 0.00 CHECK (estimated_value >= 0),
  ADD COLUMN IF NOT EXISTS location text,
  ADD COLUMN IF NOT EXISTS priority_order integer CHECK (priority_order IS NULL OR priority_order > 0),
  ADD COLUMN IF NOT EXISTS notes text;

CREATE INDEX IF NOT EXISTS idx_leads_org_priority
  ON public.leads(organization_id, priority_order);
