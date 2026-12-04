import type { Database } from '@chronokairo/database';
import { supabase } from '@/shared/supabase';

export interface LeadEntity {
  id: string;
  organization_id: string;
  owner_user_id?: string;
  name: string;
  company?: string;
  email?: string;
  phone?: string;
  tax_id?: string;
  segment?: string;
  tier?: 'A' | 'B' | 'C';
  approach?: string;
  estimated_value: number;
  location?: string;
  city?: string;
  region?: string;
  country_code?: string;
  geography_source?: string;
  priority_order?: number;
  notes?: string;
  source: 'Website' | 'Indicação' | 'Outbound' | 'Evento' | 'Parceiro';
  status: 'Novo' | 'Em Contato' | 'Qualificado' | 'Desqualificado' | 'Convertido';
  created_at: string;
  updated_at: string;
}

type LeadsRow = Database['public']['Tables']['leads']['Row'];

function toLeadEntity(row: LeadsRow): LeadEntity {
  return {
    id: row.id,
    organization_id: row.organization_id,
    owner_user_id: row.owner_user_id ?? undefined,
    name: row.name,
    company: row.company ?? undefined,
    email: row.email ?? undefined,
    phone: row.phone ?? undefined,
    tax_id: row.tax_id ?? undefined,
    segment: row.segment ?? undefined,
    tier: row.tier ? (row.tier as LeadEntity['tier']) : undefined,
    approach: row.approach ?? undefined,
    estimated_value: row.estimated_value,
    location: row.location ?? undefined,
    city: row.city ?? undefined,
    region: row.region ?? undefined,
    country_code: row.country_code ?? undefined,
    geography_source: row.geography_source ?? undefined,
    priority_order: row.priority_order ?? undefined,
    notes: row.notes ?? undefined,
    source: (row.source as LeadEntity['source']) ?? 'Outbound',
    status: (row.status as LeadEntity['status']) ?? 'Novo',
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export class LeadsRepository {
  constructor(private readonly client = supabase) {}
  async getByOrganizationId(organizationId: string): Promise<LeadEntity[]> {
    const leads: LeadEntity[] = [];
    const pageSize = 500;
    for (let offset = 0; ; offset += pageSize) {
      const { data, error } = await this.client.from('leads').select('*').eq('organization_id', organizationId).eq('record_type', 'company')
        .order('priority_order', { ascending: true, nullsFirst: false }).order('created_at', { ascending: false })
        .order('id', { ascending: true }).range(offset, offset + pageSize - 1);
      if (error) throw error;
      leads.push(...(data || []).map(toLeadEntity));
      if (!data || data.length < pageSize) break;
    }
    return leads;
  }

  async create(leadData: Omit<LeadEntity, 'id' | 'created_at' | 'updated_at'>): Promise<LeadEntity> {
    const { data, error } = await this.client
      .from('leads')
      .insert([leadData])
      .select()
      .single();

    if (error) {
      console.error('Erro ao criar lead:', error);
      throw error;
    }

    return toLeadEntity(data);
  }

  async update(organizationId: string, id: string, updates: Partial<Omit<LeadEntity, 'id' | 'organization_id' | 'created_at' | 'updated_at'>>): Promise<LeadEntity> {
    const { data, error } = await this.client.from('leads').update(updates)
      .eq('organization_id', organizationId).eq('id', id).select().single();
    if (error) throw error;
    return toLeadEntity(data);
  }

  async delete(id: string, organizationId: string): Promise<void> {
    const { data, error } = await this.client.from('leads').delete().eq('organization_id', organizationId).eq('id', id).select('id');

    if (error) {
      console.error('Erro ao excluir lead:', error);
      throw error;
    }
    if (!data?.length) throw new Error('Lead não encontrado ou exclusão não autorizada.');
  }
}

export const leadsRepository = new LeadsRepository();

