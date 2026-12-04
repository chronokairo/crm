import { closeDom } from './setup';
import React from 'react';
import { test, afterAll, afterEach } from 'vitest';
import assert from 'node:assert/strict';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { supabase } from '@/shared/database';
import { LeadsTable, type LeadRow } from '../ui/components/LeadsTable';
import { discoveryResults, discoveryCsv, EMPTY_DISCOVERY_FILTERS, missingDiscoveryData, readDiscoveryViews } from '../domain/lead-discovery';
import { PanelResizeHandle } from '../ui/components/PanelResizeHandle';

afterEach(() => { cleanup(); window.localStorage.clear(); });
afterAll(async () => { await supabase.auth.stopAutoRefresh(); closeDom(); });
const company = (id: string, changes: Partial<LeadRow> = {}): LeadRow => ({
  id, name: `Empresa ${id}`, company: `Empresa ${id}`, value: 'R$ 0', status: 'Novo',
  email: 'contato@example.com', phone: '', location: 'Manaus, AM, Brasil', cnpj: '11222333000181',
  segment: 'Logística', approach: '', activities: [], tier: 'A', market: 'B2B', attackOrder: null,
  country_code: 'BR', region: 'AM', city: 'Manaus', ...changes,
});
const props = { loading: false, error: null, selectedLeadId: null, onSelectLead: () => {} };

test('panel splitters resize by keyboard, respect limits and restore their default width', () => {
  function Panel() {
    const [width, setWidth] = React.useState(384);
    return <PanelResizeHandle label="Detalhes" value={width} min={280} max={640} defaultValue={384} direction={-1} onChange={setWidth} />;
  }
  render(<Panel />);
  const splitter = screen.getByRole('separator', { name: 'Detalhes' });
  fireEvent.keyDown(splitter, { key: 'ArrowLeft' });
  assert.equal(splitter.getAttribute('aria-valuenow'), '400');
  fireEvent.keyDown(splitter, { key: 'End' });
  fireEvent.keyDown(splitter, { key: 'ArrowLeft' });
  assert.equal(splitter.getAttribute('aria-valuenow'), '640');
  fireEvent.keyDown(splitter, { key: 'Home' });
  fireEvent.keyDown(splitter, { key: 'ArrowRight' });
  assert.equal(splitter.getAttribute('aria-valuenow'), '280');
  fireEvent.doubleClick(splitter);
  assert.equal(splitter.getAttribute('aria-valuenow'), '384');
  const pointer = (type: string, clientX: number) => fireEvent(splitter, Object.assign(new window.Event(type, { bubbles: true }), { clientX, button: 0, pointerId: 1 }));
  pointer('pointerdown', 500);
  pointer('pointermove', 350);
  assert.equal(splitter.getAttribute('aria-valuenow'), '534');
  pointer('pointerup', 350);
  pointer('pointermove', 300);
  assert.equal(splitter.getAttribute('aria-valuenow'), '534');
});

test('discovery combines international geography, qualification and accent-insensitive city filters', () => {
  const rows = [company('br'), company('us', { country_code: 'US', region: 'NY', city: 'New York', cnpj: '' }), company('pf', { market: 'B2C' })];
  assert.deepEqual(discoveryResults(rows, { ...EMPTY_DISCOVERY_FILTERS, country: 'BR', city: 'MANAUS', tier: 'A' }, 'ready', 'name').map(row => row.id), ['br']);
  assert.deepEqual(missingDiscoveryData(rows[1]), []);
  assert.deepEqual(discoveryResults(rows, EMPTY_DISCOVERY_FILTERS, 'all', 'name').map(row => row.id), ['br', 'us']);
  assert.ok(missingDiscoveryData(company('invalid', { cnpj: '123' })).includes('CNPJ'));
});

test('CSV escapes quotes, separators and formulas; malformed saved views are rejected', () => {
  const csv = discoveryCsv([company('csv', { company: ' =SUM(A1);"teste"', phone: '+15551234567' })]);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('"\'=SUM(A1);""teste"""'));
  assert.ok(csv.includes('"\'+15551234567"'));
  assert.deepEqual(readDiscoveryViews('{bad'), []);
  assert.deepEqual(readDiscoveryViews(JSON.stringify([{ id: 'x', name: 'Bad', view: 'all', sort: 'name', filters: { ...EMPTY_DISCOVERY_FILTERS, country: 'invalid' } }])), []);
});

