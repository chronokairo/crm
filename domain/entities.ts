export type TenantId = string;
export type EntityId = string;

export interface TenantEntity {
    id: EntityId;
    tenantId: TenantId;
    createdAt: string;
    updatedAt: string;
}

export type CustomerKind = 'individual' | 'company';
export type CustomerStatus = 'prospect' | 'active' | 'inactive';

export interface CustomerAddress {
    street?: string;
    number?: string;
    district?: string;
    city?: string;
    state?: string;
    postalCode?: string;
}

export interface Customer extends TenantEntity {
    kind: CustomerKind;
    name: string;
    legalName?: string;
    taxId?: string;
    email?: string;
    phone?: string;
    status: CustomerStatus;
    source?: string;
    notes?: string;
    address?: CustomerAddress;
    tags: string[];
}

export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'lost' | 'converted';

export interface Lead extends TenantEntity {
    name: string;
    email?: string;
    phone?: string;
    company?: string;
    source?: string;
    interest?: string;
    status: LeadStatus;
    customerId?: EntityId;
    notes?: string;
    tags: string[];
}

export type DealStage = 'open' | 'proposal' | 'negotiation' | 'won' | 'lost';

export interface Deal extends TenantEntity {
    title: string;
    value: number;
    currency: string;
    stage: DealStage;
    customerId?: EntityId;
    leadId?: EntityId;
    ownerId?: string;
    expectedCloseDate?: string;
    closedAt?: string;
    notes?: string;
    tags: string[];
}
