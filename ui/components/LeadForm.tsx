'use client';
import React, { useEffect, useRef, useState } from 'react';
import { LEAD_SOURCES, LEAD_STATUSES, leadFormValue, leadPayload, type LeadFormValue } from '@/domains/crm/domain/lead-management';
import type { LeadEntity } from '@/domains/crm/infra/supabase/leads.repository';
import { errorMessage } from '../hooks/useLeads';
import { qualification,leadScore,temperature,leadDuplicates } from '@/domains/crm/domain/sales-workspace';
import { COUNTRIES, parseLocation, regionOptions } from '@/domains/crm/domain/geography';
interface Props { lead?: LeadEntity; leads?:LeadEntity[]; onClose: () => void; onSave: (payload: ReturnType<typeof leadPayload>, id?: string) => Promise<unknown>; }
const inputStyle = 'w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-primary';
export function LeadForm({ lead, leads=[], onClose, onSave }: Props) {
  const dialog = useRef<HTMLDialogElement>(null); const [form, setForm] = useState(() => leadFormValue(lead));
  const [saving, setSaving] = useState(false); const [error, setError] = useState('');
  const [bant,setBant]=useState(()=>qualification(lead?.notes));
  const duplicates=leadDuplicates(form,leads,lead?.id);
  useEffect(() => { const element = dialog.current; element?.showModal(); return () => element?.close(); }, []);
  const set = <K extends keyof LeadFormValue>(key: K, value: LeadFormValue[K]) => setForm(previous => ({ ...previous, [key]: value }));
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setError(''); setSaving(true);
    try { const payload=leadPayload({ ...form, market: form.market === 'unclassified' ? 'B2B' : form.market }, lead?.notes);const notes=JSON.parse(payload.notes || '{}');payload.notes=JSON.stringify({...notes,qualification:bant});await onSave(payload, lead?.id); onClose(); }
    catch (failure) { setError(errorMessage(failure, 'Não foi possível salvar o lead.')); }
    finally { setSaving(false); }
  };
  const field = (label: string, key: keyof LeadFormValue, type = 'text', required = false) => (
    <label className="flex flex-col gap-1 text-xs font-semibold">{label}
      <input className={inputStyle} type={type} value={form[key]} required={required} autoFocus={key === 'name'} min={type === 'number' ? 0 : undefined} step={type === 'number' ? '0.01' : undefined} onChange={event => {
        if (key === 'location') { const geo = parseLocation(event.target.value); setForm(previous => ({ ...previous, location: event.target.value, city: geo.city || '', region: geo.region || '', country_code: geo.country_code || '' })); }
        else set(key, event.target.value as never);
      }} />
    </label>
  );
  return <dialog ref={dialog} aria-labelledby="lead-form-title" onCancel={event => { event.preventDefault(); if (!saving) onClose(); }} className="w-[calc(100%-2rem)] max-w-2xl max-h-[90dvh] overflow-y-auto rounded-2xl bg-surface text-primary border border-outline-variant p-5 backdrop:bg-black/50">
    <form onSubmit={submit}>
      <h2 id="lead-form-title" className="text-lg font-bold mb-4">{lead ? 'Editar lead' : 'Novo lead'}</h2>
      {!!duplicates.length&&<p role="alert" className="p-3 mb-3 bg-foreground/10 border rounded-lg">Possível duplicidade: {duplicates.map(l=>l.name).join(', ')}. Revise o contato existente antes de salvar.</p>}
      <fieldset disabled={saving} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <p className="sm:col-span-2 text-xs text-on-surface-variant">Leads são empresas. Cadastre pessoas físicas em Contatos, vinculadas à empresa.</p>
        {field('Nome do lead', 'name', 'text', true)}
        <label className="flex flex-col gap-1 text-xs">Cargo<input className={inputStyle} value={bant.job_title} onChange={e=>setBant({...bant,job_title:e.target.value})}/></label>
        {field('Empresa', 'company', 'text', true)}
        {field('CNPJ (opcional)', 'tax_id')}
        {field('E-mail', 'email', 'email')}{field('Telefone', 'phone', 'tel')}
        {field('Segmento / interesse', 'segment')}{field('Endereço / localização original', 'location')}
        <label className="flex flex-col gap-1 text-xs font-semibold">País<select className={inputStyle} value={form.country_code} onChange={event => setForm(previous => ({ ...previous, country_code: event.target.value, region: '', city: '' }))}><option value="">Não informado</option>{COUNTRIES.map(country => <option key={country.code} value={country.code}>{country.name}</option>)}</select></label>
        <label className="flex flex-col gap-1 text-xs font-semibold">Estado / província<input className={inputStyle} maxLength={160} disabled={!form.country_code} list="lead-region-options" value={form.region} onChange={event => set('region', event.target.value)} /></label>
        <datalist id="lead-region-options">{Object.entries(regionOptions(form.country_code)).map(([code, name]) => <option key={code} value={code}>{name}</option>)}</datalist>
        {field('Cidade', 'city')}
        <label className="flex flex-col gap-1 text-xs font-semibold">Status<select className={inputStyle} value={form.status} onChange={event => set('status', event.target.value as LeadFormValue['status'])}>{LEAD_STATUSES.map(status => <option key={status}>{status}</option>)}</select></label>
        <label className="flex flex-col gap-1 text-xs font-semibold">Origem<select className={inputStyle} value={form.source} onChange={event => set('source', event.target.value as LeadFormValue['source'])}>{LEAD_SOURCES.map(source => <option key={source}>{source}</option>)}</select></label>
        <label className="flex flex-col gap-1 text-xs font-semibold">Tier<select className={inputStyle} value={form.tier} onChange={event => set('tier', event.target.value as LeadFormValue['tier'])}><option value="">Sem classificação</option>{['A','B','C'].map(tier => <option key={tier}>{tier}</option>)}</select></label>
        {field('Valor estimado (R$)', 'estimated_value', 'number')}
        <div className="sm:col-span-2">{field('Próxima abordagem / solução', 'approach')}</div>
        <label className="sm:col-span-2 flex flex-col gap-1 text-xs font-semibold">Observações<textarea className={inputStyle} rows={3} value={form.observation} onChange={event => set('observation', event.target.value)} /></label>
      </fieldset>
      <fieldset disabled={saving} className="border rounded-lg p-3 mt-4"><legend>Qualificação BANT · {leadScore(bant)}/100 — {temperature(leadScore(bant))}</legend><progress className="w-full" max={100} value={leadScore(bant)}/><div className="flex flex-wrap gap-4">{(['budget','authority','need','timing'] as const).map((key,i)=><label key={key}><input type="checkbox" checked={bant[key]} onChange={e=>setBant({...bant,[key]:e.target.checked})}/> {['Orçamento','Autoridade','Necessidade','Prazo'][i]}</label>)}</div></fieldset>
      {error && <p role="alert" className="text-sm text-error mt-3">{error}</p>}
      <div className="flex justify-end gap-3 mt-5"><button type="button" disabled={saving} onClick={onClose} className="px-4 py-2 rounded-lg border border-outline-variant disabled:opacity-50">Cancelar</button><button disabled={saving} className="px-4 py-2 rounded-lg bg-primary text-on-primary disabled:opacity-50">{saving ? 'Salvando…' : 'Salvar lead'}</button></div>
    </form>
  </dialog>;
}
