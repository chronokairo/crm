export function digitsOnly(value: string | null | undefined): string {
  return String(value ?? '').replace(/\D/g, '');
}

/** "+5511912345678" → "+55 (11) 91234-5678"; "(11) 3000-0000" → "+55 (11) 3000-0000". */
export function formatBrPhone(value: string | null | undefined): string {
  const digits = digitsOnly(value);
  if (!digits) return '';
  const national = digits.startsWith('55') && digits.length >= 12 ? digits.slice(2) : digits;
  if (national.length < 10 || national.length > 11) return String(value);
  const ddd = national.slice(0, 2);
  const rest = national.slice(2);
  const number = rest.length === 9
    ? `${rest.slice(0, 5)}-${rest.slice(5)}`
    : `${rest.slice(0, 4)}-${rest.slice(4)}`;
  return `+55 (${ddd}) ${number}`;
}

/** Link wa.me (só dígitos, com DDI 55). Retorna null se o telefone for inválido. */
export function whatsappUrl(value: string | null | undefined): string | null {
  const digits = digitsOnly(value);
  if (digits.length < 10) return null;
  const full = digits.startsWith('55') && digits.length >= 12 ? digits : `55${digits}`;
  return `https://wa.me/${full}`;
}

/** 14 dígitos → "00.000.000/0000-00"; 11 dígitos → CPF; caso contrário devolve o texto original. */
export function formatTaxId(value: string | null | undefined): string {
  const digits = digitsOnly(value);
  if (digits.length === 14) {
    return digits.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
  }
  if (digits.length === 11) {
    return digits.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
  }
  return String(value ?? '');
}
