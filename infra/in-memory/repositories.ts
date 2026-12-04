import type { Customer, Deal, Lead, TenantEntity, TenantId } from '../../domain/entities';
import type {
    CustomerRepository,
    DealRepository,
    LeadRepository,
    TenantRepository,
} from '../../application/repositories';

const clone = <T>(value: T): T => structuredClone(value);

abstract class InMemoryTenantRepository<TEntity extends TenantEntity>
implements TenantRepository<TEntity> {
    private readonly recordsByTenant = new Map<TenantId, Map<string, TEntity>>();

    async list(tenantId: TenantId): Promise<TEntity[]> {
        const records = this.recordsByTenant.get(tenantId);
        return records ? Array.from(records.values(), clone) : [];
    }

    async findById(tenantId: TenantId, id: string): Promise<TEntity | null> {
        const entity = this.recordsByTenant.get(tenantId)?.get(id);
        return entity ? clone(entity) : null;
    }

    async save(tenantId: TenantId, entity: TEntity): Promise<TEntity> {
        if (!tenantId.trim()) throw new Error('tenantId is required');
        if (entity.tenantId !== tenantId) throw new Error('entity tenantId does not match repository tenant');

        let records = this.recordsByTenant.get(tenantId);
        if (!records) {
            records = new Map<string, TEntity>();
            this.recordsByTenant.set(tenantId, records);
        }
        records.set(entity.id, clone(entity));
        return clone(entity);
    }

    async delete(tenantId: TenantId, id: string): Promise<boolean> {
        return this.recordsByTenant.get(tenantId)?.delete(id) ?? false;
    }

    clearTenant(tenantId: TenantId): void {
        this.recordsByTenant.delete(tenantId);
    }
}

export class InMemoryCustomerRepository
    extends InMemoryTenantRepository<Customer>
    implements CustomerRepository {}

export class InMemoryLeadRepository
    extends InMemoryTenantRepository<Lead>
    implements LeadRepository {}

export class InMemoryDealRepository
    extends InMemoryTenantRepository<Deal>
    implements DealRepository {}
