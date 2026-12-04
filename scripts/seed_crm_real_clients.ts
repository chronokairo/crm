import { readFile, realpath } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { validateCustomers, importCustomers } from './application/import-customers.ts';

const args = process.argv.slice(2);
const inputIndex = args.indexOf('--input');
if (inputIndex < 0 || !args[inputIndex + 1]) throw new Error('Use --input /caminho/privado/clientes.json; gravação exige --apply.');
const input = await realpath(resolve(args[inputIndex + 1]));
const repository = await realpath(resolve(import.meta.dirname, '..'));
if (input.startsWith(repository + sep) && !input.startsWith(repository + sep + 'private-data' + sep))
  throw new Error('Dados pessoais devem ficar fora do repositório ou em private-data/ (ignorado pelo Git).');
const customers = validateCustomers(JSON.parse(await readFile(input, 'utf8')));
if (!args.includes('--apply')) {
  console.log(JSON.stringify({ mode: 'dry-run', records: customers.length, collections: ['crm_customers','crm_accounts','customers'] }));
} else {
  const adapterPath = process.env.CRM_SEED_ADAPTER_MODULE;
  if (!adapterPath) throw new Error('Configure CRM_SEED_ADAPTER_MODULE com um adaptador administrativo server-side que exporte db.');
  const { db } = await import(pathToFileURL(await realpath(resolve(adapterPath))).href);
  await importCustomers(db, customers, new Date());
  console.log(JSON.stringify({ mode: 'applied', records: customers.length }));
}
