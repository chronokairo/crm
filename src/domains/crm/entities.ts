export interface TenantEntity {
  tenantId: string;
  createdAt: string;
  updatedAt: string;
}

export interface Customer extends TenantEntity {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  tags: string[];
}

export interface Lead extends TenantEntity {
  id: string;
  name: string;
  company: string;
  email?: string;
  phone?: string;
  taxId?: string;
  segment?: string;
  tier?: 'A' | 'B' | 'C';
  estimatedValue?: number;
  location?: string;
  source?: string;
  approach?: string;
  notes?: string;
  status: 'Novo' | 'Em Contato' | 'Qualificado' | 'Desqualificado' | 'Convertido';
  tags: string[];
}

export interface Deal extends TenantEntity {
  id: string;
  title: string;
  value: number;
  currency: string;
  tags: string[];
}

export type CustomerRepository = {
  list(tenantId: string): Promise<Customer[]>;
  findById(tenantId: string, id: string): Promise<Customer | null>;
  save(tenantId: string, customer: Omit<Customer, 'tenantId'>): Promise<Customer>;
  delete(tenantId: string, id: string): Promise<boolean>;
};

export type LeadRepository = {
  list(tenantId: string): Promise<Lead[]>;
  findById(tenantId: string, id: string): Promise<Lead | null>;
  save(tenantId: string, lead: Omit<Lead, 'tenantId'>): Promise<Lead>;
  delete(tenantId: string, id: string): Promise<boolean>;
};

export type DealRepository = {
  list(tenantId: string): Promise<Deal[]>;
  findById(tenantId: string, id: string): Promise<Deal | null>;
  save(tenantId: string, deal: Omit<Deal, 'tenantId'>): Promise<Deal>;
  delete(tenantId: string, id: string): Promise<boolean>;
};

export type EntityCreationServices = {
  generateId(entity: 'customer' | 'lead' | 'deal'): string;
  now(): string;
};

export type CreateCustomerInput = Omit<Customer, 'tenantId' | 'createdAt' | 'updatedAt' | 'id'> & {
  id?: string;
};
export type UpdateCustomerInput = Partial<
  Omit<Customer, 'tenantId' | 'id' | 'createdAt' | 'updatedAt'>
>;
export type CreateLeadInput = Omit<Lead, 'tenantId' | 'createdAt' | 'updatedAt' | 'id'> & { id?: string };
export type UpdateLeadInput = Partial<
  Omit<Lead, 'tenantId' | 'id' | 'createdAt' | 'updatedAt'>
>;
export type CreateDealInput = Omit<Deal, 'tenantId' | 'createdAt' | 'updatedAt'> & { id?: string };
export type UpdateDealInput = Partial<
  Omit<Deal, 'tenantId' | 'id' | 'createdAt' | 'updatedAt'>
>;
