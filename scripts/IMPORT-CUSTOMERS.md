# Importação administrativa

O repositório não contém registros de clientes. Forneça JSON privado por
`node scripts/seed_crm_real_clients.mjs --input /fora/do/repositorio/clientes.json`.
Por padrão apenas valida e informa a quantidade, sem carregar credenciais.

Para aplicar, configure `CRM_SEED_ADAPTER_MODULE` com caminho local de um módulo
administrativo que exporte `db` (porta Firestore batch/collection) e use `--apply`.
Não colocar credenciais no JSON, no módulo versionado ou nos logs.
Também é permitido `private-data/`, ignorado pelo Git.

Os registros reais removidos da árvore atual continuam no histórico anterior.
A remoção de histórico e caches exige uma operação coordenada sobre clones,
forks e backups; este patch não reescreve o histórico remoto.
