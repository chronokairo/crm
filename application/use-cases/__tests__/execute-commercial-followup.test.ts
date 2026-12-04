import { describe, it, expect, beforeEach } from 'vitest';
import { ExecuteCommercialFollowupUseCase } from '@/domains/crm/application/use-cases/execute-commercial-followup';
import type { LeadRepositoryPort } from '@/domains/crm/application/ports/lead-repository-port';
import type {
  CompanyControlPlanePort,
  CompanyStateSnapshot,
} from '@/domains/control-plane/application/ports/company-control-plane-port';
import type { Lead, FollowupDraft } from '@/domains/crm/domain/commercial';
import type { AgentEntity, JobEntity } from '@/domains/control-plane/domain/company';

/*
 * Teste determinístico: nenhum Supabase, Resend ou rede. Os leads abaixo são
 * EXPLICITAMENTE FICTÍCIOS (domínio reservado `.example`, nomes "Fictícia").
 * O fake do Control Plane reproduz o contrato do adaptador real para o gate
 * `outbound_contact` (aprovar → despachar; rejeitar → marcar como rejeitado);
 * o despacho real via Resend é coberto em
 * `control-plane/infra/control-plane/__tests__/outbound-dispatch.test.ts`.
 */

const FICTITIOUS_LEADS: Lead[] = [
  {
    id: 'lead-ficticio-proposta',
    name: 'Ana Exemplo',
    company: 'Logística Fictícia Alfa Ltda.',
    contactPerson: 'Ana Exemplo',
    contactRole: 'Superintendência de Operações (fictícia)',
    email: 'ana.exemplo@alfa.example',
    segment: 'logistica',
    score: 92,
    stage: 'proposal',
    needsSummary: 'Isolamento multitenant e SLA de agentes',
    lastContactDate: '2026-01-05T12:00:00.000Z',
    daysWithoutContact: 9,
    priority: 'high',
    status: 'awaiting_followup',
  },
  {
    id: 'lead-ficticio-qualificacao',
    name: 'Bruno Teste',
    company: 'Clínica Fictícia Beta S.A.',
    contactPerson: 'Bruno Teste',
    contactRole: 'Governança Médica (fictícia)',
    email: 'bruno.teste@beta.example',
    segment: 'saude',
    score: 78,
    stage: 'qualification',
    needsSummary: 'Emissão de laudos ocupacionais',
    lastContactDate: '2026-01-08T12:00:00.000Z',
    daysWithoutContact: 6,
    priority: 'medium',
    status: 'awaiting_followup',
  },
  {
    id: 'lead-ficticio-inbound',
    name: 'Carla Demo',
    company: 'Indústria Fictícia Gama ME',
    contactPerson: 'Carla Demo',
    contactRole: 'Diretoria Administrativa (fictícia)',
    email: 'carla.demo@gama.example',
    segment: 'industria',
    score: 55,
    stage: 'inbound',
    needsSummary: 'Triagem documental com IA',
    lastContactDate: '2026-01-12T12:00:00.000Z',
    daysWithoutContact: 1,
    priority: 'low',
    status: 'awaiting_contact',
  },
];

class InMemoryLeadRepository implements LeadRepositoryPort {
  private readonly leads: Lead[];
  private readonly drafts = new Map<string, FollowupDraft>();

  constructor(leads: Lead[]) {
    this.leads = leads.map((lead) => ({ ...lead }));
  }

  async listLeadsAwaitingFollowup(): Promise<Lead[]> {
    return this.leads.filter((lead) => lead.status === 'awaiting_contact' || lead.status === 'awaiting_followup');
  }

  async getLeadById(id: string): Promise<Lead | null> {
    return this.leads.find((lead) => lead.id === id) ?? null;
  }

  async saveFollowupDraft(draft: FollowupDraft): Promise<void> {
    this.drafts.set(draft.id, { ...draft });
  }

