-- ==============================================================================
-- CHRONOKAIRO ERP — MIGRATION: EXTEND CUSTOMERS TABLE FOR CRM WIRING
-- ==============================================================================
-- Adds columns required by the CRM Clientes page (Cliente interface).
-- All columns are nullable/defaults so existing rows are unaffected.

-- 1. TIPO PF/PJ
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS tipo text NOT NULL DEFAULT 'PF'
    CHECK (tipo IN ('PF', 'PJ'));

-- 2. NOME FANTASIA (para PJ)
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS nome_fantasia text;

-- 3. DOCUMENTO (CPF/CNPJ unificado)
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS documento text;

-- 4. CIDADE (top-level para filtros rápidos)
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS cidade text;

-- 5. SEGMENTO DE MERCADO
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS segmento text;

-- 6. CONTRATO ATIVO
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS contrato_ativo boolean NOT NULL DEFAULT false;

-- 7. VALOR MENSAL (MRR)
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS valor_mensal numeric(12,2) NOT NULL DEFAULT 0;

-- 8. STATUS JURÍDICO
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS status_juridico text;

-- 9. MOTIVO DE BLOQUEIO
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS motivo_bloqueio text;

-- 10. ENDEREÇO ESTRUTURADO (JSONB)
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS endereco jsonb;

-- 11. RESPONSÁVEL / STAKEHOLDER (JSONB)
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS responsavel jsonb;

-- 12. ORIGEM DO CADASTRO (lead source)
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS origem_cadastro text;

-- 13. OBSERVAÇÕES INTERNAS
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS observacoes text;

-- 14. NPS
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS nps integer;

-- 15. EMPRESAS VINCULADAS (PJ → PF links)
ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS empresa_ids uuid[] DEFAULT '{}';

-- INDEXES para colunas de filtro frequentes
CREATE INDEX IF NOT EXISTS idx_customers_tipo ON public.customers(tipo);
CREATE INDEX IF NOT EXISTS idx_customers_cidade ON public.customers(cidade) WHERE cidade IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_customers_segmento ON public.customers(segmento) WHERE segmento IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_customers_documento ON public.customers(documento) WHERE documento IS NOT NULL;
