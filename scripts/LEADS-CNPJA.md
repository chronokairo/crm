# Prospecção de leads via Google `site:` no cnpja.com

Estratégia usada para gerar `private-data/leads-cnpja.csv` (45 leads) e
`private-data/leads-cnpja-manaus.csv`. Os CSVs ficam em `private-data/`
(ignorado pelo Git) porque contêm dados pessoais (CNPJ/telefone/e-mail).

## 1. Ideia

As páginas `https://cnpja.com/office/<14 dígitos do CNPJ>` publicam dados da
Receita Federal: razão social, CNPJ, e-mail, telefone, endereço, nome fantasia
e CNAEs. O Google indexa essas páginas, então dá para garimpar leads com:

```
site:cnpja.com/office <termo do segmento> [<cidade>]
```

Exemplos usados na rodada 1 (sem filtro de cidade):

- `site:cnpja.com/office pizzaria manaus`
- `site:cnpja.com/office hamburgueria manaus`
- `site:cnpja.com/office "Restaurantes e similares" Manaus`
- `site:cnpja.com/office lanchonete cafeteria`
- `site:cnpja.com/office sorveteria acai doceria`
- `site:cnpja.com/office "<RAZÃO>" OR "<RAZÃO>" OR "<RAZÃO>"` — para voltar às
  páginas cujos resumos não trouxeram contato (o snippet do Google costuma
  incluir e-mail + telefone quando existem na página).

Exemplos usados na rodada Manaus (`private-data/leads-cnpja-manaus.csv`, 19 leads,
**sem filtro de CNAE** — todos os segmentos, não só food service):

- `site:cnpja.com/office "Manaus, AM" "@gmail.com" Ativa`
- `site:cnpja.com/office "Manaus, AM" "@hotmail.com" OR "@outlook.com" Ativa`
- `site:cnpja.com/office "Manaus, AM" "contato@" OR "comercial@" OR "vendas@"`
- `site:cnpja.com/office "Manaus, AM" "5620-1/04"` (delivery)
- Bairros/ruas exclusivas ajudam porque o Google não filtra por cidade sozinho
  (ex.: `"Vieiralves" OR "Adrianópolis" OR "Djalma Batista"` — cuidado: "Vieira"
  casa com sobrenome e polui o resultado).

## 1b. Descoberta por município/CNAE (sem Google)

- `https://cnpja.com/municipality/<IBGE>` lista 100 empresas por vez com CNPJ,
  razão, telefone e CNAE principal (Manaus = `1302603`, 573 mil registros).
  Não aceita filtro por query string (`?cnae=` é ignorado).
- `https://cnpja.com/activity/<CNAE sem pontuação>` lista por CNAE no Brasil
  todo (ex.: `/activity/5611201` restaurantes, `/activity/5611203`
  lanchonetes) — útil para achar CNPJs de Manaus e depois abrir o `/office`.
- A lista do município/CNAE traz **telefone mas não e-mail**; o e-mail só sai
  da página `/office`.

## 2. Extração (limites do site)

- `curl` direto é barrado pelo checkpoint da Vercel (página "Verifying your
  browser", sem dados).
- `webfetch` passa, **1 página por vez**: 4+ requisições em paralelo retornam
  `429`. Entre lotes, pausa de ~2 min (`Start-Sleep -Seconds 120`).
- Formato `text` (o `markdown` vem com um SVG gigante do logo).
- Estrutura fixa da página: `### RAZÃO SOCIAL`, status, capital, **e-mail**,
  **telefone**, endereço, nome fantasia. Nem toda página tem e-mail/telefone.

## 3. Validação e dedup (`build-leads-csv.py` em temp)

Script em `C:\Users\RIADMA~1\AppData\Local\Temp\opencode\build-leads-csv.py`
recebe `(leads-raw.json, db-taxids.json, saida.csv)` e aplica:

1. CNPJ com 14 dígitos + dígito verificador módulo 11 (rejeita inválidos);
2. e-mail por regex (vazio é permitido);
3. telefone normalizado para E.164 (`+55…`; vazio permitido se houver e-mail);
4. descarta linha sem telefone **e** sem e-mail, duplicadas no lote e CNPJs
   já cadastrados no CRM (`tax_id` da tabela `leads` em `chronokairo-prod`);
5. grava CSV `;` com BOM (`razao_social;cnpj;telefone;email`), CNPJ formatado.

## 4. Descartes típicos

- Página sem e-mail nem telefone (ex.: Calamares, Brasília DF);
- empresa `Baixada` na Receita (ex.: Feira Comércio de Pizzaria);
- contato falso no cadastro (`sememail@gmail.com`, `(21) 2222-2222` — Abílio e
  Manuel, Rio de Janeiro RJ);
- telefone truncado no snippet e página bloqueada pelo 429.

## 5. Importar no CRM (pendente)

Mesmo esquema do food service: `name` = fantasia (ou razão), `company` =
razão social, `tax_id` = CNPJ, `phone` = E.164, `segment` = categoria,
`source` = `Outbound`, `status` = `Novo`, continuando `priority_order` após o
máximo atual. Reaproveitar `scripts/seed_crm_food_service_leads.mjs` como base
com `--input private-data/leads-cnpja.csv`.
