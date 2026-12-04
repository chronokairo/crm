# ADR-0008 — Desacoplamento do Marketing e Integração via Barramento de Eventos

- **Data:** 2026-09-24
- **Status:** Aceito
- **Escopo:** `chronokairo/crm`, `chronokairo/marketing`

---

## 1. Contexto

Com a consolidação do `chronokairo/marketing` em repositório e aplicativo Next.js próprio (ADR-0030 do marketing), o CRM precisa delimitar estritamente sua fronteira de domínio. Historicamente, componentes de atração e campanhas acabavam se misturando às rotas comerciais do CRM.

---

## 2. Decisão

1. **CRM Exclusivo para Vendas e Contas:**
   - O domínio do CRM encerra-se em: Gestão de Contas, Clientes, Oportunidades (`deals`), Pipeline Comercial e Pós-Venda.
   - Atividades de atração, landing pages e gestão de redes sociais são de responsabilidade do `chronokairo/marketing`.

2. **Integração Assíncrona por Eventos:**
   - O CRM passa a receber novos leads e respostas de campanhas exclusivamente por meio de eventos no barramento da plataforma (`@chronokairo/platform/events`):
     ```text
     Marketing: lead.captured -> Event Bus -> CRM: lead.created / deal.opened
     ```
   - Não há compartilhamento de tabelas ou acesso direto ao banco de dados do Marketing pelo CRM.

---

## 3. Consequências

- **Domínio Limpo:** O modelo de dados do CRM foca na conversão comercial, sem tabelas ou lógicas de campanhas sociais.
- **Resiliência:** Instabilidades no pipeline de publicação de marketing não afetam a operação dos vendedores no CRM.
