'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { leadsRepository, type LeadEntity } from '@/domains/crm/infra/supabase/leads.repository';
import { useOrganization } from './useOrganization';
export function errorMessage(error: unknown, fallback: string) { return error && typeof error === 'object' && 'message' in error ? String(error.message) : fallback; }
export function useLeads() {
  const { currentOrganizationId, loading: organizationLoading } = useOrganization();
  const [leads, setLeads] = useState<LeadEntity[]>([]); const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null); const request = useRef(0); const org = useRef(currentOrganizationId); org.current = currentOrganizationId;
  const refresh = useCallback(async () => {
    const sequence = ++request.current; setError(null);
    if (!currentOrganizationId) { setLeads([]); setLoading(organizationLoading); return; }
    setLoading(true);
    try { const result = await leadsRepository.getByOrganizationId(currentOrganizationId); if (sequence === request.current) setLeads(result); }
    catch (failure) { if (sequence === request.current) { setLeads([]); setError(errorMessage(failure, 'Não foi possível carregar os leads.')); } }
    finally { if (sequence === request.current) setLoading(false); }
  }, [currentOrganizationId, organizationLoading]);
  useEffect(() => { setLeads([]); void refresh(); return () => { ++request.current; }; }, [refresh]);
  const saveLead = async (input: Omit<LeadEntity, 'id' | 'organization_id' | 'created_at' | 'updated_at'>, id?: string) => {
    if (!currentOrganizationId) throw new Error('Selecione uma organização.');
    const organizationId = currentOrganizationId;
    const saved = id ? await leadsRepository.update(organizationId, id, input) : await leadsRepository.create({ ...input, organization_id: organizationId });
    if (org.current === organizationId) setLeads(previous => id ? previous.map(item => item.id === id ? saved : item) : [saved, ...previous]);
    return saved;
  };
  const deleteLead = async (id: string) => {
    if (!currentOrganizationId) throw new Error('Selecione uma organização.');
    const organizationId = currentOrganizationId; await leadsRepository.delete(id, organizationId);
    if (org.current === organizationId) setLeads(previous => previous.filter(item => item.id !== id));
  };
  const changeStatus = async (id: string, status: LeadEntity['status']) => {
    if (!currentOrganizationId) throw new Error('Selecione uma organização.');
    const organizationId = currentOrganizationId; const saved = await leadsRepository.update(organizationId, id, { status });
    if (org.current === organizationId) setLeads(previous => previous.map(item => item.id === id ? saved : item));
  };
  return { leads, loading, error, refresh, saveLead, deleteLead, changeStatus, organizationId: currentOrganizationId };
}
