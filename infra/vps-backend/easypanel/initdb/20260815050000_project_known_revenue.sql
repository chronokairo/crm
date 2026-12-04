ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS known_revenue numeric(12,2) NOT NULL DEFAULT 0 CHECK (known_revenue >= 0),
  ADD COLUMN IF NOT EXISTS revenue_basis text NOT NULL DEFAULT 'Operational'
    CHECK (revenue_basis IN ('Operational', 'HistoricalKnown', 'Contract'));

CREATE UNIQUE INDEX IF NOT EXISTS uq_projects_org_code
  ON public.projects (organization_id, code)
  WHERE code IS NOT NULL;

COMMENT ON COLUMN public.projects.known_revenue IS
  'Receita conhecida atribuída ao projeto; não substitui lançamentos contábeis.';
