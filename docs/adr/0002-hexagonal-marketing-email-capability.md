# ADR-0002 — Capacidade hexagonal de email de marketing

- **Status:** Aceito
- **Data:** 2026-09-04

## Contexto

O CRM é publicado como site estático e não pode receber a chave do provedor de email. Campanhas também exigem consentimento, autorização por organização, idempotência e auditoria.

## Decisão

O CRM define seu contrato e caso de uso no bounded context de marketing. O envio é executado por uma Supabase Edge Function organizada em arquitetura hexagonal:

```text
HTTP adapter -> SendMarketingEmail -> ports -> Supabase/Resend adapters
```

O caso de uso não conhece Supabase, Resend, HTTP ou variáveis de ambiente. O adapter Resend recebe uma chave somente de envio e remetente fixo. Destinatários são resolvidos no servidor a partir de IDs pertencentes à organização e somente quando possuem consentimento `subscribed`.

## Invariantes

- JWT validado no Supabase;
- papel `owner` ou `admin` ativo na organização;
- máximo de 50 destinatários únicos por requisição;
- nenhum endereço arbitrário ou remetente vindo do navegador;
- apenas templates publicados no Resend;
- idempotência por organização e chave da campanha;
- registro de sucesso ou falha sem expor detalhes internos ao cliente;
- segredo `RESEND_API_KEY` exclusivamente no ambiente da Edge Function.

## Consequências

O provedor pode ser trocado por SMTP ou outro adapter sem alterar o domínio e o caso de uso. Outros produtos consomem a capacidade por contratos próprios; não importam o adapter do CRM.
