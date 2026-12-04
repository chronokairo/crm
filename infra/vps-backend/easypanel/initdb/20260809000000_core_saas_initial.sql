BEGIN;

CREATE TABLE IF NOT EXISTS tenants (
  id varchar(64) PRIMARY KEY CHECK (btrim(id) <> ''),
  name varchar(120) NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 120),
  slug varchar(63) NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  status varchar(20) NOT NULL CHECK (status IN ('provisioning', 'active', 'suspended', 'closed')),
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz,
  CHECK (deleted_at IS NULL OR deleted_at >= created_at)
);

CREATE TABLE IF NOT EXISTS memberships (
  id varchar(64) PRIMARY KEY CHECK (btrim(id) <> ''),
  tenant_id varchar(64) NOT NULL REFERENCES tenants(id),
  user_id varchar(128) NOT NULL CHECK (btrim(user_id) <> ''),
  role varchar(20) NOT NULL CHECK (role IN ('owner', 'admin', 'operator', 'viewer', 'billing')),
  status varchar(20) NOT NULL CHECK (status IN ('invited', 'active', 'suspended')),
  invited_at timestamptz,
  accepted_at timestamptz,
  joined_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz,
  CHECK (accepted_at IS NULL OR accepted_at >= joined_at),
  CHECK (deleted_at IS NULL OR deleted_at >= joined_at)
);
CREATE UNIQUE INDEX IF NOT EXISTS memberships_tenant_user_active_uq
  ON memberships (tenant_id, user_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS memberships_tenant_status_idx ON memberships (tenant_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS audit_events (
  id varchar(64) PRIMARY KEY CHECK (btrim(id) <> ''),
  tenant_id varchar(64) NOT NULL REFERENCES tenants(id),
  actor_user_id varchar(128),
  action varchar(100) NOT NULL CHECK (btrim(action) <> ''),
  subject_type varchar(100) NOT NULL CHECK (btrim(subject_type) <> ''),
  subject_id varchar(128) NOT NULL CHECK (btrim(subject_id) <> ''),
  occurred_at timestamptz NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb
);
CREATE INDEX IF NOT EXISTS audit_events_tenant_occurred_idx ON audit_events (tenant_id, occurred_at DESC);

CREATE TABLE IF NOT EXISTS plans (
  id varchar(64) PRIMARY KEY CHECK (btrim(id) <> ''),
  name varchar(120) NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  module_ids jsonb NOT NULL CHECK (jsonb_typeof(module_ids) = 'array'),
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz
);

CREATE TABLE IF NOT EXISTS prices (
  id varchar(64) PRIMARY KEY CHECK (btrim(id) <> ''),
  plan_id varchar(64) NOT NULL REFERENCES plans(id),
  currency char(3) NOT NULL CHECK (currency = upper(currency)),
  amount_cents bigint NOT NULL CHECK (amount_cents >= 0),
  billing_interval varchar(10) NOT NULL CHECK (billing_interval IN ('month', 'year')),
  status varchar(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz,
  UNIQUE (plan_id, currency, billing_interval, amount_cents)
);
CREATE INDEX IF NOT EXISTS prices_plan_idx ON prices (plan_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS subscriptions (
  id varchar(64) PRIMARY KEY CHECK (btrim(id) <> ''),
  tenant_id varchar(64) NOT NULL REFERENCES tenants(id),
  plan_id varchar(64) NOT NULL REFERENCES plans(id),
  price_id varchar(64) REFERENCES prices(id),
  billing_provider varchar(40) NOT NULL CHECK (btrim(billing_provider) <> ''),
  external_customer_id varchar(255),
  external_subscription_id varchar(255) NOT NULL,
  status varchar(20) NOT NULL CHECK (status IN ('trialing', 'incomplete', 'active', 'past_due', 'canceled', 'suspended')),
  current_period_ends_at timestamptz,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz,
  UNIQUE (billing_provider, external_subscription_id)
);
CREATE INDEX IF NOT EXISTS subscriptions_tenant_status_idx ON subscriptions (tenant_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS tenant_modules (
  tenant_id varchar(64) NOT NULL REFERENCES tenants(id),
  module_id varchar(40) NOT NULL CHECK (module_id IN ('crm', 'finance', 'hr', 'inventory', 'agro')),
  status varchar(20) NOT NULL CHECK (status IN ('trial', 'active', 'suspended')),
  enabled_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  deleted_at timestamptz,
  PRIMARY KEY (tenant_id, module_id)
);
CREATE INDEX IF NOT EXISTS tenant_modules_tenant_status_idx ON tenant_modules (tenant_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS webhook_events (
  id varchar(64) PRIMARY KEY CHECK (btrim(id) <> ''),
  tenant_id varchar(64) NOT NULL REFERENCES tenants(id),
  provider varchar(40) NOT NULL CHECK (btrim(provider) <> ''),
  external_event_id varchar(255) NOT NULL CHECK (btrim(external_event_id) <> ''),
  event_type varchar(100) NOT NULL CHECK (btrim(event_type) <> ''),
  status varchar(20) NOT NULL CHECK (status IN ('processing', 'processed', 'failed')),
  occurred_at timestamptz NOT NULL,
  processed_at timestamptz,
  payload jsonb,
  error_message text,
  created_at timestamptz NOT NULL,
  updated_at timestamptz NOT NULL,
  UNIQUE (provider, external_event_id)
);
CREATE INDEX IF NOT EXISTS webhook_events_tenant_occurred_idx ON webhook_events (tenant_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS webhook_events_processing_idx ON webhook_events (status, created_at)
  WHERE status IN ('processing', 'failed');

COMMIT;
