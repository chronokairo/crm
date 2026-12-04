import { createHash } from 'node:crypto';

export const DEFAULT_ORGANIZATION_ID = 'e0f6b749-d7b9-5ea8-9b80-c1d919bf7aaf';

const GROUPS = new Set(['A', 'B', 'C', 'D', 'E']);

// Grupo do PDF -> Tier do CRM (A = maior prioridade de ataque).
const TIER_BY_GROUP = { A: 'A', B: 'B', C: 'C', D: 'C', E: 'C' };

export function normalizePhone(raw) {
  const digits = String(raw ?? '').replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('55') && digits.length >= 12) return `+${digits}`;
  if (digits.length === 10 || digits.length === 11) return `+55${digits}`;
  return `+${digits}`;
}

export function formatBrPhone(phone) {
  const digits = String(phone ?? '').replace(/\D/g, '');
  if (!digits) return null;
  const international = digits.startsWith('55') && digits.length >= 12;
  const national = international ? digits.slice(2) : digits;
  if (national.length < 10 || national.length > 11) return phone || null;
  const ddd = national.slice(0, 2);
  const rest = national.slice(2);
  const number = rest.length === 9
    ? `${rest.slice(0, 1)} ${rest.slice(1, 5)}-${rest.slice(5)}`
    : `${rest.slice(0, 4)}-${rest.slice(4)}`;
  return `+55 (${ddd}) ${number}`;
}

export function leadDeterministicId(externalId) {
  const hash = createHash('md5').update(`lead-food-service:${externalId}`).digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

const esc = (value) => String(value ?? '').replaceAll("'", "''");

export function parseLeadFile(content) {
  const input = JSON.parse(content);
  if (!Array.isArray(input.leads) || input.leads.length < 1 || input.leads.length > 500) {
    throw new Error('leads.json deve conter entre 1 e 500 registros em "leads".');
  }
  const ids = new Set();
  for (const record of input.leads) {
    if (!record || typeof record !== 'object' || typeof record.id !== 'number' || ids.has(record.id) ||
      typeof record.name !== 'string' || !record.name.trim() ||
      typeof record.group !== 'string' || !GROUPS.has(record.group)) {
      throw new Error(`Registro inválido ou duplicado para o lead ${record?.id ?? '(sem id)'}.`);
    }
    ids.add(record.id);
  }
  return input;
}

export function normalizeLeads(input, { organizationId = DEFAULT_ORGANIZATION_ID, priorityStart = 1, now = new Date() } = {}) {
  const leads = parseLeadFile(JSON.stringify(input));
  const createdAt = now.toISOString();
  return leads.leads.map((record, index) => {
    const hml = record.group === 'E';
    const location = record.postalCode
      ? `${record.address}, CEP ${record.postalCode}`
      : record.address;
    const notes = [
      `Grupo ${record.group} · ${leads.groupProfiles?.[record.group] ?? ''}`,
      `ID externo: ${record.id}`,
      hml ? `HML · ${record.observation ?? 'Contatar apenas após validação prévia.'}` : null,
    ].filter(Boolean).join(' · ');

    return {
      id: leadDeterministicId(record.id),
      organization_id: organizationId,
      name: record.name.trim(),
      company: record.legalName?.trim() || record.name.trim(),
      tax_id: record.taxId ? String(record.taxId) : null,
      phone: normalizePhone(record.phone),
      source: 'Outbound',
      status: 'Novo',
      segment: record.segment ?? `Grupo ${record.group}`,
      tier: TIER_BY_GROUP[record.group],
      approach: record.solution,
      estimated_value: 0,
      location,
      priority_order: priorityStart + index,
      notes,
      created_at: createdAt,
      updated_at: createdAt,
    };
  });
}

// Colunas sempre atualizadas no conflito (priority_order é preservado para
// manter a numeração de ataque estável em re-execuções).
const UPDATABLE = [
  'organization_id', 'name', 'company', 'tax_id', 'phone', 'source', 'status',
  'segment', 'tier', 'approach', 'estimated_value', 'location',
  'notes', 'created_at', 'updated_at',
];

export function generateUpsertSql(rows) {
  const columns = [
    'id', 'organization_id', 'name', 'company', 'tax_id', 'phone', 'source', 'status',
    'segment', 'tier', 'approach', 'estimated_value', 'location', 'priority_order',
    'notes', 'created_at', 'updated_at',
  ];

  const valueRows = rows.map((row) => {
    const values = columns.map((column) => {
      const value = row[column];
      if (value === null || value === undefined) return 'NULL';
      if (typeof value === 'number') return String(value);
      return `'${esc(value)}'`;
    });
    return `(${values.join(', ')})`;
  });

  return [
    `-- Importação Food Service (${rows.length} leads) gerada por scripts/application/food-service-leads.mjs`,
    `INSERT INTO public.leads (${columns.join(', ')})`,
    `VALUES`,
    valueRows.join(',\n'),
    `ON CONFLICT (id) DO UPDATE SET`,
    UPDATABLE.map((column) => `${column} = EXCLUDED.${column}`).join(',\n') + ';',
  ].join('\n') + '\n';
}

export function summarize(rows) {
  return rows.reduce((summary, row) => {
    summary.total += 1;
    summary.byTier[row.tier] = (summary.byTier[row.tier] ?? 0) + 1;
    return summary;
  }, { total: 0, byTier: {} });
}