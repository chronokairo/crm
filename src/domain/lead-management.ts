import { countryCode, leadGeography, normalizeCity, normalizeRegion } from './geography';
export const LEAD_STATUSES = ['Novo', 'Em Contato', 'Qualificado', 'Desqualificado', 'Convertido'] as const;
export const LEAD_SOURCES = ['Website', 'Indicação', 'Outbound', 'Evento', 'Parceiro'] as const;
export type LeadMarket = 'B2B' | 'B2C' | 'unclassified';
export interface LeadRecord {
  name: string; company?: string | null; tax_id?: string | null; notes?: string | null;
  email?: string | null; phone?: string | null; segment?: string | null; location?: string | null;
  city?: string | null; region?: string | null; country_code?: string | null; geography_source?: string | null;
  tier?: 'A' | 'B' | 'C' | null; approach?: string | null; estimated_value: number;
  source: typeof LEAD_SOURCES[number]; status: typeof LEAD_STATUSES[number];
}
export function parseLeadNotes(notes?: string | null): Record<string, unknown> {
  if (!notes) return {};
  try { const value = JSON.parse(notes); if (value && typeof value === 'object' && !Array.isArray(value)) return value; } catch {}
  return { observation: notes };
}
export function leadMarket(lead: Pick<LeadRecord, 'notes' | 'tax_id' | 'company'>): LeadMarket {
  const notes = parseLeadNotes(lead.notes);
  if (notes.market === 'B2B' || notes.market === 'B2C') return notes.market;
  if (notes.person_type === 'PF') return 'B2C';
  if (notes.person_type === 'PJ') return 'B2B';
  const digits = (lead.tax_id || '').replace(/\D/g, '');
  if (digits.length === 11) return 'B2C';
  if (digits.length === 14 || lead.company?.trim()) return 'B2B';
  return 'unclassified';
}
export function leadObservation(notes?: string | null): string {
  const parsed = parseLeadNotes(notes);
  return typeof parsed.observation === 'string' ? parsed.observation : typeof parsed.previous_notes === 'string' ? parsed.previous_notes : '';
}
export function leadSources(notes?: string | null): string[] {
  const parsed = parseLeadNotes(notes); const result: string[] = [];
  if (typeof parsed.source_document_id === 'string') result.push('Documento importado');
  if (Array.isArray(parsed.sources)) for (const source of parsed.sources) {
    if (!source || typeof source !== 'object') continue;
    const row = source as Record<string, unknown>;
    result.push([typeof row.path === 'string' ? row.path.split('/').pop() : 'Planilha', row.sheet, typeof row.row === 'number' ? `linha ${row.row}` : ''].filter(Boolean).join(' · '));
  }
  return [...new Set(result)];
}
export interface LeadFormValue {
  market: LeadMarket; name: string; company: string; email: string; phone: string; tax_id: string;
  segment: string; location: string; tier: '' | 'A' | 'B' | 'C'; approach: string;
  city: string; region: string; country_code: string;
  estimated_value: string; source: LeadRecord['source']; status: LeadRecord['status']; observation: string;
}
export function leadFormValue(lead?: LeadRecord): LeadFormValue {
  const geo = leadGeography(lead ?? {});
  return { market: lead ? leadMarket(lead) : 'B2B', name: lead?.name || '', company: lead?.company || '',
    city: geo.city || '', region: geo.region || '', country_code: geo.country_code || '',
    email: lead?.email || '', phone: lead?.phone || '', tax_id: lead?.tax_id || '', segment: lead?.segment || '',
    location: lead?.location || '', tier: lead?.tier || '', approach: lead?.approach || '',
    estimated_value: String(lead?.estimated_value || 0), source: lead?.source || 'Outbound', status: lead?.status || 'Novo', observation: leadObservation(lead?.notes) };
}
export function leadPayload(form: LeadFormValue, originalNotes?: string | null) {
  const name = form.name.trim(); const value = Number(form.estimated_value);
  if (!name) throw new Error('Informe o nome do lead.');
  if (form.market === 'B2C') throw new Error('Pessoas físicas devem ser cadastradas como contatos ou sócios de uma empresa, não como leads.');
  if (form.market === 'unclassified') throw new Error('Confirme a empresa antes de salvar o lead.');
  if (form.market === 'B2B' && !form.company.trim()) throw new Error('Informe a empresa.');
  if (!Number.isFinite(value) || value < 0) throw new Error('Informe um valor estimado válido.');
  const taxId = form.tax_id.replace(/\D/g, '');
  if (form.tax_id.trim() && taxId.length !== 14) throw new Error('Informe um CNPJ de 14 dígitos. CPF deve ser cadastrado no contato da empresa.');
  if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) throw new Error('Informe um e-mail válido.');
  if (!LEAD_STATUSES.includes(form.status) || !LEAD_SOURCES.includes(form.source)) throw new Error('Status ou origem inválidos.');
  if (form.tier && !['A', 'B', 'C'].includes(form.tier)) throw new Error('Tier inválido.');
  const country = countryCode(form.country_code);
  if (form.country_code && !country) throw new Error('Selecione um país válido.');
  if ((form.city?.trim() || form.region?.trim()) && !country) throw new Error('Selecione o país da localização.');
  if ((form.city?.trim().length ?? 0) > 160 || (form.region?.trim().length ?? 0) > 160) throw new Error('Cidade e estado devem ter até 160 caracteres.');
  const notes = { ...parseLeadNotes(originalNotes), observation: form.observation.trim(), market: 'B2B', person_type: 'PJ' };
  return { name, company: form.company.trim(), email: form.email.trim().toLowerCase() || null,
    phone: form.phone.trim() || null, tax_id: taxId || null, segment: form.segment.trim() || null,
    location: form.location.trim() || null, tier: form.tier || null, approach: form.approach.trim() || null,
    city: normalizeCity(form.city), region: normalizeRegion(form.region, country), country_code: country, geography_source: 'manual',
    estimated_value: value, source: form.source, status: form.status, notes: JSON.stringify(notes) };
}
export function matchesLeadSearch(lead: LeadRecord, term: string): boolean {
  const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const query = normalize(term.trim()); if (!query) return true;
  if (normalize([lead.name, lead.company, lead.email, lead.segment, lead.location, lead.approach].join(' ')).includes(query)) return true;
  const digits = query.replace(/\D/g, '');
  return digits.length >= 3 && [lead.tax_id, lead.phone].some(value => (value || '').replace(/\D/g, '').includes(digits));
}
