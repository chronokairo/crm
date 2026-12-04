import {
    importLegacyCrm,
    type LegacyImportResult,
} from '../../application/legacy-importer';
import type { TenantId } from '../../domain/entities';
import type { EntityCreationServices } from '../../application/crm.use-cases';
import type { StorageLike } from '@chronokairo/ui';

const LEGACY_KEYS = [
    'thinktrack:organizations:clientes',
    'thinktrack:organizations:traffic-leads',
    'thinktrack:organizations:deals',
] as const;

export const importLegacyCrmFromStorage = (
    storage: StorageLike,
    tenantId: TenantId,
    services: EntityCreationServices,
): LegacyImportResult => {
    const snapshot: Record<string, string | null> = {};
    for (const key of LEGACY_KEYS) snapshot[key] = storage.getItem(key);
    return importLegacyCrm(snapshot, tenantId, services);
};
