// Regras do domínio de ICP (Perfil de Cliente Ideal) — mantidas livres de
// infraestrutura para teste unitário; a persistência fica em infra/supabase.
export interface IcpValue {
  name: string;
  icon: string;
  pain: string;
  offer: string;
  ticket: string;
  fit_signals: string[];
}

/** Divide sinais de fit separados por vírgula/quebra de linha, normalizando e deduplicando. */
export function parseSignals(raw: string): string[] {
  const seen = new Set<string>();
  const signals: string[] = [];
  for (const piece of raw.split(/[,\n]/)) {
    const signal = piece.trim();
    if (!signal || seen.has(signal)) continue;
    seen.add(signal);
    signals.push(signal);
  }
  return signals;
}

/** Valida e normaliza um ICP antes de salvar; lança Error com mensagem acionável. */
export function validateIcp(input: IcpValue): IcpValue {
  const name = input.name.trim();
  if (!name) throw new Error('Informe o nome do ICP.');
  if (name.length > 120) throw new Error('O nome do ICP deve ter no máximo 120 caracteres.');
  const icon = input.icon.trim();
  if (!icon) throw new Error('Informe o ícone do ICP.');
  const fit_signals = [...new Set(input.fit_signals.map(s => s.trim()).filter(Boolean))];
  return { name, icon, pain: input.pain.trim(), offer: input.offer.trim(), ticket: input.ticket.trim(), fit_signals };
}
