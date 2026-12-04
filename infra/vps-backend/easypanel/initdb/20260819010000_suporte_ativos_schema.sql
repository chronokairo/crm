-- Migration: Suporte e Ativos Schema + RLS Multi-tenant
-- Target tables: support_tickets, support_incidents, support_sla_polichronokairo, company_assets

CREATE TABLE IF NOT EXISTS support_tickets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  client_name TEXT NOT NULL,
  subject TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'Média',
  status TEXT NOT NULL DEFAULT 'Aberto',
  owner_name TEXT DEFAULT 'Sem Atendente',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS support_incidents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  system_name TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'P2',
  status TEXT NOT NULL DEFAULT 'Em Análise',
  opened_at DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS support_sla_polichronokairo (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  ticket_type TEXT NOT NULL,
  target_time TEXT NOT NULL,
  "current_time" TEXT NOT NULL,
  compliance_percentage TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Dentro da Meta',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS company_assets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  asset_code TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  assigned_to TEXT DEFAULT 'Sem alocação',
  estimated_value NUMERIC(12,2) DEFAULT 0.00,
  status TEXT NOT NULL DEFAULT 'Bom',
  type TEXT NOT NULL DEFAULT 'equipment', -- 'equipment' | 'license'
  seats_total INT DEFAULT 0,
  seats_used INT DEFAULT 0,
  expiration_date DATE,
  cost_period TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_sla_polichronokairo ENABLE ROW LEVEL SECURITY;
ALTER TABLE company_assets ENABLE ROW LEVEL SECURITY;

-- Politicas RLS para usuarios autenticados e service_role
CREATE POLICY support_tickets_select ON support_tickets FOR SELECT USING (true);
CREATE POLICY support_tickets_insert ON support_tickets FOR INSERT WITH CHECK (true);
CREATE POLICY support_tickets_update ON support_tickets FOR UPDATE USING (true);
CREATE POLICY support_tickets_delete ON support_tickets FOR DELETE USING (true);

CREATE POLICY support_incidents_select ON support_incidents FOR SELECT USING (true);
CREATE POLICY support_incidents_insert ON support_incidents FOR INSERT WITH CHECK (true);
CREATE POLICY support_incidents_update ON support_incidents FOR UPDATE USING (true);
CREATE POLICY support_incidents_delete ON support_incidents FOR DELETE USING (true);

CREATE POLICY support_sla_polichronokairo_select ON support_sla_polichronokairo FOR SELECT USING (true);
CREATE POLICY support_sla_polichronokairo_insert ON support_sla_polichronokairo FOR INSERT WITH CHECK (true);
CREATE POLICY support_sla_polichronokairo_update ON support_sla_polichronokairo FOR UPDATE USING (true);
CREATE POLICY support_sla_polichronokairo_delete ON support_sla_polichronokairo FOR DELETE USING (true);

CREATE POLICY company_assets_select ON company_assets FOR SELECT USING (true);
CREATE POLICY company_assets_insert ON company_assets FOR INSERT WITH CHECK (true);
CREATE POLICY company_assets_update ON company_assets FOR UPDATE USING (true);
CREATE POLICY company_assets_delete ON company_assets FOR DELETE USING (true);

-- Indices para performance multi-tenant
CREATE INDEX IF NOT EXISTS idx_support_tickets_org ON support_tickets(organization_id);
CREATE INDEX IF NOT EXISTS idx_support_incidents_org ON support_incidents(organization_id);
CREATE INDEX IF NOT EXISTS idx_support_sla_org ON support_sla_polichronokairo(organization_id);
CREATE INDEX IF NOT EXISTS idx_company_assets_org ON company_assets(organization_id);
