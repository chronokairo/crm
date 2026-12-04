# Chronokairo CRM

CRM focado **exclusivamente** em três frentes de vendas:

1. **Prospecção** — captação, qualificação e gestão de leads
2. **Reuniões de venda** — agendamento, pauta, atas e follow-up
3. **Fechamento de contratos** — propostas, contratos, assinatura e fechamento de negócios

---

## Módulos

### `src/prospecting/` — Prospecção
- Cadastro e qualificação de leads
- Pipeline de prospecção (estágios: novo → contato → qualificado → proposta)
- Pontuação de lead (lead scoring)
- Fonte de origem (indicação, outbound, inbound, evento)

### `src/meetings/` — Reuniões de venda
- Agendamento de reuniões comerciais
- Pauta da reunião e participantes presentes
- Ata e decisões tomadas
- Próximos passos e follow-up automático

### `src/contracts/` — Fechamento de contratos
- Criação de propostas comerciais
- Templates de contrato
- Status de assinatura (pendente → assinado → cancelado)
- Fechamento de negócio (deal closed/won/lost)

---

## Stack

- Node.js + Express
- Joi para validação
- UUID para identificadores
- MIT License

---

## Estrutura

```
src/
├── index.js              # Servidor Express
├── shared/               # Banco de dados e modelos compartilhados
│   ├── database.js
│   └── models.js
├── prospecting/          # Módulo de prospecção (leads)
│   ├── routes.js
│   └── controller.js
├── meetings/             # Módulo de reuniões de venda
│   ├── routes.js
│   └── controller.js
└── contracts/            # Módulo de fechamento de contratos
    ├── routes.js
    └── controller.js
```

## Licença

MIT
