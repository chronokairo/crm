import { supabase } from '@/shared/database';
import { normalizeBranch, type BranchInput } from '@/domains/crm/domain/company-branches';
export type CompanyParent = { leadId: string; customerId?: never } | { customerId: string; leadId?: never };
export interface CompanyBranch {
  id: string; name: string; tax_id: string | null; country_code: string;
  city: string | null; region: string | null; address: string | null;
  email: string | null; phone: string | null;
}
const parentColumn = (parent: CompanyParent) => parent.leadId ? 'company_lead_id' : 'customer_id';
const parentId = (parent: CompanyParent) => parent.leadId || parent.customerId!;
export async function getCompanyBranches(organizationId: string, parent: CompanyParent, client = supabase): Promise<CompanyBranch[]> {
  const rows: CompanyBranch[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await client.from('company_branches').select('id,name,tax_id,country_code,city,region,address,email,phone')
      .eq('organization_id', organizationId).eq(parentColumn(parent), parentId(parent)).order('name').order('id').range(offset, offset + 499);
    if (error) throw error;
    rows.push(...(data ?? []));
    if (!data || data.length < 500) return rows;
  }
}
export async function saveCompanyBranch(organizationId: string, parent: CompanyParent, input: BranchInput, parentDocument: string, id?: string, client = supabase): Promise<CompanyBranch> {
  const payload = normalizeBranch(input, parentDocument);
  const query = id ? client.from('company_branches').update(payload).eq('organization_id', organizationId).eq(parentColumn(parent), parentId(parent)).eq('id', id)
    : client.from('company_branches').insert({ ...payload, organization_id: organizationId, [parentColumn(parent)]: parentId(parent) });
  const { data, error } = await query.select('id,name,tax_id,country_code,city,region,address,email,phone').single();
  if (error) throw error;
  return data;
}
export async function deleteCompanyBranch(organizationId: string, parent: CompanyParent, id: string, client = supabase) {
  const { data, error } = await client.from('company_branches').delete().eq('organization_id', organizationId).eq(parentColumn(parent), parentId(parent)).eq('id', id).select('id').single();
  if (error) throw error;
  return data;
}
