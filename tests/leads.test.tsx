import { closeDom } from './setup';
import React from 'react';
import { test, afterEach, afterAll } from 'vitest';
import { supabase } from '@/shared/database';
import assert from 'node:assert/strict';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { leadPayload, leadFormValue, leadMarket, leadObservation, matchesLeadSearch } from '../domain/lead-management';
import { LeadForm } from '../ui/components/LeadForm';
import { LeadsTable, toLeadRow } from '../ui/components/LeadsTable';
import { LeadQuickView } from '../ui/components/LeadQuickView';
import { LeadsRepository } from '../infra/supabase/leads.repository';
import { leadsRepository } from '../infra/supabase/leads.repository';
import { OrganizationProvider } from '../ui/providers/OrganizationProvider';
import { useLeads } from '../ui/hooks/useLeads';
import { leadActivitiesRepository } from '../infra/supabase/lead-activities.repository';
afterEach(cleanup);
afterAll(async () => { await supabase.auth.stopAutoRefresh(); closeDom(); });
const person = { id: 'pf', organization_id: 'org', name: 'Pessoa Teste', company: undefined, email: 'pessoa@example.com', phone: '', source: 'Evento' as const, status: 'Novo' as const, estimated_value: 0, notes: JSON.stringify({ market: 'B2C', person_type: 'PF', sources: [{ path: 'source.xlsx', sheet: 'TURMA 1', row: 3 }], original_status: 'Inscrito' }), created_at: '2026-10-07', updated_at: '2026-10-07' };
const company = { ...person, id: 'pj', name: 'Empresa Teste', company: 'Empresa Teste', email: 'empresa@example.com', notes: JSON.stringify({ ...JSON.parse(person.notes), market: 'B2B', person_type: 'PJ' }), tier: 'A' as const };
test('corporate payload preserves provenance and rejects standalone physical people', () => {
  const form = { ...leadFormValue(company), observation: 'Retornar na segunda-feira' };
  const result = leadPayload(form, company.notes); const notes = JSON.parse(result.notes);
  assert.equal(result.company, 'Empresa Teste'); assert.equal(notes.market, 'B2B'); assert.equal(notes.sources[0].sheet, 'TURMA 1'); assert.equal(notes.original_status, 'Inscrito'); assert.equal(notes.observation, form.observation);
  assert.throws(() => leadPayload(leadFormValue(person), person.notes), /sócios/);
});
test('unknown names are not classified as PF and corporate contacts remain B2B', () => {
  assert.equal(leadMarket({ name: 'Unknown' } as never), 'unclassified'); assert.equal(leadMarket(company), 'B2B');
  assert.throws(() => leadPayload({ ...leadFormValue(), company: '', name: 'Empresa' }), /empresa/);
  assert.throws(() => leadPayload({ ...leadFormValue(company), tax_id: '123' }), /CNPJ/);
});
test('e-mail and accent-insensitive search find leads; notes never render JSON as observation', () => {
  assert.equal(matchesLeadSearch(person, 'PESSOA@EXAMPLE'), true); assert.equal(leadObservation(person.notes), '');
  assert.equal(matchesLeadSearch({ ...person, name: 'José' }, 'jose'), true); assert.equal(toLeadRow(person).tier, null);
});
test('commercial table excludes PF and searches company email', () => {
  render(<LeadsTable leads={[toLeadRow(person), toLeadRow(company)]} loading={false} error={null} selectedLeadId={null} onSelectLead={() => {}} />);
  assert.equal(screen.queryByText('Pessoa Teste'), null); assert.ok(screen.getByText('Empresa Teste'));
  assert.equal(screen.queryByRole('option', { name: /Pessoa física/ }), null);
  fireEvent.change(screen.getByRole('textbox', { name: 'Buscar leads' }), { target: { value: 'empresa@example.com' } });
  assert.ok(screen.getByText('Empresa Teste'));
});
test('edit form submits to persistence with original identity and source metadata', async () => {
  let saved: any;
  render(<LeadForm lead={company} onClose={() => {}} onSave={async (payload, id) => { saved = { payload, id }; }} />);
  fireEvent.change(screen.getByRole('textbox', { name: 'Observações' }), { target: { value: 'Contato atualizado' } });
  fireEvent.click(screen.getByRole('button', { name: 'Salvar lead' }));
  await waitFor(() => assert.equal(saved?.id, 'pj'));
  assert.equal(JSON.parse(saved.payload.notes).sources.length, 1); assert.equal(saved.payload.company, 'Empresa Teste');
});
test('save failure keeps the form open with an actionable error', async () => {
  let closed = false; render(<LeadForm lead={company} onClose={() => { closed = true; }} onSave={async () => { throw new Error('Sem permissão de escrita'); }} />);
  fireEvent.click(screen.getByRole('button', { name: 'Salvar lead' }));
  await waitFor(() => assert.match(screen.getByRole('alert').textContent || '', /Sem permissão/)); assert.equal(closed, false);
});
test('repository scopes updates and rejects a deletion with no affected row', async () => {
  const calls: any[] = []; const query: any = {};
  for (const method of ['from','update','delete','eq','select']) query[method] = (...args: any[]) => { calls.push([method,...args]); return query; };
  query.single = async () => ({ data: person, error: null }); query.then = (resolve: any) => resolve({ data: [], error: null });
  const repository = new LeadsRepository(query); await repository.update('org','pf',{ status: 'Qualificado' });
  assert.ok(calls.some(call => call[0] === 'eq' && call[1] === 'organization_id' && call[2] === 'org'));
  assert.ok(calls.some(call => call[0] === 'eq' && call[1] === 'id' && call[2] === 'pf'));
  await assert.rejects(repository.delete('pf','org'), /não encontrado/);
});
test('repository reads beyond the Supabase row cap without losing tenant scope', async () => {
  const pages: number[][] = []; const scopes: any[] = []; const query: any = {};
  for (const method of ['from','select','order']) query[method] = () => query;
  query.eq = (...args: any[]) => { scopes.push(args); return query; };
  query.range = async (start: number,end: number) => { pages.push([start,end]); return { data: start < 1000 ? Array.from({ length: 500 },(_,i) => ({ ...person,id: String(start+i) })) : [{ ...person,id: '1000' }], error: null }; };
  const leads = await new LeadsRepository(query).getByOrganizationId('org');
  assert.equal(leads.length,1001); assert.equal(new Set(leads.map(lead => lead.id)).size,1001); assert.deepEqual(pages,[[0,499],[500,999],[1000,1499]]); assert.ok(scopes.some(scope => scope[0] === 'organization_id' && scope[1] === 'org')); assert.ok(scopes.some(scope => scope[0] === 'record_type' && scope[1] === 'company'));
});
test('details show persisted history, save activities, and record a status change', async () => {
  const list = leadActivitiesRepository.list, create = leadActivitiesRepository.create; let status: string | undefined; const saved: any[] = [];
  leadActivitiesRepository.list = async () => [{ id: '1', lead_id: 'pf', user_id: 'u', type: 'Note', summary: 'Histórico persistido', created_at: '2026-10-07T12:00:00Z' }];
  leadActivitiesRepository.create = async (org,id,type,summary) => { const item = { id: '2', lead_id: id, user_id: 'u', type, summary, created_at: '2026-10-07T13:00:00Z' }; saved.push({ org,...item }); return item; };
  try {
    render(<LeadQuickView lead={toLeadRow(person)} organizationId="org" onClose={() => {}} onEdit={() => {}} onDelete={async () => {}} onStatusChange={async (_,next) => { status = next; }} />);
    await waitFor(() => assert.ok(screen.getByText('Histórico persistido')));
    fireEvent.change(screen.getByRole('textbox', { name: 'Resumo da atividade' }), { target: { value: 'Retorno combinado' } }); fireEvent.click(screen.getByRole('button', { name: 'Registrar atividade' }));
    await waitFor(() => assert.ok(screen.getByText('Retorno combinado')));
    fireEvent.change(screen.getByRole('combobox', { name: 'Status do lead' }), { target: { value: 'Qualificado' } });
    await waitFor(() => assert.equal(status, 'Qualificado')); await waitFor(() => assert.ok(saved.some(item => item.summary === 'Status: Novo → Qualificado')));
    assert.ok(saved.every(item => item.org === 'org' && item.lead_id === 'pf'));
  } finally { leadActivitiesRepository.list = list; leadActivitiesRepository.create = create; }
});
test('failed Supabase read exposes an error instead of claiming no leads exist', async () => {
  const getUser = supabase.auth.getUser, from = supabase.from, list = leadsRepository.getByOrganizationId;
  supabase.auth.getUser = (async () => ({ data: { user: { id: 'test-user' } }, error: null })) as any;
  const query: any = { select: () => query, eq: () => query, then: (resolve: any) => Promise.resolve({ data: [{ organization_id: 'org',role: 'admin',organizations: { id: 'org',name: 'Test org',slug: 'test' } }],error: null }).then(resolve) };
  supabase.from = (() => query) as any;
  leadsRepository.getByOrganizationId = async () => { throw new Error('Leitura recusada'); };
  const State = () => { const state = useLeads(); return <p role="status">{state.loading ? 'Carregando' : state.error || `${state.leads.length} leads`}</p>; };
  try { render(<OrganizationProvider><State /></OrganizationProvider>); await waitFor(() => assert.equal(screen.getByRole('status').textContent,'Leitura recusada')); }
  finally { cleanup(); supabase.auth.getUser = getUser; supabase.from = from; leadsRepository.getByOrganizationId = list; }
});

