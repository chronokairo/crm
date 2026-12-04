// Seed de leads B2B a partir da API pública do CNPJá (https://cnpja.com/api/open).
//
//   node scripts/seed_crm_b2b_cnpja.mjs                 # dry-run: consulta API, gera SQL, não grava
//   node scripts/seed_crm_b2b_cnpja.mjs --apply         # aplica no projeto Supabase linkado
//   Opções: --input <lista.json> --org <uuid> --refresh (ignora cache) --throttle <ms>
//
// Respostas da API ficam em private-data/cnpja-cache/ (ignorado pelo Git), pois
// incluem nomes de sócios. Re-execuções usam o cache e não batem na API.
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { DEFAULT_ORGANIZATION_ID } from './application/food-service-leads.ts';
import {
  DEFAULT_THROTTLE_MS,
  fetchOffice,
  formatCnpj,
  generateUpsertSql,
  officeToLead,
  parseTargets,
  summarize,
} from './application/cnpja-b2b-leads.ts';

const args = process.argv.slice(2);
const option = (flag, fallback) => {
  const index = args.indexOf(flag);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

const apply = args.includes('--apply');
const refresh = args.includes('--refresh');
const organizationId = option('--org', DEFAULT_ORGANIZATION_ID);
const throttleMs = Number(option('--throttle', DEFAULT_THROTTLE_MS));
const inputPath = resolve(option('--input', 'scripts/data/b2b-cnpjs.json'));
const cacheDir = resolve('private-data/cnpja-cache');
const sqlPath = resolve('private-data/leads.b2b-cnpja.upsert.sql');
const shell = process.platform === 'win32';

if (!/^[0-9a-f-]{36}$/i.test(organizationId)) throw new Error(`--org inválido: ${organizationId}`);
if (!existsSync(inputPath)) throw new Error(`Arquivo de entrada não encontrado: ${inputPath}`);

const targets = parseTargets(await readFile(inputPath, 'utf8'));
await mkdir(cacheDir, { recursive: true });

// No Windows o CLI é um shim .cmd e exige shell; o SQL vai por arquivo com
// caminho entre aspas para não quebrar nos espaços do diretório.
function runSupabaseSql(file, stdio = 'pipe') {
  return spawnSync('supabase', ['db', 'query', '--linked', '-f', `"${file}"`], {
    encoding: 'utf8',
    stdio: stdio === 'inherit' ? ['ignore', 'inherit', 'inherit'] : 'pipe',
    shell,
  });
}

// Continua a numeração de prioridade após o maior registro existente.
let priorityStart = 1;
if (apply) {
  const maxSqlPath = resolve('private-data/.max-priority.sql');
  await writeFile(
    maxSqlPath,
    `select coalesce(max(priority_order), 0) as mx from public.leads where organization_id = '${organizationId}';\n`,
    'utf8',
  );
  const result = runSupabaseSql(maxSqlPath);
  await rm(maxSqlPath, { force: true });
  const numbers = result.stdout?.match(/\d+/g);
  if (result.status !== 0 || !numbers) {
    console.error(result.stderr);
    throw new Error('Não foi possível obter a prioridade máxima atual dos leads.');
  }
  priorityStart = Number(numbers[numbers.length - 1]) + 1;
}

const now = new Date();
const rows = [];
const notFound = [];
let lastRequestAt = 0;

for (const [index, target] of targets.entries()) {
  const cachePath = resolve(cacheDir, `${target.cnpj}.json`);
  let office;
  if (!refresh && existsSync(cachePath)) {
    office = JSON.parse(await readFile(cachePath, 'utf8'));
  } else {
    const wait = lastRequestAt + throttleMs - Date.now();
    if (lastRequestAt && wait > 0) await new Promise((r) => setTimeout(r, wait));
    process.stdout.write(`[${index + 1}/${targets.length}] Consultando ${formatCnpj(target.cnpj)}... `);
    office = await fetchOffice(target.cnpj);
    lastRequestAt = Date.now();
    if (!office) {
      console.log('não encontrado.');
      notFound.push(formatCnpj(target.cnpj));
      continue;
    }
    await writeFile(cachePath, JSON.stringify(office, null, 2), 'utf8');
    console.log(office.company?.name ?? 'ok');
  }
  rows.push(officeToLead(office, target, { organizationId, priorityOrder: priorityStart + rows.length, now }));
}

if (!rows.length) throw new Error('Nenhuma empresa retornada pela API; nada a gravar.');

await writeFile(sqlPath, generateUpsertSql(rows), 'utf8');
const summary = summarize(rows);

if (!apply) {
  console.log(JSON.stringify({
    mode: 'dry-run',
    leads: summary.total,
    byTier: summary.byTier,
    byStatus: summary.byStatus,
    notFound,
    organizationId,
    sql: sqlPath,
    next: 'Revise o SQL e rode com --apply para gravar no Supabase linkado.',
  }, null, 2));
} else {
  console.log(`Aplicando ${rows.length} leads via Supabase CLI...`);
  const result = runSupabaseSql(sqlPath, 'inherit');
  if (result.status !== 0) {
    console.error(`\nFalha ao aplicar (exit ${result.status}). A transação foi revertida.`);
    process.exit(result.status ?? 1);
  }
  console.log(JSON.stringify({ mode: 'applied', leads: rows.length, byTier: summary.byTier, notFound }, null, 2));
}
