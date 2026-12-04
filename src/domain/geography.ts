/** ISO 3166-1 alpha-2 countries. State/province values remain country-specific. */
export const COUNTRY_CODES = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ');
export const geoKey = (value: string | null | undefined) => (value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('en');
const labels = new Intl.DisplayNames(['pt-BR'], { type: 'region' });
const english = new Intl.DisplayNames(['en'], { type: 'region' });
export const countryName = (code: string | null | undefined) => code ? labels.of(code) ?? code : 'País não informado';
export const COUNTRIES = COUNTRY_CODES.map(code => ({ code, name: countryName(code) })).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
const aliases = new Map(COUNTRY_CODES.flatMap(code => [code, labels.of(code), english.of(code)].filter(Boolean).map(name => [geoKey(name), code] as const)));
for (const [name, code] of Object.entries({ brasil: 'BR', brazil: 'BR', usa: 'US', eua: 'US', 'united states of america': 'US', 'estados unidos da america': 'US', uk: 'GB', england: 'GB', 'reino unido': 'GB', 'south korea': 'KR' })) aliases.set(geoKey(name), code);
export const countryCode = (value: string | null | undefined) => aliases.get(geoKey(value)) ?? null;

export const BR_REGIONS: Record<string, string> = { AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás', MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul', RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins' };
export const US_REGIONS: Record<string, string> = { AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California', CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', DC: 'District of Columbia', FL: 'Florida', GA: 'Georgia', HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa', KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland', MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri', MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey', NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio', OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina', SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont', VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming' };
export const regionOptions = (code: string | null) => code === 'BR' ? BR_REGIONS : code === 'US' ? US_REGIONS : {};
export function normalizeRegion(value: string | null | undefined, country: string | null) {
  const trimmed = value?.trim().replace(/\s+/g, ' ');
  if (!trimmed) return null;
  return Object.entries(regionOptions(country)).find(([code, name]) => geoKey(code) === geoKey(trimmed) || geoKey(name) === geoKey(trimmed))?.[0] ?? trimmed;
}
const cityAliases: Record<string, string> = { manaus: 'Manaus', 'sao paulo': 'São Paulo', 'rio de janeiro': 'Rio de Janeiro', 'new york': 'New York', 'san francisco': 'San Francisco', brasilia: 'Brasília', belem: 'Belém', 'sao luis': 'São Luís', goiania: 'Goiânia' };
export function normalizeCity(value: string | null | undefined) {
  const trimmed = value?.trim().replace(/\s+/g, ' ');
  if (!trimmed) return null;
  if (cityAliases[geoKey(trimmed)]) return cityAliases[geoKey(trimmed)];
  if (trimmed !== trimmed.toLocaleUpperCase()) return trimmed;
  return trimmed.toLocaleLowerCase().replace(/\p{L}[\p{L}\p{M}]*/gu, (word, offset) => offset > 0 && ['de', 'da', 'do', 'das', 'dos', 'e', 'of', 'the'].includes(word) ? word : word[0].toLocaleUpperCase() + word.slice(1));
}
export interface Geography { city: string | null; region: string | null; country_code: string | null }
export interface LocatedLead extends Partial<Geography> { location?: string | null; geography_source?: string | null }
const empty = (): Geography => ({ city: null, region: null, country_code: null });

/** Parse only unambiguous city/region or city/country formats, never street addresses. */
export function parseLocation(raw: string | null | undefined): Geography {
  if (!raw?.trim() || /não cadastrado|nao cadastrado|sem.local|^[-—]$/i.test(raw)) return empty();
  const text = raw.trim();
  if (/\b(?:CEP|ZIP)\b|\d{5}[- ]?\d{3}|[()]|\b(?:rua|avenida|av\.|travessa|quadra|ramal|praça|estrada)\b/i.test(text)) return empty();
  const parts = text.split(/\s*[,/|]\s*|\s+[-–]\s+/).map(part => part.trim()).filter(Boolean);
  if (parts.length === 1) return { ...empty(), country_code: countryCode(parts[0]) };
  if (parts.length > 3) return empty();
  const explicitCountry = parts.length === 3;
  let country = explicitCountry ? countryCode(parts.pop()) : null;
  if (explicitCountry && !country) return empty();
  if (parts.length === 2 && country === null) {
    const region = normalizeRegion(parts[1], 'BR');
    if (Object.hasOwn(BR_REGIONS, region ?? '')) {
      // MA, PA, SC, AL... also name US states; an international CRM cannot
      // assume Brazil when only an ambiguous abbreviation was supplied.
      if (Object.hasOwn(US_REGIONS, parts[1].toUpperCase())) return empty();
      return { city: normalizeCity(parts[0]), region, country_code: 'BR' };
    }
    // CA, CO, DE, IN... can be countries or US states. Require an explicit
    // country name or a third component instead of silently choosing either.
    if (Object.hasOwn(US_REGIONS, parts[1].toUpperCase())) return empty();
    country = countryCode(parts[1]);
    if (country) return { city: normalizeCity(parts[0]), region: null, country_code: country };
  }
  if (country && parts.length === 2) return { city: normalizeCity(parts[0]), region: normalizeRegion(parts[1], country), country_code: country };
  return empty();
}

export function leadGeography(lead: LocatedLead): Geography {
  // Structured values are authoritative; do not mix them with an older address.
  if (lead.city || lead.region || lead.country_code || lead.geography_source === 'manual') {
    const country = countryCode(lead.country_code);
    return { city: normalizeCity(lead.city), region: normalizeRegion(lead.region, country), country_code: country };
  }
  return parseLocation(lead.location);
}
export function geographyLabel(geo: Geography) {
  return [geo.city, geo.region, geo.country_code ? countryName(geo.country_code) : null].filter(Boolean).join(' · ') || 'Localização não informada';
}
export interface GeoFilters { country: string; region: string; city: string; segment: string; tier: string; search: string; incomplete: boolean }
export interface SegmentationLead extends LocatedLead { id: string; name: string; company?: string | null; segment: string | null; tier: string | null; estimated_value: number | null; geography_source?: string | null }
export const EMPTY_GEO_FILTERS: GeoFilters = { country: '', region: '', city: '', segment: '', tier: '', search: '', incomplete: false };
export function filterSegmentation(leads: SegmentationLead[], filters: GeoFilters) {
  return leads.filter(lead => {
    const geo = leadGeography(lead);
    return (!filters.country || (geo.country_code || '__missing') === filters.country)
      && (!filters.region || (geoKey(geo.region) || '__missing') === geoKey(filters.region))
      && (!filters.city || (geoKey(geo.city) || '__missing') === geoKey(filters.city))
      && (!filters.segment || (lead.segment?.trim() || 'A classificar') === filters.segment)
      && (!filters.tier || (lead.tier || '__missing') === filters.tier)
      && (!filters.incomplete || !geo.city || !geo.region || !geo.country_code)
      && (!filters.search || geoKey([lead.name, lead.company, lead.segment, lead.location, geo.city, geo.region, geo.country_code ? countryName(geo.country_code) : ''].join(' ')).includes(geoKey(filters.search)));
  });
}