// A negociação pertence ao funil selecionado, independentemente da carteira de leads.
import { pipelineSummary } from '../domain/opportunity-pipeline';
test('pipeline totals use only the selected pipeline and actual opportunity probability', () => {
  const rows = [
    { id: 'a', pipeline_id: 'p1', stage_id: 's1', value: 100, win_probability: 30, status: 'Open' },
    { id: 'b', pipeline_id: 'p2', stage_id: 's2', value: 900, win_probability: 90, status: 'Open' },
    { id: 'c', pipeline_id: 'p2', stage_id: 's2', value: 50, status: 'Won' },
    { id: 'd', pipeline_id: 'p1', stage_id: 's1', value: 50, status: 'Lost' },
  ] as any;
  const summary = pipelineSummary(rows, 'p1', [{ id: 's1', pipeline_id: 'p1', default_win_probability: 80 }]);
  assert.equal(summary.openValue, 100); assert.equal(summary.weightedValue, 30);
  assert.equal(summary.won, 0); assert.equal(summary.lost, 1);
  assert.equal(pipelineSummary(rows, undefined, []).deals.length, 0);
});
test('pipeline keeps opportunities with unavailable stages visible for correction', () => {
  const summary = pipelineSummary([{ id: 'a', pipeline_id: 'p1', stage_id: 'removed', status: 'Open', value: 50, win_probability: 0 }] as any, 'p1', []);
  assert.equal(summary.unassigned.length, 1); assert.equal(summary.weightedValue, 0);
});

import { marketingDestination } from '../config/marketing';
test('marketing handoff preserves campaign query and anchor on the dedicated app', () => {
  const url = new URL(marketingDestination('/marketing/campanhas', '?utm_source=email', '#campaign'));
  assert.equal(url.pathname, '/app/marketing/campanhas');
  assert.equal(url.searchParams.get('utm_source'), 'email'); assert.equal(url.hash, '#campaign');
});
