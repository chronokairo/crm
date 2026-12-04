# Changelog

Todas as mudanças notáveis de `crm`.

O formato segue [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e o versionamento [SemVer](https://semver.org/lang/pt-BR/).

## Como este arquivo é mantido

- `## [Não publicado]` acumula o que ainda não tem tag.
- Ao cortar uma tag de release, o bloco `[Não publicado]` vira a versão e um bloco vazio é criado no topo.
- Nomes de commits seguem [Conventional Commits](https://www.conventionalcommits.org/pt-br/): `feat(escopo):`, `fix(escopo):`, `docs:`, `refactor:`, `chore:`.

## [Não publicado]

### 2026-10

**Adicionado**

- **crm**: add iOS 15 on-device build pipeline (native WKWebView shell serving the static export, TrollStore install as `com.chronokairo.crm`)
- **crm**: add native-shell diagnostics overlay (console/fetch hooks, environment probes, session auto-probe via `window.__crmSupabase`)
- **crm**: add redundant diagnostics channels for the native shell (beacons via `crm://app/__diag/` 404s, log persisted in localStorage `__diaglog`, deferred overlay box to avoid React hydration mismatch)

**Corrigido**

- **crm**: persist Supabase session via localStorage in the native shell (iOS 15 WKWebView drops `document.cookie` on custom-scheme origins, hanging the login; iOS 16 works)
- **crm**: fix infinite "secure session" spinner on iOS 15 by pinning Next.js 15.5 (webpack) — Next 16 Turbopack chunks throw `SyntaxError` on the iOS 15 JavaScriptCore at boot, so React never hydrates (works on iOS 16+)

### 2026-09

**Adicionado**

- **ai-sales**: absorb commercial and sales toolsets from kairos
- **crm**: add AuthGuard to layout for unified platform auth
- **crm**: enable pure static export and production deployment to Cloudflare Pages
- **crm**: integrate global refactored ERP sidebar, app switcher and dark theme in root layout
- **crm**: upgrade to Next.js 16 Turbopack, React 19, Pantone Black and White palette with ThemeToggle
- add hexagonal marketing email client
- initial commit for ChronoKairo CRM standalone app
- sync latest refactored architecture and configurations

**Corrigido**

- **crm**: align build with static hosting ADR
- **crm**: complete dark glassmorphism design system, tailwind v4 tokens, font icons and supabase singleton
- **crm**: complete production build optimization and standalone decoupling
- **crm**: preserve server runtime build contract
- **crm**: refine leads status and sources
- **crm**: set tab title to clean name and unify favicon with erp
- resolve shared packages in standalone builds

**Alterado**

- **ui**: adopt centralized @chronokairo/ui/styles.css and resilient build boundaries
- **ui**: simplify authenticated navigation

**Documentação**

- **adr**: registra ADR-0007 sobre desacoplamento do marketing e integração por eventos
- **adr**: registrar debitos tecnicos remanescentes do TODO.md
- **crm**: add ADR log and documentation index
- **crm**: registro da consolidação dos repositórios de vendas (ADR 0003)
- ADR-0005 adocao das capacidades restantes do @chronokairo/platform
- finalize ADR markdown formatting
- padroniza ADR log (docs/ADR_LOG.md) e registra debitos da migracao platform (ADR-0004)
- record shared email architecture

**Manutencao**

- **crm**: absorver sales em legacy/merged/sales preservando histórico
- **crm**: absorver saleshub em legacy/merged/saleshub preservando histórico
- .npmrc allow-git=root — npm >= 12 bloqueia deps git por padrao (EALLOWGIT)

**Outros**

- crm: absorve legado de vendas do thinktrack (Nexus + Forge) em layout hexagonal (ADR-0007)
- crm: conclui ADR-0006 - imports migrados para @/domain|application|infra|ui, typecheck 0; storage do browser via platform/ui (ADR-019) e remocao de codigo morto (organization.service, useOrganizationContext, member.types, stub OrganizationSettings)
- crm: contatos via supabase (ports/contacts.api) + Agenda sem ts-nocheck + UI do platform (KpiCard/Badge/Button/useToastNotifications)
- crm: estrutura hexagonal plana (ADR-0006) - src/domain+application+infra+ui, droga src/modules e subpasta email/ (git mv; imports a corrigir)
- crm: fases 2-4 do ADR-0005 - supabase tipado via platform/database, repos alinhados ao schema, contacts.api como port de storage, health/ready/version via observability, RBAC na exclusao de cliente
- crm: font Material Symbols com eixos wght/FILL (subset PUA dos glifos) + display=swap
- crm: globals.css usa @chronokairo/platform/styles.css (remove @source de packages/ mortos)
- crm: migra dependencias para @chronokairo/platform (auth/ui/sdk unificados)
- crm: recebe DiscordChat (Tauri/web, sem Electron) no dominio de relacionamento
- crm: reestrutura legacy — laciels/mcp para ai, android/capacitor na raiz, saleshub em src/modules (nao-crm, excluido do typecheck)
- crm: remove saleshub (extraido para chronokairo/assets)
- crm: rotas health/ready/version do observability demandam force-static (contrato de export estatico - ADR-0001)
- crm: usa tokens de UI direto do @chronokairo/platform/ui (remove shim src/shared/themes)

### 2026-08

**Outros**

- Sync: update local changes

### 2026-05

**Adicionado**

- add custom Next.js server with Socket.IO support and JWT authentication
- add pages for post-sales, proposals, and prospecting with deal management functionality
- add project overview and structure documentation
- concluir fluxos de conversas, contatos e labels
- enhance ConversationPanel with contact details modal and update TemplatePicker layout
- enhance UI and functionality across various components
- update MobileBottomNav and Sidebar components with new icons and styles

**Corrigido**

- update import statement for PrismaClient in seed script

**Alterado**

- migrate from Vite+Express monorepo to Next.js app

**Manutencao**

- add .gitignore for server dependenchronokairo
- add server dependenchronokairo and database setup
- remove lock and config files
- rename to @chronokairo/sales

**Outros**

- adição de IA no sales

### 2026-04

**Adicionado**

- create admin user with upsert functionality and account linking

**Manutencao**

- **deps**: update @prisma/client and prisma to version 6.19.3; update dotenv to version 17.4.0; update other dependenchronokairo
- add pnpm workspace configuration for client and server packages

### 2026-03

**Adicionado**

- **ui**: full Office-style Ribbon with command bar panels
- **ui**: redesign to Fluent Design with bottom tab bar
- **ui**: replace TabBar with Office-style Ribbon navigation
- add message templates management with CRUD operations
- initial Nosso Chatwoot - React + Node.js rewrite

**Corrigido**

- **ui**: move TabBar to top of dashboard

**Outros**

- style(ui): update TemplatePicker button styles for improved UI consistency

### 2020-07

**Outros**

- Add default empty for None values on client list
- Ajustes de logos e inclusão de links de produção no sidebar
- Correção dos arquivos de template do site.

### 2020-06

**Outros**

- Add support to material pro bootstrap 4 template
- Ajuste de template, tela de clientes e component tag
- Finalizada integração do toast e retorno de validação do form  de importação
- Implementação da novaela de importação de contadores
- Inclusão de diversas features e melhorias
- Nova interface de importação de contadores

### 2020-05

**Outros**

- Ajuste de elementos no template
- Arquivos de template integrados
- Corrige o HINT de conexão do MySQL
- Exclusão de elementos que não serão utilizados nesse trabalho
- Merge branch 'feature/login'
- Módulo home adicionado para testar os redirecionamentos da autenticação
- Template bootstrap admin based integrated.

### 2020-04

**Outros**

- add OAuth2 suport to project
- Últimas alterações de teste para o deploy no wamp 2.5

### 2020-03

**Outros**

- Setting & wsgi updates

### 2020-02

**Outros**

- Excluding venv folder from version control
- Implementação do endpoint de entrada de contadores
- Implementação do módulo de importação de contadores
- Removing .idea folder from version control
- Revisão e melhorias da iplementação dos contadores
- Unit tests persistencia de contadores

### 2020-01

**Outros**

- Commit Inicial
- Custom user module and LDAP (AD) auth working
- ISConexxao com o banco de dados legado e migraçcao do cÃodigo de importaÃcao de contadores.
- Integração do código importação de contadores.

## Como gerar a próxima entrada

```bash
# 1. adicione a mudança ao bloco [Não publicado], por tipo
# 2. ao publicar a release, converta o bloco em versão:
git tag -a v0.1.0 -m "v0.1.0" && git push origin v0.1.0
# 3. crie a release no GitLab para publicar as notas
glab release create v0.1.0 --notes CHANGELOG.md --project https://gitlab.com/chronokairo/crm
```

Branch padrão: `main` · Repositório: https://gitlab.com/chronokairo/crm
