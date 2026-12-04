import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { company, website, domain } = body;

    if (!company && !website && !domain) {
      return NextResponse.json(
        { error: 'Informe company, website ou domain' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      discovered: {
        company: company || '',
        website: website || '',
        domain: domain || '',
        source: 'discover-api',
        discoveredAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
