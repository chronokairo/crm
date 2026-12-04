import { supabase } from '@/shared/database';
export const ACTIVITY_TYPES = ['Call', 'Meeting', 'Email', 'Note', 'Task'] as const;
export interface LeadActivity { id: string; lead_id: string; user_id: string; type: typeof ACTIVITY_TYPES[number]; summary: string; details?: string; created_at: string; }
export class LeadActivitiesRepository {
  constructor(private readonly client = supabase) {}
  async list(organizationId: string, leadId: string): Promise<LeadActivity[]> {
    const { data, error } = await this.client.from('crm_activities').select('*').eq('organization_id', organizationId).eq('lead_id', leadId).order('created_at', { ascending: false }).limit(100);
    if (error) throw error;
    return (data || []) as LeadActivity[];
  }
  async create(organizationId: string, leadId: string, type: LeadActivity['type'], summary: string): Promise<LeadActivity> {
    if (!ACTIVITY_TYPES.includes(type) || !summary.trim()) throw new Error('Informe o tipo e o resumo da atividade.');
    const { data: auth, error: authError } = await this.client.auth.getUser();
    if (authError || !auth.user) throw new Error('Entre na sua conta para registrar a atividade.');
    const { data: lead, error: leadError } = await this.client.from('leads').select('id').eq('organization_id', organizationId).eq('id', leadId).single();
    if (leadError || !lead) throw new Error('Lead não encontrado nesta organização.');
    const { data, error } = await this.client.from('crm_activities').insert({ organization_id: organizationId, lead_id: leadId, user_id: auth.user.id, type, summary: summary.trim() }).select().single();
    if (error) throw error;
    return data as LeadActivity;
  }
}
export const leadActivitiesRepository = new LeadActivitiesRepository();
