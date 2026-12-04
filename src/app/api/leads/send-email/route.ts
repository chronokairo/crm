import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/infrastructure/supabase/client';
import {
  Outbox,
  MailSender,
  draftColdEmailWithAI,
  type OutreachConfig,
} from '@chronokairo/outreach';
import { SupabaseOutboxStorage } from '@/infrastructure/supabase/repositories/outbox.repository';

const outbox = new Outbox(new SupabaseOutboxStorage());
const sender = new MailSender({
  mailbox: 'gmail',
  dailyLimit: 50,
  officeHoursOnly: false,
  autopilot: false,
});

const outreachConfig: OutreachConfig = {
  mailbox: 'gmail',
  dailyLimit: 50,
  officeHoursOnly: false,
  autopilot: false,
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id } = body;

    if (!id || typeof id !== 'string') {
      return NextResponse.json({ error: 'ID do lead é obrigatório' }, { status: 400 });
    }

    // Busca o lead no banco
    const { data: lead, error: leadError } = await supabaseAdmin
      .from('leads')
      .select('*')
      .eq('id', id)
      .single();

    if (leadError || !lead) {
      return NextResponse.json({ error: 'Lead não encontrado' }, { status: 404 });
    }

    // Gera o e-mail com IA
    const draft = await draftColdEmailWithAI(outreachConfig, {
      prospectName: lead.name,
      companyName: lead.company,
      signals: [],
      decisionMakers: [],
      bestEmail: lead.email
        ? { address: lead.email, status: 'verified' }
        : undefined,
    });

    if (!lead.email) {
      return NextResponse.json(
        { error: 'Lead não tem endereço de e-mail' },
        { status: 400 }
      );
    }

    // Coloca no outbox (pré-envio automático, persistido no Supabase)
    draft.to = lead.email;
    const outboxEmail = await outbox.create(draft);

    if (!outboxEmail.preSendCheck.passed) {
      return NextResponse.json(
        {
          error: 'Pré-envio rejeitado',
          reasons: outboxEmail.preSendCheck.reasons,
        },
        { status: 400 }
      );
    }

    // Aprova e envia
    await outbox.approve(outboxEmail.id);
    const result = await sender.send(outboxEmail);

    if (result.ok) {
      await outbox.sent(outboxEmail.id);

      // Atualiza o status do lead para 'Em Contato'
      await supabaseAdmin
        .from('leads')
        .update({
          status: 'Em Contato',
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);

      return NextResponse.json({
        ok: true,
        id: result.id,
        message: 'E-mail enviado com sucesso',
      });
    }

    return NextResponse.json(
      { ok: false, error: result.error },
      { status: 500 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
