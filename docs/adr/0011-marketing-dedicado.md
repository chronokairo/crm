# Migração de marketing do CRM — 2026-10-07

As nove rotas `/marketing` do CRM passam a ter proprietário em `chronokairo/marketing`, em `/app/marketing`. O antigo dashboard repetido dá lugar a seções específicas: visão geral, campanhas, formulários, landing pages, UTM, pontuação, atribuição, tracking e WhatsApp. Os módulos existentes `/app/forms`, `/app/landing-pages`, `/app/email`, `/app/whatsapp` e demais permanecem intactos.

A UI importada está em `src/tools/web/marketing`, como adaptador de entrada. Contratos e caso de uso de e-mail ficam em `src/core/marketing`; transporte e composição em `src/adapters/email`, com cliente autenticado injetado. O nome remoto `crm-send-marketing-email` é preservado por compatibilidade; mudar o nome exige migração coordenada da função, fora desta alteração. Nenhuma função foi implantada ou invocada nesta migração.

Dados das telas importadas são demonstrativos, identificados na interface. A importação não transforma sugestões ou indicadores fictícios em integrações ativas. O componente de aprovação antigo é preservado como fonte, mas não conectado a ações reais. Não foram movidas tabelas, credenciais ou leads. A integração assíncrona marketing/CRM do ADR 0008 mantém seu contrato; não é criada nova integração neste passo.

CRM mantém nove páginas pequenas de encaminhamento com query/hash preservados. `NEXT_PUBLIC_MARKETING_APP_URL` configura a origem do destino (default `https://marketing.chronokairo.com.br`); deve apontar ao host efetivamente publicado antes do rollout. O seletor de aplicativos disponibiliza Marketing. O menu comercial deixa de hospedar campanhas.

Publicação coordenada: publicar e verificar primeiro `/app/marketing` no Marketing, configurar a origem do destino no CRM e somente então publicar o CRM. Push não comprova publicação do domínio.

## Validação

CRM: 13 testes, TypeScript e build estático passaram. Marketing: cinco testes de migração, type-check específico das telas/contratos/adapters e build Next.js passaram; visão geral, campanhas e formulários conferidos no navegador local. As nove novas rotas constam no build. Dependências já importadas pelo layout e Platform (Firebase, React Router, toast, sonner e class-variance-authority) foram declaradas, e o lockfile foi sincronizado.

O type-check geral do Marketing ainda apresenta 211 diagnósticos em código anterior/legado; nenhum nos arquivos migrados. O build do Marketing já tinha ignoreBuildErrors habilitado, preservado nesta mudança. A aprovação da migração é específica ao escopo verificado e não representa type-check geral verde. Não houve deploy manual ou envio de campanhas.
