import type {
  Customer,
  CustomerRepository,
  Deal,
  DealRepository,
  EntityCreationServices,
  Lead,
  LeadRepository,
  TenantEntity,
  CreateCustomerInput,
  UpdateCustomerInput,
  CreateLeadInput,
  UpdateLeadInput,
  CreateDealInput,
  UpdateDealInput,
} from '../entities';

const requireText = (value: string, field: string): string => {
  const normalized = value.trim();
  if (!normalized) throw new Error(`${field} is required`);
  return normalized;
};

const validateEmail = (email?: string): void => {
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('email is invalid');
  }
};

const validateTenant = (tenantId: string): string =>
  requireText(tenantId, 'tenantId');

const list = async <T extends TenantEntity>(
  repository: TenantRepository<T>,
  tenantId: string,
): Promise<T[]> => repository.list(validateTenant(tenantId));

const remove = async <T extends TenantEntity>(
  repository: TenantRepository<T>,
  tenantId: string,
  id: string,
): Promise<boolean> => repository.delete(validateTenant(tenantId), id);

type TenantRepository<T> = {
  list(tenantId: string): Promise<T[]>;
  findById(tenantId: string, id: string): Promise<T | null>;
  save(tenantId: string, item: Omit<T, 'tenantId'>): Promise<T>;
  delete(tenantId: string, id: string): Promise<boolean>;
};

export class ListCustomersUseCase {
  constructor(private readonly repository: CustomerRepository) {}
  execute(tenantId: string): Promise<Customer[]> {
    return list(this.repository, validateTenant(tenantId));
  }
}

export class CreateCustomerUseCase {
  constructor(
    private readonly repository: CustomerRepository,
    private readonly services: EntityCreationServices,
  ) {}
  execute(tenantId: string, input: CreateCustomerInput): Promise<Customer> {
    const scopedTenant = validateTenant(tenantId);
    validateEmail(input.email);
    const now = this.services.now();
    return this.repository.save(scopedTenant, {
      ...input,
      id: input.id ? requireText(input.id, 'id') : this.services.generateId('customer'),
      name: requireText(input.name, 'name'),
      tags: [...input.tags],
      createdAt: now,
      updatedAt: now,
    });
  }
}

export class UpdateCustomerUseCase {
  constructor(
    private readonly repository: CustomerRepository,
    private readonly services: Pick<EntityCreationServices, 'now'>,
  ) {}
  async execute(
    tenantId: string,
    id: string,
    updates: UpdateCustomerInput,
  ): Promise<Customer | null> {
    const scopedTenant = validateTenant(tenantId);
    const current = await this.repository.findById(
      scopedTenant,
      requireText(id, 'id'),
    );
    if (!current) return null;
    validateEmail(updates.email);
    return this.repository.save(scopedTenant, {
      ...current,
      ...updates,
      name:
        updates.name === undefined
          ? current.name
          : requireText(updates.name, 'name'),
      tags: updates.tags ? [...updates.tags] : current.tags,
      updatedAt: this.services.now(),
    });
  }
}

export class DeleteCustomerUseCase {
  constructor(private readonly repository: CustomerRepository) {}
  execute(tenantId: string, id: string): Promise<boolean> {
    return remove(this.repository, tenantId, id);
  }
}

export class ListLeadsUseCase {
  constructor(private readonly repository: LeadRepository) {}
  execute(tenantId: string): Promise<Lead[]> {
    return list(this.repository, validateTenant(tenantId));
  }
}

export class CreateLeadUseCase {
  constructor(
    private readonly repository: LeadRepository,
    private readonly services: EntityCreationServices,
  ) {}
  execute(tenantId: string, input: CreateLeadInput): Promise<Lead> {
    const scopedTenant = validateTenant(tenantId);
    validateEmail(input.email);
    const now = this.services.now();
    return this.repository.save(scopedTenant, {
      ...input,
      id: input.id ? requireText(input.id, 'id') : this.services.generateId('lead'),
      name: requireText(input.name, 'name'),
      tags: [...input.tags],
      createdAt: now,
      updatedAt: now,
    });
  }
}

export class UpdateLeadUseCase {
  constructor(
    private readonly repository: LeadRepository,
    private readonly services: Pick<EntityCreationServices, 'now'>,
  ) {}
  async execute(
    tenantId: string,
    id: string,
    updates: UpdateLeadInput,
  ): Promise<Lead | null> {
    const scopedTenant = validateTenant(tenantId);
    const current = await this.repository.findById(
      scopedTenant,
      requireText(id, 'id'),
    );
    if (!current) return null;
    validateEmail(updates.email);
    return this.repository.save(scopedTenant, {
      ...current,
      ...updates,
      name:
        updates.name === undefined
          ? current.name
          : requireText(updates.name, 'name'),
      tags: updates.tags ? [...updates.tags] : current.tags,
      updatedAt: this.services.now(),
    });
  }
}

export class DeleteLeadUseCase {
  constructor(private readonly repository: LeadRepository) {}
  execute(tenantId: string, id: string): Promise<boolean> {
    return remove(this.repository, tenantId, id);
  }
}

export class ListDealsUseCase {
  constructor(private readonly repository: DealRepository) {}
  execute(tenantId: string): Promise<Deal[]> {
    return list(this.repository, validateTenant(tenantId));
  }
}

export class CreateDealUseCase {
  constructor(
    private readonly repository: DealRepository,
    private readonly services: EntityCreationServices,
  ) {}
  execute(tenantId: string, input: CreateDealInput): Promise<Deal> {
    const scopedTenant = validateTenant(tenantId);
    if (!Number.isFinite(input.value) || input.value < 0) {
      throw new Error('value must be a non-negative number');
    }
    const now = this.services.now();
    return this.repository.save(scopedTenant, {
      ...input,
      id: input.id ? requireText(input.id, 'id') : this.services.generateId('deal'),
      title: requireText(input.title, 'title'),
      currency: requireText(input.currency, 'currency').toUpperCase(),
      tags: [...input.tags],
      createdAt: now,
      updatedAt: now,
    });
  }
}

export class UpdateDealUseCase {
  constructor(
    private readonly repository: DealRepository,
    private readonly services: Pick<EntityCreationServices, 'now'>,
  ) {}
  async execute(
    tenantId: string,
    id: string,
    updates: UpdateDealInput,
  ): Promise<Deal | null> {
    const scopedTenant = validateTenant(tenantId);
    const current = await this.repository.findById(
      scopedTenant,
      requireText(id, 'id'),
    );
    if (!current) return null;
    if (
      updates.value !== undefined &&
      (!Number.isFinite(updates.value) || updates.value < 0)
    ) {
      throw new Error('value must be a non-negative number');
    }
    return this.repository.save(scopedTenant, {
      ...current,
      ...updates,
      title:
        updates.title === undefined
          ? current.title
          : requireText(updates.title, 'title'),
      currency: updates.currency === undefined
        ? current.currency
        : requireText(updates.currency, 'currency').toUpperCase(),
      tags: updates.tags ? [...updates.tags] : current.tags,
      updatedAt: this.services.now(),
    });
  }
}

export class DeleteDealUseCase {
  constructor(private readonly repository: DealRepository) {}
  execute(tenantId: string, id: string): Promise<boolean> {
    return remove(this.repository, tenantId, id);
  }
}
