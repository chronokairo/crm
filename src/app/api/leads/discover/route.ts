import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/infrastructure/supabase/client';
import { CreateLeadUseCase } from '@/domains/crm/application/crm.use-cases';
import { SupabaseLeadRepository } from '@/infrastructure/supabase/repositories/lead.repository';
import { entityCreationServices } from '@/infrastructure/services/entity-creation';
import {
  discoverCompanies,
  scanBuyingSignals,
  findDecisionMakers,
  verifyEmail,
  draftColdEmailWithAI,
  type OutreachConfig,
} from '@chronokairo/outreach';

const outreachConfig: OutreachConfig = {
  mailbox: 'gmail',
  dailyLimit: 50,
  officeHoursOnly: false,
  autopilot: false,
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { icp, limit = 5, city, country, tenantId } = body;

    if (!icp || typeof icp !== 'string') {
      return NextResponse.json(
        { error: 'ICP é obrigatório' },
        { status: 400 }
      );
    }

    if (!tenantId || typeof tenantId !== 'string') {
      return NextResponse.json(
        { error: 'tenantId é obrigatório (use o ID do usuário logado no CRM)' },
        { status: 400 }
      );
    }

    // 1. Descobrir empresas via OpenStreetMap
    const companies = await discoverCompanies({
      icp,
      limit,
      city,
      country,
    });

    const createdLeads: any[] = [];
    const errors: string[] = [];

    const repo = new SupabaseLeadRepository();
    const useCase = new CreateLeadUseCase(repo, entityCreationServices);

    for (const company of companies) {
      try {
        // 2. Sinais de compra
        const signals = await scanBuyingSignals(company.website || '');

        // 3. Quem decide
        const decisionMakers = await findDecisionMakers(
          company.website || '',
          company.name
        );

        // 4. Melhor decisor e email
        const bestDecisionMaker = decisionMakers[0];
        const domain = company.website
          ? company.website.replace(/https?:\/\//, '').replace(/www\./, '')
          : 'example.com';
        const emailResult = await verifyEmail(
          domain,
          bestDecisionMaker?.name?.split(' ')[0],
          bestDecisionMaker?.name?.split(' ').slice(1).join(' ')
        );

        if (emailResult.status as unknown as string === 'invalid') {
          errors.push(`${company.name}: email inválido`);
          continue;
        }

        // 5. Rascunho com IA
        const draft = await draftColdEmailWithAI(outreachConfig, {
          prospectName: bestDecisionMaker?.name || 'Responsável',
          companyName: company.name,
          signals,
          decisionMakers,
          bestEmail: emailResult.status !== 'invalid'
            ? { address: emailResult.address, status: emailResult.status }
            : undefined,
        });

        // 6. Salvar como lead no CRM
        const lead = await useCase.execute(tenantId, {
          name: bestDecisionMaker?.name || company.name,
          company: company.name,
          email: emailResult.address,
          phone: undefined,
          taxId: undefined,
          segment: undefined,
          tier: undefined,
          estimatedValue: undefined,
          location: company.city || company.country || undefined,
          source: 'outreach',
          approach: draft.subject,
          notes: `Sinais: ${signals.map((s) => s.description).join('; ') || 'nenhum'}. Decisor: ${bestDecisionMaker?.name || 'não identificado'} (${bestDecisionMaker?.role || 'sem cargo'}).`,
          tags: ['outreach', ...signals.map((s) => s.type)],
          status: 'Novo',
        });

        createdLeads.push({
          id: lead.id,
          name: lead.name,
          company: lead.company,
          email: lead.email,
          status: lead.status,
          signals: signals.length,
          decisionMakers: decisionMakers.length,
        });
      } catch (err) {
        errors.push(`${company.name}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    return NextResponse.json({
      ok: true,
      discovered: companies.length,
      created: createdLeads.length,
      leads: createdLeads,
      errors,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}
