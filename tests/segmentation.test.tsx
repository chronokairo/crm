import { closeDom } from './setup';
import React from 'react';
import { test, afterAll, afterEach } from 'vitest';
import assert from 'node:assert/strict';
import { render, screen, cleanup, fireEvent, within, waitFor } from '@testing-library/react';
import { supabase } from '@/shared/database';
import { BR_REGIONS, COUNTRY_CODES, EMPTY_GEO_FILTERS, countryCode, filterSegmentation, leadGeography, normalizeCity, parseLocation, type SegmentationLead } from '../domain/geography';
import { getSegmentationLeads, saveLeadGeography } from '../infra/supabase/segmentation.repository';
import { SegmentationDashboard } from '../ui/components/SegmentationDashboard';
import { leadFormValue, leadPayload } from '../domain/lead-management';

afterEach(cleanup);
afterAll(async () => { await supabase.auth.stopAutoRefresh(); closeDom(); });
const base = { company: null, tier: null, estimated_value: 0, segment: 'Tecnologia' };
const leads: SegmentationLead[] = [
  { ...base, id: 'br', name: 'Contato Manaus', location: 'Manaus / AM' },
  { ...base, id: 'sp', name: 'Contato São Paulo', city: 'São Paulo', region: 'São Paulo', country_code: 'BR' },
  { ...base, id: 'us', name: 'Contato SF', location: 'San Francisco, CA, US' },
  { ...base, id: 'ny', name: 'Contato NY', city: 'New York', region: 'New York', country_code: 'US' },
  { ...base, id: 'unknown', name: 'Contato sem local', location: 'Rua Sarom, 337, CEP 69058-092' },
];
const renderDashboard = (onSave = async () => {}) => render(<SegmentationDashboard leads={leads} loading={false} error="" onRetry={() => {}} onSave={onSave} />);

test('geography normalizes Brazilian variations and explicit international countries', () => {
  assert.equal(COUNTRY_CODES.length, 249);
  for (const value of ['Manaus/AM', 'Manaus, AM', 'MANAUS / Amazonas', 'Manaus - AM']) assert.deepEqual(parseLocation(value), { city: 'Manaus', region: 'AM', country_code: 'BR' });
  assert.deepEqual(parseLocation('San Francisco, California, USA'), { city: 'San Francisco', region: 'CA', country_code: 'US' });
  assert.deepEqual(parseLocation('Paris, France'), { city: 'Paris', region: null, country_code: 'FR' });
  assert.deepEqual(parseLocation('Toronto, Ontario, Canada'), { city: 'Toronto', region: 'Ontario', country_code: 'CA' });
  assert.equal(normalizeCity('SÃO JOSÉ DOS CAMPOS'), 'São José dos Campos');
  assert.equal(countryCode('Reino Unido'), 'GB');
  assert.deepEqual(parseLocation('Boston, MA'), { city: null, region: null, country_code: null });
  assert.deepEqual(parseLocation('Boston, MA, US'), { city: 'Boston', region: 'MA', country_code: 'US' });
  assert.deepEqual(parseLocation('São Luís, Maranhão'), { city: 'São Luís', region: 'MA', country_code: 'BR' });
});

test('unknown locations, streets and branches do not imply a country or city', () => {
  for (const value of [null, '', 'Endereço não cadastrado', 'London', 'San Francisco, CA', 'Rua Sarom, 337, CEP 69058-092', 'Manaus/AM (filial Ananindeua/PA)', 'Manaus, AM, unknown']) assert.deepEqual(parseLocation(value), { city: null, region: null, country_code: null });
  assert.deepEqual(leadGeography({ location: 'Manaus/AM', country_code: 'US', city: 'Austin', region: 'TX' }), { city: 'Austin', region: 'TX', country_code: 'US' });
  assert.deepEqual(leadGeography({ location: 'Manaus/AM', geography_source: 'manual' }), { city: null, region: null, country_code: null });
});

test('country, region, city and incomplete filters intersect without accent sensitivity', () => {
  assert.deepEqual(filterSegmentation(leads, { ...EMPTY_GEO_FILTERS, country: 'BR', region: 'sp', city: 'sao paulo' }).map(lead => lead.id), ['sp']);
  assert.equal(filterSegmentation(leads, { ...EMPTY_GEO_FILTERS, country: 'US' }).length, 2);
  assert.deepEqual(filterSegmentation(leads, { ...EMPTY_GEO_FILTERS, incomplete: true }).map(lead => lead.id), ['unknown']);
});