  // O caso de uso não vincula rascunhos ao job; o fake devolve todos os pendentes.
  async getDraftsByJobId(_jobId: string): Promise<FollowupDraft[]> {
    return this.getAllDrafts();
  }

  async updateDraftStatus(draftId: string, status: FollowupDraft['status'], dispatchedAt?: string): Promise<void> {
    const draft = this.drafts.get(draftId);
    if (!draft) throw new Error(`Rascunho ${draftId} inexistente`);
    this.drafts.set(draftId, { ...draft, status, ...(dispatchedAt ? { dispatchedAt } : {}) });
  }

  async updateLeadStatus(leadId: string, status: Lead['status']): Promise<void> {
    const lead = this.leads.find((item) => item.id === leadId);
    if (lead) lead.status = status;
  }

  getAllDrafts(): FollowupDraft[] {
    return [...this.drafts.values()].map((draft) => ({ ...draft }));
  }

  getLeadStatus(leadId: string): Lead['status'] | undefined {
    return this.leads.find((lead) => lead.id === leadId)?.status;
  }
}

type Outbox = Array<{ to: string; subject: string }>;

class InMemoryControlPlane implements CompanyControlPlanePort {
  private readonly jobs: JobEntity[] = [];
  private readonly agents: AgentEntity[] = [
    {
      id: 'agent-commercial',
      role: 'commercial',
      name: 'AI Comercial (fictício)',
      title: 'Comercial',
      department: 'Comercial',
      status: 'idle',
      currentTask: '',
      tokensProcessed: 0,
      costUsd: 0,
      lastActivity: '',
      activeTools: [],
      coordinates: [0, 0, 0],
      color: '#000000',
      accentColor: '#ffffff',
    },
  ];
  private readonly listeners = new Set<(snapshot: CompanyStateSnapshot) => void>();

  constructor(private readonly leads: InMemoryLeadRepository, readonly outbox: Outbox = []) {}

  async getSnapshot(): Promise<CompanyStateSnapshot> {
    return {
      agents: this.agents.map((agent) => ({ ...agent })),
      jobs: this.jobs.map((job) => ({ ...job, evidence: [...job.evidence], approvalGate: job.approvalGate && { ...job.approvalGate } })),
      telemetry: {
        totalJobsCompleted: this.jobs.filter((job) => job.status === 'completed').length,
        totalCostUsd: 0,
        activeAgentsCount: 0,
        pendingApprovalsCount: this.jobs.filter((job) => job.approvalGate?.status === 'pending').length,
        averageCycleTimeMinutes: 0,
        handoffsInFlight: 0,
      },
    };
  }

  async submitJob(job: JobEntity): Promise<void> {
    this.jobs.unshift(job);
    const agent = this.agents.find((item) => item.role === job.agentRole);
    if (agent) {
      agent.status = job.status === 'waiting_approval' ? 'waiting_approval' : 'working';
      agent.currentJobId = job.id;
    }
    this.notify();
  }

  async approveJob(approvalId: string, rationale?: string): Promise<void> {
    const job = this.findByGate(approvalId);
    job.approvalGate!.status = 'approved';
    job.status = 'completed';
    job.evidence.push(`Aprovado: ${rationale ?? 'sem justificativa'}`);
    if (job.approvalGate!.type === 'outbound_contact') {
      const dispatchedAt = new Date().toISOString();
      for (const draft of await this.leads.getDraftsByJobId(job.id)) {
        if (draft.status === 'dispatched') continue;
        this.outbox.push({ to: draft.recipientEmail, subject: draft.subject });
        await this.leads.updateDraftStatus(draft.id, 'dispatched', dispatchedAt);
        await this.leads.updateLeadStatus(draft.leadId, 'in_dialogue');
      }
      job.evidence.push('Disparo Externo Concluído (outbox em memória).');
    }
    this.releaseAgent(job);
  }

