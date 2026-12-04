# CRM em repositório independente

- Data: 2026-10-23
- Decisão: instrução do proprietário para extrair modules/crm para ../crm,
  com remoto https://github.com/chronokairo/crm.git.

Preservar histórico filtrado, aplicação, testes e legados. Bibliotecas necessárias
ficam como snapshots locais em shared/, com dependências workspace próprias.
Configuração Next, ambiente, polyfills, estilos e migrações passam a ser locais.
Não depender do checkout do monorepo nem sincronizar snapshots automaticamente.
Consolidar imports equivalentes para bibliotecas canônicas; aliases ainda usados
podem manter compatibilidade até seus consumidores serem migrados.
A extração não conclui migrações de UI/DDD ou dados e não altera bases remotas.
Configurar origin não comprova criação ou publicação no GitHub.

## Validações

Instalação frozen offline com scripts ignorados, compilação das bibliotecas e
verificação de tipos passaram. Trinta e sete arquivos migrados para UI canônica;
a fachada platform foi retirada. Testes mantiveram o resultado original:
39 passaram e 4 falharam (configuração Supabase ausente e React indefinido).
Compilação Next passou; export parou no prerender por falta de configuração
Supabase em /comercial/abordagens. Nenhum erro foi suprimido para obter sucesso.
Fluxos visuais, integrações reais e clientes nativos continuam pendentes.
