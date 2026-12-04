import type {
  CreateLeadInput,
  Lead,
  LeadRepository,
} from '../../../domains/crm/entities';
import { supabase, supabaseAdmin } from '../client';

export class SupabaseLeadRepository implements LeadRepository {
  async list(tenantId: string): Promise<Lead[]> {
    const { data, error } = await supabase
      .from('leads')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('updated_at', { ascending: false });
    if (error) throw error;
    return (data ?? []).map((row: any) => this.mapRow(row));
  }

  async findById(tenantId: string, id: string): Promise<Lead | null> {
    const { data, error } = await supabase
      .from('leads')
      .select('*')
      .eq('tenant_id', tenantId)
      .eq('id', id)
      .single();
    if (error) return null;
    return this.mapRow(data);
  }

  async save(
    tenantId: string,
    lead: Omit<Lead, 'tenantId'>,
  ): Promise<Lead> {
    const { data, error } = await supabaseAdmin
      .from('leads')
      .upsert(
        {
          ...lead,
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
      .from('leads')
      .delete()
      .eq('tenant_id', tenantId)
      .eq('id', id);
    return !error;
  }

  private mapRow(row: any): Lead {
    return {
      id: row.id,
      tenantId: row.tenant_id,
      name: row.name,
      company: row.company,
      email: row.email ?? undefined,
      phone: row.phone ?? undefined,
      taxId: row.tax_id ?? undefined,
      segment: row.segment ?? undefined,
      tier: row.tier ?? undefined,
      estimatedValue: row.estimated_value ?? undefined,
      location: row.location ?? undefined,
      source: row.source ?? undefined,
      approach: row.approach ?? undefined,
      notes: row.notes ?? undefined,
      status: row.status,
      tags: row.tags ?? [],
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
