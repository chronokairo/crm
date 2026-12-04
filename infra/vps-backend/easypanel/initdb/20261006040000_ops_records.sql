-- Registros operacionais da empresa agêntica, para consulta pelo ERP e pelos sócios.
-- Origem: automações do Copilot App, relatórios/pendências dos agentes e documentos do dia.
-- Escrita só pela sincronização (service role); leitura por owner/admin da organização.

create table if not exists public.ops_agent_reports (
  id            text        primary key,               -- id do reporting.db
  organization_id uuid      not null references public.organizations(id) on delete cascade,
  day           date        not null,
  created_at    timestamptz not null,
  agent         text        not null,
  job           text        not null,
  kind          text        not null check (kind in ('daily', 'blocker')),
  message       text        not null,
  resolved      boolean     not null default false,
  resolution    text,
  resolved_at   timestamptz,
  synced_at     timestamptz not null default now()
);
create index if not exists ops_agent_reports_day_idx on public.ops_agent_reports (organization_id, day desc);
create index if not exists ops_agent_reports_open_idx on public.ops_agent_reports (organization_id) where kind = 'blocker' and not resolved;

create table if not exists public.ops_automation_runs (
  id            text        primary key,               -- id do workflow_run no Copilot App
  organization_id uuid      not null references public.organizations(id) on delete cascade,
  automation    text        not null,
  agent         text,
  status        text        not null,
  trigger       text,
  started_at    timestamptz,
  completed_at  timestamptz,
  duration_seconds integer,
  error_message text,
  synced_at     timestamptz not null default now()
);
create index if not exists ops_automation_runs_started_idx on public.ops_automation_runs (organization_id, started_at desc);

create table if not exists public.ops_documents (
  id            text        primary key,               -- caminho relativo estável
  organization_id uuid      not null references public.organizations(id) on delete cascade,
  title         text        not null,
  category      text        not null check (category in ('registro', 'relatorio', 'pendencias', 'comercial', 'outro')),
  content       text        not null,
  content_sha256 text       not null,
  document_date date,
  synced_at     timestamptz not null default now()
);

create or replace function public.ops_can_read(org uuid)
returns boolean language sql stable security definer set search_path = pg_catalog, public as $$
  select exists (select 1 from public.organization_members m
                 where m.organization_id = org and m.user_id = auth.uid()
                   and m.status = 'active' and m.role in ('owner', 'admin'));
$$;
revoke all on function public.ops_can_read(uuid) from public, anon;
grant execute on function public.ops_can_read(uuid) to authenticated;

alter table public.ops_agent_reports enable row level security;
alter table public.ops_automation_runs enable row level security;
alter table public.ops_documents enable row level security;

drop policy if exists ops_agent_reports_read on public.ops_agent_reports;
create policy ops_agent_reports_read on public.ops_agent_reports for select to authenticated using (public.ops_can_read(organization_id));
drop policy if exists ops_automation_runs_read on public.ops_automation_runs;
create policy ops_automation_runs_read on public.ops_automation_runs for select to authenticated using (public.ops_can_read(organization_id));
drop policy if exists ops_documents_read on public.ops_documents;
create policy ops_documents_read on public.ops_documents for select to authenticated using (public.ops_can_read(organization_id));
