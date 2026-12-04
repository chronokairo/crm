# Chronokairo CRM

Aplicacao canonica: `apps/crm` no monorepo products.

Gestao comercial: leads, clientes, oportunidades, pipelines e integracao com
outreach (prospeccao via `@chronokairo/outreach`) e mail (envio via
`apps/mail`).

## Stack

- Next.js (App Router) + React + TypeScript
- Tailwind CSS
- Cloudflare Pages (export estatico) + Supabase + Resend

## Scripts

| Script | Descricao |
|--------|-----------|
| `pnpm dev` | Servidor de desenvolvimento (:5174) |
| `pnpm build` | Build de producao (export estatico) |
| `pnpm typecheck` | TypeScript sem emitir |
| `pnpm test` | Testes (vitest) |

## Integracao com outreach

O CRM consome o pacote `@chronokairo/outreach` para converter prospects
descobertos em leads do CRM. Fluxo:

1. `discoverCompanies()` — encontra empresas via OpenStreetMap
2. `scanBuyingSignals()` — le sinals de compra no site da empresa
3. `findDecisionMakers()` — encontra quem decide
4. `verifyEmail()` — verifica o melhor email
5. `draftColdEmailWithAI()` — rascunha o e-mail (Claude/Codex/NVIDIA-Supabase)
6. `salvar como lead no CRM` — persiste via `CreateLeadUseCase`
7. `MailSender.send()` — envia via `apps/mail` (Resend) com outbox de aprovacao

## Variaveis de ambiente

Copie `.env.example` para `.env` e preencha:

- `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (apenas no servidor)
- `OUTREACH_MAIL_ENDPOINT`, `OUTREACH_MAIL_TOKEN`, `OUTREACH_MAIL_FROM` (envio via apps/mail)
- `OUTREACH_AI_PROVIDER` (claude\|codex\|nvidia-supabase)
- `SUPABASE_URL` / `SUPABASE_ANON_KEY` (escrita por IA via NVIDIA Supabase)
