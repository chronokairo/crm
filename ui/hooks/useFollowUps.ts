'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { followUpsRepository, type CreateFollowUpInput, type FollowUpEntity } from '@/domains/crm/infra/supabase/follow-ups.repository';
import { useOrganization } from './useOrganization';
import { errorMessage } from './useLeads';

export type FollowUpStatus = 'Atrasado' | 'Hoje' | 'Agendado' | 'Concluído';

export function followUpStatus(item: Pick<FollowUpEntity, 'due_date' | 'completed_at'>, now = new Date()): FollowUpStatus {
  if (item.completed_at) return 'Concluído';
  const due = new Date(item.due_date);
  if (due.getTime() < now.getTime()) return 'Atrasado';
  if (due.toDateString() === now.toDateString()) return 'Hoje';
  return 'Agendado';
}

export function useFollowUps() {
  const { currentOrganizationId, loading: organizationLoading } = useOrganization();
  const [items, setItems] = useState<FollowUpEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const request = useRef(0);
  const org = useRef(currentOrganizationId);
  org.current = currentOrganizationId;

  const refresh = useCallback(async () => {
    const sequence = ++request.current;
    setError(null);
    if (!currentOrganizationId) { setItems([]); setLoading(organizationLoading); return; }
    setLoading(true);
    try {
      const result = await followUpsRepository.list(currentOrganizationId);
      if (sequence === request.current) setItems(result);
    } catch (failure) {
      if (sequence === request.current) { setItems([]); setError(errorMessage(failure, 'Não foi possível carregar os acompanhamentos.')); }
    } finally {
      if (sequence === request.current) setLoading(false);
    }
  }, [currentOrganizationId, organizationLoading]);

  useEffect(() => { setItems([]); void refresh(); return () => { ++request.current; }; }, [refresh]);

  /** Executa uma mutação com estado de saving/erro e aplica o resultado só se a organização não mudou. */
  const mutate = useCallback(async <T,>(run: (orgId: string) => Promise<T>, apply: (result: T) => void, fallback: string) => {
    if (!currentOrganizationId) throw new Error('Selecione uma organização.');
    const orgId = currentOrganizationId;
    setSaving(true);
    setError(null);
    try {
      const result = await run(orgId);
      if (org.current === orgId) apply(result);
      return result;
    } catch (failure) {
      setError(errorMessage(failure, fallback));
      throw failure;
    } finally {
      setSaving(false);
    }
  }, [currentOrganizationId]);

  const replace = (saved: FollowUpEntity) => setItems(prev => prev.map(item => item.id === saved.id ? saved : item));

  const createFollowUp = (input: CreateFollowUpInput) => mutate(
    orgId => followUpsRepository.create(orgId, input),
    saved => setItems(prev => [...prev, saved].sort((a, b) => a.due_date.localeCompare(b.due_date))),
    'Falha ao criar acompanhamento.',
  );
  const setCompleted = (id: string, completed: boolean) => mutate(
    orgId => followUpsRepository.setCompleted(orgId, id, completed), replace, 'Falha ao atualizar acompanhamento.',
  );
  const reschedule = (id: string, dueDate: string) => mutate(
    orgId => followUpsRepository.reschedule(orgId, id, dueDate),
    saved => setItems(prev => prev.map(item => item.id === saved.id ? saved : item).sort((a, b) => a.due_date.localeCompare(b.due_date))),
    'Falha ao reagendar acompanhamento.',
  );
  const removeFollowUp = (id: string) => mutate(
    orgId => followUpsRepository.remove(orgId, id),
    () => setItems(prev => prev.filter(item => item.id !== id)),
    'Falha ao excluir acompanhamento.',
  );

  return { items, loading, saving, error, refresh, createFollowUp, setCompleted, reschedule, removeFollowUp, organizationId: currentOrganizationId };
}
