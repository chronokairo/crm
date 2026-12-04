import { test } from 'vitest';
import assert from 'node:assert/strict';
import { validateCustomers, importCustomers } from './import-customers.ts';
test('reject invalid, duplicate, path traversal and privileged fields before writes', () => {
  for (const records of [[], [{ id:'../outside', nome:'Synthetic' }], [{ id:'a', nome:'Synthetic', role:'admin' }],
    [{ id:'a', nome:'Synthetic' }, { id:'a', nome:'Duplicate' }]]) assert.throws(() => validateCustomers(records));
});
test('explicit administrative port preserves three collections without invented revenue', async () => {
  const writes = []; let committed = false;
  const batch = { set(ref, data, options) { writes.push({ ref, data, options }); }, async commit() { committed = true; } };
  const db = { batch() { return batch; }, collection(name) { return { doc(id) { return name + '/' + id; } }; } };
  await importCustomers(db, [{ id:'synthetic', nome:'Synthetic customer', status:'ativo' }], new Date('2026-10-05T00:00:00Z'));
  assert.equal(committed, true); assert.equal(writes.length, 4);
  assert.deepEqual(writes.slice(0,3).map(row => row.ref), ['crm_customers/synthetic','crm_accounts/synthetic','customers/synthetic']);
  assert.equal(writes[3].data.lastImportCount, 1);
  assert.equal('monthlyRecurringRevenue' in writes[3].data, false);
});
