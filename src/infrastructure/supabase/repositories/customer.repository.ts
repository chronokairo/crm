import type {
  CreateCustomerInput,
  Customer,
  CustomerRepository,
} from '../../../domains/crm/entities';
import { supabase, supabaseAdmin } from '../client';

export class SupabaseCustomerRepository
  implements CustomerRepository
{
  async list(tenantId: string): Promise<Customer[]> {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('updated_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map((row: any) => this.mapRow(row));
  }

  async findById(tenantId: string, id: string): Promise<Customer | null> {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .eq('tenant_id', tenantId)
      .eq('id', id)
      .single();
    if (error) return null;
    return this.mapRow(data);
  }

  async save(
    tenantId: string,
    customer: Omit<Customer, 'tenantId'>,
  ): Promise<Customer> {
    const { data, error } = await supabaseAdmin
      .from('customers')
      .upsert(
        {
          ...customer,
          tenant_id: tenantId,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' },
      )
      .select()
      .single();
    if (error) throw error;
    return this.mapRow(data);
  }

  async delete(tenantId: string, id: string): Promise<boolean> {
    const { error } = await supabaseAdmin
      .from('customers')
      .delete()
      .eq('tenant_id', tenantId)
      .eq('id', id);
    return !error;
  }

  private mapRow(row: any): Customer {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      name: row.name,
      email: row.email ?? undefined,
      phone: row.phone ?? undefined,
      tags: row.tags ?? [],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
