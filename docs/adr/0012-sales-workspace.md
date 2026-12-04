# 0012 — Fluxos comerciais integrados

Data: 2026-10-07. Status: aceito.

As referências de interface passam a orientar sete fluxos reais do CRM, mantendo a identidade ChronoKairo e a separação do Marketing: pipeline com busca/responsável/qualificação; leads com BANT, duplicidades, mesclagem e conversão; clientes com histórico multicanal; cadências; propostas; dashboard comercial; helpdesk.

Leads preservam a proveniência das importações. A mesclagem conserva o registro de origem e um snapshot; não exclui contatos. A conversão é transacional e idempotente, exige classificação PF/PJ e responsáveis válidos da organização. A pontuação BANT atribui 25 pontos por dimensão informada; não representa previsão estatística.

Propostas deixam de abrir a agenda. O documento inclui itens, desconto, pagamento, escopo, cronograma e termos, com ordem de blocos e PDF. O banco recalcula valores. Publicar cria um snapshot com token aleatório, validade e revogação; alterações privadas posteriores exigem nova publicação. Somente `/proposta` e sua forma com barra final dispensam o shell privado. A consulta pública retorna exclusivamente o snapshot por token, e não as tabelas privadas. Uma visita por sessão/token é contada; isso não certifica identidade do destinatário.

Cadências congelam os passos na inscrição, calculam vencimentos por fuso, dias úteis e janela, e criam atividades comerciais. São tarefas manuais: não há disparo automático de WhatsApp/e-mail nem estatísticas fictícias de abertura. Pausar a cadência pausa as inscrições e tarefas; retomadas individuais são explícitas. Resposta encerra o acompanhamento e descadastro impede novas inscrições. Metas passam a ser compartilhadas no Supabase com escrita administrativa; valores antigos do navegador não são importados automaticamente.

O histórico agrega atividades e propostas por cliente/oportunidade, e notas fiscais apenas por documento exato. Negócios ganhos não são apresentados como receita recebida ou LTV. Dashboard deriva fechamentos, ciclo, ranking e motivos de perda das oportunidades, por mês em America/Manaus.

Support mantém a propriedade dos tickets. A migração de gateway adiciona atribuição/SLA/categoria e RPCs comerciais com autenticação, organização e RLS, sem tabela de tickets paralela. Round-robin usa colaboradores ativos; ausência de política de SLA é mostrada explicitamente. Avaliações CSAT vêm de `support_csat_reviews`. As migrações são aditivas e foram aplicadas ao projeto Supabase eufyppwpnxmxeinabwyi.

Validação: 20 testes automatizados; build estático com TypeScript; regressão SQL transacional no banco real com rollback dos registros sintéticos. O teste SQL verifica proveniência, conversão idempotente, opt-out, tarefas sem duplicação, totals, token público/revogação, deduplicação de visitas, atendimento e rejeição entre organizações. Push não comprova deploy do frontend.
