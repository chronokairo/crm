import type { Database } from '@chronokairo/database';
import { supabase } from '@/shared/supabase';

export interface OpportunityEntity {
  id: string;
  organization_id: string;
  pipeline_id: string;
  stage_id: string;
  customer_id?: string;
  lead_id?: string;
  owner_user_id?: string;
  internal_code: string;
  lead_source?: string;
  commercial_owner_id?: string;
  technical_owner_id?: string;
  legal_owner_id?: string;
  title: string;
  value: number;
  win_probability: number;
  expected_close_date?: string;
  closed_at?: string;
  status: 'Open' | 'Won' | 'Lost';
  lost_reason?: string;
  lead_name?: string;
  created_at: string;
  updated_at: string;
  customers?: { name: string } | null;
  crm_stages?: { name: string } | null;
  commercial_owner?: { full_name: string } | null;
  technical_owner?: { full_name: string } | null;
  legal_owner?: { full_name: string } | null;
}

export interface OpportunityContext {
  pipelines: Array<{ id: string; name: string; is_default: boolean }>;
  stages: Array<{ id: string; pipeline_id: string; name: string; default_win_probability: number }>;
}

export interface CreateOpportunityInput {
  organization_id: string;
  pipeline_id: string;
  stage_id: string;
  customer_id: string;
  title: string;
  value: number;
  lead_source: string;
  commercial_owner_id: string;
  technical_owner_id: string;
  legal_owner_id: string;
  win_probability: number;
  status: 'Open';
}

type OpportunitiesRow = Database['public']['Tables']['opportunities']['Row'];

type OwnerJoined = { full_name: string } | Array<{ full_name: string }> | null;
type NameJoined = { name: string } | Array<{ name: string }> | null;

interface OpportunityJoinedRow extends OpportunitiesRow {
  customers?: NameJoined;
  leads?: NameJoined;
  crm_stages?: NameJoined;
  commercial_owner?: OwnerJoined;
  technical_owner?: OwnerJoined;
  legal_owner?: OwnerJoined;
}

function joined<T>(value:T|T[]|null|undefined):T|null { return Array.isArray(value) ? value[0] ?? null : value ?? null; }

function toOpportunityEntity(row: OpportunityJoinedRow): OpportunityEntity {
  return {
    id: row.id,
    organization_id: row.organization_id,
    pipeline_id: row.pipeline_id,
    stage_id: row.stage_id,
    customer_id: row.customer_id ?? undefined,
    lead_id: row.lead_id ?? undefined,
    owner_user_id: row.owner_user_id ?? undefined,
    internal_code: row.internal_code,
    lead_source: row.lead_source ?? undefined,
    commercial_owner_id: row.commercial_owner_id ?? undefined,
    technical_owner_id: row.technical_owner_id ?? undefined,
    legal_owner_id: row.legal_owner_id ?? undefined,
    title: row.title,
    value: row.value,
    win_probability: row.win_probability,
    expected_close_date: row.expected_close_date ?? undefined,
    closed_at: row.closed_at ?? undefined,
    status: (row.status as OpportunityEntity['status']) ?? 'Open',
    lost_reason: row.lost_reason ?? undefined,
    lead_name: joined(row.leads)?.name,
    created_at: row.created_at,
    updated_at: row.updated_at,
    customers: joined(row.customers),
    crm_stages: joined(row.crm_stages),
    commercial_owner: joined(row.commercial_owner),
    technical_owner: joined(row.technical_owner),
    legal_owner: joined(row.legal_owner),
  };
}

export class OpportunitiesRepository {
  async getByOrganizationId(organizationId: string): Promise<OpportunityEntity[]> {
    const rows:OpportunityJoinedRow[]=[];
    for(let offset=0;;offset+=500){
    const { data, error } = await supabase
      .from('opportunities')
      .select(`
        *,
        customers(name),
        leads(name),
        crm_stages(name),
        commercial_owner:employees!opportunities_commercial_owner_id_fkey(full_name),
        technical_owner:employees!opportunities_technical_owner_id_fkey(full_name),
        legal_owner:employees!opportunities_legal_owner_id_fkey(full_name)
      `)
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false }).order('id').range(offset,offset+499);

    if (error) {
      console.warn('Supabase RLS/dados:', error.message);
      throw error;
    }

    rows.push(...((data || []) as unknown as OpportunityJoinedRow[]));
    if(!data||data.length<500)return rows.map(toOpportunityEntity);
    }
  }

  async getContext(organizationId: string): Promise<OpportunityContext> {
    const [pipelinesResult, stagesResult] = await Promise.all([
      supabase
        .from('crm_pipelines')
        .select('id, name, is_default')
        .eq('organization_id', organizationId)
        .order('is_default', { ascending: false }),
      supabase
        .from('crm_stages')
        .select('id, pipeline_id, name, default_win_probability')
        .eq('organization_id', organizationId)
        .order('position', { ascending: true }),
    ]);

    if (pipelinesResult.error) throw pipelinesResult.error;
    if (stagesResult.error) throw stagesResult.error;

    return {
      pipelines: pipelinesResult.data || [],
      stages: stagesResult.data || [],
    };
  }

  async create(opportunityData: CreateOpportunityInput): Promise<OpportunityEntity> {
    const { data, error } = await supabase
      .from('opportunities')
      .insert([opportunityData])
      .select()
      .single();

    if (error) {
      console.error('Erro ao criar oportunidade:', error);
      throw error;
    }

    return toOpportunityEntity(data as unknown as OpportunityJoinedRow);
  }

  async updateStage(id: string, stageId: string, winProbability: number, organizationId: string): Promise<OpportunityEntity> {
    const { data, error } = await supabase
      .from('opportunities')
      .update({ stage_id: stageId, win_probability: winProbability })
      .eq('id', id)
      .eq('organization_id', organizationId)
      .select()
      .single();

    if (error) {
      console.error('Erro ao mover oportunidade:', error);
      throw error;
    }

    return toOpportunityEntity(data as unknown as OpportunityJoinedRow);
  }

  async setStatus(id: string, status: 'Open' | 'Won' | 'Lost', organizationId: string, lostReason?: string): Promise<OpportunityEntity> {
    const { data, error } = await supabase
      .from('opportunities')
      .update({
        status,
        closed_at: status === 'Open' ? null : new Date().toISOString(),
        lost_reason: status === 'Lost' ? (lostReason ?? null) : null,
      })
      .eq('id', id)
      .eq('organization_id', organizationId)
      .select()
      .single();

    if (error) {
      console.error('Erro ao atualizar status da oportunidade:', error);
      throw error;
    }

    return toOpportunityEntity(data as unknown as OpportunityJoinedRow);
  }

  async remove(id: string, organizationId: string): Promise<void> {
    const { data, error } = await supabase.from('opportunities').delete().eq('id', id).eq('organization_id', organizationId).select('id');
    if (!error && !data?.length) throw new Error('Oportunidade não encontrada ou sem permissão para excluir.');

    if (error) {
      console.error('Erro ao excluir oportunidade:', error);
      throw error;
    }
  }
}

export const opportunitiesRepository = new OpportunitiesRepository();
