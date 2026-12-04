# ADR-0005 — Adoção das capacidades restantes do @chronokairo/platform

**Status:** Aceito (faseado)
**Data:** 2026-09-24

## Contexto

O CRM já consome o platform na base: auth (`SessionProvider`,
`OrganizationProvider`, `AuthGuard`, `useOrganization`), UI (tokens,
`ThemeProvider`, `Button`, `Card`, `EmptyState`, `Input`, `PageHeader`) e
`createPlatformClient` (Supabase). Ainda restam pontos legados e capacidades
do platform não adotadas:

- `firestore` (Firebase, transitivo do `platform/sdk`) ainda em
  `CrmContatosLayout` — replica sem tipagem e sem contrato.
- `Agenda.tsx` em `adapters/http/pages` com `@ts-nocheck`.
- Capacidades prontas do platform sem uso: `database` (Supabase browser/
  server/middleware), `security` (RBAC, vault, polichronokairo), `events`, `ui`
  (`Dialog`, `Badge`, `KpiCard`, `useToastNotifications`, `usePermissions`) e
  `observability`.

## Decisão

Adotar em fases, sempre contra o platform como fonte única:

1. **Fase 1 — contratos de dados**: remover dependência direta de
   `firebase/firestore`; expor `crm_contacts` via um port (`ports/contacts.api`)
   sobre Supabase (`createPlatformClient`), com `select` + realtime
   (`postgres_changes`) e fallback para os dados locais (resiliência atual
   mantida).
2. **Fase 1 — UI do platform no legado tocado**: trocar primitivas locais por
   `KpiCard`, `Badge`, `Button` e `useToastNotifications` do
   `@chronokairo/platform/ui` nos arquivos portados.
3. **Fase 1 — eliminar `@ts-nocheck`** do `Agenda.tsx`, corrigindo os erros de
   tipo expostos (mantendo os `ports/*.api` hexagonais já existentes).
4. **Fase 2 — `@chronokairo/platform/database`**: migrar `shared/supabase.ts`
   para o cliente tipado do módulo database e remover o cast `any`.
5. **Fase 3 — RBAC e políticas**: usar `requirePermission`/`usePermissions`
   (`platform/security`) nas ações sensíveis (criar/editar contato, campanhas).
6. **Fase 4 — observabilidade/eventos**: instrumentar com
   `platform/observability` e tipar disparos com `platform/events`.

## Consequências

- Fim do acoplamento direto ao Firebase no CRM; dados passam por contrato
  tipado e substituível.
- Páginas portadas recuperam typecheck sem `@ts-nocheck`.
- Adoções posteriores (database tipado, RBAC, eventos) ficam rastreadas no
  ADR_LOG até a conclusão.