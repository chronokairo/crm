CREATE TABLE IF NOT EXISTS compliance_polichronokairo (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  version TEXT NOT NULL,
  status TEXT NOT NULL,
  last_revision DATE,
  next_revision DATE,
  responsible TEXT,
  legal_basis TEXT,
  description TEXT,
  clauses JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS data_inventory (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  process_name TEXT NOT NULL,
  category TEXT NOT NULL,
  data_types JSONB DEFAULT '[]'::jsonb,
  purpose TEXT,
  legal_basis TEXT,
  retention_period TEXT,
  security_measures TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS dsr_requests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  protocol TEXT NOT NULL,
  applicant TEXT NOT NULL,
  request_type TEXT NOT NULL,
  date_requested DATE,
  deadline DATE,
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE compliance_polichronokairo ENABLE ROW LEVEL SECURITY;
ALTER TABLE data_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE dsr_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY compliance_polichronokairo_select ON compliance_polichronokairo FOR SELECT USING (true);
CREATE POLICY compliance_polichronokairo_insert ON compliance_polichronokairo FOR INSERT WITH CHECK (true);
CREATE POLICY compliance_polichronokairo_update ON compliance_polichronokairo FOR UPDATE USING (true);
CREATE POLICY compliance_polichronokairo_delete ON compliance_polichronokairo FOR DELETE USING (true);

CREATE POLICY data_inventory_select ON data_inventory FOR SELECT USING (true);
CREATE POLICY data_inventory_insert ON data_inventory FOR INSERT WITH CHECK (true);
CREATE POLICY data_inventory_update ON data_inventory FOR UPDATE USING (true);
CREATE POLICY data_inventory_delete ON data_inventory FOR DELETE USING (true);

CREATE POLICY dsr_requests_select ON dsr_requests FOR SELECT USING (true);
CREATE POLICY dsr_requests_insert ON dsr_requests FOR INSERT WITH CHECK (true);
CREATE POLICY dsr_requests_update ON dsr_requests FOR UPDATE USING (true);
CREATE POLICY dsr_requests_delete ON dsr_requests FOR DELETE USING (true);

CREATE INDEX idx_compliance_polichronokairo_org ON compliance_polichronokairo(organization_id);
CREATE INDEX idx_data_inventory_org ON data_inventory(organization_id);
CREATE INDEX idx_dsr_requests_org ON dsr_requests(organization_id);
