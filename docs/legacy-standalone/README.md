# Chronokairo CRM

Repositório independente: https://github.com/chronokairo/crm

```sh
nvm use
pnpm install --frozen-lockfile
cp .env.example .env.local
pnpm dev
```

Configure Supabase e os provedores necessários em `.env.local` sem versionar
segredos. `pnpm build` compila as bibliotecas locais e exporta a aplicação Next;
`pnpm typecheck` verifica tipos e `pnpm test` executa os testes existentes.
`shared/` contém snapshots locais das bibliotecas necessárias; `config/` preserva
configuração web e a ponte de estilos. Projetos aninhados mantêm instalação própria.
Migrações Supabase incluídas não foram executadas por esta extração.
Consulte docs/adr/independent-repository.md e TODO.md.

## Documentação anterior

# @chronokairo/crm

Gestão comercial, leads, oportunidades de vendas, pipelines e automação de
mensageria com arquitetura hexagonal.

## Stack

- Next.js (App Router) + React
- TypeScript
- Tailwind CSS
- Capacitor (build mobile em `android/`)
- iOS 15: casca nativa WKWebView (em `ios/`, compilada no próprio aparelho)
- npm

## Scripts

| Script | Descrição |
| :--- | :--- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm start` | Serve o build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript sem emitir |
| `npm run ios:stage` | Export estático + payload iOS (`ios/Payload/`) |
| `npm run ios:icons` | Gera ícones iOS a partir do favicon |
| `npm run ios:build` | Compila, instala e abre o CRM no iPhone |

## Arquitetura

O módulo segue arquitetura hexagonal, com domínio e casos de uso
independentes de infraestrutura:

```
src/domain/          entidades e regras de negócio
src/application/     casos de uso e portas
src/infra/           adapters (banco, mensageria, APIs externas)
src/ui/              componentes de apresentação
```

Regras de contribuição específicas do repositório estão em
[`AGENTS.md`](AGENTS.md) e no dossiê em `_dossie_crm.md`.

## Uso

```bash
npm install
npm run dev
```

## Padrão do grupo

[`CONTRIBUTING.md`](CONTRIBUTING.md) para fluxo de trabalho e commits,
[`SECURITY.md`](SECURITY.md) para vulnerabilidades,
[`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) para conduta. Código
proprietário — ver [`LICENSE`](LICENSE). Histórico em
[`CHANGELOG.md`](CHANGELOG.md).
