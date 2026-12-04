'use client';
import React, { useEffect, useId, useState } from 'react';
import { COUNTRIES, countryName, regionOptions } from '@/domains/crm/domain/geography';
import { validCnpj, type BranchInput } from '@/domains/crm/domain/company-branches';
import { getCompanyBranches, saveCompanyBranch, deleteCompanyBranch, type CompanyBranch, type CompanyParent } from '@/domains/crm/infra/supabase/company-branches.repository';

export function CompanyBranchesPanel({ organizationId, parent, parentDocument = '' }: { organizationId: string; parent: CompanyParent; parentDocument?: string }) {
  const [branches, setBranches] = useState<CompanyBranch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<BranchInput | null>(null);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const prefix = useId();
  const leadId = parent.leadId, customerId = parent.customerId;
  useEffect(() => {
    let active = true; setLoading(true); setError(''); setBranches([]); setDraft(null); setRemoving(null); setMessage('');
    getCompanyBranches(organizationId, parent).then(rows => { if (active) setBranches(rows); })
      .catch(cause => { if (active) setError(cause?.message || 'Não foi possível carregar as filiais.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [organizationId, leadId, customerId]);
  const start = (branch?: CompanyBranch) => {
    setEditing(branch?.id || null); setError(''); setMessage(''); setRemoving(null);
    setDraft({ name: branch?.name || '', tax_id: branch?.tax_id || '', country_code: branch?.country_code || (validCnpj(parentDocument) ? 'BR' : ''), city: branch?.city || '', region: branch?.region || '', address: branch?.address || '', email: branch?.email || '', phone: branch?.phone || '' });
  };
  const save = async () => {
    if (!draft || busy) return;
    setBusy(true); setError('');
    try {
      const row = await saveCompanyBranch(organizationId, parent, draft, parentDocument, editing || undefined);
      setBranches(previous => [...previous.filter(item => item.id !== row.id), row].sort((a,b) => a.name.localeCompare(b.name, 'pt-BR')));
      setDraft(null); setMessage('Filial salva.');
    } catch (cause: unknown) {
      const failure = cause as { code?: string; message?: string };
      setError(failure.code === '23505' ? 'Esse documento já está cadastrado em uma filial da organização.' : failure.message || 'Não foi possível salvar a filial.');
    } finally { setBusy(false); }
  };
  const remove = async (id: string) => {
    setBusy(true); setError('');
    try { await deleteCompanyBranch(organizationId, parent, id); setBranches(previous => previous.filter(row => row.id !== id)); setRemoving(null); setMessage('Filial removida.'); }
    catch (cause: unknown) { setError((cause as Error)?.message || 'Não foi possível remover a filial.'); }
    finally { setBusy(false); }
  };
  const field = (label: string, key: keyof BranchInput, type = 'text') => <label className="block text-xs" htmlFor={`${prefix}-${key}`}>{label}<input id={`${prefix}-${key}`} type={type} value={draft?.[key] || ''} maxLength={key === 'name' ? 200 : 500} onChange={event => setDraft(previous => previous && ({ ...previous, [key]: event.target.value }))} className="mt-1 w-full rounded-lg border border-outline-variant bg-surface p-2 text-xs" /></label>;
  const regions = regionOptions(draft?.country_code || null);
  return <section aria-label="Filiais da matriz" className="space-y-3 border-t border-outline-variant pt-3">
    <div className="flex items-center justify-between gap-2"><h4 className="text-xs font-semibold">Filiais ({branches.length})</h4><button type="button" disabled={loading || busy || !!draft} onClick={() => start()} className="text-xs text-primary underline disabled:opacity-50">Adicionar filial</button></div>
    {loading && <p className="text-xs text-on-surface-variant">Carregando filiais…</p>}
    {!loading && branches.length === 0 && <p className="text-xs text-on-surface-variant">Nenhuma filial vinculada à matriz.</p>}
    {branches.map(branch => <article key={branch.id} className="rounded-lg border border-outline-variant p-3 text-xs space-y-1">
      <p className="font-semibold">{branch.name}</p>
      {branch.tax_id && <p className="break-all">{branch.country_code === 'BR' ? 'CNPJ' : 'Identificação fiscal'}: {branch.tax_id}</p>}
      <p>{[branch.city, branch.region, countryName(branch.country_code)].filter(Boolean).join(' / ')}</p>
      {branch.address && <p className="text-on-surface-variant">{branch.address}</p>}
      {branch.email && <p className="break-all">{branch.email}</p>}{branch.phone && <p>{branch.phone}</p>}
      <div className="flex gap-3 pt-1"><button type="button" disabled={busy || !!draft} onClick={() => start(branch)} className="underline disabled:opacity-50">Editar filial</button><button type="button" disabled={busy || !!draft} onClick={() => setRemoving(branch.id)} className="text-error underline disabled:opacity-50">Remover vínculo</button></div>
      {removing === branch.id && <div role="group" aria-label="Confirmar remoção" className="space-y-2 pt-2"><p>Remover o cadastro desta filial da matriz?</p><div className="flex gap-3"><button type="button" disabled={busy} onClick={() => remove(branch.id)} className="text-error underline">Confirmar remoção</button><button type="button" disabled={busy} onClick={() => setRemoving(null)} className="underline">Cancelar remoção</button></div></div>}
    </article>)}
    {draft && <div role="group" aria-label={editing ? 'Editar filial' : 'Nova filial'} onKeyDown={event => { if (event.key === 'Enter' && event.target instanceof HTMLInputElement) { event.preventDefault(); void save(); } }} className="rounded-lg border border-outline-variant bg-surface-container-low p-3 space-y-3">
      <p className="text-xs font-semibold">{editing ? 'Editar filial' : 'Nova filial'}</p>
      <fieldset disabled={busy} className="space-y-3">
        {field('Nome da filial *', 'name')}
        <label className="block text-xs" htmlFor={`${prefix}-country`}>País *<select id={`${prefix}-country`} value={draft.country_code} onChange={event => setDraft(previous => previous && ({ ...previous, country_code: event.target.value, region: '' }))} className="mt-1 w-full rounded-lg border border-outline-variant bg-surface p-2"><option value="">Selecione o país</option>{COUNTRIES.map(country => <option key={country.code} value={country.code}>{country.name}</option>)}</select></label>
        {field(draft.country_code === 'BR' ? 'CNPJ da filial *' : 'Identificação fiscal local (opcional)', 'tax_id')}
        {draft.country_code === 'BR' && <p className="text-[11px] text-on-surface-variant">Use o CNPJ do estabelecimento filial, com a mesma raiz da matriz.</p>}
        {field('Cidade', 'city')}
        {Object.keys(regions).length ? <label className="block text-xs" htmlFor={`${prefix}-region`}>Estado / província<select id={`${prefix}-region`} value={draft.region} onChange={event => setDraft(previous => previous && ({ ...previous, region: event.target.value }))} className="mt-1 w-full rounded-lg border border-outline-variant bg-surface p-2"><option value="">Selecione</option>{!Object.hasOwn(regions,draft.region) && draft.region && <option value={draft.region}>{draft.region}</option>}{Object.entries(regions).map(([code,name]) => <option key={code} value={code}>{name}</option>)}</select></label> : field('Estado / província', 'region')}
        {field('Endereço', 'address')}{field('E-mail da filial', 'email', 'email')}{field('Telefone com código do país', 'phone', 'tel')}
        <div className="flex gap-3"><button type="button" onClick={save} className="rounded-lg bg-primary px-3 py-2 text-xs text-on-primary">{busy ? 'Salvando…' : 'Salvar filial'}</button><button type="button" onClick={() => setDraft(null)} className="text-xs underline">Cancelar filial</button></div>
      </fieldset>
    </div>}
    {error && <p role="alert" className="text-xs text-error">{error}</p>}
    {message && <p role="status" className="text-xs text-primary">{message}</p>}
  </section>;
}
