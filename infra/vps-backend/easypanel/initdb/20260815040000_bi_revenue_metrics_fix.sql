-- Corrige Receita Total e impede que valor anual de contrato seja contado como MRR.
CREATE OR REPLACE VIEW public.vw_bi_financial_summary
WITH (security_invoker = true) AS
SELECT
  o.id AS organization_id,
  COALESCE((
    SELECT SUM(fa.current_balance)
    FROM public.financial_accounts fa
    WHERE fa.organization_id = o.id AND fa.status = 'Active'
  ), 0) AS total_balance,
  COALESCE((
    SELECT SUM(ar.amount - ar.received_amount)
    FROM public.accounts_receivable ar
    WHERE ar.organization_id = o.id
      AND ar.status IN ('Pendente', 'Atrasado', 'Parcial')
  ), 0) AS outstanding_receivables,
  COALESCE((
    SELECT SUM(ap.amount - ap.paid_amount)
    FROM public.accounts_payable ap
    WHERE ap.organization_id = o.id
      AND ap.status IN ('Pendente', 'Atrasado', 'Parcial')
  ), 0) AS outstanding_payables,
  COALESCE((
    SELECT SUM(ar.received_amount)
    FROM public.accounts_receivable ar
    WHERE ar.organization_id = o.id
      AND ar.status IN ('Pago', 'Parcial')
  ), 0) AS received_revenue,
  COALESCE(
    NULLIF(o.metadata #>> '{commercial_strategy,commercial_revenue_history,known_non_recurring_revenue_including_audiomed,amount}', '')::numeric,
    0
  ) AS known_total_revenue
FROM public.organizations o;

CREATE OR REPLACE VIEW public.vw_bi_contract_revenue
WITH (security_invoker = true) AS
SELECT
  c.organization_id,
  COUNT(c.id) AS active_contracts_count,
  COALESCE(SUM(c.total_value), 0) AS total_contract_value,
  COALESCE(SUM(recurring.monthly_amount), 0) AS mrr,
  COALESCE(SUM(recurring.monthly_amount), 0) * 12 AS arr
FROM public.contracts c
LEFT JOIN LATERAL (
  SELECT MAX(
    CASE bs.recurrence
      WHEN 'Monthly' THEN bs.amount
      WHEN 'Quarterly' THEN bs.amount / 3
      WHEN 'SemiAnnual' THEN bs.amount / 6
      WHEN 'Annual' THEN bs.amount / 12
      ELSE 0
    END
  ) AS monthly_amount
  FROM public.billing_schedules bs
  WHERE bs.contract_id = c.id AND bs.status <> 'Cancelled'
) recurring ON true
WHERE c.status = 'Active'
GROUP BY c.organization_id;
