import { supabase } from '@/shared/supabase';

export interface ProposalEntity {
  id: string;
  organization_id: string;
  opportunity_id: string;
  proposal_number: string;
  title: string;
  total_value: number;
  status: 'Draft' | 'Sent' | 'Accepted' | 'Rejected' | 'Expired';
  valid_until?: string;
  created_at: string;
  updated_at: string;
  created_by?: string;
  updated_by?: string;
  // joined
  opportunities?: { title: string; customers?: { name: string } | null } | null;
}

export class ProposalsRepository {
  async getByOrganizationId(organizationId: string): Promise<ProposalEntity[]> {
    const { data, error } = await supabase
      .from('commercial_proposals')
      .select('*, opportunities(title, customers(name))')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Erro ao buscar propostas:', error);
      throw error;
    }

    return (data || []) as ProposalEntity[];
  }

  async create(
    proposalData: Omit<ProposalEntity, 'id' | 'created_at' | 'updated_at'>,
  ): Promise<ProposalEntity> {
    const { opportunities: _joined, ...toInsert } = proposalData;
    const { data, error } = await supabase
      .from('commercial_proposals')
      .insert([toInsert])
      .select()
      .single();

    if (error) {
      console.error('Erro ao criar proposta:', error);
      throw error;
    }

    return data as ProposalEntity;
  }

  async updateStatus(
    id: string,
    organizationId: string,
    status: ProposalEntity['status'],
  ): Promise<ProposalEntity> {
    const { data, error } = await supabase
      .from('commercial_proposals')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id)
      .eq('organization_id', organizationId)
      .select()
      .single();

    if (error) {
      console.error('Erro ao atualizar status da proposta:', error);
      throw error;
    }

    return data as ProposalEntity;
  }

  async delete(id: string, organizationId: string): Promise<void> {
    const { error } = await supabase
      .from('commercial_proposals')
      .delete()
      .eq('id', id)
      .eq('organization_id', organizationId);

    if (error) {
      console.error('Erro ao remover proposta:', error);
      throw error;
    }
  }
}

export const proposalsRepository = new ProposalsRepository();
