# Contribuindo

Obrigado por considerar contribuir com o Chronokairo CRM!

## Como contribuir

1. Faça um fork deste repositório
2. Crie uma branch a partir de `main`:
   ```bash
   git checkout -b feature/sua-feature
   ```
3. Faça suas alterações e commit:
   ```bash
   git commit -m "feat: descrição da alteração"
   ```
4. Faça push para a sua branch:
   ```bash
   git push origin feature/sua-feature
   ```
5. Abra um Pull Request neste repositório

## Padrões de commit

Usamos commits no estilo Conventional Commits:

- `feat:` — nova funcionalidade
- `fix:` — correção de bug
- `docs:` — alterações na documentação
- `style:` — formatação de código (ponto e vírgula, aspas, etc.)
- `refactor:` — refatoração de código sem mudar comportamento
- `test:` — adição ou correção de testes
- `chore:` — tarefas de manutenção (dependências, CI, etc.)

Exemplo: `feat: adiciona filtro de score mínimo nos leads`

## Regras do projeto

- O CRM permanece focado exclusivamente em **prospecção, reuniões de venda e fechamento de contratos**.
- Não adicione módulos de marketing, helpdesk, faturamento ou ERP.
- Mantenha o código em inglês para variáveis e funções; a documentação e mensagens de erro podem ser em português.
- Todas as rotas devem ter validação com Joi.

## Reportando bugs

Abra uma issue descrevendo:
- O que você esperava que acontecesse
- O que aconteceu de fato
- Passos para reproduzir
- Ambiente (Node.js, SO, etc.)

## Licença

Ao contribuir, você concorda que suas contribuições estarão sob a [MIT License](LICENSE).