test('dashboard cascades geography filters and resets dependent values on country change', () => {
  renderDashboard();
  fireEvent.change(screen.getByRole('combobox', { name: 'País' }), { target: { value: 'BR' } });
  assert.ok(screen.getByText('Contato Manaus')); assert.equal(screen.queryByText('Contato SF'), null);
  fireEvent.change(screen.getByRole('combobox', { name: 'Estado / província' }), { target: { value: 'sp' } });
  fireEvent.change(screen.getByRole('combobox', { name: 'Cidade' }), { target: { value: 'sao paulo' } });
  assert.ok(screen.getByText('Contato São Paulo')); assert.equal(screen.queryByText('Contato Manaus'), null);
  fireEvent.change(screen.getByRole('combobox', { name: 'País' }), { target: { value: 'US' } });
  assert.equal((screen.getByRole('combobox', { name: 'Estado / província' }) as HTMLSelectElement).value, '');
  assert.equal((screen.getByRole('combobox', { name: 'Cidade' }) as HTMLSelectElement).value, '');
  assert.ok(screen.getByText('Contato SF')); assert.ok(screen.getByText('Contato NY'));
  fireEvent.click(screen.getByText('Limpar filtros'));
  assert.ok(screen.getByText('Contato Manaus'));
});

test('location editor retains original address and remains open after save failure', async () => {
  renderDashboard(async () => { throw new Error('Falha ao gravar'); });
  fireEvent.click(screen.getByRole('button', { name: 'Editar localização de Contato SF' }));
  const dialog = within(screen.getByRole('dialog'));
  assert.ok(dialog.getByText('Endereço original: San Francisco, CA, US'));
  fireEvent.change(dialog.getByRole('combobox', { name: 'País' }), { target: { value: 'FR' } });
  assert.equal((dialog.getByRole('textbox', { name: 'Cidade' }) as HTMLInputElement).value, '');
  fireEvent.change(dialog.getByRole('textbox', { name: 'Cidade' }), { target: { value: 'Paris' } });
  fireEvent.click(dialog.getByRole('button', { name: 'Salvar localização' }));
  await waitFor(() => assert.ok(dialog.getByRole('alert').textContent?.includes('Falha ao gravar')));
});

test('segmentation reads beyond 1,000 leads and saves only geography within the organization', async () => {
  const rows = Array.from({ length: 1465 }, (_, id) => ({ ...leads[0], id: String(id) }));
  const scopes: string[] = []; let payload: any;
  const client = { from(table: string) { assert.equal(table, 'leads'); return {
    select() { return this; }, eq(key: string, value: string) { scopes.push(`${key}:${value}`); return this; }, order() { return this; },
    async range(start: number, end: number) { return { data: rows.slice(start, end + 1), error: null }; },
    update(value: unknown) { payload = value; return this; }, async single() { return { data: { ...rows[0], ...payload }, error: null }; },
  }; } };
  assert.equal((await getSegmentationLeads('org', client as never)).length, 1465);
  assert.equal(scopes.filter(scope => scope === 'organization_id:org').length, 3);
  await saveLeadGeography('org', '0', { city: 'São Paulo', region: 'São Paulo', country_code: 'Brazil' }, client as never);
  assert.deepEqual(payload, { city: 'São Paulo', region: 'SP', country_code: 'BR', geography_source: 'manual' });
  assert.ok(scopes.includes('id:0')); assert.equal('location' in payload, false);
  await assert.rejects(saveLeadGeography('org', '0', { city: 'Paris', region: null, country_code: null }, client as never), /país/);
});

test('lead editor payload preserves structured foreign geography and provenance', () => {
  const lead = { ...leads[2], company: 'Empresa', estimated_value: 0, source: 'Outbound' as const, status: 'Novo' as const, notes: '{"sources":[{"sheet":"Importação"}]}' };
  const form = leadFormValue(lead);
  const payload = leadPayload(form, lead.notes);
  assert.equal(payload.city, 'San Francisco'); assert.equal(payload.country_code, 'US'); assert.equal(payload.region, 'CA');
  assert.equal(payload.location, lead.location);
  assert.equal(JSON.parse(payload.notes).sources[0].sheet, 'Importação');
  assert.equal(Object.keys(BR_REGIONS).length, 27);
});
