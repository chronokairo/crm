// node --import tsx scripts/normalize_lead_geography.mts
// Produces a private reviewed SQL plan; does not execute writes.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { BR_REGIONS, geoKey, leadGeography, normalizeCity, normalizeRegion, type SegmentationLead } from '../domain/geography';

const root = 'private-data/segment-normalization';
const org = 'e0f6b749-d7b9-5ea8-9b80-c1d919bf7aaf';
const input = JSON.parse((await readFile(`${root}/geography-snapshot.json`, 'utf8')).replace(/^\uFEFF/, ''));
type Snapshot = SegmentationLead & { organization_id: string; tax_id: string | null; updated_at: string };
const leads: Snapshot[] = input.rows[0].leads;
await mkdir(`${root}/cep`, { recursive: true });
const readJson = async (path: string) => { try { return JSON.parse(await readFile(path, 'utf8')); } catch { return null; } };
const targets = [...new Set(leads.flatMap(lead => [...(lead.location || '').matchAll(/\bCEP\s*(\d{5})-?(\d{3})\b/gi)].map(match => match[1] + match[2])))];
let next = 0;
await Promise.all(Array.from({ length: 2 }, async () => {
  while (next < targets.length) {
    const cep = targets[next++];
    const path = `${root}/cep/${cep}.json`;
    if (await readJson(path)) continue;
    try {
      const response = await fetch(`https://brasilapi.com.br/api/cep/v1/${cep}`, { signal: AbortSignal.timeout(15000) });
      if (!response.ok) continue;
      const data = await response.json();
      if (String(data.cep).replace(/\D/g, '') === cep && data.city && BR_REGIONS[data.state]) await writeFile(path, JSON.stringify(data), 'utf8');
    } catch { /* Leave unavailable addresses unknown; the dashboard permits correction. */ }
  }
}));

const plan = [];
for (const lead of leads) {
  if (lead.organization_id !== org) throw new Error('Snapshot contains another organization');
  if (lead.city || lead.region || lead.country_code || lead.geography_source === 'manual') continue;
  let geo = leadGeography(lead);
  let source = 'location';
  let evidence: string | null = lead.location || null;
  if (!geo.country_code) {
    const taxIds = [lead.tax_id?.replace(/\D/g, '') || '', ...[...(lead.name || '').matchAll(/\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}/g)].map(match => match[0].replace(/\D/g, ''))];
    for (const cnpj of taxIds) {
      if (cnpj.length !== 14) continue;
      const data = await readJson(`${root}/cnpj/${cnpj}.json`);
      if (data && String(data.cnpj).replace(/\D/g, '') === cnpj && data.municipio && BR_REGIONS[data.uf]) {
        geo = { city: normalizeCity(data.municipio), region: normalizeRegion(data.uf, 'BR'), country_code: 'BR' };
        source = 'cnpj'; evidence = `https://brasilapi.com.br/api/cnpj/v1/${cnpj}`; break;
      }
    }
    if (!geo.country_code) {
      const match = lead.location?.match(/\bCEP\s*(\d{5})-?(\d{3})\b/i);
      const cep = match ? match[1] + match[2] : null;
      const data = cep ? await readJson(`${root}/cep/${cep}.json`) : null;
      if (data && data.city && BR_REGIONS[data.state]) {
        geo = { city: normalizeCity(data.city), region: data.state, country_code: 'BR' };
        source = 'cep'; evidence = `https://brasilapi.com.br/api/cep/v1/${cep}`;
      }
    }
  }
  if (!geo.country_code && !geo.city && !geo.region) continue;
  plan.push({ ...lead, geography: geo, source, evidence });
}

const quote = (value: unknown) => value == null ? 'null' : `'${String(value).replaceAll("'", "''")}'`;
const values = plan.map(row => `(${[row.id, row.updated_at, row.location, row.geography.city, row.geography.region, row.geography.country_code, row.source].map(quote).join(',')})`).join(',\n');
const sql = `begin;
create temporary table geo_plan(id uuid primary key, expected_updated_at timestamptz, original_location text, city text, region text, country_code text, source text) on commit drop;
insert into geo_plan values ${values};
do $$ begin
perform l.id from public.leads l join geo_plan p on p.id=l.id where l.organization_id='${org}' for update of l;
if (select count(*) from public.leads l join geo_plan p on p.id=l.id where l.organization_id='${org}' and l.updated_at=p.expected_updated_at and l.location is not distinct from p.original_location and l.city is null and l.region is null and l.country_code is null and l.geography_source is distinct from 'manual') <> ${plan.length} then raise exception 'Geography snapshot changed; refresh plan'; end if;
end $$;
update public.leads l set city=p.city,region=p.region,country_code=p.country_code,geography_source=p.source,geography_updated_at=clock_timestamp() from geo_plan p where l.id=p.id and l.organization_id='${org}';
select count(*) as normalized from geo_plan;
commit;\n`;
await writeFile(`${root}/geography-plan.json`, JSON.stringify(plan, null, 2), 'utf8');
await writeFile(`${root}/geography-apply.sql`, sql, 'utf8');
const rollback = 'begin;\n' + plan.map(row => `update public.leads set city=null,region=null,country_code=null,geography_source=null where id=${quote(row.id)} and organization_id='${org}' and city is not distinct from ${quote(row.geography.city)} and region is not distinct from ${quote(row.geography.region)} and country_code is not distinct from ${quote(row.geography.country_code)} and geography_source=${quote(row.source)};`).join('\n') + '\ncommit;\n';
await writeFile(`${root}/geography-rollback.sql`, rollback, 'utf8');
const counts = (key: (row: typeof plan[number]) => string) => Object.fromEntries([...new Set(plan.map(key))].map(value => [value, plan.filter(row => key(row) === value).length]));
console.log(JSON.stringify({ normalized: plan.length, unknown: leads.length - plan.length, sources: counts(row => row.source), countries: counts(row => row.geography.country_code || 'unknown'), cities: counts(row => [geoKey(row.geography.city), row.geography.region, row.geography.country_code].join('/')) }, null, 2));
