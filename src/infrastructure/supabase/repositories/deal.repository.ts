import type { Deal, DealRepository } from '../../../domains/crm/entities';
import { supabase, supabaseAdmin } from '../client';

export class SupabaseDealRepository implements DealRepository {
  async list(tenantId: string): Promise<Deal[]> {
    const { data, error } = await supabase
      .from('deals')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('updated_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map((row: any) => this.mapRow(row));
  }

  async findById(tenantId: string, id: string): Promise<Deal | null> {
    const { data, error } = await supabase
      .from('deals')
      .select('*')
      .eq('tenant_id', tenantId)
      .eq('id', id)
      .single();
    if (error) return null;
    return this.mapRow(data);
  }

  async save(
    tenantId: string,
    deal: Omit<Deal, 'tenantId'>,
  ): Promise<Deal> {
    const { data, error } = await supabaseAdmin
      .from('deals')
      .upsert(
        {
          ...deal,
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
      .from('deals')
      .delete()
      .eq('tenant_id', tenantId)
      .eq('id', id);
    return !error;
  }

  private mapRow(row: any): Deal {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      title: row.title,
      value: row.value,
      currency: row.currency,
      tags: row.tags ?? [],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
