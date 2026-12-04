# Chronokairo CRM — repositório independente

Estas diretrizes complementam as instruções locais preservadas abaixo.
Use Node de `.nvmrc` e pnpm de `packageManager`. Aplicação em src/, bibliotecas
locais em shared/, configuração Next e ambiente em config/. Não depender de um
checkout de ../chronokairo. Projetos legados preservam seus backlogs e licenças.
Supabase é o backend principal; preservar RLS, permissões e isolamento por
organização. Segredos ficam no servidor e fora do Git. Não reintroduzir Firebase/Tauri.
Usar UI canônica local; migrar imports equivalentes da fachada platform sem
substituição cega de aliases/providers. Não criar kits concorrentes.
Preservar alterações simultâneas. Registrar evidências e pendências no TODO e
ADR log. Executar tipos, testes e builds pertinentes; validar UI quando afetada.
Este arquivo não autoriza publicação, deploy nem migrações remotas.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
