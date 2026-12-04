# 0013 — Conta do usuário na sidebar

Data: 2026-10-07. Status: aceito.

O usuário pediu a retirada do bloco de organização ativa e a transferência da conta da appbar para a sidebar, seguindo o padrão do Chat. O rodapé passa a exibir nome, e-mail e avatar da sessão Supabase, usando `user_metadata.avatar_url`, `picture` ou `photoURL`. Sem foto, ou em caso de falha de carregamento, mostra iniciais. Não é criada identidade ou fotografia fictícia.

A appbar conserva os controles de tema e deixa de receber conta/logout. A conta na sidebar mantém a ação de sair, funciona com menu recolhido, fecha por Escape ou clique externo e apresenta falhas de logout sem retirar a possibilidade de tentar novamente. A remoção do indicador visual não altera o contexto organizacional nem as políticas de acesso.

Validação: build estático e 22 testes, incluindo acesso à conta na sidebar recolhida, foto/fallback, saída, erro e fechamento por Escape. O usuário autorizou explicitamente o deploy via Wrangler do CRM e do Marketing; a publicação mantém os destinos existentes, Pages para CRM e Worker OpenNext para Marketing, na conta chronokairo.

## Publicação verificada

CRM: commit `00db051`, publicação Pages `https://6ca82bee.chronokairo-crm.pages.dev`, domínio `https://crm.chronokairo.com.br`. A rota `/dashboard` respondeu HTTP 200, e o bundle público contém `sidebar-account-menu`.

Marketing: Worker `chronokairo-marketing`, versão `04cd6ad2-a23f-4d64-91d4-17a773400a2e`, domínio `https://marketing.chronokairo.com.br`. `/app/marketing`, `/app/fluxos`, `/app/email` e `/api/forms/catalog` responderam HTTP 200 sem erro de manifesto. A correção do empacotamento está no commit `68d9836` do Marketing, ADR 0033; cinco testes de migração passaram.

A publicação do Marketing usou uma cópia do pacote OpenNext validado em `.wrangler/deploy-snapshot-20261007`, pois o checkout recebia alterações simultâneas. As alterações locais preexistentes de funcionalidades foram preservadas e não incorporadas no commit de infraestrutura. O snapshot inclui o estado dessas funcionalidades no momento do build; novas alterações posteriores exigem nova publicação. O build do Marketing mantém a configuração anterior de ignorar erros gerais de TypeScript; a verificação específica da migração passou.
