export type EntityCreationServices = {
  generateId(entity: 'customer' | 'lead' | 'deal'): string;
  now(): string;
};

export const entityCreationServices: EntityCreationServices = {
  generateId: (entity: 'customer' | 'lead' | 'deal') => {
    const prefix = entity.charAt(0).toUpperCase();
    return `${prefix}_${crypto.randomUUID()}`;
  },
  now: () => new Date().toISOString(),
};
