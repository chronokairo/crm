"use client";
import { useEffect, useState, useCallback, useRef } from 'react';
import { leadsRepository, LeadEntity } from '@/domains/crm/infra/supabase/leads.repository';
import { opportunitiesRepository, OpportunityEntity } from '@/domains/crm/infra/supabase/opportunities.repository';
import { customersRepository, CustomerEntity } from '@/domains/crm/infra/supabase/customers.repository';
import { supabase } from '@/shared/database';
import { useOrganization } from './useOrganization';
export interface EmployeeEntity {
  id: string;
  full_name: string;
  email?: string;
  job_title?: string;
  status: string;
}
const employeesRepository = {
  async getByOrganizationId(orgId: string): Promise<EmployeeEntity[]> {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('id, full_name, email, job_title, status')
        .eq('organization_id', orgId)
        .order('full_name');
      if (error) return [];
      return (data ?? []) as EmployeeEntity[];
    } catch {
      return [];
    }
  },
};
// Sem dados embutidos: contatos reais vêm do Supabase após login (crm#13, LGPD).
const DEFAULT_REAL_LEADS: LeadEntity[] = [];
export type { LeadEntity } from '@/domains/crm/infra/supabase/leads.repository';
export type { OpportunityEntity } from '@/domains/crm/infra/supabase/opportunities.repository';
export type { CustomerEntity } from '@/domains/crm/infra/supabase/customers.repository';
export function useCrm() {
  const { currentOrganizationId } = useOrganization();
  const activeOrganization = useRef(currentOrganizationId);
  activeOrganization.current = currentOrganizationId;
  const [leads, setLeads] = useState<LeadEntity[]>(DEFAULT_REAL_LEADS);
  const [opportunities, setOpportunities] = useState<OpportunityEntity[]>([]);
  const [customers, setCustomers] = useState<CustomerEntity[]>([]);
  const [employees, setEmployees] = useState<EmployeeEntity[]>([]);
  const [pipelines, setPipelines] = useState<Array<{ id: string; name: string; is_default: boolean }>>([]);
  const [stages, setStages] = useState<Array<{ id: string; pipeline_id: string; name: string; default_win_probability: number }>>([]);
  const requestSequence = useRef(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const fetchCrmData = useCallback(async () => {
    const sequence = ++requestSequence.current;
    setLeads([]); setOpportunities([]); setCustomers([]); setEmployees([]); setPipelines([]); setStages([]);
    if (!currentOrganizationId) { setLoading(false); return; }
    const orgId = currentOrganizationId;
    setLoading(true);
    setError(null);
    try {
      const results = await Promise.allSettled([
        leadsRepository.getByOrganizationId(orgId),
        opportunitiesRepository.getByOrganizationId(orgId),
        customersRepository.getByOrganizationId(orgId),
        employeesRepository.getByOrganizationId(orgId),
        opportunitiesRepository.getContext(orgId),
      ]);
      if (sequence !== requestSequence.current) return;
      setLeads(results[0].status === 'fulfilled' ? results[0].value : []);
      setOpportunities(results[1].status === 'fulfilled' ? results[1].value : []);
      setCustomers(results[2].status === 'fulfilled' ? results[2].value : []);
      setEmployees(results[3].status === 'fulfilled' ? results[3].value.filter(e => e.status === 'Active') : []);
      setPipelines(results[4].status === 'fulfilled' ? results[4].value.pipelines : []);
      setStages(results[4].status === 'fulfilled' ? results[4].value.stages : []);
      if (results.some(result => result.status === 'rejected')) setError('Não foi possível carregar todos os dados do CRM. Atualize e verifique sua conexão e permissões.');
    } catch {
      if (sequence === requestSequence.current) setError("Não foi possível carregar o CRM.");
    } finally {
      if (sequence === requestSequence.current) setLoading(false);
    }
  }, [currentOrganizationId]);
  useEffect(() => {
    void fetchCrmData();
    return () => { requestSequence.current++; };
  }, [fetchCrmData]);
  const createOpportunity = useCallback(async (input: {
    title: string;
    customerId: string;
    value: number;
    leadSource: string;
    commercialOwnerId: string;
    technicalOwnerId: string;
    legalOwnerId: string;
    stageId?: string;
    pipelineId?: string;
  }) => {
    if (!currentOrganizationId) throw new Error('Organização não definida');
    const orgId = currentOrganizationId;
    const pipeline = (input.pipelineId ? pipelines.find(item => item.id === input.pipelineId) : pipelines.find(item => item.is_default) || pipelines[0]);
    const pipelineStages = stages.filter((item) => item.pipeline_id === pipeline?.id);
    const stage = input.stageId ? pipelineStages.find(item => item.id === input.stageId) : pipelineStages[0];
    if (!pipeline || !stage) throw new Error('Selecione um funil e uma etapa cadastrados.');
    if (!input.title.trim() || !Number.isFinite(input.value) || input.value < 0) throw new Error('Informe título e valor válido.');
    if (!customers.some(c => c.id === input.customerId)) throw new Error('Selecione um cliente desta organização.');
    if (![input.commercialOwnerId, input.technicalOwnerId, input.legalOwnerId].every(id => employees.some(e => e.id === id))) throw new Error('Selecione responsáveis desta organização.');
    try {
      setSaving(true);
      setError(null);
      const created = await opportunitiesRepository.create({
        organization_id: orgId,
        pipeline_id: pipeline.id,
        stage_id: stage.id,
        customer_id: input.customerId,
        title: input.title,
        value: input.value,
        lead_source: input.leadSource,
        commercial_owner_id: input.commercialOwnerId,
        technical_owner_id: input.technicalOwnerId,
        legal_owner_id: input.legalOwnerId,
        win_probability: stage ? stage.default_win_probability : 50,
        status: 'Open',
      });
      if (activeOrganization.current === orgId) setOpportunities((prev) => [created, ...prev]);
      return created;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falha ao salvar oportunidade';
      setError(msg);
      throw err;
    } finally {
      setSaving(false);
    }
  }, [currentOrganizationId, pipelines, stages, customers, employees]);
  const deleteLead = useCallback(async (id: string) => {
    try {
      setSaving(true);
      setError(null);
      if (!currentOrganizationId) throw new Error('Organização não definida');
      await leadsRepository.delete(id, currentOrganizationId);
      setLeads((prev) => prev.filter((lead) => lead.id !== id));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falha ao excluir lead';
      setError(msg);
      throw err;
    } finally {
      setSaving(false);
    }
  }, [currentOrganizationId]);
  const moveOpportunity = useCallback(async (id: string, stageId: string) => {
    const opportunity = opportunities.find(item => item.id === id);
    const stage = stages.find(item => item.id === stageId && item.pipeline_id === opportunity?.pipeline_id);
    if (!currentOrganizationId || !opportunity || !stage || opportunity.status !== 'Open') throw new Error('Oportunidade ou etapa indisponível neste funil.');
    try {
      setSaving(true);
      setError(null);
      const updated = await opportunitiesRepository.updateStage(
        id,
        stageId,
        stage.default_win_probability,
        currentOrganizationId,
      );
      if (activeOrganization.current === currentOrganizationId) setOpportunities((prev) => prev.map((item) => (item.id === id ? { ...item, ...updated } : item)));
      return updated;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falha ao mover oportunidade';
      setError(msg);
      throw err;
    } finally {
      setSaving(false);
    }
  }, [stages, opportunities, currentOrganizationId]);
  const closeOpportunity = useCallback(async (id: string, status: 'Won' | 'Lost') => {
    if (!currentOrganizationId || !opportunities.some(o => o.id === id)) throw new Error('Oportunidade indisponível nesta organização.');
    try {
      setSaving(true);
      setError(null);
      const updated = await opportunitiesRepository.setStatus(id, status, currentOrganizationId!);
      if (activeOrganization.current === currentOrganizationId) setOpportunities((prev) => prev.map((item) => (item.id === id ? { ...item, ...updated } : item)));
      return updated;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falha ao atualizar oportunidade';
      setError(msg);
      throw err;
    } finally {
      setSaving(false);
    }
  }, [currentOrganizationId, opportunities]);
  const deleteOpportunity = useCallback(async (id: string) => {
    if (!currentOrganizationId || !opportunities.some(o => o.id === id)) throw new Error('Oportunidade indisponível nesta organização.');
    try {
      setSaving(true);
      setError(null);
      await opportunitiesRepository.remove(id, currentOrganizationId!);
      if (activeOrganization.current === currentOrganizationId) setOpportunities((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falha ao excluir oportunidade';
      setError(msg);
      throw err;
    } finally {
      setSaving(false);
    }
  }, [currentOrganizationId, opportunities]);
  return {
    leads,
    opportunities,
    customers,
    employees,
    pipelines,
    stages,
    loading,
    saving,
    error,
    organizationId: currentOrganizationId,
    refresh: fetchCrmData,
    createOpportunity,
    deleteLead,
    moveOpportunity,
    closeOpportunity,
    deleteOpportunity,
  };
}