  async rejectJob(approvalId: string, reason: string): Promise<void> {
    const job = this.findByGate(approvalId);
    job.approvalGate!.status = 'rejected';
    job.status = 'rejected';
    job.evidence.push(`Rejeitado: ${reason}`);
    if (job.approvalGate!.type === 'outbound_contact') {
      for (const draft of await this.leads.getDraftsByJobId(job.id)) {
        await this.leads.updateDraftStatus(draft.id, 'rejected');
      }
    }
    this.releaseAgent(job);
  }

  subscribe(callback: (snapshot: CompanyStateSnapshot) => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  private findByGate(approvalId: string): JobEntity {
    const job = this.jobs.find((item) => item.approvalGate?.id === approvalId);
    if (!job?.approvalGate) throw new Error(`Gate ${approvalId} inexistente`);
    return job;
  }

  private releaseAgent(job: JobEntity) {
    const agent = this.agents.find((item) => item.currentJobId === job.id);
    if (agent) agent.status = 'idle';
    this.notify();
  }

  private notify() {
    void this.getSnapshot().then((snapshot) => this.listeners.forEach((listener) => listener(snapshot)));
  }
}

describe('ExecuteCommercialFollowupUseCase', () => {
  let leadRepo: InMemoryLeadRepository;
  let controlPlane: InMemoryControlPlane;
  let useCase: ExecuteCommercialFollowupUseCase;

  beforeEach(() => {
    leadRepo = new InMemoryLeadRepository(FICTITIOUS_LEADS);
    controlPlane = new InMemoryControlPlane(leadRepo);
    useCase = new ExecuteCommercialFollowupUseCase(leadRepo, controlPlane);
  });

  it('deve escanear leads pendentes de contato e elaborar rascunhos de follow-up personalizados', async () => {
    const result = await useCase.execute();

    expect(result.leadsScannedCount).toBe(FICTITIOUS_LEADS.length);
    expect(result.drafts.length).toBe(result.leadsScannedCount);
    expect(result.drafts.map((d) => d.leadId).sort()).toEqual(FICTITIOUS_LEADS.map((l) => l.id).sort());
    expect(result.stage).toBe('commercial');
    expect(result.requiresApproval).toBe(true);

    const proposalDraft = result.drafts.find((d) => d.companyName === 'Logística Fictícia Alfa Ltda.');
    expect(proposalDraft).toBeDefined();
    expect(proposalDraft?.recipientRole).toContain('Superintendência');
    expect(proposalDraft?.recipientEmail).toBe('ana.exemplo@alfa.example');
    expect(proposalDraft?.subject).toContain('Segurança e SLA');
    expect(proposalDraft?.status).toBe('pending_approval');

    const qualificationDraft = result.drafts.find((d) => d.companyName === 'Clínica Fictícia Beta S.A.');
    expect(qualificationDraft).toBeDefined();
    expect(qualificationDraft?.recipientRole).toContain('Governança');
    expect(qualificationDraft?.subject).toContain('Chronokat');
    expect(qualificationDraft?.subject).toContain('Laudos Ocupacionais');

    const inboundDraft = result.drafts.find((d) => d.companyName === 'Indústria Fictícia Gama ME');
    expect(inboundDraft?.subject).toContain('Recebemos seu interesse');
    expect(inboundDraft?.body).toContain('triagem documental com ia');

    for (const draft of result.drafts) {
      expect(draft.channel).toBe('email');
      expect(draft.subject).toContain('Chronokat');
      expect(draft.complianceCheck.lgpdCompliant).toBe(true);
      expect(draft.complianceCheck.hasOptOut).toBe(true);
      expect(draft.complianceCheck.toneAppropriate).toBe(true);
      expect(draft.status).toBe('pending_approval');
    }
  });

  it('deve registrar o job no Control Plane com status waiting_approval e NÃO enviar mensagens antes da aprovação', async () => {
    const result = await useCase.execute();

    const snapshot = await controlPlane.getSnapshot();
    const job = snapshot.jobs.find((j) => j.id === result.jobId);

    expect(job).toBeDefined();
    expect(job?.agentRole).toBe('commercial');
    expect(job?.status).toBe('waiting_approval');
    expect(job?.requiresApproval).toBe(true);
    expect(job?.approvalGate).toBeDefined();
    expect(job?.approvalGate?.id).toBe(result.approvalGateId);
    expect(job?.approvalGate?.type).toBe('outbound_contact');
    expect(job?.approvalGate?.status).toBe('pending');
    expect(job?.evidence.some((e) => e.includes('LGPD'))).toBe(true);
    expect(job?.evidence.some((e) => e.includes('Nenhuma mensagem foi despachada'))).toBe(true);

    // Agente comercial deve estar aguardando aprovação
    const commAgent = snapshot.agents.find((a) => a.role === 'commercial');
    expect(commAgent?.status).toBe('waiting_approval');
    expect(commAgent?.currentJobId).toBe(job?.id);

    // Mensagens devem permanecer como não despachadas no repositório
    const drafts = leadRepo.getAllDrafts();
    expect(drafts).toHaveLength(FICTITIOUS_LEADS.length);
    expect(drafts.every((d) => d.status === 'pending_approval')).toBe(true);
    expect(drafts.some((d) => d.status === 'dispatched')).toBe(false);
    expect(controlPlane.outbox).toHaveLength(0);
  });

  it('quando o Diretor aprovar o gate, o job deve ser concluído e as mensagens despachadas', async () => {
    const result = await useCase.execute();

    await controlPlane.approveJob(result.approvalGateId, 'Aprovado após conferência dos rascunhos (teste).');

    const snapshot = await controlPlane.getSnapshot();
    const job = snapshot.jobs.find((j) => j.id === result.jobId);

    expect(job?.status).toBe('completed');
    expect(job?.approvalGate?.status).toBe('approved');
    expect(job?.evidence.some((e) => e.includes('Disparo Externo Concluído'))).toBe(true);

    const drafts = leadRepo.getAllDrafts();
    expect(drafts.every((d) => d.status === 'dispatched')).toBe(true);
    expect(drafts.every((d) => typeof d.dispatchedAt === 'string')).toBe(true);
    expect(controlPlane.outbox.map((m) => m.to).sort()).toEqual(FICTITIOUS_LEADS.map((l) => l.email).sort());
    expect(FICTITIOUS_LEADS.every((l) => leadRepo.getLeadStatus(l.id) === 'in_dialogue')).toBe(true);
  });

  it('quando o Diretor rejeitar o gate, o job deve ser rejeitado e as mensagens NÃO despachadas', async () => {
    const result = await useCase.execute();

    await controlPlane.rejectJob(result.approvalGateId, 'Tom inadequado (teste).');

    const snapshot = await controlPlane.getSnapshot();
    const job = snapshot.jobs.find((j) => j.id === result.jobId);

    expect(job?.status).toBe('rejected');
    expect(job?.approvalGate?.status).toBe('rejected');

    const drafts = leadRepo.getAllDrafts();
    expect(drafts.some((d) => d.status === 'dispatched')).toBe(false);
    expect(drafts.every((d) => d.status === 'rejected')).toBe(true);
    expect(controlPlane.outbox).toHaveLength(0);
  });

  it('não gera rascunhos nem despacha quando não há leads aguardando contato', async () => {
    const emptyRepo = new InMemoryLeadRepository([{ ...FICTITIOUS_LEADS[0], status: 'closed' }]);
    const emptyPlane = new InMemoryControlPlane(emptyRepo);
    const result = await new ExecuteCommercialFollowupUseCase(emptyRepo, emptyPlane).execute();

    expect(result.leadsScannedCount).toBe(0);
    expect(result.drafts).toHaveLength(0);
    expect(emptyRepo.getAllDrafts()).toHaveLength(0);
    expect(emptyPlane.outbox).toHaveLength(0);
  });
});
