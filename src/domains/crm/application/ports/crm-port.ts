// Porta (ADR-0028/0032): CRM de leads do Control Plane. Escopado por organizacao.
// Integra às tabelas reais da plataforma: `leads` + `crm_activities` (Supabase).

export type LeadStatus =
  | 'Novo'
  | 'Em Contato'
  | 'Qualificado'
  | 'Desqualificado'
  | 'Convertido';

export interface LeadRecord {
  id: string;
  organizationId: string;
  companyName: string;
  contactName?: string;
  contactEmail?: string;
  contactRole?: string;
  source?: string;
  notes?: string;
  segment?: string;
  tier?: 'A' | 'B' | 'C';
  estimatedValue?: number;
  location?: string;
  status: LeadStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLeadInput {
  organizationId: string;
  companyName: string;
  contactName?: string;
  contactEmail?: string;
  contactRole?: string;
  source?: string;
  notes?: string;
  segment?: string;
  tier?: 'A' | 'B' | 'C';
  estimatedValue?: number;
  location?: string;
  requestedBy?: string;
  status?: LeadStatus;
}

export interface LogActivityInput {
  organizationId: string;
  leadId: string;
  type: string;
  summary: string;
  details?: string;
  dueDate?: string;
  completedAt?: string | null;
  actorUserId: string;
}

export interface CrmActivityRecord {
  id: string;
  organizationId: string;
  leadId: string;
  type: string;
  summary: string;
  details?: string;
  dueDate?: string;
  completedAt?: string | null;
  createdAt: string;
}

export interface CrmPort {
  createLead(input: CreateLeadInput): Promise<LeadRecord>;
  getLeadById(id: string): Promise<LeadRecord | null>;
  listLeads(
    organizationId: string,
    filter?: { status?: LeadStatus[] },
  ): Promise<LeadRecord[]>;
  updateLead(
    id: string,
    patch: Partial<
      Pick<
        LeadRecord,
        'status' | 'notes'
      >
    >,
  ): Promise<LeadRecord>;
  logActivity(input: LogActivityInput): Promise<CrmActivityRecord>;
}
