import { supabase } from '@/shared/database';

export interface IcpLeadRow { segment: string | null; tier: string | null; estimated_value: number | null }

export async function getIcpLeads(organizationId: string, client = supabase): Promise<IcpLeadRow[]> {
  const leads: IcpLeadRow[] = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await client.from('leads').select('segment,tier,estimated_value')
      .eq('organization_id', organizationId).eq('record_type', 'company').order('id', { ascending: true })
      .range(offset, offset + pageSize - 1);
    if (error) throw error;
    leads.push(...(data ?? []));
    if (!data || data.length < pageSize) return leads;
  }
}