test('country cascade resets city and region without retaining invisible filters', () => {
  render(<LeadsTable {...props} leads={[company('br'), company('us', { country_code: 'US', region: 'NY', city: 'New York' })]} />);
  fireEvent.change(screen.getByLabelText('Filtrar país'), { target: { value: 'BR' } });
  fireEvent.change(screen.getByLabelText('Filtrar estado / região'), { target: { value: 'AM' } });
  fireEvent.change(screen.getByLabelText('Filtrar cidade'), { target: { value: 'Manaus' } });
  fireEvent.change(screen.getByLabelText('Filtrar país'), { target: { value: 'US' } });
  assert.equal((screen.getByLabelText('Filtrar cidade') as HTMLSelectElement).value, '');
  assert.equal((screen.getByLabelText('Filtrar estado / região') as HTMLSelectElement).value, '');
  assert.ok(screen.getByRole('button', { name: 'Abrir empresa Empresa us' }));
  assert.equal(screen.queryByRole('button', { name: 'Abrir empresa Empresa br' }), null);
});

test('selection persists across pages and exports only the selected companies', async () => {
  let exported: LeadRow[] = [];
  const rows = Array.from({ length: 27 }, (_, index) => company(String(index).padStart(2, '0')));
  render(<LeadsTable {...props} leads={rows} onExport={selected => { exported = selected; }} />);
  fireEvent.click(screen.getByLabelText('Selecionar Empresa 00'));
  fireEvent.click(screen.getByLabelText('Próxima página'));
  fireEvent.click(screen.getByLabelText('Selecionar Empresa 26'));
  fireEvent.click(screen.getByText('Exportar seleção'));
  assert.deepEqual(exported.map(row => row.id), ['00', '26']);
  fireEvent.change(screen.getByLabelText('Buscar leads'), { target: { value: 'Empresa 26' } });
  await waitFor(() => assert.ok(screen.getByText('1 selecionadas')));
  fireEvent.click(screen.getByText('Exportar seleção'));
  assert.deepEqual(exported.map(row => row.id), ['26']);
});

test('saved filters restore within an organization and never leak to a different one', async () => {
  const rows = [company('br'), company('us', { country_code: 'US', city: 'New York', region: 'NY' })];
  const { rerender } = render(<LeadsTable {...props} leads={rows} organizationId="org-a" />);
  fireEvent.change(screen.getByLabelText('Filtrar país'), { target: { value: 'BR' } });
  fireEvent.click(screen.getByLabelText('Salvar visão'));
  fireEvent.change(screen.getByLabelText('Nome da visão'), { target: { value: 'Brasil' } });
  fireEvent.click(screen.getByText('Salvar filtros'));
  assert.equal(readDiscoveryViews(window.localStorage.getItem('crm.discovery.views.org-a'))[0].filters.country, 'BR');
  rerender(<LeadsTable {...props} leads={rows} organizationId="org-b" />);
  await waitFor(() => assert.equal(screen.queryByRole('button', { name: 'Brasil', exact: true }), null));
  assert.equal((screen.getByLabelText('Filtrar país') as HTMLSelectElement).value, '');
  rerender(<LeadsTable {...props} leads={rows} organizationId="org-a" />);
  fireEvent.click(await screen.findByRole('button', { name: 'Brasil', exact: true }));
  assert.equal((screen.getByLabelText('Filtrar país') as HTMLSelectElement).value, 'BR');
});

test('error retry and column controls remain functional', () => {
  let retried = false;
  const { rerender } = render(<LeadsTable {...props} leads={[]} error="Network" onRetry={() => { retried = true; }} />);
  fireEvent.click(screen.getByText('Tentar novamente'));
  assert.equal(retried, true);
  rerender(<LeadsTable {...props} leads={[company('one')]} />);
  fireEvent.click(screen.getByLabelText('Configurar colunas'));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Contato', exact: true }));
  assert.equal(screen.queryByRole('columnheader', { name: 'Contato', exact: true }), null);
  fireEvent.keyDown(document.body, { key: '/' });
  assert.equal(document.activeElement, screen.getByLabelText('Buscar leads'));
});
