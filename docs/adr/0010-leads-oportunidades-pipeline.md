# ADR 0010 — Leads, oportunidades e pipeline de vendas

- Data: 2026-10-07
- Estado: implementado

Leads e oportunidades exibiam a mesma carteira, com título de funil na tela de prospecção. O Kanban usava etapas fictícias quando não havia configuração e podia misturar totais de diferentes funis.

Leads permanece como cadastro e qualificação PF/B2B. Oportunidades passa a listar negociações reais do Supabase, incluindo abertas, ganhas e perdidas, com busca e mudança de etapa. Pipeline de vendas e a página inicial exibem o Kanban dessas mesmas oportunidades abertas, com seletor de funil. As duas visualizações compartilham operações e formulário. Não foi criada cópia dos dados nem excluído registro.

Usar somente funis e etapas persistidos, bloquear cadastro sem configuração válida e validar clientes e responsáveis da organização. Totais são restritos ao funil selecionado e a previsão ponderada usa a probabilidade da oportunidade. Oportunidades com etapa indisponível são sinalizadas e permanecem na lista para correção. Leituras vazias limpam os dados anteriores; falhas são apresentadas; respostas antigas e mutações de outra organização não substituem a carteira atual. Atualização e exclusão filtram organização e ID.

Nomes alinhados: Leads, Oportunidades, Pipeline de vendas, Nova oportunidade, Acompanhamentos e Qualificação de leads. O cabeçalho de leads deixa de se chamar pipeline.

Validação: 12 testes de domínio, UI e adapters, TypeScript e build estático de 32 rotas. Sem alterações de dados de produção durante a validação. Não foi executado deploy manual.
