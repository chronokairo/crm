---
title: Consolidação dos Repositórios de Vendas no Monorepo CRM
status: aceito
date: 2026-09-20
tags: [adr, arquitetura, consolidacao, crm, vendas]
---

# ADR 0003 — Consolidação dos Repositórios de Vendas no Monorepo CRM

## Contexto

O portfólio mantinha **3 núcleos de vendas fragmentados**: `crm`, `sales` e `saleshub`. A [[ADR-0007 do vault]] classificou esse grupo como **FUNDIR** de alto impacto, com direção de convergir para **Sales + CRM** único.

- **Repo canônico escolhido:** `chronokairo/crm` — o mais recente (atualizado 2026-09-04), TypeScript/Next.js, integrado ao ecossistema `@chronokairo/ui`, com arquitetura hexagonal (ver ADRs 0001 e 0002).
- **Decisão:** absorver `sales` (Next.js + Prisma) e `saleshub` (Django) no canônico, **preservando 100% do histórico**, e depois removê-los.

## Decisão

1. **Cada repositório importado como subtree** em `legacy/merged/<nome>/`, preservando histórico completo.
2. **Sem perda de código:** separado por origem para auditoria e eventual extração.
3. **Destino no GitHub:** desativados/removidos após verificação do push.
4. **Regra futura:** o único repositório de vendas ativo é `chronokairo/crm`; novos módulos entram como módulos estruturais.

## Mapeamento de importação

| Repo | Destino | Commits | Branch origem |
|---|---|---|---|
| `sales` | `legacy/merged/sales` | 25 | main |
| `saleshub` | `legacy/merged/saleshub` | 29 | feature/importacao_contadores |

## Alternativas consideradas

- **`git merge --allow-unrelated-histories` na raiz** — rejeitada: colisão de arquivos entre 3 raízes (`package.json`, `README.md`).
- **Subtree por repositório (escolhida)** — preserva histórico, mantém separação por origem e rastreabilidade.

## Consequências

### Positivas

- Fragmentação de vendas eliminada: 3 → 1 repo canônico.
- Histórico completo preservado e rastreável.
- Base consolidada para evoluir o núcleo de venda/CRM único.
- Execução do item P2 da ADR-0007 (CRM/Vendas).

### Negativas e riscos

- Código absorvido é legado (especialmente saleshub/Django divergente do Next.js canônico); promover a `src/modules/` exige revisão.
- Links externos para `sales`/`saleshub` precisam ser atualizados após remoção.

### Acompanhamento

- ⏳ Push para `chronokairo/crm`.
- ⏳ Confirmação humana antes de remover `sales` e `saleshub` dos repositórios originais.

## Relações

- ADR-0007 (vault) — Triagem e Gestão do Portfólio.
- [[../docs/adr/0001-server-runtime-over-static-export|ADR 0001]] e [[../docs/adr/0002-hexagonal-marketing-email-capability|ADR 0002]].