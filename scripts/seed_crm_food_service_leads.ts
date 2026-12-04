import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import {
  DEFAULT_ORGANIZATION_ID,
  parseLeadFile,
  normalizeLeads,
  generateUpsertSql,
  summarize,
} from './application/food-service-leads.ts';

const args = process.argv.slice(2);
const inputIndex = args.indexOf('--input');
const defaultInput = resolve('private-data/leads.food-service.json');
const inputPath = inputIndex >= 0 && args[inputIndex + 1]
  ? resolve(args[inputIndex + 1])
  : defaultInput;

if (!existsSync(inputPath)) {
  throw new Error(`Arquivo de entrada não encontrado: ${inputPath}`);
}

const apply = args.includes('--apply');
const orgFlag = args.indexOf('--org');
const organizationId = orgFlag >= 0 && args[orgFlag + 1]
  ? args[orgFlag + 1]
  : DEFAULT_ORGANIZATION_ID;

const shell = process.platform === 'win32';

const input = parseLeadFile(await readFile(inputPath, 'utf8'));

// Continua a numeração de prioridade a partir do maior registro existente.
// (Em conflito, priority_order existente é preservado — ver generateUpsertSql.)
// No Windows o CLI é um shim .cmd e exige shell; por isso o SQL vai por arquivo
// (-f com caminho entre aspas) para não ser quebrado nos espaços.
let priorityStart = 1;
if (apply) {
  const { writeFile, rm } = await import('node:fs/promises');
  const maxSqlPath = resolve('private-data/.max-priority.sql');
  await writeFile(
    maxSqlPath,
    `select coalesce(max(priority_order), 0) as mx from public.leads where organization_id = '${organizationId}';\n`,
    'utf8',
  );
  const result = spawnSync('supabase', ['db', 'query', '--linked', '-f', `"${maxSqlPath}"`], {
    encoding: 'utf8',
    shell,
  });
  await rm(maxSqlPath, { force: true });
  const numbers = result.stdout?.match(/\d+/g);
  if (result.status !== 0 || !numbers) {
    console.error(result.stderr);
    throw new Error('Não foi possível obter a prioridade máxima atual dos leads.');
  }
  priorityStart = Number(numbers[numbers.length - 1]) + 1;
}

const now = new Date();
const rows = normalizeLeads(input, { organizationId, priorityStart, now });

if (!apply) {
  const summary = summarize(rows);
  console.log(JSON.stringify({
    mode: 'dry-run',
    leads: summary.total,
    byTier: summary.byTier,
    organizationId,
    priorityStart,
    sqlGeneratedWith: '--apply para gerar SQL/applicar. Dados em private-data/ são ignorados pelo Git.',
  }, null, 2));
} else {
  const sqlPath = resolve('private-data/leads.food-service.upsert.sql');
  const { writeFile } = await import('node:fs/promises');
  await writeFile(sqlPath, generateUpsertSql(rows), 'utf8');
  console.log(`SQL gravado em ${sqlPath} (${rows.length} leads).`);
  console.log('Aplicando via Supabase CLI...');
  const result = spawnSync('supabase', ['db', 'query', '--linked', '-f', `"${sqlPath}"`], {
    encoding: 'utf8',
    stdio: ['ignore', 'inherit', 'inherit'],
    shell,
  });
  if (result.status !== 0) {
    console.error(`\nFalha ao aplicar (exit ${result.status}). Nenhuma transação parcial foi confirmada.`);
    process.exit(result.status ?? 1);
  }
  console.log(JSON.stringify({ mode: 'applied', leads: rows.length }, null, 2));
}