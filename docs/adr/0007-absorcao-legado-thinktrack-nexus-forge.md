# ADR-0007 — Absorção do legado de Vendas/CRM do thinktrack (Nexus + Forge)

- **Data:** 2026-09-24
- **Status:** Aceito (débitos abertos — reconciliação pendente)
- **Borderó:** CRM

## Contexto

O `chronokairo/thinktrack` abrigava os módulos **Nexus** (CRM/Vendas) e **Forge**
(Propostas & Contratos). A maior parte do Nexus (Leads, Clientes, Agenda, Funil,
Follow-ups, Campanhas) já havia sido portada para o CRM com camada de dados
browser-storage/supabase (ADRs 0005/0006). Ficaram fora: as páginas `Formularios` e
`OrigemLead` (com suas APIS Firestore, modelos divergentes das páginas nativas
`marketing/formularios` e `marketing/utm`) e todo o `Forge` (`Propostas`, `Contratos`,
`Calculadora`), cuja rota nativa `/propostas` ainda é placeholder (`CrmPropostasLayout`
renderiza `AgendaPage`).

Junto com ADR-0003 do thinktrack, decidiu-se tirar o domínio de vendas de lá de vez e
abrigar o legado aqui, em layout hexagonal.

## Decisão

1. **Mover os arquivos crus (sem reescrita), já em layout hexagonal plano:**

   | Origem (thinktrack) | Destino (crm) |
   | :-- | :-- |
   | `nexus/pages/Formularios.tsx`, `OrigemLead.tsx` | `src/infra/http/pages/` |
   | `forge/pages/Propostas.tsx`, `Contratos.tsx`, `Calculadora.tsx` | `src/infra/http/pages/` |
   | `forge/services/propostas.service.ts` | `src/application/propostas.api.ts` |
   | `forge/api/contratos.api.ts` | `src/application/contratos.api.ts` |
   | `nexus/api/formularios.api.ts`, `origemLead.api.ts` | `src/application/legacy/` |

2. Os arquivos portados são marcados `// @ts-nocheck` + cabeçalho `// ─── LEGACY ───`
   com o débito, e recebem os swaps mínimos para o padrão do repo (`'use client'`,
   `T` de `@chronokairo/platform/ui`, imports `@/application/...`).

## Consequências (débito técnico registrado)

- **Camada de dados**: AS APIS portadas (`propostas.api`, `contratos.api`,
  `application/legacy/*`) continuam apontando para **Firestore** (dependência que este
  repo não tem). Pendente: migrar para supabase/browser-storage e atualizar as páginas.
- **Roteamento**: as páginas portadas ainda não têm rota em `app/`; `/propostas` via
  `CrmPropostasLayout` segue placeholder até o wiring.
- **Reconciliação de features**: `Formularios`/`OrigemLead` portadas duplicam
  conceitualmente as páginas nativas `marketing/formularios` e `marketing/utm` — os
  modelos de dados divergem (Briefing/Proposta/NPS vs contato/orçamento/suporte;
  canais com métricas Firestore vs enums) e exigem decisão de unificação.
- **Baseline de typecheck**: erros pré-existentes (não relacionados ao port) em
  `src/infra/http/pages/Clientes.tsx` e `src/ui/components/CrmContatosLayout.tsx`
  (API do platform). Os arquivos legados não acusam erros novos.
- `next build` no ambiente de sandbox pode apresentar SIGBUS do SWC; verificação via
  `tsc --noEmit`.