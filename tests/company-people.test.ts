import { test } from 'vitest';
import assert from 'node:assert/strict';
import { getCompanyPeople, getPeopleDirectory } from '../infra/supabase/company-people.repository';

test('company people are paginated and scoped by organization and company', async () => {
  const scopes: string[][] = []; const pages: number[] = [];
  const client = { from(table: string) { assert.equal(table, 'company_partners'); return {
    select() { return this; }, eq(key: string, value: string) { scopes.push([key,value]); return this; }, order() { return this; },
    async range(start: number) { pages.push(start); return { data: start === 0 ? Array.from({ length: 500 }, (_, index) => ({ id: String(index), name: 'Sócio', company_lead_id: 'company' })) : [], error: null }; },
  }; } };
  assert.equal((await getCompanyPeople('org', 'company', client as never)).length, 500);
  assert.deepEqual(pages, [0,500]);
  assert.equal(scopes.filter(([key,value]) => key === 'organization_id' && value === 'org').length, 2);
  assert.equal(scopes.filter(([key,value]) => key === 'company_lead_id' && value === 'company').length, 2);
});

test('directory resolves company names and keeps unlinked people in a separate review list', async () => {
  const tables = {
    company_partners: [{ id: 'partner', name: 'Sócio', company_lead_id: 'company', customer_id: null }],
    leads: [{ id: 'company', name: 'Empresa', company: 'Razão Social', record_type: 'company' }, { id: 'review', name: 'Pessoa - CPF:000.000.000-00', record_type: 'person_review' }, { id: 'linked', name: 'Sócio', record_type: 'linked_person' }, { id: 'unknown', name: 'Cadastro não identificado', record_type: 'identity_review' }],
    customers: [{ id: 'customer', name: 'Outro cadastro', record_type: 'person_review' }],
  };
  const client = { from(table: keyof typeof tables) { return {
    select() { return this; }, eq(key: string, value: string) { assert.equal(key, 'organization_id'); assert.equal(value, 'org'); return this; }, order() { return this; },
    async range() { return { data: tables[table], error: null }; },
  }; } };
  const directory = await getPeopleDirectory('org', client as never);
  assert.equal(directory.people[0].company_name, 'Razão Social');
  assert.deepEqual(directory.review.map(person => person.id), ['review','unknown','customer']);
  assert.equal(directory.review[0].name, 'Pessoa');
});
