import { createHash } from 'node:crypto';
import { normalizePhone } from './food-service-leads.ts';

// API pública e gratuita do CNPJá (sem autenticação). Dados da Receita Federal,
// Simples Nacional/MEI e SUFRAMA, com possível defasagem em relação à fonte.
// Docs: https://cnpja.com/api/open
export const CNPJA_OPEN_BASE_URL = 'https://open.cnpja.com';

// A API pública limita requisições por minuto por IP; 13s entre chamadas
// mantém o seed abaixo do limite. Em 429 aplicamos backoff e tentamos de novo.
export const DEFAULT_THROTTLE_MS = 13_000;

const ACTIVE_STATUS_ID = 2; // "Ativa"

// Porte da Receita -> Tier do CRM. "Demais" (grande/médio porte) = maior ticket.
const TIER_BY_SIZE = { 5: 'A', 3: 'B', 1: 'C' };

const TIERS = new Set(['A', 'B', 'C']);

export function onlyDigits(value) {
  return String(value ?? '').replace(/\D/g, '');
}

/** Valida CNPJ numérico (14 dígitos + dígitos verificadores). */
export function isValidCnpj(value) {
  const cnpj = onlyDigits(value);
  if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) return false;
  const digit = (base) => {
    const weights = base.length === 12
      ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
      : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const sum = [...base].reduce((acc, char, i) => acc + Number(char) * weights[i], 0);
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };
  const first = digit(cnpj.slice(0, 12));
  const second = digit(cnpj.slice(0, 12) + first);
  return cnpj.endsWith(`${first}${second}`);
}

export function formatCnpj(value) {
  const c = onlyDigits(value);
  return c.length === 14
    ? `${c.slice(0, 2)}.${c.slice(2, 5)}.${c.slice(5, 8)}/${c.slice(8, 12)}-${c.slice(12)}`
    : c;
}

export function leadDeterministicId(cnpj) {
  const hash = createHash('md5').update(`lead-cnpja-b2b:${onlyDigits(cnpj)}`).digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}

/**
 * Lê a lista de alvos. Aceita `["cnpj", ...]` ou
 * `{ "companies": [{ "cnpj": "...", "tier"?, "segment"?, "approach"? }] }`.
 */
export function parseTargets(content) {
  const input = JSON.parse(content);
  const list = Array.isArray(input) ? input : input?.companies;
  if (!Array.isArray(list) || list.length < 1 || list.length > 500) {
    throw new Error('A lista deve conter entre 1 e 500 CNPJs (array ou campo "companies").');
  }
  const seen = new Set();
  return list.map((entry) => {
    const target = typeof entry === 'string' ? { cnpj: entry } : entry;
    const cnpj = onlyDigits(target?.cnpj);
    if (!isValidCnpj(cnpj)) throw new Error(`CNPJ inválido: ${target?.cnpj ?? '(vazio)'}`);
    if (seen.has(cnpj)) throw new Error(`CNPJ duplicado: ${formatCnpj(cnpj)}`);
    if (target.tier !== undefined && !TIERS.has(target.tier)) {
      throw new Error(`Tier inválido para ${formatCnpj(cnpj)}: ${target.tier}`);
    }
    seen.add(cnpj);
    return {
      cnpj,
      tier: target.tier,
      segment: typeof target.segment === 'string' ? target.segment.trim() : undefined,
      approach: typeof target.approach === 'string' ? target.approach.trim() : undefined,
    };
  });
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Consulta um estabelecimento. Retorna `null` para CNPJ inexistente (404).
 * `fetchImpl` é injetável para testes.
 */
export async function fetchOffice(cnpj, { fetchImpl = fetch, retries = 4, backoffMs = 20_000 } = {}) {
  const url = `${CNPJA_OPEN_BASE_URL}/office/${onlyDigits(cnpj)}`;
  for (let attempt = 0; ; attempt += 1) {
    const response = await fetchImpl(url, { headers: { accept: 'application/json' } });
    if (response.ok) return response.json();
    if (response.status === 404) return null;
    if ((response.status === 429 || response.status >= 500) && attempt < retries) {
      const retryAfter = Number(response.headers?.get?.('retry-after'));
      await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : backoffMs * (attempt + 1));
      continue;
    }
    throw new Error(`CNPJá respondeu HTTP ${response.status} para ${formatCnpj(cnpj)}.`);
  }
}

function formatLocation(address) {
  if (!address) return null;
  const street = [address.street, address.number].filter(Boolean).join(', ');
  const parts = [
    [street, address.details].filter(Boolean).join(' '),
    address.district,
    [address.city, address.state].filter(Boolean).join('/'),
  ].filter(Boolean);
  const zip = onlyDigits(address.zip);
  if (zip.length === 8) parts.push(`CEP ${zip.slice(0, 5)}-${zip.slice(5)}`);
  return parts.join(' - ') || null;
}

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

function formatOptant(label, regime) {
  if (!regime) return null;
  return regime.optant
    ? `${label}: optante${regime.since ? ` desde ${regime.since}` : ''}`
    : `${label}: não optante`;
}

// Sócios/administradores aparecem duplicados (registro com e sem CPF mascarado).
// Mantemos só nome + qualificação, sem CPF parcial nem faixa etária.
function decisionMakers(members = [], limit = 5) {
  const seen = new Set();
  const result = [];
  for (const member of members) {
    const name = member?.person?.name?.trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(member.role?.text ? `${name} (${member.role.text})` : name);
    if (result.length >= limit) break;
  }
  return result;
}

