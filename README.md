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

## Estrutura do projeto

```
chronokairo-crm/
├── README.md
├── LICENSE
├── package.json
├── .env.example
├── supabase/
│   └── schema.sql          # Schema SQL para aplicar no Supabase
└── src/
    ├── index.js            # Servidor Express + rotas
    ├── shared/
    │   ├── supabase.js     # Cliente Supabase (anon + service role)
    │   └── models.js       # Schemas Joi de validação
    ├── prospecting/        # Módulo de prospecção (leads)
    │   ├── routes.js
    │   └── controller.js
    ├── meetings/           # Módulo de reuniões de venda
    │   ├── routes.js
    │   └── controller.js
    └── contracts/          # Módulo de fechamento de contratos
        ├── routes.js
        └── controller.js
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
