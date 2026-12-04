import { closeDom } from './setup';
import React from 'react';
import { test, afterAll, afterEach } from 'vitest';
import assert from 'node:assert/strict';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { supabase } from '@/shared/database';
import { normalizeBranch, validCnpj, type BranchInput } from '../domain/company-branches';
import { getCompanyBranches, saveCompanyBranch, deleteCompanyBranch } from '../infra/supabase/company-branches.repository';
import { CompanyBranchesPanel } from '../ui/components/CompanyBranchesPanel';

afterEach(cleanup);
afterAll(async () => { await supabase.auth.stopAutoRefresh(); closeDom(); });
const branch: BranchInput = { name:'Unidade Manaus',tax_id:'08.608.161/0002-55',country_code:'BR',city:'MANAUS',region:'Amazonas',address:'Rua da filial',email:' Unidade@Exemplo.com ',phone:'+5592999999999' };

test('Brazilian branches validate check digits, shared root and establishment number', () => {
  assert.ok(validCnpj('08608161000174'));
  const payload = normalizeBranch(branch, '08608161000174');
  assert.equal(payload.tax_id,'08608161000255'); assert.equal(payload.city,'Manaus'); assert.equal(payload.region,'AM'); assert.equal(payload.email,'unidade@exemplo.com');
  assert.throws(() => normalizeBranch({...branch,tax_id:'08608161000256'}),/válido/);
  assert.throws(() => normalizeBranch({...branch,tax_id:'08608161000174'}),/matriz, não/);
  assert.throws(() => normalizeBranch(branch,'09368452000103'),/mesma raiz/);
  assert.throws(() => normalizeBranch(branch,'08608161000255'),/cadastro da matriz/);
});
test('international branches keep local identifiers and normalize geography without assuming Brazil', () => {
  const data=normalizeBranch({...branch,country_code:'us',tax_id:'EIN 12-3456789',city:'AUSTIN',region:'Texas'});
  assert.equal(data.tax_id,'EIN 12-3456789'); assert.equal(data.region,'TX'); assert.equal(data.city,'Austin');
  assert.equal(normalizeBranch({...branch,country_code:'PT',tax_id:''}).tax_id,null);
  assert.throws(() => normalizeBranch({...branch,country_code:'ZZ'}),/país/);
});
test('branch reads paginate and scope every page to the organization and parent', async () => {
  const filters: string[][]=[]; const pages: number[]=[];
  const client={from(table:string){assert.equal(table,'company_branches');return {select(){return this;},eq(k:string,v:string){filters.push([k,v]);return this;},order(){return this;},async range(start:number){pages.push(start);return {data:start===0?Array.from({length:500},()=>({id:'b'})):[],error:null};}};}};
  assert.equal((await getCompanyBranches('org',{customerId:'matrix'},client as never)).length,500);
  assert.deepEqual(pages,[0,500]); assert.equal(filters.filter(([k,v])=>k==='organization_id'&&v==='org').length,2);assert.equal(filters.filter(([k,v])=>k==='customer_id'&&v==='matrix').length,2);
});
test('branch mutations constrain organization and parent and report inaccessible records', async () => {
  const filters: string[][]=[];
  const client={from(){return {update(){return this;},delete(){return this;},eq(k:string,v:string){filters.push([k,v]);return this;},select(){return this;},async single(){return {data:null,error:{message:'Not found'}};}};}};
  await assert.rejects(saveCompanyBranch('org',{leadId:'matrix'},branch,'08608161000174','b',client as never),{message:'Not found'});
  await assert.rejects(deleteCompanyBranch('org',{leadId:'matrix'},'b',client as never),{message:'Not found'});
  assert.equal(filters.filter(([k,v])=>k==='organization_id'&&v==='org').length,2);assert.equal(filters.filter(([k,v])=>k==='company_lead_id'&&v==='matrix').length,2);
});
test('the matrix panel creates, edits and removes a branch without creating leads', async () => {
  const original=supabase.from; let saved:Record<string,unknown>={}; let mode='read';
  supabase.from=((table:string)=>{assert.equal(table,'company_branches');return {
    select(){return this;},eq(){return this;},order(){return this;},async range(){return {data:[],error:null};},
    insert(payload:Record<string,unknown>){saved=payload;mode='write';return this;},update(payload:Record<string,unknown>){saved=payload;mode='write';return this;},delete(){mode='delete';return this;},
    async single(){return {data:mode==='delete'?{id:'branch'}:{id:'branch',...saved},error:null};},
  };}) as typeof supabase.from;
  try {
    render(<CompanyBranchesPanel organizationId="org" parent={{leadId:'matrix'}} parentDocument="08608161000174" />);
    await screen.findByText('Nenhuma filial vinculada à matriz.');fireEvent.click(screen.getByRole('button',{name:'Adicionar filial'}));
    fireEvent.change(screen.getByLabelText('Nome da filial *'),{target:{value:'Manaus Centro'}});
    fireEvent.change(screen.getByLabelText('CNPJ da filial *'),{target:{value:'08608161000255'}});
    fireEvent.click(screen.getByRole('button',{name:'Salvar filial'}));await screen.findByText('Filial salva.');
    assert.equal(saved.company_lead_id,'matrix');assert.equal(saved.organization_id,'org');assert.ok(screen.getByText('Manaus Centro'));
    fireEvent.click(screen.getByRole('button',{name:'Editar filial'}));fireEvent.change(screen.getByLabelText('Nome da filial *'),{target:{value:'Manaus Sul'}});
    fireEvent.click(screen.getByRole('button',{name:'Salvar filial'}));await screen.findByText('Manaus Sul');
    fireEvent.click(screen.getByRole('button',{name:'Remover vínculo'}));fireEvent.click(screen.getByRole('button',{name:'Confirmar remoção'}));
    await waitFor(()=>assert.ok(screen.getByText('Nenhuma filial vinculada à matriz.')));
  } finally {supabase.from=original;}
});
