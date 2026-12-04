-- Automation Rules & Execution Logs
-- Persists ERP business automation rules and their execution history

CREATE TABLE IF NOT EXISTS automation_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL CHECK (category IN ('financeiro', 'crm', 'contratos', 'fiscal', 'projetos')),
  trigger_type TEXT NOT NULL CHECK (trigger_type IN ('event_driven', 'cron_scheduled', 'document_ocr', 'webhook_api', 'anomaly_telemetry')),
  trigger_details TEXT,
  execution_mode TEXT NOT NULL CHECK (execution_mode IN ('deterministic', 'agentic_ai', 'human_in_the_loop')),
  assigned_agent TEXT,
  status TEXT NOT NULL DEFAULT 'paused' CHECK (status IN ('active', 'paused', 'running')),
  config JSONB DEFAULT '{}',
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS automation_execution_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  automation_id UUID NOT NULL REFERENCES automation_rules(id) ON DELETE CASCADE,
  trigger_type TEXT NOT NULL,
  execution_mode TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('success', 'failed', 'waiting_approval', 'running')),
  duration_ms INTEGER,
  details TEXT,
  payload_summary TEXT,
  assigned_agent TEXT,
  error_message TEXT,
  executed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS: organization-scoped access
ALTER TABLE automation_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_execution_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "org_member_read_automation_rules" ON automation_rules
  FOR SELECT USING (organization_id = (SELECT current_setting('app.current_organization_id', true))::uuid);

CREATE POLICY "org_member_insert_automation_rules" ON automation_rules
  FOR INSERT WITH CHECK (organization_id = (SELECT current_setting('app.current_organization_id', true))::uuid);

CREATE POLICY "org_member_update_automation_rules" ON automation_rules
  FOR UPDATE USING (organization_id = (SELECT current_setting('app.current_organization_id', true))::uuid);

CREATE POLICY "org_member_delete_automation_rules" ON automation_rules
  FOR DELETE USING (organization_id = (SELECT current_setting('app.current_organization_id', true))::uuid);

CREATE POLICY "org_member_read_automation_logs" ON automation_execution_logs
  FOR SELECT USING (organization_id = (SELECT current_setting('app.current_organization_id', true))::uuid);

CREATE POLICY "org_member_insert_automation_logs" ON automation_execution_logs
  FOR INSERT WITH CHECK (organization_id = (SELECT current_setting('app.current_organization_id', true))::uuid);

-- Indexes
CREATE INDEX idx_automation_rules_org ON automation_rules(organization_id);
CREATE INDEX idx_automation_rules_status ON automation_rules(status);
CREATE INDEX idx_automation_logs_org ON automation_execution_logs(organization_id);
CREATE INDEX idx_automation_logs_automation ON automation_execution_logs(automation_id);
CREATE INDEX idx_automation_logs_executed ON automation_execution_logs(executed_at DESC);
