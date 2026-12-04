"use client";

import { useEffect, useState, useCallback, useMemo } from 'react';
import { proposalsRepository, ProposalEntity } from '@/domains/crm/infra/supabase/proposals.repository';
import { useOrganization } from './useOrganization';

export type { ProposalEntity };

type StatusKey = ProposalEntity['status'];

export function useProposals() {
  const { currentOrganizationId } = useOrganization();
  const [proposals, setProposals] = useState<ProposalEntity[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProposals = useCallback(async () => {
    if (!currentOrganizationId) {
      setProposals([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await proposalsRepository.getByOrganizationId(currentOrganizationId);
      setProposals(data);
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar propostas');
    } finally {
      setLoading(false);
    }
  }, [currentOrganizationId]);

  useEffect(() => {
    fetchProposals();
  }, [fetchProposals]);

  const createProposal = useCallback(
    async (data: Omit<ProposalEntity, 'id' | 'created_at' | 'updated_at'>) => {
      if (!currentOrganizationId) throw new Error('Organização não definida');
      const created = await proposalsRepository.create({
        ...data,
        organization_id: currentOrganizationId,
      });
      setProposals((prev) => [created, ...prev]);
      return created;
    },
    [currentOrganizationId],
  );

  const updateProposal = useCallback(
    async (id: string, status: StatusKey) => {
      if (!currentOrganizationId) throw new Error('Organização não definida');
      const updated = await proposalsRepository.updateStatus(id, currentOrganizationId, status);
      setProposals((prev) => prev.map((p) => (p.id === id ? updated : p)));
      return updated;
    },
    [currentOrganizationId],
  );

  const deleteProposal = useCallback(
    async (id: string) => {
      if (!currentOrganizationId) throw new Error('Organização não definida');
      await proposalsRepository.delete(id, currentOrganizationId);
      setProposals((prev) => prev.filter((p) => p.id !== id));
    },
    [currentOrganizationId],
  );

  const stats = useMemo(() => {
    const byStatus = (s: StatusKey) => proposals.filter((p) => p.status === s);
    return {
      total: proposals.length,
      approved: byStatus('Accepted').length,
      drafts: byStatus('Draft').length,
      sent: byStatus('Sent').length,
      totalValueApproved: byStatus('Accepted').reduce((a, p) => a + p.total_value, 0),
      totalValueSent: byStatus('Sent').reduce((a, p) => a + p.total_value, 0),
    };
  }, [proposals]);

  return {
    proposals,
    loading,
    error,
    stats,
    refreshProposals: fetchProposals,
    createProposal,
    updateProposal,
    deleteProposal,
  };
}
