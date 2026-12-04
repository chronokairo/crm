![Chronokairo CRM Logo](logo.svg)

# Chronokairo CRM

CRM leve e de propósito único, focado **exclusivamente** no funil de vendas:

1. **Prospecção** — captação, qualificação e gestão de leads
2. **Reuniões de venda** — agendamento, pauta, atas e follow-up
3. **Fechamento de contratos** — propostas, assinatura e fechamento de negócios

Sem módulos de marketing, helpdesk, faturamento ou ERP. Apenas o que fecha venda.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase)](https://supabase.com/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)

---

## O que é

O Chronokairo CRM é um CRM de código aberto, leve e autossuficiente para times de venda que precisam controlar apenas o essencial: **de quem prospects, quando se reúne e quando assina o contrato**.

Foi criado para evitar o inchaço de CRMs corporativos genéricos. Não há per-seat pricing, nenhum paywall de recurso e seus dados ficam no seu próprio Supabase.

## Motivação

CRMs tradicionais tentam fazer tudo (marketing, suporte, faturamento, ERP) e acabam complexos demais para times pequenos de venda. Este projeto entrega apenas os três módulos que um vendedor realmente usa no dia a dia:

| Módulo | O que resolve |
|--------|---------------|
| **Prospecção** | Deixar de perder lead: cadastre, qualifique, pontue e mova pelo funil (`novo → contato → qualificado → proposta → ganho/perdido`) |
| **Reuniões de venda** | Nunca esquecer um follow-up: agende reuniões, registre pauta/ata e acompanhe reuniões com próximo agendamento pendente |
| **Fechamento de contratos** | Converter proposta em contrato assinado: rastreie status (`rascunho → enviado → assinado → cancelado/expirado`) e veja o valor total fechado |

## Principais recursos

### Prospecção (`/leads`)
- Cadastro de leads com nome, e-mail, telefone, empresa e fonte (`indicação`, `outbound`, `inbound`, `evento`)
- Pipeline de estágios: `new`, `contacted`, `qualified`, `proposal`, `won`, `lost`
- Lead scoring (0–100) e valor estimado do negócio
- Filtros por estágio, fonte, vendedor responsável e score mínimo

### Reuniões de venda (`/meetings`)
- Agendamento com data/hora, duração e participantes
- Pauta da reunião e lista de presentes
- Resultado: `agendada`, `realizada`, `reagendada`, `cancelada`, `não compareceu`
- Próximo follow-up e listagem de follow-ups pendentes

### Fechamento de contratos (`/contracts`)
- Criação de propostas vinculadas a um lead (e opcionalmente à reunião que a gerou)
- Templates: `standard`, `enterprise`, `partner`
- Status do contrato: `rascunho`, `enviado`, `assinado`, `cancelado`, `expirado`
- Data de assinatura, valor, comissão e data de expiração
- Resumo de fechamento: total de propostas, contratos assinados, valor fechado e taxa de conversão

## Stack

- **Node.js** + **Express** — servidor REST
- **Supabase** (PostgreSQL) — banco de dados com RLS (Row Level Security)
- **@supabase/supabase-js** — cliente Supabase (anon + service role)
- **Joi** — validação de entrada
- **UUID** — identificadores
- **MIT License**

## Guia rápido

### 1. Clone o repositório

```bash
git clone https://github.com/chronokairo/crm.git
cd crm
```

### 2. Configure o Supabase

Crie um projeto em [supabase.com](https://supabase.com) e, no **SQL Editor**, execute o conteúdo de:

```
supabase/schema.sql
```

Isso cria as tabelas `leads`, `meetings` e `contracts`, com índices, RLS e trigger de `updated_at`.

### 3. Variáveis de ambiente

```bash
cp .env.example .env
```

Edite `.env`:

```ini
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_ANON_KEY=sua-anon-key-aqui
SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key-aqui # apenas servidor/admin

PORT=3000
NODE_ENV=development
```

### 4. Instale e rode

```bash
npm install
npm start
```

O servidor estará em `http://localhost:3000`.  
Health check: `GET /health`

## Referência da API

### Prospecção — Leads

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| `GET` | `/leads` | Lista leads (filtros: `stage`, `source`, `owner`, `minScore`) |
| `POST` | `/leads` | Cria um lead |
| `GET` | `/leads/:id` | Busca um lead |
| `PUT` | `/leads/:id` | Atualiza um lead |
| `DELETE` | `/leads/:id` | Exclui um lead |
| `PATCH` | `/leads/:id/stage` | Atualiza estágio e score |

### Reuniões de venda

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| `GET` | `/meetings` | Lista reuniões (filtros: `leadId`, `outcome`, `owner`, `from`, `to`) |
| `POST` | `/meetings` | Cria uma reunião |
| `GET` | `/meetings/:id` | Busca uma reunião |
| `PUT` | `/meetings/:id` | Atualiza uma reunião |
| `DELETE` | `/meetings/:id` | Exclui uma reunião |
| `PATCH` | `/meetings/:id/close` | Define resultado e próximo follow-up |
| `GET` | `/meetings/follow-ups/pending` | Follow-ups pendentes |

### Fechamento de contratos

| Método | Endpoint | Descrição |
|--------|----------|-----------|
| `GET` | `/contracts` | Lista contratos (filtros: `leadId`, `meetingId`, `status`, `owner`) |
| `POST` | `/contracts` | Cria um contrato/proposta |
| `GET` | `/contracts/:id` | Busca um contrato |
| `PUT` | `/contracts/:id` | Atualiza um contrato |
| `DELETE` | `/contracts/:id` | Exclui um contrato |
| `PATCH` | `/contracts/:id/status` | Altera status (`draft/sent/signed/cancelled/expired`) |
| `GET` | `/contracts/summary/closing` | Resumo de fechamento (valor total, taxa de conversão) |



## Uso local + Crons de Agents

O Chronokairo CRM foi projetado para rodar como **aplicativo local** (apenas `localhost`) com **agents** que executam tarefas automaticamente via `cron`.

### Arquitetura local

A API Express roda apenas em `127.0.0.1` (não expõe portas na rede externa). Os agents acessam a API localmente via `fetch`.

```
┌─────────────┐      HTTP (localhost)      ┌──────────────────┐
│   Agent     │ ─────────────────────────> │  CRM API (Express) │
│  (cron)     │                            │  /leads           │
│             │                            │  /meetings        │
└─────────────┘                            │  /contracts       │
                                           └──────────────────┘
                                               │
                                               v
                                           Supabase (Postgres)
```

### 1. Inicie a aplicação local

```bash
cp .env.example .env
# preencha SUPABASE_URL e SUPABASE_ANON_KEY no .env

bash scripts/start-local.sh
```

A API ficará disponível em `http://127.0.0.1:3000`.

### 2. Inicie os agents (crons)

Em outro terminal:

```bash
bash scripts/start-agents.sh
```

Os agents disparam periodicamente (padrão: a cada 5 minutos):

| Agent | O que faz |
|-------|-----------|
| **prospecting** | Qualifica leads novos (`new → contacted/qualified/lost`) e agenda reuniões para leads qualificados |
| **meetings** | Marca reuniões agendadas como realizadas (`held`) e cria follow-up automático |
| **contracts** | Cria contratos (`draft → sent`) para leads em estágio de proposta |

### 3. Configurar via crontab do sistema (opcional)

Se preferir rodar os agents através do `crontab` do Ubuntu em vez do `cron-runner`:

```bash
# Abre o crontab do usuário
crontab -e

# Adicione (exemplo: a cada 10 minutos)
*/10 * * * * /usr/bin/node /caminho/para/chronokairo-crm/crons/prospecting-agent.js
*/10 * * * * /usr/bin/node /caminho/para/chronokairo-crm/crons/meeting-agent.js
*/10 * * * * /usr/bin/node /caminho/para/chronokairo-crm/crons/contract-agent.js
```

### Variáveis de ambiente (.env)

| Variável | Padrão | Descrição |
|----------|--------|-----------|
| `HOST` | `127.0.0.1` | Endereço onde a API escuta (use apenas localhost) |
| `PORT` | `3000` | Porta da API local |
| `CRON_INTERVAL_SECONDS` | `300` | Intervalo entre execuções dos agents (segundos) |
| `ENABLED_AGENTS` | `prospecting,meetings,contracts` | Agents ativos, separados por vírgula |
| `CRM_BASE_URL` | `http://127.0.0.1:3000` | URL base que os agents chamam |

### Estrutura de arquivos

```
crons/
├── cron-runner.js          # Orquestra os agents com node-cron
├── prospecting-agent.js    # Agent de prospecção (leads)
├── meeting-agent.js        # Agent de reuniões de venda
└── contract-agent.js       # Agent de fechamento de contratos
scripts/
├── start-local.sh          # Inicia apenas a API local
└── start-agents.sh         # Inicia apenas os agents
```

> Dica: para uso puramente local, não é necessário instalar Caddy, Nginx ou expor portas. A aplicação e os agents se comunicam exclusivamente via `localhost`.


## Estrutura do projeto

```text
AGENTS.md
ai-sales
├── comercial
│   ├── AGENTS.md
│   ├── app
│   │   ├── api
│   │   │   ├── bolsistas
│   │   │   │   ├── route.ts
│   │   │   ├── calendar-tool
│   │   │   │   ├── route.ts
│   │   │   ├── chat
│   │   │   │   ├── jobs
│   │   │   │   │   ├── [id]
│   │   │   │   │   │   ├── route.ts
│   │   │   │   ├── route.ts
│   │   │   ├── chronokairoa-calendar
│   │   │   │   ├── route.ts
│   │   │   ├── chronokairoa-info
│   │   │   │   ├── route.ts
│   │   │   ├── conversations
│   │   │   │   ├── [id]
│   │   │   │   │   ├── route.ts
│   │   │   │   ├── route.ts
│   │   │   ├── matricula
│   │   │   │   ├── draft
│   │   │   │   │   ├── route.ts
│   │   │   ├── notebook-guide
│   │   │   │   ├── route.ts
│   │   │   ├── ollama-setup
│   │   │   │   ├── route.ts
│   │   │   ├── proxy-models
│   │   │   │   ├── route.ts
│   │   │   ├── sources
│   │   │   │   ├── route.ts
│   │   │   │   ├── search
│   │   │   │   │   ├── route.ts
│   │   │   ├── web-search
│   │   │   │   ├── route.ts
│   │   ├── campus
│   │   │   ├── page.tsx
│   │   ├── chat
│   │   │   ├── constants.ts
│   │   │   ├── page.tsx
│   │   ├── globals.css
│   │   ├── history
│   │   │   ├── page.tsx
│   │   ├── layout.tsx
│   │   ├── login
│   │   │   ├── page.tsx
│   │   ├── page.tsx
│   │   ├── settings
│   │   │   ├── page.tsx
│   ├── CLAUDE.md
│   ├── components
│   │   ├── AppShell.tsx
│   │   ├── Sidebar.tsx
│   │   ├── TermsOfUseDialog.tsx
│   ├── dev.ps1
│   ├── docker-compose.yml
│   ├── features
│   │   ├── agent
│   │   │   ├── index.md
│   │   ├── atendimento-ao-cliente
│   │   │   ├── index.md
│   │   │   ├── index.ts
│   │   │   ├── persona.ts
│   │   ├── function-calling
│   │   │   ├── backend.ts
│   │   │   ├── frontend.ts
│   │   │   ├── index.md
│   │   │   ├── index.ts
│   │   │   ├── sectors
│   │   │   │   ├── comercial.ts
│   │   │   │   ├── financeiro.ts
│   │   │   │   ├── index.ts
│   │   │   │   ├── marketing.ts
│   │   │   │   ├── operacional.ts
│   │   ├── hibrida
│   │   │   ├── index.md
│   │   ├── index.md
│   │   ├── mcp
│   │   │   ├── index.md
│   │   ├── memoria-persistente
│   │   │   ├── index.md
│   │   ├── multiagente
│   │   │   ├── index.md
│   │   ├── orquestrador-de-ferramentas
│   │   │   ├── index.md
│   │   ├── rag
│   │   │   ├── index.md
│   │   ├── workflow-deterministico
│   │   │   ├── index.md
│   ├── .gitattributes
│   ├── .gitignore
│   ├── index.md
│   ├── index.ts
│   ├── instrumentation.ts
│   ├── lib
│   │   ├── chronokat-auth.ts
│   │   ├── bolsistas.ts
│   │   ├── calendar-rag.ts
│   │   ├── chat-queue.ts
│   │   ├── chronokairoa-context.ts
│   │   ├── conversations.ts
│   │   ├── matricula
│   │   │   ├── extract.ts
│   │   │   ├── index.ts
│   │   │   ├── types.ts
│   │   │   ├── validation.ts
│   │   ├── ollama-ocr.ts
│   │   ├── postgres.ts
│   │   ├── sources
│   │   │   ├── extractor.ts
│   │   │   ├── factory.ts
│   │   │   ├── json-store.ts
│   │   │   ├── store.ts
│   │   │   ├── web-search.ts
│   ├── next.config.ts
│   ├── package.json
│   ├── postcss.config.ts
│   ├── public
│   │   ├── logo.png
│   ├── README.md
│   ├── source-index.md
│   ├── tailwind.config.ts
│   ├── tsconfig.json
├── vendas
│   ├── app
│   │   ├── api
│   │   │   ├── chat
│   │   │   │   ├── route.ts
│   │   ├── chat
│   │   │   ├── constants.ts
│   │   │   ├── page.tsx
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   ├── Dockerfile
│   ├── features
│   │   ├── function-calling
│   │   │   ├── sectors
│   │   │   │   ├── vendas.ts
│   ├── .gitignore
│   ├── next.config.ts
│   ├── package.json
│   ├── postcss.config.ts
│   ├── tailwind.config.ts
│   ├── tsconfig.json
application
├── agenda.api.ts
├── clientes.service.ts
├── contacts.api.ts
├── contratos.api.ts
├── crm.use-cases.ts
├── deals.api.ts
├── formularios.api.ts
├── legacy
│   ├── formularios.api.ts
├── legacy-importer.ts
│   ├── origemLead.api.ts
├── origemLead.api.ts
├── ports
│   ├── crm-port.ts
│   ├── lead-repository-port.ts
├── propostas.api.ts
├── README.md
├── repositories.ts
├── trafficLeads.api.ts
├── use-cases
│   ├── commercial-daily.ts
│   ├── commercial-followup.ts
│   ├── create-lead.ts
│   ├── execute-commercial-daily.ts
│   ├── execute-commercial-followup.ts
│   ├── prepare-followups.ts
│   ├── __tests__
│   ├── update-lead.ts
App.tsx
capacitor.config.json
CHANGELOG.md
CLAUDE.md
CODE_OF_CONDUCT.md
components
├── BotsSection.tsx
config
├── env.ts
├── marketing.ts
├── navigation.ts
├── next-config.ts
├── theme.css
CONTRIBUTING.md
crm
├── infra
│   ├── vps-backend
│   │   ├── easypanel
│   │   │   ├── initdb
│   │   │   │   ├── 20260817050000_bank_reconciliation.sql
.dev.vars.example
docs
├── adr
│   ├── 0001-server-runtime-over-static-export.md
│   ├── 0002-hexagonal-marketing-email-capability.md
│   ├── 0003-consolidacao-repositorios-vendas.md
│   ├── 0004-debitos-tecnicos-migracao-platform.md
│   ├── 0005-adocao-capacidades-restantes-platform.md
│   ├── 0006-estrutura-hexagonal-plana.md
│   ├── 0007-absorcao-legado-thinktrack-nexus-forge.md
│   ├── 0008-desacoplamento-de-marketing-e-integracao-por-eventos.md
│   ├── 0009-native-lead-management.md
│   ├── 0010-leads-oportunidades-pipeline.md
│   ├── 0011-marketing-dedicado.md
│   ├── 0012-sales-workspace.md
│   ├── 0013-sidebar-account.md
│   ├── 0014-ios15-on-device-build.md
│   ├── independent-repository.md
├── ADR_LOG.md
│   ├── README.md
├── legacy
├── legacy-standalone
│   ├── AGENTS.md
│   ├── .env.example
│   ├── next.config.ts
│   ├── package.json
│   ├── README.md
│   ├── src
│   │   ├── app
│   │   │   ├── clientes
│   │   │   │   ├── page.tsx
│   │   │   ├── dashboard
│   │   │   │   ├── page.tsx
│   │   │   ├── empresas
│   │   │   │   ├── page.tsx
│   │   │   ├── globals.css
│   │   │   ├── layout.tsx
│   │   │   ├── leads
│   │   │   │   ├── page.tsx
│   │   │   ├── oportunidades
│   │   │   │   ├── page.tsx
│   │   │   ├── page.tsx
│   │   │   ├── pipeline
│   │   │   │   ├── page.tsx
│   │   │   ├── propostas
│   │   │   │   ├── page.tsx
│   ├── tsconfig.json
│   ├── vendas
│   │   ├── eslint.config.ts
│   │   ├── ESTRUTURA_PROJETOS.md
│   │   ├── jsconfig.json
│   │   ├── next.config.ts
│   │   ├── package.json
│   │   ├── README.md
├── recovery
│   ├── vps-backend-manifest.json
domain
├── bots.ts
├── commercial.ts
├── company-branches.ts
├── entities.ts
├── geography.ts
├── icp.ts
├── lead-discovery.ts
├── lead-management.ts
├── opportunity-pipeline.ts
├── organization.types.ts
├── README.md
├── sales-workspace.ts
├── types.ts
_dossie_crm.md
.env.example
.gitignore
icon.svg
index.ts
infra
├── browser
│   ├── ios15-polyfills.ts
│   ├── legacy-import.adapter.ts
├── http
│   ├── ClienteFormModal.tsx
│   ├── OrganizationSettings.tsx
│   ├── pages
│   │   ├── Agenda.tsx
│   │   ├── Calculadora.tsx
│   │   ├── Campanhas.tsx
│   │   ├── Clientes.tsx
│   │   ├── Contratos.tsx
│   │   ├── FollowUps.tsx
│   │   ├── Formularios.tsx
│   │   ├── FunilVendas.tsx
│   │   ├── Leads.tsx
│   │   ├── OrigemLead.tsx
│   │   ├── Propostas.tsx
│   │   ├── README.md
├── in-memory
│   ├── customers.repository.ts
│   ├── leads.repository.ts
│   ├── opportunities.repository.ts
│   ├── repositories.ts
├── supabase
│   ├── company-branches.repository.ts
│   ├── company-people.repository.ts
│   ├── customers.repository.ts
│   ├── follow-ups.repository.ts
│   ├── icp-leads.repository.ts
│   ├── lead-activities.repository.ts
│   ├── lead-repository.ts
│   ├── leads.repository.ts
│   ├── opportunities.repository.ts
│   ├── proposals.repository.ts
│   ├── review-drafts.repository.ts
│   ├── sales-workspace.repository.ts
│   ├── segmentation.repository.ts
│   ├── tests
│   │   ├── company-branches.sql
├── vps-backend
│   ├── easypanel
│   │   ├── docker-compose.yml
│   │   ├── gateway-nginx.conf
│   │   ├── initdb
│   │   │   ├── 20260809000000_core_saas_initial.sql
│   │   │   ├── 20260809010000_multitenant_rls_schema.sql
│   │   │   ├── 20260809020000_core_domain_schema.sql
│   │   │   ├── 20260809030000_finance_core_schema.sql
│   │   │   ├── 20260809040000_crm_core_schema.sql
│   │   │   ├── 20260809050000_contracts_billing_schema.sql
│   │   │   ├── 20260809060000_projects_timesheet_schema.sql
│   │   │   ├── 20260809070000_bi_reporting_views.sql
│   │   │   ├── 20260809080000_ai_tool_audit_schema.sql
│   │   │   ├── 20260809090000_ai_workspace_schema.sql
│   │   │   ├── 20260815000000_crm_lead_import_fields.sql
│   │   │   ├── 20260815010000_opportunity_internal_registration.sql
│   │   │   ├── 20260815020000_postgrest_role_grants.sql
│   │   │   ├── 20260815030000_organization_metadata.sql
│   │   │   ├── 20260815040000_bi_revenue_metrics_fix.sql
│   │   │   ├── 20260815050000_project_known_revenue.sql
│   │   │   ├── 20260816000000_service_invoices_schema.sql
│   │   │   ├── 20260816010000_service_invoice_payment_status.sql
│   │   │   ├── 20260816020000_invoice_receivable_reconciliation.sql
│   │   │   ├── 20260816030000_legal_cases_schema.sql
│   │   │   ├── 20260816040000_legal_case_document_details.sql
│   │   │   ├── 20260817000000_ssh_keys_vault.sql
│   │   │   ├── 20260817003000_teams_sprints_bi_reports.sql
│   │   │   ├── 20260817010000_devops_rbac_servers.sql
│   │   │   ├── 20260817020000_devops_pipelines_monitors.sql
│   │   │   ├── 20260817030000_audit_logs.sql
│   │   │   ├── 20260817040000_devops_deploy_features.sql
│   │   │   ├── 20260817050000_bank_reconciliation.sql
│   │   │   ├── 20260817060000_customers_crm_extension.sql
│   │   │   ├── 20260818000000_automation_rules_schema.sql
│   │   │   ├── 20260819010000_suporte_ativos_schema.sql
│   │   │   ├── 20260819030000_compliance_schema.sql
│   │   │   ├── 20260829010000_user_ai_provider_credentials.sql
│   │   │   ├── 20260903010000_crm_marketing_email.sql
│   │   │   ├── 20260903020000_transactional_email.sql
│   │   │   ├── 20261003000000_access_control_and_vault.sql
│   │   │   ├── 20261005000000_restrict_support_compliance_rls.sql
│   │   │   ├── 20261006040000_ops_records.sql
│   │   │   ├── 20261007190000_crm_sales_workspace.sql
│   │   │   ├── 20261007210000_support_commercial_gateway.sql
│   │   │   ├── 9999-zz-onboarding.sql
│   ├── nginx
│   │   ├── crm-2053.conf
│   ├── README.md
│   ├── RUNTIME-ARTIFACTS.md
│   ├── systemd
│   │   ├── crm-auth.service
│   │   ├── crm-postgrest.service
LICENSE
logo.svg
manifest.tsx
next.config.mjs
package.json
pnpm-workspace.yaml
public
├── favicon.ico
README.md
SECURITY.md
shared
├── supabase.ts
src
├── app
│   ├── api
│   │   ├── health
│   │   │   ├── route.ts
│   │   ├── leads
│   │   │   ├── discover
│   │   │   │   ├── route.ts
│   │   │   ├── [id]
│   │   │   │   ├── route.ts
│   │   │   ├── route.ts
│   │   │   ├── send-email
│   │   │   │   ├── route.ts
│   │   ├── outbox
│   │   │   ├── webhook
│   │   │   │   ├── route.ts
│   │   ├── ready
│   │   │   ├── route.ts
│   │   ├── version
│   │   │   ├── route.ts
│   ├── cadencias
│   │   ├── page.tsx
│   ├── clientes
│   │   ├── page.tsx
│   ├── comercial
│   │   ├── abordagens
│   │   │   ├── page.tsx
│   │   ├── campanhas
│   │   │   ├── page.tsx
│   │   ├── conversoes
│   │   │   ├── page.tsx
│   │   ├── follow-ups
│   │   │   ├── page.tsx
│   │   ├── icp
│   │   │   ├── page.tsx
│   │   ├── metas
│   │   │   ├── page.tsx
│   │   ├── scoring
│   │   │   ├── page.tsx
│   ├── contatos
│   │   ├── page.tsx
│   ├── dashboard
│   │   ├── page.tsx
│   ├── empresas
│   │   ├── page.tsx
│   ├── favicon.ico
│   ├── globals.css
│   ├── layout.tsx
│   ├── leads
│   │   ├── enrichment
│   │   │   ├── page.tsx
│   │   ├── [id]
│   │   │   ├── edit
│   │   │   │   ├── form.tsx
│   │   │   │   ├── page.tsx
│   │   │   ├── page.tsx
│   │   ├── nova
│   │   │   ├── page.tsx
│   │   ├── page.tsx
├── application
│   ├── agenda.api.ts
│   ├── clientes.service.ts
│   ├── contacts.api.ts
│   ├── contratos.api.ts
│   ├── crm.use-cases.ts
│   ├── deals.api.ts
│   ├── formularios.api.ts
│   ├── legacy
│   │   ├── formularios.api.ts
│   ├── legacy-importer.ts
│   │   ├── origemLead.api.ts
│   ├── origemLead.api.ts
│   ├── propostas.api.ts
│   ├── README.md
│   ├── repositories.ts
│   ├── trafficLeads.api.ts
│   ├── marketing
│   │   ├── atribuicao
│   │   │   ├── page.tsx
│   │   ├── campanhas
│   │   │   ├── page.tsx
│   │   ├── formularios
│   │   │   ├── page.tsx
│   │   ├── landing-pages
│   │   │   ├── page.tsx
│   │   ├── lead-scoring
│   │   │   ├── page.tsx
│   │   ├── page.tsx
│   │   ├── segmentacao
│   │   │   ├── page.tsx
│   │   ├── seo
│   │   │   ├── page.tsx
│   │   ├── tracking
│   │   │   ├── page.tsx
│   │   ├── utm
│   │   │   ├── page.tsx
│   │   ├── whatsapp
│   │   │   ├── page.tsx
│   ├── native-diag.ts
│   ├── not-found.tsx
│   ├── oportunidades
│   │   ├── page.tsx
│   ├── orcamentos
│   │   ├── page.tsx
│   ├── page.tsx
│   ├── pipeline
│   │   ├── page.tsx
│   ├── platform-tokens.css
│   ├── proposta
│   │   ├── page.tsx
│   ├── propostas
│   │   ├── page.tsx
│   ├── prospect-research
│   │   ├── page.tsx
│   ├── sales-forecast
│   │   ├── page.tsx
│   ├── vendas
│   │   ├── fechamentos
│   │   │   ├── page.tsx
│   │   ├── negociacao
│   │   │   ├── page.tsx
│   │   ├── page.tsx
│   │   ├── produtos
│   │   │   ├── page.tsx
│   │   ├── servicos
│   │   │   ├── page.tsx
├── config
│   ├── marketing.ts
│   ├── navigation.ts
├── contracts
│   ├── controller.js
│   ├── routes.js
├── domain
│   ├── company-branches.ts
│   ├── entities.ts
│   ├── geography.ts
│   ├── icp.ts
│   ├── lead-discovery.ts
│   ├── lead-management.ts
│   ├── opportunity-pipeline.ts
│   ├── organization.types.ts
│   ├── README.md
├── domains
│   ├── sales-workspace.ts
│   ├── crm
│   │   ├── chronokat-shared.ts
│   │   ├── application
│   │   │   ├── crm.use-cases.ts
│   │   │   ├── ports
│   │   │   │   ├── crm-port.ts
│   │   ├── entities.ts
│   ├── types.ts
├── index.js
├── infra
│   ├── browser
│   │   ├── legacy-import.adapter.ts
│   ├── http
│   │   ├── ClienteFormModal.tsx
│   │   ├── OrganizationSettings.tsx
│   │   ├── pages
│   │   │   ├── Agenda.tsx
│   │   │   ├── Calculadora.tsx
│   │   │   ├── Campanhas.tsx
│   │   │   ├── Clientes.tsx
│   │   │   ├── Contratos.tsx
│   │   │   ├── FollowUps.tsx
│   │   │   ├── Formularios.tsx
│   │   │   ├── FunilVendas.tsx
│   │   │   ├── Leads.tsx
│   │   │   ├── OrigemLead.tsx
│   │   │   ├── Propostas.tsx
│   │   │   ├── README.md
│   ├── in-memory
│   │   ├── repositories.ts
├── infrastructure
│   ├── services
│   │   ├── entity-creation.ts
│   ├── supabase
│   │   ├── client.ts
│   │   ├── repositories
│   │   │   ├── customer.repository.ts
│   │   │   ├── deal.repository.ts
│   │   │   ├── lead.repository.ts
│   │   │   ├── outbox.repository.ts
│   ├── supabase
│   │   ├── company-branches.repository.ts
│   │   ├── company-people.repository.ts
│   │   ├── customers.repository.ts
│   │   ├── follow-ups.repository.ts
│   │   ├── icp-leads.repository.ts
│   │   ├── lead-activities.repository.ts
│   │   ├── leads.repository.ts
│   │   ├── opportunities.repository.ts
│   │   ├── proposals.repository.ts
│   │   ├── sales-workspace.repository.ts
│   │   ├── segmentation.repository.ts
├── instrumentation-client.ts
├── meetings
│   ├── controller.js
│   ├── routes.js
├── modules
│   ├── ai-sales
│   │   ├── comercial
│   │   │   ├── next.config.ts
│   │   │   ├── postcss.config.ts
│   │   │   ├── src
│   │   │   │   ├── app
│   │   │   │   │   ├── api
│   │   │   │   │   │   ├── bolsistas
│   │   │   │   │   │   │   ├── route.ts
│   │   │   │   │   │   ├── calendar-tool
│   │   │   │   │   │   │   ├── route.ts
│   │   │   │   │   │   ├── chat
│   │   │   │   │   │   │   ├── jobs
│   │   │   │   │   │   │   │   ├── [id]
│   │   │   │   │   │   │   │   │   ├── route.ts
│   │   │   │   │   │   │   ├── route.ts
│   │   │   │   │   │   ├── chronokairoa-calendar
│   │   │   │   │   │   │   ├── route.ts
│   │   │   │   │   │   ├── chronokairoa-info
│   │   │   │   │   │   │   ├── route.ts
│   │   │   │   │   │   ├── conversations
│   │   │   │   │   │   │   ├── [id]
│   │   │   │   │   │   │   │   ├── route.ts
│   │   │   │   │   │   │   ├── route.ts
│   │   │   │   │   │   ├── matricula
│   │   │   │   │   │   │   ├── draft
│   │   │   │   │   │   │   │   ├── route.ts
│   │   │   │   │   │   ├── notebook-guide
│   │   │   │   │   │   │   ├── route.ts
│   │   │   │   │   │   ├── ollama-setup
│   │   │   │   │   │   │   ├── route.ts
│   │   │   │   │   │   ├── proxy-models
│   │   │   │   │   │   │   ├── route.ts
│   │   │   │   │   │   ├── sources
│   │   │   │   │   │   │   ├── route.ts
│   │   │   │   │   │   │   ├── search
│   │   │   │   │   │   │   │   ├── route.ts
│   │   │   │   │   │   ├── web-search
│   │   │   │   │   │   │   ├── route.ts
│   │   │   │   │   ├── campus
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   │   ├── chat
│   │   │   │   │   │   ├── constants.ts
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   │   ├── history
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   │   ├── layout.tsx
│   │   │   │   │   ├── login
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   │   ├── page.tsx
│   │   │   │   │   ├── settings
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   ├── components
│   │   │   │   │   ├── AppShell.tsx
│   │   │   │   │   ├── Sidebar.tsx
│   │   │   │   │   ├── TermsOfUseDialog.tsx
│   │   │   │   ├── features
│   │   │   │   │   ├── atendimento-ao-cliente
│   │   │   │   │   │   ├── index.ts
│   │   │   │   │   │   ├── persona.ts
│   │   │   │   │   ├── function-calling
│   │   │   │   │   │   ├── backend.ts
│   │   │   │   │   │   ├── frontend.ts
│   │   │   │   │   │   ├── index.ts
│   │   │   │   │   │   ├── sectors
│   │   │   │   │   │   │   ├── comercial.ts
│   │   │   │   │   │   │   ├── financeiro.ts
│   │   │   │   │   │   │   ├── index.ts
│   │   │   │   │   │   │   ├── marketing.ts
│   │   │   │   │   │   │   ├── operacional.ts
│   │   │   │   ├── index.ts
│   │   │   │   ├── instrumentation.ts
│   │   │   │   ├── lib
│   │   │   │   │   ├── chronokat-auth.ts
│   │   │   │   │   ├── bolsistas.ts
│   │   │   │   │   ├── calendar-rag.ts
│   │   │   │   │   ├── chat-queue.ts
│   │   │   │   │   ├── chronokairoa-context.ts
│   │   │   │   │   ├── conversations.ts
│   │   │   │   │   ├── matricula
│   │   │   │   │   │   ├── extract.ts
│   │   │   │   │   │   ├── index.ts
│   │   │   │   │   │   ├── types.ts
│   │   │   │   │   │   ├── validation.ts
│   │   │   │   │   ├── ollama-ocr.ts
│   │   │   │   │   ├── postgres.ts
│   │   │   │   │   ├── sources
│   │   │   │   │   │   ├── extractor.ts
│   │   │   │   │   │   ├── factory.ts
│   │   │   │   │   │   ├── json-store.ts
│   │   │   │   │   │   ├── store.ts
│   │   │   │   │   │   ├── web-search.ts
│   │   │   ├── tailwind.config.ts
│   │   ├── vendas
│   │   │   ├── next.config.ts
│   │   │   ├── postcss.config.ts
│   │   │   ├── src
│   │   │   │   ├── app
│   │   │   │   │   ├── api
│   │   │   │   │   │   ├── chat
│   │   │   │   │   │   │   ├── route.ts
│   │   │   │   │   ├── chat
│   │   │   │   │   │   ├── constants.ts
│   │   │   │   │   │   ├── page.tsx
│   │   │   │   │   ├── layout.tsx
│   │   │   │   │   ├── page.tsx
│   │   │   │   ├── features
│   │   │   │   │   ├── function-calling
│   │   │   │   │   │   ├── sectors
│   │   │   │   │   │   │   ├── vendas.ts
│   │   │   ├── tailwind.config.ts
├── prospecting
│   ├── controller.js
│   ├── routes.js
├── shared
│   ├── database.js
│   ├── models.js
│   ├── supabase.js
│   ├── supabase.ts
├── types
│   ├── express.d.ts
│   ├── jspdf.d.ts
│   ├── pg.d.ts
├── ui
│   ├── components
│   │   ├── CadencesWorkspace.tsx
│   │   ├── CatalogList.tsx
│   │   ├── ComOrcamentosLayout.tsx
│   │   ├── CompanyBranchesPanel.tsx
│   │   ├── CompanyPeopleDirectory.tsx
│   │   ├── CompanyPeoplePanel.tsx
│   │   ├── ComVendasLayout.tsx
│   │   ├── contact-detail-panel.tsx
│   │   ├── CrmAccessShell.tsx
│   │   ├── CrmClientesLayout.tsx
│   │   ├── CrmContatosLayout.tsx
│   │   ├── CrmLayout.tsx
│   │   ├── CrmOportunidadesLayout.tsx
│   │   ├── CrmPropostasLayout.tsx
│   │   ├── CrmSidebar.tsx
│   │   ├── CustomersWorkspace.tsx
│   │   ├── DiscordChat.tsx
│   │   ├── FollowUpsWorkspace.tsx
│   │   ├── GoalsWorkspace.tsx
│   │   ├── LeadConversionDialog.tsx
│   │   ├── LeadForm.tsx
│   │   ├── LeadQuickView.tsx
│   │   ├── LeadsHeader.tsx
│   │   ├── LeadsTable.tsx
│   │   ├── MarketingHandoff.tsx
│   │   ├── OpportunitiesWorkspace.tsx
│   │   ├── PanelResizeHandle.tsx
│   │   ├── ProposalsWorkspace.tsx
│   │   ├── PublicProposal.tsx
│   │   ├── SalesDashboard.tsx
│   │   ├── SalesUi.tsx
│   │   ├── SegmentationDashboard.tsx
│   │   ├── SidebarAccount.tsx
│   ├── data
│   │   ├── contacts-data.ts
│   ├── hooks
│   │   ├── useCrm.ts
│   │   ├── useCustomers.ts
│   │   ├── useFollowUps.ts
│   │   ├── useLeads.ts
│   │   ├── useOrganization.ts
│   │   ├── useProposals.ts
│   │   ├── useSalesWorkspace.ts
│   ├── lib
│   │   ├── format.ts
│   ├── providers
│   │   ├── OrganizationProvider.tsx
supabase
├── schema.sql
tests
├── setup.ts
TODO.md
tsconfig.json
ui
├── components
│   ├── CadencesWorkspace.tsx
│   ├── CatalogList.tsx
│   ├── ComOrcamentosLayout.tsx
│   ├── CompanyBranchesPanel.tsx
│   ├── CompanyPeopleDirectory.tsx
│   ├── CompanyPeoplePanel.tsx
│   ├── ComVendasLayout.tsx
│   ├── contact-detail-panel.tsx
│   ├── CrmAccessShell.tsx
│   ├── CrmClientesLayout.tsx
│   ├── CrmContatosLayout.tsx
│   ├── CrmLayout.tsx
│   ├── CrmOportunidadesLayout.tsx
│   ├── CrmPropostasLayout.tsx
│   ├── CrmSidebar.tsx
│   ├── CustomersWorkspace.tsx
│   ├── DiscordChat.tsx
│   ├── FollowUpsWorkspace.tsx
│   ├── GoalsWorkspace.tsx
│   ├── LeadConversionDialog.tsx
│   ├── LeadForm.tsx
│   ├── LeadQuickView.tsx
│   ├── LeadsHeader.tsx
│   ├── LeadsTable.tsx
│   ├── MarketingHandoff.tsx
│   ├── OpportunitiesWorkspace.tsx
│   ├── PanelResizeHandle.tsx
│   ├── ProposalsWorkspace.tsx
│   ├── PublicProposal.tsx
│   ├── ReviewedOutreachDrafts.tsx
│   ├── SalesDashboard.tsx
│   ├── SalesUi.tsx
│   ├── SegmentationDashboard.tsx
│   ├── SidebarAccount.tsx
├── data
│   ├── contacts-data.ts
├── hooks
│   ├── useCrm.ts
│   ├── useCustomers.ts
│   ├── useFollowUps.ts
│   ├── useLeads.ts
│   ├── useOrganization.ts
│   ├── useProposals.ts
│   ├── useSalesWorkspace.ts
├── lib
│   ├── format.ts
├── providers
│   ├── OrganizationProvider.tsx
wrangler.jsonc
```


## Roadmap

- [ ] Autenticação de usuários (Supabase Auth)
- [ ] Dashboard com kanban de leads por estágio
- [ ] Templates de contrato para download (PDF)
- [ ] Webhooks para eventos de contrato assinado
- [ ] Importação/exportação CSV de leads

## Contribuindo

Pull requests são bem-vindos! Para mudanças significativas, abra uma issue primeiro para discutir o que você gostaria de alterar.

1. Faça um fork do repositório
2. Crie uma branch (`git checkout -b feature/sua-feature`)
3. Commit suas mudanças (`git commit -m 'feat: adiciona tal coisa'`)
4. Push para a branch (`git push origin feature/sua-feature`)
5. Abra um Pull Request

Veja [CONTRIBUTING.md](CONTRIBUTING.md) para detalhes.

## Licença

Este projeto está licenciado sob a [MIT License](LICENSE).

---

Feito com dedicação pela Chronokairo.
