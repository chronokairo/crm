# Chronokairo CRM — AGENTS.md

Este app gerencia leads, clientes, oportunidades e pipelines comerciais.
Integra-se com `@chronokairo/outreach` (prospecao) e `apps/mail` (envio de
e-mails via Resend).

## Regras

- Nao commite segredos. Use `.env` local (ignorado) e secrets do Cloudflare
  Pages para `RESEND_API_KEY` e `SUPABASE_SERVICE_ROLE_KEY`.
- O dominio CRM segue arquitetura hexagonal: `src/domains/crm/` com entidades,
  casos de uso e portas independentes de infraestrutura.
- As libs compartilhadas vêm de `packages/*` (`auth`, `database`, `ui`,
  `security`, `outreach`).
- Todo endpoint de API valida sessao do Supabase (`requireMailUser` pattern
  do `apps/mail`).

## Comecando

```sh
pnpm install
cp .env.example .env   # preencha Supabase
pnpm --filter @chronokairo/crm dev   # :5174
```

## Build

```sh
pnpm --filter @chronokairo/crm build
```

Exporta estatico para `out/` (Cloudflare Pages ou iOS shell).