/** Converte a resposta de `/office/{cnpj}` em linha de `public.leads`. */
export function officeToLead(office, target, { organizationId, priorityOrder, now = new Date() }) {
  const company = office.company ?? {};
  const cnpj = onlyDigits(office.taxId);
  const active = office.status?.id === ACTIVE_STATUS_ID;
  const createdAt = now.toISOString();

  const email = office.emails?.find((e) => e?.address)?.address?.toLowerCase() ?? null;
  const rawPhone = office.phones?.find((p) => p?.number);
  const phone = rawPhone ? normalizePhone(`${rawPhone.area ?? ''}${rawPhone.number}`) : null;

  const suframa = (office.suframa ?? [])
    .map((s) => [s.number, s.status?.text, s.approved === false ? 'não aprovada' : null].filter(Boolean).join(' '))
    .filter(Boolean);

  const sideActivities = (office.sideActivities ?? []).slice(0, 3).map((a) => a.text).filter(Boolean);
  const members = decisionMakers(company.members);

  const notes = [
    `CNPJ ${formatCnpj(cnpj)} · ${office.head ? 'Matriz' : 'Filial'} · Situação: ${office.status?.text ?? 'desconhecida'}${office.statusDate ? ` (${office.statusDate})` : ''}`,
    company.nature?.text ? `Natureza jurídica: ${company.nature.text}` : null,
    company.size?.text ? `Porte: ${company.size.text}` : null,
    typeof company.equity === 'number' ? `Capital social: ${brl.format(company.equity)}` : null,
    office.founded ? `Fundação: ${office.founded}` : null,
    office.mainActivity ? `CNAE principal: ${office.mainActivity.id} - ${office.mainActivity.text}` : null,
    sideActivities.length ? `CNAEs secundários: ${sideActivities.join('; ')}` : null,
    [formatOptant('Simples Nacional', company.simples), formatOptant('MEI', company.simei)].filter(Boolean).join(' · ') || null,
    suframa.length ? `SUFRAMA: ${suframa.join('; ')}` : null,
    members.length ? `Decisores (QSA): ${members.join('; ')}` : null,
    `Fonte: CNPJá API pública (atualizado em ${office.updated ?? 'n/d'})`,
  ].filter(Boolean).join('\n');

  const legalName = company.name?.trim() || formatCnpj(cnpj);

  return {
    id: leadDeterministicId(cnpj),
    organization_id: organizationId,
    name: office.alias?.trim() || legalName,
    company: legalName,
    tax_id: cnpj,
    email,
    phone,
    source: 'Outbound',
    // Empresa baixada/inapta/suspensa entra no CRM já desqualificada.
    status: active ? 'Novo' : 'Desqualificado',
    segment: target.segment || office.mainActivity?.text || null,
    tier: target.tier ?? TIER_BY_SIZE[company.size?.id] ?? 'C',
    approach: target.approach || null,
    estimated_value: 0,
    location: formatLocation(office.address),
    priority_order: priorityOrder,
    notes,
    created_at: createdAt,
    updated_at: createdAt,
  };
}

const esc = (value) => String(value ?? '').replaceAll("'", "''");

const COLUMNS = [
  'id', 'organization_id', 'name', 'company', 'tax_id', 'email', 'phone', 'source', 'status',
  'segment', 'tier', 'approach', 'estimated_value', 'location', 'priority_order',
  'notes', 'created_at', 'updated_at',
];

// Casts explícitos: dentro de INSERT ... SELECT FROM (VALUES) os literais viram text.
const CASTS = { id: 'uuid', organization_id: 'uuid', created_at: 'timestamptz', updated_at: 'timestamptz' };

// priority_order e created_at são preservados em re-execuções.
const UPDATABLE = [
  'name', 'company', 'tax_id', 'email', 'phone', 'status', 'segment', 'tier',
  'approach', 'location', 'notes', 'updated_at',
];

/**
 * Upsert idempotente por id determinístico. Pula CNPJs que já existem na
 * organização com outro id (ex.: importados por outro seed) para não duplicar.
 */
export function generateUpsertSql(rows) {
  const valueRows = rows.map((row) => `(${COLUMNS.map((column) => {
    const value = row[column];
    if (value === null || value === undefined) return CASTS[column] ? `NULL::${CASTS[column]}` : 'NULL';
    if (typeof value === 'number') return String(value);
    return CASTS[column] ? `'${esc(value)}'::${CASTS[column]}` : `'${esc(value)}'`;
  }).join(', ')})`);

  return [
    `-- Seed B2B via CNPJá API pública (${rows.length} leads) gerado por scripts/application/cnpja-b2b-leads.mjs`,
    'BEGIN;',
    `INSERT INTO public.leads (${COLUMNS.join(', ')})`,
    `SELECT ${COLUMNS.map((c) => `v.${c}`).join(', ')}`,
    `FROM (VALUES`,
    valueRows.join(',\n'),
    `) AS v (${COLUMNS.join(', ')})`,
    `WHERE NOT EXISTS (`,
    `  SELECT 1 FROM public.leads l`,
    `  WHERE l.organization_id = v.organization_id`,
    `    AND l.id <> v.id`,
    `    AND regexp_replace(coalesce(l.tax_id, ''), '\\D', '', 'g') = v.tax_id`,
    `)`,
    `ON CONFLICT (id) DO UPDATE SET`,
    UPDATABLE.map((column) => `  ${column} = EXCLUDED.${column}`).join(',\n') + ';',
    'COMMIT;',
  ].join('\n') + '\n';
}

export function summarize(rows) {
  return rows.reduce((summary, row) => {
    summary.total += 1;
    summary.byTier[row.tier] = (summary.byTier[row.tier] ?? 0) + 1;
    summary.byStatus[row.status] = (summary.byStatus[row.status] ?? 0) + 1;
    return summary;
  }, { total: 0, byTier: {}, byStatus: {} });
}
