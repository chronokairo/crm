# Enriquecimento empresarial de Manaus

Leads e clientes representam empresas. Pessoas físicas são contatos ou
integrantes do quadro societário, com vínculo à empresa em `company_partners`.
Registros legados são preservados em `leads`/`customers` para manter referências
e histórico; `record_type` separa a carteira comercial das filas de revisão.

- `company`: empresa identificada por empresa preenchida ou documento empresarial.
- `person_review`: pessoa física sem vínculo empresarial confirmado.
- `linked_person`: pessoa física vinculada ao quadro societário de uma empresa.
- `identity_review`: cadastro cuja identidade empresarial precisa de confirmação.

Todas as leituras comerciais devem filtrar `record_type = company`. Pessoas em
revisão e vínculos societários aparecem em `/contatos`. Um nome igual, sozinho,
não permite vincular um registro antigo a um sócio: o lote compara também os
dígitos disponíveis do CPF com o documento já existente no CRM. Não se coletam
documentos pessoais novos nem se atribuem os contatos da empresa ao sócio.

## Preparar outro lote

Os scripts usam a organização configurada em seus arquivos. Revise-a antes de
utilizar em outra organização. Gere novos snapshots em
`private-data/manaus-enrichment/`, nunca reutilize um snapshot anterior à aplicação:

- `snapshot.json`: resultado JSON do Supabase contendo `rows[0].leads`, com
  id, organization_id, name, company, email, phone, tax_id, segment, location,
  city, region, country_code, geography_source, record_type, notes e updated_at.
- `customers-full-snapshot.json`: resultado JSON contendo `rows[0].customers`,
  com os clientes completos da mesma organização.
- `discoveries.json`: candidatos revisados com lead_id, cnpj e url da evidência.
  E-mail e telefone de fontes adicionais precisam de evidência explícita.

Execute `python scripts/fetch_manaus_registry.py` para preencher o cache público
e `python scripts/enrich_manaus_companies.py` para preparar `plan.json`,
`summary.json` e `apply.sql`. Revise os registros e fontes antes de executar
`supabase db query --linked -f private-data/manaus-enrichment/apply.sql`.
O SQL bloqueia as linhas e aborta integralmente se o snapshot tiver mudado.
Contatos preenchidos são preservados; CNPJs inativos e identidades divergentes
ficam fora do enriquecimento automático. Mudanças em localização estruturada
devem atualizar `geography_updated_at` para preservar os campos ao completar
o endereço original na mesma operação.

Snapshots, respostas públicas, evidências, planos e verificações ficam em
`private-data/`, ignorado pelo Git. Preserve o diretório do lote aplicado antes
de preparar outro, para manter a trilha de auditoria e o backup dos valores.

## Segundo lote por CNPJ

`discover_cnpj_batch.py` consulta o snapshot separado em
`private-data/cnpj-batch-2/snapshot.json` (`rows[0].snapshot`, contendo leads,
partners e customers). Extrai documentos com dígitos verificadores válidos e
cruza nomes completos únicos com o diretório histórico oficial da Suframa.
Esse diretório serve apenas para descobrir a identidade; os dados de endereço
e situação são recuperados pelo CNPJ na BrasilAPI.

`enrich_cnpj_batch.py` gera um plano e SQL transacional nesse mesmo diretório.
O país BR é inferido somente de CNPJ validado com UF brasileira no cadastro.
Preenche campos vazios, preserva localização manual e contatos existentes.
Empresas inativas não são promovidas da fila de revisão. Candidatos conflitantes
e nomes divergentes ficam pendentes. O QSA é armazenado como vínculo de pessoa
à empresa, com identificação de registros legados somente por nome e CPF
compatíveis. Revise o plano antes de aplicar o SQL e guarde o snapshot do lote.
