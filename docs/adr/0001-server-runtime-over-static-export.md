# ADR-0001 — Exportação estática como contrato de publicação

## Status

Aceito em 2026-09-03.

## Contexto

O contrato central da plataforma define Cloudflare Pages e custo operacional zero para os frontends. O CRM precisa preservar esse destino sem ocultar erros TypeScript.

## Decisão

O CRM mantém `output: 'export'`, imagens não otimizadas pelo runtime e validação TypeScript habilitada. Endpoints dinâmicos de saúde e integração pertencem a serviços de backend separados; não podem ser simulados pelo artefato estático.

## Consequências

O diretório `out/` é publicável no Cloudflare Pages. Funcionalidades que exijam servidor devem ser expostas por uma API independente e consumidas pelo frontend.
