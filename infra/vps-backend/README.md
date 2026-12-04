# Backend da VPS (`infra/vps-backend`)

Configuração de infraestrutura que executa o CRM em produção na VPS,
recuperada como está em 2026-10-16 e publicada sem credenciais.

## Conteúdo

- `systemd/` — units `crm-auth.service` (GoTrue) e `crm-postgrest.service`
  (PostgREST), executando como `chronoagent`; as credenciais ficam nos
  `EnvironmentFile` apontados pelas units, **não** neste repositório.
- `nginx/` — virtual host da porta 2053 (TLS via sync de certificado).
- `easypanel/` — `docker-compose.yml` (parâmetros por variáveis de ambiente)
  e `gateway/nginx.conf`.
- `easypanel/initdb/` — snapshot de 41 arquivos SQL usados na inicialização do
  banco. **Não são as migrações canônicas**: 2 deles coincidem com
  `supabase/migrations` (após normalização de fim de linha) e 39 não têm
  contraparte no repositório. A origem canônica é o submódulo
  `packages/chronokairo-database`; reconciliar antes de promover qualquer
  arquivo daqui para migração ativa.
- `scripts/` — `crm-api.sh` (variante sanitizada; a cópia da VPS também
  imprime credenciais via `apikey`/`token` e **não** é publicada) e
  `crm-cert-sync.sh` (depende de `extract-traefik-cert.py`, fora do repo).
- `RUNTIME-ARTIFACTS.md` — inventário de binários (GoTrue/PostgREST) e das 75
  migrações de auth upstream, com SHA-256; nada disso é commitado.

## Limitações conhecidas

- A inicialização é suspeita de dependência de ordenação: SQLs de aplicação
  referenciam `auth.users`/`auth.uid()`, mas `01-init.sh` cria apenas o schema
  `auth` e o GoTrue sobe depois da inicialização. Valide o bootstrap completo
  em ambiente descartável antes de provisionar outro ambiente.
- `nginx-n8n-admin` e `conf/init.sql` (com senhas inline) ficaram fora desta
  publicação por misturarem serviços ou conter segredos.
- Esta recuperação **não** é um deploy nem uma auditoria de segurança completa;
  é a preservação da configuração vigente. Nada aqui foi testado contra o
  ambiente de produção, que continua usando as cópias originais na VPS.

## Datas

`conf/crm-{auth,postgrest}.service` e a cópia em `/etc/systemd/system` são
idênticas byte a byte; publicamos uma só. O mesmo vale para o vhost do nginx.
