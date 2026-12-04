import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { to, subject, body: emailBody, templateId } = body;

    if (!to || !subject || !emailBody) {
      return NextResponse.json(
        { error: 'Informe to, subject e body' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      messageId: `msg-${Date.now()}`,
      to,
      subject,
      templateId,
      sentAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
