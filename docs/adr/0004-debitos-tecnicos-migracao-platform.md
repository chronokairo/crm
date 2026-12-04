# ADR-0004 — Migração para @chronokairo/platform e débitos técnicos

**Status:** Aceito (débitos abertos)
**Data:** 2026-09-23

## Contexto

O CRM consumia os pacotes legados do ecossistema (`@chronokairo/auth`, `ui`,
`sdk`, `events`, `observability`, `config`, git#main) que a consolidação fundiu
no pacote único `@chronokairo/platform`. Banco de código convivia com um
`legacy/merged/sales/*` (fork com código Bun-only) e páginas herdadas com
`@ts-nocheck` + Firestore.

## Decisão

1. **Migrar para `@chronokairo/platform`** (`git+https://github.com/chronokairo/platform.git#master`):
   - `@chronokairo/auth` → `@chronokairo/platform/auth`
   - `@chronokairo/ui` → `@chronokairo/platform/ui` (incl. subpaths `ui/button|card|input|emptystate|pageheader` resolvidos pelo barrel raiz)
   - `@chronokairo/sdk` → `@chronokairo/platform/sdk` (`createPlatformClient`, `firestore`)
   - `transpilePackages` do Next passa a declarar somente `@chronokairo/platform`.
2. **Débitos registrados:**
   - excluir `legacy/` do `tsconfig.json` (4895 erros pré-existentes de código Bun-only) e avaliar remoção futura;
   - portar páginas `adapters/http` (`Agenda`, `Clientes`, `Leads`) para Supabase + `@chronokairo/platform/ui`, eliminando `@ts-nocheck` e Firestore legado;
   - receber `DiscordChat` do projects (adaptação Tauri/web) no domínio de relacionamento;
   - limitar o uso de `firestore` (transitivo do platform) a contratos, preferindo Supabase.

## Consequências

- Source do CRM 100% contra o pacote único; remove 5 dependências split e o risco de import quebrado entre versões.
- `legacy/merged/sales` deixa de poluir o typecheck (sinais verdes para o restante).
- Páginas portadas perdem `@ts-nocheck` e passam pelo barrel de UI da plataforma.