import { COUNTRY_CODES, normalizeCity, normalizeRegion } from './geography';

export interface BranchInput {
  name: string; tax_id: string; country_code: string; city: string;
  region: string; address: string; email: string; phone: string;
}
export function validCnpj(value: string) {
  const d = value.replace(/\D/g, '');
  if (d.length !== 14 || /^(\d)\1+$/.test(d)) return false;
  return [12, 13].every(n => {
    const weights = n === 12 ? [5,4,3,2,9,8,7,6,5,4,3,2] : [6,5,4,3,2,9,8,7,6,5,4,3,2];
    const rest = weights.reduce((sum, weight, i) => sum + Number(d[i]) * weight, 0) % 11;
    return Number(d[n]) === (rest < 2 ? 0 : 11 - rest);
  });
}
export function normalizeBranch(input: BranchInput, parentDocument = '') {
  const country = input.country_code.trim().toUpperCase();
  if (!input.name.trim()) throw new Error('Informe o nome da filial.');
  if (input.name.trim().length > 200) throw new Error('O nome deve ter até 200 caracteres.');
  if (!COUNTRY_CODES.includes(country)) throw new Error('Selecione o país da filial.');
  const document = country === 'BR' ? input.tax_id.replace(/\D/g, '') : input.tax_id.trim();
  if (country === 'BR') {
    if (!validCnpj(document)) throw new Error('Informe um CNPJ válido para a filial brasileira.');
    if (document.slice(8,12) === '0001') throw new Error('O CNPJ informado pertence à matriz, não a uma filial.');
    if (validCnpj(parentDocument)) {
      const parent = parentDocument.replace(/\D/g, '');
      if (parent.slice(8,12) !== '0001') throw new Error('Selecione o cadastro da matriz para adicionar filiais.');
      if (parent.slice(0,8) !== document.slice(0,8)) throw new Error('O CNPJ da filial deve ter a mesma raiz da matriz.');
    }
  }
  if (input.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) throw new Error('Informe um e-mail válido.');
  return { name: input.name.trim(), tax_id: document || null, country_code: country,
    city: normalizeCity(input.city), region: normalizeRegion(input.region, country),
    address: input.address.trim() || null, email: input.email.trim().toLowerCase() || null, phone: input.phone.trim() || null };
}
