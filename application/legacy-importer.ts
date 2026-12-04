import type {
    Customer,
    CustomerKind,
    CustomerStatus,
    Deal,
    DealStage,
    Lead,
    LeadStatus,
    TenantId,
} from '../domain/entities';
import type { EntityCreationServices } from './crm.use-cases';

export type LegacyCollection = 'customers' | 'leads' | 'deals';

export interface LegacyImportIssue {
    collection: LegacyCollection;
    index: number;
    reason: string;
}

export interface LegacyImportReport {
    total: number;
    imported: number;
    rejected: number;
    issues: LegacyImportIssue[];
}

export interface LegacyImportResult {
    customers: Customer[];
    leads: Lead[];
    deals: Deal[];
    report: LegacyImportReport;
}

const LEGACY_KEYS = {
    customers: 'thinktrack:organizations:clientes',
    leads: 'thinktrack:organizations:traffic-leads',
    deals: 'thinktrack:organizations:deals',
} as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const parseJson = (value: unknown): unknown => {
    if (typeof value !== 'string') return value;
    return JSON.parse(value) as unknown;
};

const asCollection = (value: unknown): unknown[] => {
    const parsed = parseJson(value);
    if (parsed === undefined || parsed === null) return [];
    if (!Array.isArray(parsed)) throw new Error('collection must be an array');
    return parsed;
};

const optionalString = (record: Record<string, unknown>, key: string): string | undefined => {
    const value = record[key];
    return typeof value === 'string' && value.trim() ? value.trim() : undefined;
};

const requiredString = (record: Record<string, unknown>, key: string): string => {
    const value = optionalString(record, key);
    if (!value) throw new Error(`${key} is required`);
    return value;
};

const stringArray = (value: unknown): string[] =>
    Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];

const customerStatus = (value: unknown): CustomerStatus => {
    if (value === 'active' || value === 'inactive' || value === 'prospect') return value;
    if (typeof value === 'string' && value.toLowerCase() === 'ativo') return 'active';
    if (typeof value === 'string' && value.toLowerCase() === 'inativo') return 'inactive';
    return 'prospect';
};

const leadStatus = (value: unknown): LeadStatus => {
    const allowed: LeadStatus[] = ['new', 'contacted', 'qualified', 'lost', 'converted'];
    return allowed.includes(value as LeadStatus) ? value as LeadStatus : 'new';
};

const dealStage = (value: unknown): DealStage => {
    const allowed: DealStage[] = ['open', 'proposal', 'negotiation', 'won', 'lost'];
    return allowed.includes(value as DealStage) ? value as DealStage : 'open';
};

const collectionFrom = (root: Record<string, unknown>, collection: LegacyCollection): unknown => {
    const aliases: Record<LegacyCollection, string[]> = {
        customers: ['customers', 'clientes', LEGACY_KEYS.customers],
        leads: ['leads', 'trafficLeads', LEGACY_KEYS.leads],
        deals: ['deals', LEGACY_KEYS.deals],
    };
    for (const key of aliases[collection]) {
        if (key in root) return root[key];
    }
    return [];
};

const importCollection = <T>(
    collection: LegacyCollection,
    raw: unknown,
    convert: (record: Record<string, unknown>) => T,
    issues: LegacyImportIssue[],
): T[] => {
    let values: unknown[];
    try {
        values = asCollection(raw);
    } catch (error) {
        issues.push({ collection, index: -1, reason: error instanceof Error ? error.message : 'invalid JSON' });
        return [];
    }

    const accepted: T[] = [];
    values.forEach((value, index) => {
        try {
            if (!isRecord(value)) throw new Error('record must be an object');
            accepted.push(convert(value));
        } catch (error) {
            issues.push({ collection, index, reason: error instanceof Error ? error.message : 'invalid record' });
        }
    });
    return accepted;
};

export const importLegacyCrm = (
    input: unknown,
    tenantId: TenantId,
    services: EntityCreationServices,
): LegacyImportResult => {
    if (!tenantId.trim()) throw new Error('tenantId is required');
    const parsed = parseJson(input);
    if (!isRecord(parsed)) throw new Error('legacy input must be a JSON object or localStorage snapshot');

    const issues: LegacyImportIssue[] = [];
    const now = services.now();
    const customers = importCollection('customers', collectionFrom(parsed, 'customers'), (record): Customer => {
        const name = optionalString(record, 'name') ?? requiredString(record, 'nomeCompleto');
        const kind: CustomerKind = record.kind === 'company' || record.tipo === 'PJ' ? 'company' : 'individual';
        return {
            id: optionalString(record, 'id') ?? services.generateId('customer'),
            tenantId,
            kind,
            name,
            legalName: optionalString(record, 'legalName') ?? optionalString(record, 'nomeFantasia'),
            taxId: optionalString(record, 'taxId') ?? optionalString(record, kind === 'company' ? 'cnpj' : 'cpf'),
            email: optionalString(record, 'email'),
            phone: optionalString(record, 'phone'),
            status: customerStatus(record.status),
            source: optionalString(record, 'source') ?? optionalString(record, 'origemCadastro'),
            notes: optionalString(record, 'notes') ?? optionalString(record, 'observacoes'),
            tags: stringArray(record.tags),
            createdAt: optionalString(record, 'createdAt') ?? optionalString(record, 'since') ?? now,
            updatedAt: optionalString(record, 'updatedAt') ?? now,
        };
    }, issues);

    const leads = importCollection('leads', collectionFrom(parsed, 'leads'), (record): Lead => ({
        id: optionalString(record, 'id') ?? services.generateId('lead'),
        tenantId,
        name: requiredString(record, 'name'),
        email: optionalString(record, 'email'),
        phone: optionalString(record, 'phone'),
        company: optionalString(record, 'company') ?? optionalString(record, 'unit'),
        source: optionalString(record, 'source') ?? optionalString(record, 'origin'),
        interest: optionalString(record, 'interest'),
        status: leadStatus(record.status),
        customerId: optionalString(record, 'customerId'),
        notes: optionalString(record, 'notes'),
        tags: stringArray(record.tags),
        createdAt: optionalString(record, 'createdAt') ?? now,
        updatedAt: optionalString(record, 'updatedAt') ?? now,
    }), issues);

    const deals = importCollection('deals', collectionFrom(parsed, 'deals'), (record): Deal => {
        const rawValue = record.value ?? record.amount;
        if (typeof rawValue !== 'number' || !Number.isFinite(rawValue) || rawValue < 0) {
            throw new Error('value must be a non-negative number');
        }
        return {
            id: optionalString(record, 'id') ?? services.generateId('deal'),
            tenantId,
            title: optionalString(record, 'title') ?? requiredString(record, 'name'),
            value: rawValue,
            currency: (optionalString(record, 'currency') ?? 'BRL').toUpperCase(),
            stage: dealStage(record.stage ?? record.status),
            customerId: optionalString(record, 'customerId'),
            leadId: optionalString(record, 'leadId'),
            ownerId: optionalString(record, 'ownerId'),
            notes: optionalString(record, 'notes'),
            tags: stringArray(record.tags),
            createdAt: optionalString(record, 'createdAt') ?? now,
            updatedAt: optionalString(record, 'updatedAt') ?? now,
        };
    }, issues);

    const imported = customers.length + leads.length + deals.length;
    return {
        customers,
        leads,
        deals,
        report: { total: imported + issues.length, imported, rejected: issues.length, issues },
    };
};
