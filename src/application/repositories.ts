import type { Customer, Deal, Lead, TenantEntity, TenantId } from '../domain/entities';

export interface TenantRepository<TEntity extends TenantEntity> {
    list(tenantId: TenantId): Promise<TEntity[]>;
    findById(tenantId: TenantId, id: string): Promise<TEntity | null>;
    save(tenantId: TenantId, entity: TEntity): Promise<TEntity>;
    delete(tenantId: TenantId, id: string): Promise<boolean>;
}

export interface CustomerRepository extends TenantRepository<Customer> {}
export interface LeadRepository extends TenantRepository<Lead> {}
export interface DealRepository extends TenantRepository<Deal> {}
