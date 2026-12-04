import { test } from 'vitest';
import assert from 'node:assert/strict';
import { parseSignals, validateIcp } from '../domain/icp';
import { getIcpLeads } from '../infra/supabase/icp-leads.repository';

test('ICP includes leads beyond the API limit and scopes every page to the organization', async () => {
  const rows = Array.from({ length: 1465 }, (_, index) => ({ segment: index < 1000 ? null : 'Logística', tier: null, estimated_value: 0 }));
  const ranges: number[][] = [];
  const client = { from(table: string) {
    assert.equal(table, 'leads');
    return { select() { return this; }, eq(field: string, value: string) {
      assert.ok((field === 'organization_id' && value === 'org-test') || (field === 'record_type' && value === 'company')); return this;
    }, order(field: string) { assert.equal(field, 'id'); return this; }, async range(start: number, end: number) {
      ranges.push([start, end]); return { data: rows.slice(start, end + 1), error: null };
    } };
  } };
  const result = await getIcpLeads('org-test', client as never);
  assert.equal(result.length, 1465);
  assert.equal(result.filter(row => row.segment === 'Logística').length, 465);
  assert.deepEqual(ranges, [[0, 499], [500, 999], [1000, 1499]]);
});

test('ICP rejects partial results when a later page fails', async () => {
  const failure = new Error('Database unavailable');
  const client = { from() { return {
    select() { return this; }, eq() { return this; }, order() { return this; },
    async range(start: number) { return start === 0
      ? { data: Array(500).fill({ segment: null, tier: null, estimated_value: 0 }), error: null }
      : { data: null, error: failure }; },
  }; } };
  await assert.rejects(getIcpLeads('org-test', client as never), failure);
});

test('signals split on comma and newline, trim and dedupe', () => {
  assert.deepEqual(parseSignals(' clínica, 20+ exames\n  planilha , clínica '), ['clínica', '20+ exames', 'planilha']);
  assert.deepEqual(parseSignals(''), []);
  assert.deepEqual(parseSignals(',,,\n '), []);
});

test('ICP requires a name up to 120 chars and trims fields', () => {
  const icp = validateIcp({ name: '  ICP-1 · Saúde  ', icon: ' medical_services ', pain: 'dor', offer: 'oferta', ticket: 'R$ 9k', fit_signals: ['a', 'a', ' b '] });
  assert.equal(icp.name, 'ICP-1 · Saúde');
  assert.equal(icp.icon, 'medical_services');
  assert.deepEqual(icp.fit_signals, ['a', 'b']);
  assert.throws(() => validateIcp({ name: '   ', icon: 'target', pain: '', offer: '', ticket: '', fit_signals: [] }), /nome/i);
  assert.throws(() => validateIcp({ name: 'x'.repeat(121), icon: 'target', pain: '', offer: '', ticket: '', fit_signals: [] }), /120/);
  assert.throws(() => validateIcp({ name: 'ok', icon: '   ', pain: '', offer: '', ticket: '', fit_signals: [] }), /ícone/i);
});
