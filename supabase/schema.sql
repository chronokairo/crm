-- Schema do Chronokairo CRM
-- Módulos: prospecção (leads), reuniões de venda (meetings), fechamento de contratos (contracts)

-- Habilitar UUID
create extension if not exists "uuid-ossp";

-- Tabela: leads (Prospecção)
create table public.leads (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  email text not null,
  phone text,
  company text,
  source text check (source in ('indication', 'outbound', 'inbound', 'event')) not null,
  stage text check (stage in ('new', 'contacted', 'qualified', 'proposal', 'lost', 'won')) default 'new',
  score integer default 0 check (score >= 0 and score <= 100),
  estimated_value numeric default 0 check (estimated_value >= 0),
  owner text,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Índices para leads
create index idx_leads_stage on public.leads(stage);
create index idx_leads_source on public.leads(source);
create index idx_leads_owner on public.leads(owner);
create index idx_leads_score on public.leads(score desc);

-- Tabela: meetings (Reuniões de venda)
create table public.meetings (
  id uuid primary key default uuid_generate_v4(),
  lead_id uuid references public.leads(id) on delete cascade,
  title text not null,
  scheduled_at timestamptz not null,
  duration_minutes integer default 60 check (duration_minutes >= 15 and duration_minutes <= 480),
  attendees text[] default '{}',
  agenda text,
  outcome text check (outcome in ('scheduled', 'held', 'rescheduled', 'cancelled', 'no-show')) default 'scheduled',
  notes text,
  next_follow_up_at timestamptz,
  owner text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Índices para meetings
create index idx_meetings_lead_id on public.meetings(lead_id);
create index idx_meetings_outcome on public.meetings(outcome);
create index idx_meetings_scheduled_at on public.meetings(scheduled_at);
create index idx_meetings_owner on public.meetings(owner);
create index idx_meetings_next_follow_up on public.meetings(next_follow_up_at);

-- Tabela: contracts (Fechamento de contratos)
create table public.contracts (
  id uuid primary key default uuid_generate_v4(),
  lead_id uuid references public.leads(id) on delete cascade,
  meeting_id uuid references public.meetings(id) on delete set null,
  title text not null,
  value numeric default 0 check (value >= 0),
  template text check (template in ('standard', 'enterprise', 'partner')) default 'standard',
  status text check (status in ('draft', 'sent', 'signed', 'cancelled', 'expired')) default 'draft',
  signed_at timestamptz,
  expires_at timestamptz,
  commission numeric default 0 check (commission >= 0),
  owner text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Índices para contracts
create index idx_contracts_lead_id on public.contracts(lead_id);
create index idx_contracts_meeting_id on public.contracts(meeting_id);
create index idx_contracts_status on public.contracts(status);
create index idx_contracts_owner on public.contracts(owner);
create index idx_contracts_created_at on public.contracts(created_at desc);

-- Row Level Security (RLS)
alter table public.leads enable row level security;
alter table public.meetings enable row level security;
alter table public.contracts enable row level security;

-- Políticas públicas (ajuste conforme sua autenticação)
-- Exemplo: permitir leitura/escrita autenticada
create policy "Leads: autenticados podem ler e escrever" on public.leads
  for all using (auth.uid() is not null);

create policy "Meetings: autenticados podem ler e escrever" on public.meetings
  for all using (auth.uid() is not null);

create policy "Contracts: autenticados podem ler e escrever" on public.contracts
  for all using (auth.uid() is not null);

-- Trigger para updated_at automático
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trigger_leads_updated_at
  before update on public.leads
  for each row execute procedure public.set_updated_at();

create trigger trigger_meetings_updated_at
  before update on public.meetings
  for each row execute procedure public.set_updated_at();

create trigger trigger_contracts_updated_at
  before update on public.contracts
  for each row execute procedure public.set_updated_at();

-- Comentários
comment on table public.leads is 'Prospecção: cadastro e qualificação de leads';
comment on table public.meetings is 'Reuniões de venda: agendamento, pauta e follow-up';
comment on table public.contracts is 'Fechamento de contratos: propostas e assinatura';
