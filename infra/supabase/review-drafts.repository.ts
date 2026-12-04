import { supabase } from '@/shared/database';

export interface ReviewDraft {
  id: string;
  leadId: string;
  company: string;
  email: string;
  summary: string;
  details: string;
}

export class ReviewDraftsRepository {
  constructor(private readonly client = supabase) {}

  async list(organizationId: string): Promise<ReviewDraft[]> {
    if (!organizationId) return [];
    const results: ReviewDraft[] = [];
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await this.client.from('crm_activities')
        .select('id,organization_id,lead_id,summary,details,leads(name,company,email,status)')
        .eq('organization_id', organizationId)
        .filter('outcome', 'eq', 'draft_pending_review')
        .order('id', { ascending: true }).range(offset, offset + 499);
      if (error) throw error;
      for (const row of data ?? []) {
        const lead = Array.isArray(row.leads) ? row.leads[0] : row.leads;
        if (!lead || lead.status !== 'Novo') continue;
        const identity = `${lead.name ?? ''} ${lead.company ?? ''}`.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        if (/\bchronokairoa\b|colegio\s+(?:do\s+)?seculo/.test(identity)) continue;
        results.push({ id: row.id, leadId: row.lead_id, company: lead.company || lead.name,
          email: lead.email ?? '', summary: row.summary, details: row.details ?? '' });
      }
      if (!data || data.length < 500) return results;
    }
  }
}

export const reviewDraftsRepository = new ReviewDraftsRepository();
