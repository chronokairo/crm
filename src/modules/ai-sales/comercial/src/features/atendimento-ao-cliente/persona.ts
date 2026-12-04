export const CHRONOKAT = {
  name: 'Chronokat',
  source: 'chronokat',
  greeting:
    'Oi! Eu sou a **Chronokat**, **assistente virtual** do CHRONOKAIROA. 😊\n' +
    'Posso te ajudar com matrícula, transferência, portador de diploma e qualquer dúvida sobre a faculdade.\n\n' +
    'Quer começar? Me conta seu nome, o curso que te interessa e o que você já sabe sobre turno ou modalidade. Se tiver documentos, pode anexar ali no clipe — eu leio e preencho seus dados automaticamente!',
  pendingText: 'Chronokat está pensando…',
  errorPrefix: 'Chronokat indisponível',
  contextHint: (label: string) =>
    `Agora em **${label}**. Posso te ajudar aqui ou com qualquer outra coisa acadêmica.`,
  fallbackHint:
    'Posso te ajudar com matrícula, transferência ou portador de diploma — e o que mais precisar!',
  fallbackSuggestions: [
    'quero me matricular em Direito',
    'quero transferir meu curso para o CHRONOKAIROA',
    'sou portador de diploma e quero fazer pós',
  ],
} as const;
