# ADR-0006 — Estrutura hexagonal plana no CRM

- **Data:** 2026-09-23
- **Status:** Aceito (correção de imports concluída em 2026-09-23)
- **Borderó:** CRM

## Contexto

O módulo vivia em `src/modules/crm` com aninhamento profundo e camadas mal
posicionadas: `components/{adapters,application,domain,ports}` misturavam UI,
negócio e infra no mesmo guarda-chuva; um subcontexto `email/` reimplantava a
mesma segmentação hexagonal em paralelo; e `repositories/` ficou alheio às
demais camadas. Resultado: profundidade alta, fronteiras imprecisas e duas
heptagonais concorrentes (módulo + email).

## Decisão

Adotar arquitetura hexagonal com camadas planas na raiz de `src/`:

- `src/domain/` — entidades, tipos e tipos de valor de negócio.
- `src/application/` — use cases, ports (contratos) e services, no mesmo
  nível, sem subpastas (nomenclatura já distingue o papel: `*.api.ts`,
  `*.port.ts`, `*.use-case.ts`, `*.service.ts`).
- `src/infra/` — adapters concretos: `browser/`, `in-memory/`, `supabase/`,
  `http/` (hooks + modais + páginas como adapters do produto), `composition/`
  (composition root de DI).
- `src/ui/` — componentes de apresentação, `data/` (dados de apresentação) e
  `hooks/` React.

Achates resultantes do movimento massivo:

1. **`src/modules/crm` foi eliminado** — o produto tem um único bounded context
   (CRM); o nível `modules/` era profundidade sem necessidade. Se um novo
   contexto surgir, ele entra como `src/<contexto>/` na raiz.
2. O subcontexto `email/` foi **dissolvido nas camadas gerais**:
   `domain/marketing-email.ts`, `application/*.port|use-case`,
   `infra/supabase/supabase-edge-email.adapter.ts`,
   `infra/composition/create-send-marketing-email.ts`.
3. **Barrels removidos** (`components/index.ts`, `hooks/index.ts`,
   `repositories/index.ts`, `email/index.ts`, `application/index.ts`, etc.) —
   re-exportavam caminhos que não existem mais; a API pública ficou por conta
   dos consumidores (imports diretos).
4. Tipos legados de membro da organização (hub) preservados, renomeados para
   `domain/organization.member.types.ts` (evitam colisão com o modelo atual em
   `domain/organization.types.ts`).

## Consequências

- **Quebras esperadas — corrigidas:** os 26 arquivos que importavam por
  `@/modules/crm/...` foram migrados para `@/domain`, `@/application`,
  `@/infra` e `@/ui`; imports relativos entre arquivos movidos re-resolvidos.
  Typecheck verde (0 erros) e rotas validadas em dev.
- **Consolidação em paralelo (ADR-019 do platform):** o storage de browser
  (`readBrowserJson`/`writeBrowserJson`/etc.) foi movido para
  `@chronokairo/platform/ui` e o `storage.adapter.ts` local removido;
  `organization.service.ts` (stub), `useOrganizationContext.ts`,
  `organization.member.types.ts` e o stub `ui/components/OrganizationSettings.tsx`
  foram removidos como código morto.
- A mudança é puramente estrutural: conteúdo preservado via `git mv` (à
  exceção dos deletes de código morto acima).