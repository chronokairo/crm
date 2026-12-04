# ADR Log — Architecture Decision Records

Registro centralizado de decisões de arquitetura do ChronoKairo CRM.
Formato padrão do ecossistema: `docs/ADR_LOG.md` + `docs/adr/NNNN-*.md`.

## Decisões

| ID | Título | Data | Status |
| :--- | :--- | :---: | :---: |
| [0001](./adr/0001-server-runtime-over-static-export.md) | Exportação estática como contrato de publicação | 2026-09-03 | Aceito |
| [0002](./adr/0002-hexagonal-marketing-email-capability.md) | Capacidade hexagonal de email de marketing | 2026-09-04 | Aceito |
| [0003](./adr/0003-consolidacao-repositorios-vendas.md) | Consolidação dos Repositórios de Vendas no Monorepo CRM | 2026-09-20 | Aceito |
| [0004](./adr/0004-debitos-tecnicos-migracao-platform.md) | Migração para @chronokairo/platform e débitos técnicos | 2026-09-23 | Aceito (débitos abertos) |
| [0005](./adr/0005-adocao-capacidades-restantes-platform.md) | Adoção das capacidades restantes do @chronokairo/platform | 2026-09-24 | Aceito (faseado) |
| [0006](./adr/0006-estrutura-hexagonal-plana.md) | Estrutura hexagonal plana (src/domain+application+infra+ui) | 2026-09-23 | Aceito |
| [0007](./adr/0007-absorcao-legado-thinktrack-nexus-forge.md) | Absorção do legado de Vendas/CRM do thinktrack (Nexus + Forge) | 2026-09-24 | Aceito (débitos abertos) |
| [0008](./adr/0008-desacoplamento-de-marketing-e-integracao-por-eventos.md) | Desacoplamento do Marketing e Integração via Barramento de Eventos | 2026-09-24 | Aceito |
| [0009](./adr/0009-native-lead-management.md) | Gestão nativa de leads PF/B2B, CRUD, atividades e paginação | 2026-10-07 | Implementado em branch para revisão |

## Débitos técnicos abertos
- **ADR-0005 concluído** (2026-09-24):
  - Fase 1: `CrmContatosLayout` portado de Firestore para Supabase via
    `ports/contacts.api`; `@ts-nocheck` removido do `Agenda.tsx`; primitivas
    `KpiCard`/`Badge`/`Button`/`useToastNotifications` do `@chronokairo/platform/ui`.
  - Fase 2: `shared/supabase.ts` tipado via `@chronokairo/platform/database`
    (fim do cast `any`; `supabase-client.ts` duplicado removido); repositórios
    alinhados ao schema tipado (mappers de `leads`/`opportunities`, `Json` de
    `customers`, `commercial_proposals` sem o join no insert); `contacts.api`
    virou port de storage (o diretório B2B de Manaus não tem tabela relacional
    no Supabase).
  - Fase 3 (parcial): exclusão de cliente em `Clientes.tsx` restrita a
    `isAdmin`/`isOwner` via `usePermissions` (papel real da org).
  - Fase 4: `health`/`ready`/`version` via `@chronokairo/platform/observability`;
    schema de evento transactional de CRM (`crm`) adicionado ao
    `@chronokairo/platform/events`.
- **Restante (ADR-0005):** emissão de eventos de email transacional vive na
  edge function (`crm-send-marketing-email`) — schema `crm` já disponível no
  platform. RBAC por permissão granular depende do `usePermissions` do platform
  deixar de ser stub (ADR-015 do platform).

- **`legacy/merged/sales/*`** (ADR-0004): código Bun-only excluído do
  `tsconfig.json`; avaliar remoção.
- **ADR-0006 em andamento**: reestruturação hexagonal plana executada via
  `git mv` (65 renames, 10 removes) — `src/domain`, `src/application`,
  `src/infra`, `src/ui`. **Correção concluída**: 26 imports `@/modules/crm/...`
  migrados para `@/domain|application|infra|ui`, relativos re-resolvidos,
  typecheck 0 erros. Storage de browser consolidado no platform/ui (ADR-019);
  código morto removido (organization.service, useOrganizationContext,
  organization.member.types, stub OrganizationSettings).

- **ADR-0007 — Legado thinktrack (Nexus + Forge)** (Aceito, débitos abertos):
  páginas `Formularios`/`OrigemLead`/`Propostas`/`Contratos`/`Calculadora` +
  `application/{propostas,contratos}.api` + `application/legacy/{formularios,origemLead}.api`
  absorvidas de `chronokairo/thinktrack`, marcadas `@ts-nocheck`/`LEGACY`. **Pendente**:
  migrar camada de dados Firestore→supabase/browser-storage, rotear as páginas em `app/`
  e reconciliar `Formularios`/`OrigemLead` com as páginas nativas `marketing/formularios`
  e `marketing/utm`.
- **Rotas de Marketing remanescentes (TODO.md §1 / ADR-0008):** 8 rotas `src/app/marketing/*` ainda residem no CRM contrariando a fronteira de domínio com `chronokairo-marketing`.
- **Contratos no CRM (TODO.md §1):** `contratos.api.ts` pertence ao domínio de `chronokairo-legal`.
- **Leitura direta de dados do people (TODO.md §2.2):** `src/ui/hooks/useCrm.ts` e `src/application/clientes.service.ts` acessam diretamente `employees` e `organization_members`. Migrar para contrato de serviço.
- **Consumo do barramento de eventos (TODO.md §2.2):** ADR-0008 ainda não implementado (0 consumidores em `platform/events`).
- **IA absorvida no `ai` (ADR-0021 do `ai`):** O módulo `src/modules/ai-sales/` (`comercial` e `vendas`) foi transferido para `chronokairo-ai/tools/ai-sales/`. Depreciar e limpar cópias locais.

- 2026-10-07 — [ADR 0010](adr/0010-leads-oportunidades-pipeline.md): separar prospecção, oportunidades e pipeline de vendas; corrigir nomenclaturas e contexto organizacional.

- 2026-10-07 — [0011 — Marketing dedicado](adr/0011-marketing-dedicado.md): transferência das features de marketing do CRM e compatibilidade das rotas.

- 2026-10-07 — [0012 — Fluxos comerciais integrados](adr/0012-sales-workspace.md): leads BANT, pipeline, histórico do cliente, propostas/PDF/rastreamento, cadências, metas/dashboard e gateway comercial do Support.

- 2026-10-07 — [0013 — Conta na sidebar](adr/0013-sidebar-account.md): foto e menu do usuário no rodapé; retirada do indicador de organização ativa e da conta na appbar; publicação por Wrangler.

- 2026-10-19 — [0014 — Build iOS 15 no aparelho](adr/0014-ios15-on-device-build.md): casca nativa WKWebView servindo o export estático via scheme `crm://`, compilada no próprio iPhone (swiftc + ldid) e instalada pelo TrollStore como `com.chronokairo.crm`; sem Xcode/macOS.

## Extração — 2026-10-23

Ver [repositório independente](adr/independent-repository.md). Histórico, fontes,
legados e bibliotecas preservados; tipos passaram. Testes: 39 passaram e 4 falhas
preexistentes. Next compila; export requer configuração Supabase.
