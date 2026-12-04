-- ==============================================================================
-- CHRONOKAIRO ERP — MIGRATION DO DOMÍNIO BI & REPORTING (READ-ONLY VIEWS COM RLS)
-- ==============================================================================

-- 1. VIEW DE RESUMO FINANCEIRO (READ-ONLY)
CREATE OR REPLACE VIEW public.vw_bi_financial_summary
WITH (security_invoker = true) AS
SELECT 
  fa.organization_id,
  COALESCE(SUM(fa.current_balance), 0) AS total_balance,
  COALESCE((
    SELECT SUM(ar.amount - ar.received_amount)
    FROM public.accounts_receivable ar
    WHERE ar.organization_id = fa.organization_id
      AND ar.status IN ('Pendente', 'Atrasado', 'Parcial')
  ), 0) AS outstanding_receivables,
  COALESCE((
    SELECT SUM(ap.amount - ap.paid_amount)
    FROM public.accounts_payable ap
    WHERE ap.organization_id = fa.organization_id
      AND ap.status IN ('Pendente', 'Atrasado', 'Parcial')
  ), 0) AS outstanding_payables
FROM public.financial_accounts fa
WHERE fa.status = 'Active'
GROUP BY fa.organization_id;

-- 2. VIEW DE FUNIL E PIPELINE DE CRM (READ-ONLY)
CREATE OR REPLACE VIEW public.vw_bi_crm_pipeline
WITH (security_invoker = true) AS
SELECT 
  o.organization_id,
  COUNT(o.id) AS total_opportunities,
  COALESCE(SUM(CASE WHEN o.status = 'Open' THEN o.value ELSE 0 END), 0) AS total_open_pipeline_value,
  COALESCE(SUM(CASE WHEN o.status = 'Open' THEN (o.value * (o.win_probability::numeric / 100.0)) ELSE 0 END), 0) AS weighted_pipeline_value,
  COALESCE(SUM(CASE WHEN o.status = 'Won' THEN o.value ELSE 0 END), 0) AS total_won_value,
  COUNT(CASE WHEN o.status = 'Won' THEN 1 END) AS won_count,
  COUNT(CASE WHEN o.status = 'Lost' THEN 1 END) AS lost_count
FROM public.opportunities o
GROUP BY o.organization_id;

-- 3. VIEW DE RECEITA RECORRENTE E CONTRATOS (MRR / ARR READ-ONLY)
CREATE OR REPLACE VIEW public.vw_bi_contract_revenue
WITH (security_invoker = true) AS
SELECT 
  c.organization_id,
  COUNT(c.id) AS active_contracts_count,
  COALESCE(SUM(c.total_value), 0) AS total_contract_value,
  COALESCE(SUM(c.total_value), 0) AS mrr,
  (COALESCE(SUM(c.total_value), 0) * 12) AS arr
FROM public.contracts c
WHERE c.status = 'Active'
GROUP BY c.organization_id;

-- 4. VIEW DE UTILIZAÇÃO E PRODUTIVIDADE DE PROJETOS & TIMESHEET (READ-ONLY)
CREATE OR REPLACE VIEW public.vw_bi_project_utilization
WITH (security_invoker = true) AS
SELECT 
  te.organization_id,
  COUNT(DISTINCT te.project_id) AS active_projects_count,
  COALESCE(SUM(te.duration_minutes), 0) AS total_duration_minutes,
  COALESCE(SUM(CASE WHEN te.billable THEN te.duration_minutes ELSE 0 END), 0) AS billable_duration_minutes,
  ROUND(
    (COALESCE(SUM(CASE WHEN te.billable THEN te.duration_minutes ELSE 0 END), 0)::numeric / 
    NULLIF(SUM(te.duration_minutes), 0)::numeric) * 100.0, 
    2
  ) AS billable_utilization_rate
FROM public.time_entries te
WHERE te.status = 'Approved'
GROUP BY te.organization_id;
