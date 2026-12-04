# Chronokairo CRM

CRM focado **exclusivamente** em três frentes de vendas:

1. **Prospecção** — captação, qualificação e gestão de leads
2. **Reuniões de venda** — agendamento, pauta, atas e follow-up
3. **Fechamento de contratos** — propostas, contratos, assinatura e fechamento de negócios

---

## Banco de dados: Supabase

Este CRM usa **Supabase** (PostgreSQL) como banco de dados. As três tabelas são:

| Tabela | Módulo | Descrição |
|--------|--------|-----------|
| `leads` | Prospecção | Leads, estágio, score, fonte |
| `meetings` | Reuniões de venda | Agendamento, pauta, resultado, follow-up |
| `contracts` | Fechamento de contratos | Propostas, status de assinatura, valor |

### 1. Aplicar o schema no Supabase

No SQL Editor do seu projeto Supabase, execute o arquivo:

```sql
-- arquivo: supabase/schema.sql
```

Ele cria as tabelas, índices, RLS e triggers de `updated_at`.

### 2. Variáveis de ambiente

Copie `.env.example` para `.env` e preencha:

```bash
cp .env.example .env
```

```ini
# Supabase
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_ANON_KEY=sua-anon-key-aqui
SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key-aqui # servidor/admin

# App
PORT=3000
NODE_ENV=development
```

---

## Módulos

### `src/prospecting/` — Prospecção (leads)
- `GET    /leads` — listar leads (filtros: stage, source, owner, minScore)
- `POST   /leads` — criar lead
- `GET    /leads/:id` — buscar lead
- `PUT    /leads/:id` — atualizar lead
- `DELETE /leads/:id` — excluir lead
- `PATCH  /leads/:id/stage` — atualizar estágio e score

Estágios: `new → contacted → qualified → proposal → won/lost`

### `src/meetings/` — Reuniões de venda
- `GET    /meetings` — listar reuniões (filtros: leadId, outcome, owner, from, to)
- `POST   /meetings` — criar reunião
- `GET    /meetings/:id` — buscar reunião
- `PUT    /meetings/:id` — atualizar reunião
- `DELETE /meetings/:id` — excluir reunião
- `PATCH  /meetings/:id/close` — definir resultado e follow-up
- `GET    /meetings/follow-ups/pending` — follow-ups pendentes

Resultados: `scheduled, held, rescheduled, cancelled, no-show`

### `src/contracts/` — Fechamento de contratos
- `GET    /contracts` — listar contratos (filtros: leadId, meetingId, status, owner)
- `POST   /contracts` — criar contrato/proposta
- `GET    /contracts/:id` — buscar contrato
- `PUT    /contracts/:id` — atualizar contrato
- `DELETE /contracts/:id` — excluir contrato
- `PATCH  /contracts/:id/status` — alterar status (draft/sent/signed/cancelled/expired)
- `GET    /contracts/summary/closing` — resumo de fechamento (valor total, taxa de conversão)

---

## Stack

- Node.js + Express
- Supabase JS client (`@supabase/supabase-js`)
- Joi para validação
- UUID para identificadores
- MIT License

---

## Estrutura

```
src/
├── index.js              # Servidor Express
├── shared/
│   ├── supabase.js       # Cliente Supabase (anon + service role)
│   └── models.js         # Schemas Joi (leads, meetings, contracts)
├── prospecting/          # Módulo de prospecção (leads)
│   ├── routes.js
│   └── controller.js
├── meetings/             # Módulo de reuniões de venda
│   ├── routes.js
│   └── controller.js
└── contracts/            # Módulo de fechamento de contratos
    ├── routes.js
    └── controller.js

supabase/
└── schema.sql            # Schema SQL para aplicar no Supabase
```

---

## Licença

MIT
