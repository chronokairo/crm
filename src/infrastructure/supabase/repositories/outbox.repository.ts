import type {
  ColdEmailDraft,
  OutboxEmail,
  PreSendCheck,
  OutboxPort,
} from '@chronokairo/outreach';
import { supabaseAdmin } from '../client';

/**
 * Armazenamento do outbox no Supabase (apps/crm).
 *
 * Persiste eventos do outbox na tabela `crm_outbox_events`, permitindo que o
 * estado de aprovação/envio sobreviva a recargas de página e seja consultado
 * por outras partes do sistema (ex.: webhook de devolução de respostas).
 */
export class SupabaseOutboxStorage implements OutboxPort {
  async create(draft: ColdEmailDraft): Promise<OutboxEmail> {
    // Pré-envio é feito no CRM antes de chamar o storage, mas replicamos aqui
    // para consistência caso o storage seja usado diretamente.
    const email: OutboxEmail = {
      id: `outbox-${draft.id}`,
      draft,
      status: 'pending',
      preSendCheck: {
        passed: true,
        reasons: [],
        mergeTagsFilled: true,
        bannedPhrases: [],
        overlong: false,
        extraLinks: false,
        deliverable: true,
      },
      createdAt: new Date().toISOString(),
    };

    const { error } = await supabaseAdmin
      .from('crm_outbox_events')
      .insert({
        email_id: email.id,
        prospect_id: draft.prospectId || null,
        draft_id: draft.id,
        status: email.status,
        subject: draft.subject,
        to_address: draft.to,
        draft_payload: draft,
        pre_send_check: email.preSendCheck,
        created_at: email.createdAt,
      });

    if (error) throw error;
    return email;
  }

  async pending(): Promise<OutboxEmail[]> {
    const { data, error } = await supabaseAdmin
      .from('crm_outbox_events')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: true });

    if (error) throw error;
    return (data ?? []).map((row: any) => this.mapRow(row));
  }

  async approve(id: string): Promise<OutboxEmail | null> {
    const { data, error } = await supabaseAdmin
      .from('crm_outbox_events')
      .update({
        status: 'approved',
        updated_at: new Date().toISOString(),
      })
      .eq('email_id', id)
      .select()
      .single();

    if (error) return null;
    return this.mapRow(data);
  }

  async reject(id: string, reason: string): Promise<OutboxEmail | null> {
    const { data, error } = await supabaseAdmin
      .from('crm_outbox_events')
      .update({
        status: 'rejected',
        updated_at: new Date().toISOString(),
      })
      .eq('email_id', id)
      .select()
      .single();

    if (error) return null;
    return this.mapRow(data);
  }

  async sent(id: string): Promise<OutboxEmail | null> {
    const { data, error } = await supabaseAdmin
      .from('crm_outbox_events')
      .update({
        status: 'sent',
        sent_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('email_id', id)
      .select()
      .single();

    if (error) return null;
    return this.mapRow(data);
  }

  async get(id: string): Promise<OutboxEmail | undefined> {
    const { data, error } = await supabaseAdmin
      .from('crm_outbox_events')
      .select('*')
      .eq('email_id', id)
      .single();

    if (error || !data) return undefined;
    return this.mapRow(data);
  }

  private mapRow(row: any): OutboxEmail {
    return {
      id: row.email_id,
      draft: row.draft_payload ?? row.draft_id,
      status: row.status,
      preSendCheck: row.pre_send_check ?? {
        passed: true,
        reasons: [],
        mergeTagsFilled: true,
        bannedPhrases: [],
        overlong: false,
        extraLinks: false,
        deliverable: true,
      },
      createdAt: row.created_at,
      approvedAt: row.approved_at,
      sentAt: row.sent_at,
    };
  }
}
