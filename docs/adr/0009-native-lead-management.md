# ADR 0009 — Gestão nativa de leads PF/B2B

- Data: 2026-10-07, America/Manaus.
- Estado: implementada em branch para revisão.

## Problema

As carteiras importadas no Supabase não estavam separadas na interface. Novo Lead era um botão sem ação; faltavam edição, alteração de status e atividades persistidas. A rota oportunidades lia outra lista no armazenamento local, falhas de leitura pareciam lista vazia e o painel de detalhes desaparecia no celular.

## Decisão

Manter leads como fonte canônica no Supabase e usar as capacidades existentes de cliente, autenticação, organização e estilos da Platform. Regras do domínio CRM (classificação, validação, preservação de fontes, observações e busca) ficam em src/domain/lead-management.ts; adapters de leads e atividades em infra/supabase; hook e componentes em ui. Nenhuma nova tabela, credencial pública privilegiada ou contorno de RLS.

Classificação explícita via notes.market/person_type, compatível com a importação existente. Usar empresa/documento apenas como fallback; nomes ambíguos continuam sem classificação. PF não recebe empresa nem Tier C por falta de dados. Editar observações preserva fontes, turmas e demais metadados. A UI apresenta texto e fontes, sem despejar JSON bruto.

Cadastro/edição têm formulário com validação, feedback de erro, confirmação de persistência pelo retorno do Supabase e escopo organizacional. Detalhes permitem alterar status e registrar Call/Meeting/Email/Note/Task com usuário autenticado. A mudança de status gera uma nota; são duas operações existentes, sem alegação de atomicidade: se o histórico falhar, mostrar que o status foi salvo e o registro da mudança falhou. A atividade confirma primeiro que o lead pertence à organização.

Leitura paginada em lotes de 500 com ordenação determinística evita truncar a carteira no limite padrão de mil linhas. Busca inclui e-mail, documento, telefone e nomes sem diferença de acentos. Filtros PF/B2B/pendentes, tier, segmento e status, com paginação de tela. Atualização/exclusão filtram organização e ID; exclusão sem retorno não pode parecer concluída. Requisições de leitura antigas não podem substituir o estado após trocar organização.

/leads, / e /oportunidades passam a usar a mesma gestão nativa. Detalhes abrem como painel móvel e lateral no desktop. O legado de ai-sales, já transferido ao produto AI e sem imports ativos no CRM, fica fora do typecheck do produto; remover ignoreBuildErrors torna o build responsável pelo código ativo. Os arquivos legados permanecem preservados.

## Validação e limites

Testes de domínio, UI e adapters verificam metadados preservados, validação, PF/B2B, busca por e-mail, formulário/salvamento/erro, escopo da organização, exclusão sem linha afetada, leitura além de mil registros, status e atividades, e propagação de erro de leitura. TypeScript e build estático passam. UI conferida com dados fictícios em desktop e viewport 390×844, sem contatos externos ou exclusão de leads reais.

A página publicada exige sessão autenticada; essa revisão não substitui teste autenticado em produção. Não houve merge ou deploy. A planilha ASO/ESO solicitada posteriormente é lista de nomes: sua importação operacional preserva fontes e trata registros ambíguos como pendentes, sem inventar contatos, documentos ou classificação PF.
