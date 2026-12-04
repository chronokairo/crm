import { supabase } from '@/shared/supabase';

export interface CompanyPerson {
  id: string; name: string; role: string; relationship_type: string;
  company_lead_id: string | null; customer_id: string | null; source_lead_id: string | null;
  email: string | null; phone: string | null; source_url: string | null; retrieved_at: string;
  company_name?: string;
}
export interface PersonReview { id: string; name: string; email: string | null; phone: string | null; origin: 'lead' | 'customer' }

export async function getCompanyPeople(organizationId: string, leadId?: string, client = supabase): Promise<CompanyPerson[]> {
  const rows: CompanyPerson[] = [];
  for (let offset = 0; ; offset += 500) {
    let query = client.from('company_partners').select('id,name,role,relationship_type,company_lead_id,customer_id,source_lead_id,email,phone,source_url,retrieved_at').eq('organization_id', organizationId);
    if (leadId) query = query.eq('company_lead_id', leadId);
    const { data, error } = await query.order('name').order('id').range(offset, offset + 499);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < 500) return rows;
  }
}

export async function getPeopleDirectory(organizationId: string, client = supabase) {
  const people = await getCompanyPeople(organizationId, undefined, client);
  const names = new Map<string, string>();
  const review: PersonReview[] = [];
  for (const table of ['leads', 'customers'] as const) {
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await client.from(table).select('id,name,company,email,phone,record_type').eq('organization_id', organizationId).order('id').range(offset, offset + 499);
      if (error) throw error;
      for (const row of data ?? []) {
        names.set(row.id, row.company || row.name);
        if (row.record_type === 'person_review' || row.record_type === 'identity_review') review.push({ id: row.id, name: row.name.replace(/\bCPF\b.*$/i, '').replace(/\s*[-:]\s*$/, ''), email: row.email, phone: row.phone, origin: table === 'leads' ? 'lead' : 'customer' });
      }
      if (!data || data.length < 500) break;
    }
  }
  return { people: people.map(person => ({ ...person, company_name: names.get(person.company_lead_id || person.customer_id || '') || 'Empresa não disponível' })), review };
}
