import type { Database } from '@chronokairo/database';
import { supabase } from '@/shared/supabase';

/**
 * Acompanhamentos (follow-ups) são registros de `crm_activities` com `due_date` preenchido.
 * Ficam vinculados a um lead ou a uma oportunidade da organização.
 */
export const FOLLOW_UP_TYPES = ['Call', 'Meeting', 'Email', 'Task'] as const;
export type FollowUpType = typeof FOLLOW_UP_TYPES[number];

export const FOLLOW_UP_TYPE_LABELS: Record<FollowUpType, string> = {
  Call: 'Ligação',
  Meeting: 'Reunião',
  Email: 'E-mail',
  Task: 'Tarefa',
};

export interface FollowUpEntity {
  id: string;
  organization_id: string;
  user_id: string;
  type: FollowUpType;
  summary: string;
  details?: string;
  due_date: string;
  completed_at?: string;
  lead_id?: string;
  opportunity_id?: string;
  lead?: { name: string; company?: string } | null;
  opportunity?: { title: string; value: number } | null;
  created_at: string;
}

export interface CreateFollowUpInput {
  type: FollowUpType;
  summary: string;
  details?: string;
  due_date: string;
  lead_id?: string;
  opportunity_id?: string;
}

type ActivityRow = Database['public']['Tables']['crm_activities']['Row'];
type Joined<T> = T | T[] | null | undefined;
interface FollowUpJoinedRow extends ActivityRow {
  leads?: Joined<{ name: string; company: string | null }>;
  opportunities?: Joined<{ title: string; value: number }>;
}

const SELECT = '*, leads(name, company), opportunities(title, value)';

function first<T>(value: Joined<T>): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

function toEntity(row: FollowUpJoinedRow): FollowUpEntity {
  const lead = first(row.leads);
  const opportunity = first(row.opportunities);
  return {
    id: row.id,
    organization_id: row.organization_id,
    user_id: row.user_id,
    type: (FOLLOW_UP_TYPES as readonly string[]).includes(row.type) ? (row.type as FollowUpType) : 'Task',
    summary: row.summary,
    details: row.details ?? undefined,
    due_date: row.due_date ?? row.created_at,
    completed_at: row.completed_at ?? undefined,
    lead_id: row.lead_id ?? undefined,
    opportunity_id: row.opportunity_id ?? undefined,
    lead: lead ? { name: lead.name, company: lead.company ?? undefined } : null,
    opportunity: opportunity ? { title: opportunity.title, value: Number(opportunity.value || 0) } : null,
    created_at: row.created_at,
  };
}

function assertValidDate(iso: string) {
  if (!iso || Number.isNaN(new Date(iso).getTime())) throw new Error('Informe uma data e hora válidas.');
}

export class FollowUpsRepository {
  constructor(private readonly client = supabase) {}

  async list(organizationId: string): Promise<FollowUpEntity[]> {
    const { data, error } = await this.client
      .from('crm_activities')
      .select(SELECT)
      .eq('organization_id', organizationId)
      .not('due_date', 'is', null)
      .or('outcome.is.null,outcome.eq.done')
      .order('due_date', { ascending: true })
      .limit(1000);
    if (error) throw error;
    return ((data || []) as unknown as FollowUpJoinedRow[]).map(toEntity);
  }

  async create(organizationId: string, input: CreateFollowUpInput): Promise<FollowUpEntity> {
    if (!FOLLOW_UP_TYPES.includes(input.type)) throw new Error('Selecione o canal do acompanhamento.');
    if (!input.summary.trim()) throw new Error('Informe o assunto do acompanhamento.');
    if (!input.lead_id && !input.opportunity_id) throw new Error('Vincule o acompanhamento a um lead ou oportunidade.');
    assertValidDate(input.due_date);

    const { data: auth, error: authError } = await this.client.auth.getUser();
    if (authError || !auth.user) throw new Error('Entre na sua conta para registrar o acompanhamento.');

    if (input.lead_id) {
      const { data: lead, error } = await this.client.from('leads').select('id').eq('organization_id', organizationId).eq('id', input.lead_id).maybeSingle();
      if (error || !lead) throw new Error('Lead não encontrado nesta organização.');
    }
    if (input.opportunity_id) {
      const { data: opp, error } = await this.client.from('opportunities').select('id').eq('organization_id', organizationId).eq('id', input.opportunity_id).maybeSingle();
      if (error || !opp) throw new Error('Oportunidade não encontrada nesta organização.');
    }

    const { data, error } = await this.client
      .from('crm_activities')
      .insert({
        organization_id: organizationId,
        user_id: auth.user.id,
        type: input.type,
        summary: input.summary.trim(),
        details: input.details?.trim() || null,
        due_date: new Date(input.due_date).toISOString(),
        lead_id: input.lead_id || null,
        opportunity_id: input.opportunity_id || null,
      })
      .select(SELECT)
      .single();
    if (error) throw error;
    return toEntity(data as unknown as FollowUpJoinedRow);
  }

  async setCompleted(organizationId: string, id: string, completed: boolean): Promise<FollowUpEntity> {
    return this.update(organizationId, id, { completed_at: completed ? new Date().toISOString() : null });
  }

  async reschedule(organizationId: string, id: string, dueDate: string): Promise<FollowUpEntity> {
    assertValidDate(dueDate);
    return this.update(organizationId, id, { due_date: new Date(dueDate).toISOString(), completed_at: null });
  }

  async remove(organizationId: string, id: string): Promise<void> {
    const { data, error } = await this.client.from('crm_activities').delete().eq('organization_id', organizationId).eq('id', id).select('id');
    if (error) throw error;
    if (!data?.length) throw new Error('Acompanhamento não encontrado ou sem permissão para excluir.');
  }

  private async update(organizationId: string, id: string, patch: Database['public']['Tables']['crm_activities']['Update']): Promise<FollowUpEntity> {
    const { data, error } = await this.client
      .from('crm_activities')
      .update(patch)
      .eq('organization_id', organizationId)
      .eq('id', id)
      .select(SELECT)
      .single();
    if (error) throw error;
    return toEntity(data as unknown as FollowUpJoinedRow);
  }
}

export const followUpsRepository = new FollowUpsRepository();
