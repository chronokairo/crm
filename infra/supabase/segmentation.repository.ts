import { supabase } from '@/shared/database';
import { countryCode, normalizeCity, normalizeRegion, type Geography, type SegmentationLead } from '@/domains/crm/domain/geography';

export async function getSegmentationLeads(organizationId: string, client = supabase): Promise<SegmentationLead[]> {
  const rows: SegmentationLead[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await client.from('leads')
      .select('id,name,company,segment,tier,location,estimated_value,city,region,country_code,geography_source')
      .eq('organization_id', organizationId).eq('record_type', 'company').order('id').range(offset, offset + 499);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < 500) return rows;
  }
}

export async function saveLeadGeography(organizationId: string, id: string, input: Geography, client = supabase) {
  const code = countryCode(input.country_code);
  if (input.country_code && !code) throw new Error('Selecione um país válido.');
  if ((input.city?.trim() || input.region?.trim()) && !code) throw new Error('Selecione o país antes de informar estado ou cidade.');
  const city = normalizeCity(input.city);
  const region = normalizeRegion(input.region, code);
  if ((city?.length ?? 0) > 160 || (region?.length ?? 0) > 160) throw new Error('Cidade e estado devem ter até 160 caracteres.');
  const { data, error } = await client.from('leads').update({ city, region, country_code: code, geography_source: 'manual' })
    .eq('organization_id', organizationId).eq('id', id)
    .select('id,name,company,segment,tier,location,estimated_value,city,region,country_code,geography_source').single();
  if (error) throw error;
  if (!data) throw new Error('Lead não encontrado ou atualização não autorizada.');
  return data;
}
