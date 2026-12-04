ALTER TABLE public.service_invoices
  ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'Unknown'
    CHECK (payment_status IN ('Unknown', 'Pending', 'Paid', 'Partial')),
  ADD COLUMN IF NOT EXISTS paid_at timestamptz,
  ADD COLUMN IF NOT EXISTS paid_amount numeric(12,2)
    CHECK (paid_amount IS NULL OR paid_amount >= 0),
  ADD COLUMN IF NOT EXISTS payment_notes text;

COMMENT ON COLUMN public.service_invoices.paid_at IS
  'Data efetiva do pagamento; permanece nula quando o pagamento foi confirmado sem data comprovada.';
