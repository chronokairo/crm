import { COUNTRY_CODES, geoKey } from './geography';
import { validCnpj } from './company-branches';
import { matchesLeadSearch } from './lead-management';
import type { LeadRow } from '../ui/components/LeadsTable';

export type DiscoveryView = 'all' | 'ready' | 'priority' | 'incomplete';
export interface DiscoveryFilters { query: string; segment: string; status: string; tier: string; source: string; country: string; region: string; city: string; contact: string }
export const EMPTY_DISCOVERY_FILTERS: DiscoveryFilters = { query:'',segment:'',status:'',tier:'',source:'',country:'',region:'',city:'',contact:'' };
export const companyDisplayName = (lead: LeadRow) => (lead.company || lead.name).replace(/\s*[-–—]?\s*CNPJ\b.*$/i,'').trim() || lead.name;
export function missingDiscoveryData(lead: LeadRow): string[] {
  return [lead.country_code === 'BR' && !validCnpj(lead.cnpj) ? 'CNPJ' : '', !lead.segment || /^(a classificar|sem[- ]segmento)$/i.test(lead.segment) ? 'Segmento' : '', !lead.email && !lead.phone ? 'Contato' : '', !lead.country_code || !lead.city ? 'Localização' : ''].filter(Boolean);
}
export function inDiscoveryView(lead: LeadRow, view: DiscoveryView) {
  if (view === 'ready') return lead.status === 'Novo' && Boolean(lead.phone || lead.email);
  if (view === 'priority') return lead.tier === 'A' && !['Convertido','Desqualificado'].includes(lead.status);
  if (view === 'incomplete') return missingDiscoveryData(lead).length > 0;
  return true;
}
export function discoveryResults(leads: LeadRow[], filters: DiscoveryFilters, view: DiscoveryView, sort: string) {
  const result = leads.filter(lead => lead.market !== 'B2C' && inDiscoveryView(lead,view)
    && (!filters.segment || lead.segment === filters.segment) && (!filters.status || lead.status === filters.status)
    && (!filters.tier || (filters.tier === 'none' ? !lead.tier : lead.tier === filters.tier))
    && (!filters.source || lead.source === filters.source)
    && (!filters.country || (filters.country === 'unknown' ? !lead.country_code : lead.country_code === filters.country))
    && (!filters.region || geoKey(lead.region) === geoKey(filters.region)) && (!filters.city || geoKey(lead.city) === geoKey(filters.city))
    && (!filters.contact || (filters.contact === 'available' ? !!(lead.email || lead.phone) : !(lead.email || lead.phone)))
    && matchesLeadSearch({ ...lead,tax_id:lead.cnpj,estimated_value:0,source:'Outbound' }, filters.query));
  const name = (a: LeadRow,b: LeadRow) => companyDisplayName(a).localeCompare(companyDisplayName(b),'pt-BR');
  return result.sort((a,b) => sort === 'name' ? name(a,b) : sort === 'recent' ? (b.createdAt || '').localeCompare(a.createdAt || '') || name(a,b) : sort === 'quality' ? missingDiscoveryData(a).length - missingDiscoveryData(b).length || name(a,b) : (a.attackOrder ?? Infinity) - (b.attackOrder ?? Infinity) || (a.tier || 'Z').localeCompare(b.tier || 'Z') || name(a,b));
}
export interface SavedDiscoveryView { id: string; name: string; view: DiscoveryView; filters: DiscoveryFilters; sort: string }
export function readDiscoveryViews(raw: string | null): SavedDiscoveryView[] {
  try {
    const values: unknown = JSON.parse(raw || '[]');
    if (!Array.isArray(values)) return [];
    return values.filter((row): row is SavedDiscoveryView => !!row && typeof row === 'object' && typeof row.id === 'string' && typeof row.name === 'string' && row.name.length <= 60 && ['all','ready','priority','incomplete'].includes(row.view) && ['priority','name','recent','quality'].includes(row.sort) && !!row.filters && (!row.filters.country || row.filters.country === 'unknown' || COUNTRY_CODES.includes(row.filters.country)) && Object.keys(EMPTY_DISCOVERY_FILTERS).every(key => typeof row.filters[key] === 'string')).slice(0,20);
  } catch { return []; }
}
export function discoveryCsv(leads: LeadRow[]) {
  const cell = (value: unknown) => { const text=String(value ?? ''); return '"'+(/^[\s]*[=+@-]/.test(text) ? "'"+text : text).replace(/"/g,'""')+'"'; };
  return '\uFEFF'+[['Empresa','CNPJ / identificação fiscal','Segmento','Cidade','Estado / região','País','E-mail','Telefone','Tier','Status','Origem'],...leads.map(lead => [companyDisplayName(lead),lead.cnpj,lead.segment,lead.city,lead.region,lead.country_code,lead.email,lead.phone,lead.tier,lead.status,lead.source])].map(row => row.map(cell).join(';')).join('\r\n');
}
