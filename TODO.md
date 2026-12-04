
## Extração para chronokairo/crm

- [x] Preservar histórico e preparar repo independente com bibliotecas locais.
- [x] Migrar 37 arquivos de UI para entradas canônicas e retirar platform.
- [x] Validar instalação frozen offline (scripts ignorados), builds das bibliotecas
  e typecheck da aplicação.
- [x] Comparar testes com a origem: 39 passaram e 4 falharam em ambos os repos.
- [ ] Configurar Supabase em .env.local e concluir export estático: compilação
  Next passou; prerender de /comercial/abordagens exige configuração ausente.
- [ ] Corrigir falhas preexistentes: 2 arquivos de teste carregam cliente sem
  configuração Supabase e 2 casos do SidebarAccount falham com React indefinido.
- [ ] Validar navegação, aparência desktop/mobile, acessibilidade e integrações reais.
- [ ] Revisar scripts ios:* herdados: ios/ não estava presente no módulo original;
  clientes nativos exigem composição própria e validação no host apropriado.
- [ ] Confirmar criação/acesso ao repo remoto e publicar quando solicitado.

### Pendências transferidas do monorepo

- [ ] Migrar componentes para UI canônica e unificar shells platform,
  ui/components e ai-sales conforme as features forem integradas.
- [ ] Migrar markup utilitário antes de retirar Tailwind e ponte config/theme.css;
  verificar manifestações, configurações, fontes CDN e lockfiles.
- [ ] Migrar ou arquivar explicitamente legados docs/legacy/vendas,
  ai-sales/comercial e vendas, sem esconder ocorrências.
- [ ] Aplicar DDD seletivo por feature: APIs públicas, domínio puro, casos de uso,
  portas/adaptadores, propriedade de dados e autorização por organização.

Referências históricas apps/crm e modules/crm correspondem agora à raiz deste
repo. A extração não conclui migrações de UI, dados ou clientes nativos.
