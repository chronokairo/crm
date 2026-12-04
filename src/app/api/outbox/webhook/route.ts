import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/infrastructure/supabase/client';

/**
 * Webhook de devolução de respostas de e-mail.
 *
 * Recebido do provedor de e-mail (ex.: Resend webhook, ou um adaptador
 * próprio do apps/mail) quando um destinatário responde um e-mail de
 * outreach, faz opt-out ou há um bounce.
 *
 * Body esperado:
 * {
 *   "email_id": "<id do e-mail no outbox>",
 *   "event_type": "replied" | "opted-out" | "bounced" | "delivered",
 *   "to_address": "contato@empresa.com",
 *   "subject": "Re: Quick question about Telhas SP",
 *   "body": "texto da resposta",
 *   "received_at": "2026-11-14T10:00:00Z"
 * }
 *
 * Atualiza o evento em crm_outbox_events com o novo status e metadados.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email_id, event_type, to_address, subject, body: bodyText, received_at } = body;

    if (!email_id || !event_type) {
      return NextResponse.json(
        { error: 'email_id e event_type são obrigatórios' },
        { status: 400 }
      );
    }

    const allowedEvents = ['replied', 'opted-out', 'bounced', 'delivered'] as const;
    if (!allowedEvents.includes(event_type as any)) {
      return NextResponse.json(
        { error: 'event_type inválido' },
        { status: 400 }
      );
    }

    // Busca o evento existente
    const { data: existing, error: findError } = await supabaseAdmin
      .from('crm_outbox_events')
      .select('*')
      .eq('email_id', email_id)
      .single();

    if (findError || !existing) {
      return NextResponse.json(
        { error: 'Evento de outbox não encontrado' },
        { status: 404 }
      );
    }

    // Atualiza o status e metadados da resposta
    const updateData: any = {
      status: event_type,
      updated_at: new Date().toISOString(),
    };

    if (event_type === 'sent') {
      updateData.sent_at = received_at || new Date().toISOString();
    }

    const { data, error } = await supabaseAdmin
      .from('crm_outbox_events')
      .update(updateData)
      .eq('email_id', email_id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({
      ok: true,
      email_id,
      status: event_type,
      updated_at: data.updated_at,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
