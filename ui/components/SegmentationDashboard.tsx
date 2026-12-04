'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { COUNTRIES, EMPTY_GEO_FILTERS, countryName, filterSegmentation, geoKey, geographyLabel, leadGeography, regionOptions, type Geography, type SegmentationLead } from '@/domains/crm/domain/geography';
import { Icon, MapPin, Users, Globe2, SlidersHorizontal } from '@chronokairo/ui';

const panel = 'rounded-2xl border border-[var(--outline)] bg-[var(--surface-container)]';
const input = 'w-full min-w-0 rounded-lg border border-[var(--outline)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--on-surface)]';
const muted = 'text-[var(--on-surface-variant)]';
const number = (value: number) => value.toLocaleString('pt-BR');
const missing = '__missing';
type Level = 'country' | 'region' | 'city';
interface Props {
  leads: SegmentationLead[]; loading: boolean; error: string; onRetry: () => void;
  onSave: (id: string, geography: Geography) => Promise<unknown>;
}

function GeographyEditor({ lead, onClose, onSave }: { lead: SegmentationLead; onClose: () => void; onSave: Props['onSave'] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [geo, setGeo] = useState(() => leadGeography(lead));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { const element = dialog.current; element?.showModal(); return () => element?.close(); }, []);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setSaving(true); setError('');
    try { await onSave(lead.id, geo); onClose(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Não foi possível salvar a localização.'); }
    finally { setSaving(false); }
  };
  return <dialog ref={dialog} aria-labelledby="geography-title" onCancel={event => { event.preventDefault(); if (!saving) onClose(); }} className={`${panel} m-auto w-[calc(100%-2rem)] max-w-lg p-6 text-[var(--on-surface)] backdrop:bg-black/60`}>
    <form onSubmit={submit}>
      <div className="flex items-start justify-between gap-4"><div><h2 id="geography-title" className="text-lg font-bold">Editar localização</h2><p className={`mt-1 text-sm ${muted}`}>{lead.name}</p></div><button aria-label="Fechar edição" type="button" disabled={saving} onClick={onClose}><Icon name="X" size={18} /></button></div>
      {lead.location && <p className={`my-4 rounded-lg bg-[var(--surface)] p-3 text-xs ${muted}`}>Endereço original: {lead.location}</p>}
      <fieldset disabled={saving} className="mt-5 grid gap-4">
        <label className="grid gap-1 text-xs font-semibold">País<select className={input} value={geo.country_code || ''} onChange={event => setGeo({ country_code: event.target.value || null, region: null, city: null })}><option value="">Não informado</option>{COUNTRIES.map(country => <option key={country.code} value={country.code}>{country.name}</option>)}</select></label>
        <label className="grid gap-1 text-xs font-semibold">Estado / província<input className={input} maxLength={160} disabled={!geo.country_code} list="geography-regions" value={geo.region || ''} onChange={event => setGeo({ ...geo, region: event.target.value, city: null })} placeholder="Ex.: AM, California, Île-de-France" /></label>
        <datalist id="geography-regions">{Object.entries(regionOptions(geo.country_code)).map(([code, name]) => <option key={code} value={code}>{name}</option>)}</datalist>
        <label className="grid gap-1 text-xs font-semibold">Cidade<input className={input} maxLength={160} disabled={!geo.country_code} value={geo.city || ''} onChange={event => setGeo({ ...geo, city: event.target.value })} placeholder="Nome da cidade" /></label>
      </fieldset>
      {error && <p role="alert" className="mt-4 text-sm text-foreground">{error}</p>}
      <div className="mt-6 flex justify-end gap-3"><button className="rounded-lg border border-[var(--outline)] px-4 py-2 text-sm" type="button" disabled={saving} onClick={onClose}>Cancelar</button><button className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[var(--on-primary)] disabled:opacity-50" disabled={saving}>{saving ? 'Salvando…' : 'Salvar localização'}</button></div>
    </form>
  </dialog>;
}

export function SegmentationDashboard({ leads, loading, error, onRetry, onSave }: Props) {
  const [filters, setFilters] = useState({ ...EMPTY_GEO_FILTERS });
  const [level, setLevel] = useState<Level>('country');
  const [page, setPage] = useState(0);
  const [allSegments, setAllSegments] = useState(false);
  const [allLocations, setAllLocations] = useState(false);
  const [editing, setEditing] = useState<SegmentationLead | null>(null);
  const filtered = useMemo(() => filterSegmentation(leads, filters), [leads, filters]);
  const options = (field: Level, rows: SegmentationLead[]) => {
    const values = new Map<string, { label: string; count: number }>();
    for (const row of rows) {
      const geo = leadGeography(row);
      const value = field === 'country' ? geo.country_code : geo[field];
      const key = field === 'country' ? value || missing : geoKey(value) || missing;
      const label = value ? field === 'country' ? countryName(value) : value : 'Não informado';
      const previous = values.get(key); values.set(key, { label, count: (previous?.count ?? 0) + 1 });
    }
    return [...values].sort((a, b) => a[1].label.localeCompare(b[1].label, 'pt-BR'));
  };
  const countries = options('country', leads);
  const regions = options('region', filterSegmentation(leads, { ...EMPTY_GEO_FILTERS, country: filters.country }));
  const cities = options('city', filterSegmentation(leads, { ...EMPTY_GEO_FILTERS, country: filters.country, region: filters.region }));
  const segments = [...new Set(leads.map(lead => lead.segment?.trim() || 'A classificar'))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const countryCount = new Set(filtered.map(lead => leadGeography(lead).country_code).filter(Boolean)).size;
  const estimatedValue = filtered.reduce((sum, lead) => sum + Number(lead.estimated_value || 0), 0);
  const incomplete = filtered.filter(lead => { const geo = leadGeography(lead); return !geo.country_code || !geo.region || !geo.city; }).length;
  const tiers = new Map<string, number>();
  for (const lead of filtered) tiers.set(lead.tier || 'Sem tier', (tiers.get(lead.tier || 'Sem tier') || 0) + 1);
  const group = (byLocation: boolean) => {
    const groups = new Map<string, { label: string; count: number; geo: Geography | null }>();
    for (const lead of filtered) {
      const geo = leadGeography(lead);
      const key = byLocation ? JSON.stringify([geo.country_code, level !== 'country' ? geoKey(geo.region) : null, level === 'city' ? geoKey(geo.city) : null]) : lead.segment?.trim() || 'A classificar';
      const label = !byLocation ? key : level === 'country' ? countryName(geo.country_code) : level === 'region'
        ? [geo.region || 'Estado não informado', countryName(geo.country_code)].join(' · ')
        : [geo.city || 'Cidade não informada', geo.region, countryName(geo.country_code)].filter(Boolean).join(' · ');
      const previous = groups.get(key); groups.set(key, { label, count: (previous?.count ?? 0) + 1, geo: byLocation ? geo : null });
    }
    return [...groups].sort((a, b) => b[1].count - a[1].count || a[1].label.localeCompare(b[1].label, 'pt-BR'));
  };
  const locationGroups = group(true);
  const segmentGroups = group(false);
  const active = Object.values(filters).some(Boolean);
  const currentPage = Math.min(page, Math.max(0, Math.ceil(filtered.length / 20) - 1));
  const selectGeo = (geo: Geography) => {
    setPage(0);
    setFilters(previous => ({ ...previous, country: geo.country_code || missing, region: level === 'country' ? '' : geoKey(geo.region) || missing, city: level === 'city' ? geoKey(geo.city) || missing : '' }));
    if (level === 'country') setLevel('region');
    else if (level === 'region') setLevel('city');
  };
  const select = (label: string, value: string, onChange: (value: string) => void, children: React.ReactNode) => <label className={`grid min-w-0 gap-1.5 text-xs ${muted}`}>{label}<select className={input} value={value} onChange={event => { setPage(0); onChange(event.target.value); }}>{children}</select></label>;
  const groupRows = (groups: ReturnType<typeof group>, location: boolean, all: boolean) => (all ? groups : groups.slice(0, 10)).map(([key, item]) => <button type="button" key={key} onClick={() => { if (item.geo) selectGeo(item.geo); else { setFilters(previous => ({ ...previous, segment: key })); setPage(0); } }} className="group w-full rounded-lg px-2 py-3 text-left hover:bg-[var(--surface)] focus-visible:outline-2 focus-visible:outline-[var(--primary)]">
    <span className="flex items-start justify-between gap-3 text-xs"><span className="min-w-0 break-words font-medium">{item.label}</span><span className="flex shrink-0 items-center gap-2 tabular-nums"><span className={muted}>{(item.count / filtered.length * 100).toFixed(1)}%</span><strong>{number(item.count)}</strong><Icon name="ArrowRight" size={13} className="opacity-0 group-hover:opacity-100" /></span></span>
    <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-[var(--surface-container-high)]"><span className={`block h-full rounded-full ${location ? 'bg-foreground' : 'bg-[var(--primary)]'}`} style={{ width: `${item.count / filtered.length * 100}%` }} /></span>
  </button>);

  return <div className="flex min-w-0 flex-col gap-5 text-[var(--on-surface)]">
    <header className="flex flex-wrap items-start justify-between gap-4"><div><p className={`mb-2 text-xs ${muted}`}>Marketing <span className="mx-2">/</span> Customer Segmentation</p><h1 className="text-2xl font-bold tracking-tight">Conheça sua carteira, em qualquer lugar</h1><p className={`mt-2 text-sm ${muted}`}>Explore segmentos e mercados por país, estado e cidade.</p></div><span className="inline-flex items-center gap-2 rounded-full border border-[var(--outline)] px-3 py-1.5 text-xs"><Icon name="Globe2" size={14} /> Carteira global</span></header>
    {error ? <div role="alert" className={`${panel} flex flex-wrap items-center justify-between gap-3 p-5`}><p>{error}</p><button className="text-sm underline" onClick={onRetry}>Tentar novamente</button></div> : loading ? <div role="status" className={`${panel} p-8 text-sm ${muted}`}>Carregando toda a carteira…</div> : <>
      <section aria-label="Filtros de segmentação" className={`${panel} p-5`}>
        <div className="mb-4 flex items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-sm font-semibold"><Icon name="SlidersHorizontal" size={16} /> Refinar carteira</h2>{active && <button type="button" onClick={() => { setFilters({ ...EMPTY_GEO_FILTERS }); setPage(0); }} className="text-xs text-[var(--primary)] underline">Limpar filtros</button>}</div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {select('País', filters.country, country => setFilters(previous => ({ ...previous, country, region: '', city: '' })), <><option value="">Todos os países</option>{countries.map(([key, item]) => <option key={key} value={key}>{item.label} ({item.count})</option>)}</>)}
          {select('Estado / província', filters.region, region => setFilters(previous => ({ ...previous, region, city: '' })), <><option value="">Todos os estados / províncias</option>{regions.map(([key, item]) => <option key={key} value={key}>{item.label} ({item.count})</option>)}</>)}
          {select('Cidade', filters.city, city => setFilters(previous => ({ ...previous, city })), <><option value="">Todas as cidades</option>{cities.map(([key, item]) => <option key={key} value={key}>{item.label} ({item.count})</option>)}</>)}
          {select('Segmento', filters.segment, segment => setFilters(previous => ({ ...previous, segment })), <><option value="">Todos os segmentos</option>{segments.map(segment => <option key={segment}>{segment}</option>)}</>)}
          {select('Tier', filters.tier, tier => setFilters(previous => ({ ...previous, tier })), <><option value="">Todos os tiers</option>{['A', 'B', 'C'].map(tier => <option key={tier}>{tier}</option>)}<option value={missing}>Sem tier</option></>)}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4"><label className="relative min-w-0 flex-1 sm:max-w-md"><span className="sr-only">Buscar na carteira</span><Icon name="Search" size={16} className={`absolute left-3 top-3 ${muted}`} /><input className={`${input} pl-9`} value={filters.search} onChange={event => { setFilters(previous => ({ ...previous, search: event.target.value })); setPage(0); }} placeholder="Buscar lead, empresa ou localização…" /></label><label className={`flex items-center gap-2 text-xs ${muted}`}><input type="checkbox" checked={filters.incomplete} onChange={event => { setFilters(previous => ({ ...previous, incomplete: event.target.checked })); setPage(0); }} /> Apenas localização incompleta</label></div>
      </section>
      <section aria-label="Resumo da carteira filtrada" className="grid grid-cols-2 gap-3 lg:grid-cols-5">{[
        { label: 'Leads no recorte', value: number(filtered.length), hint: `de ${number(leads.length)} na carteira`, icon: Users },
        { label: 'Países identificados', value: number(countryCount), hint: 'no recorte atual', icon: Globe2 },
        { label: 'Localização incompleta', value: number(incomplete), hint: 'cidade, estado ou país pendente', icon: MapPin },
        { label: 'Segmentos no recorte', value: number(segmentGroups.length), hint: 'atividades e interesses', icon: SlidersHorizontal },
        { label: 'Valor estimado · BRL', value: estimatedValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }), hint: 'valores cadastrados no CRM', icon: Users },
      ].map(metric => <div key={metric.label} className={`${panel} p-4 sm:p-5`}><p className={`flex items-center gap-2 text-xs ${muted}`}><metric.icon size={14} />{metric.label}</p><p className="mt-3 break-words text-2xl font-semibold tracking-tight">{metric.value}</p><p className={`mt-1 text-[11px] ${muted}`}>{metric.hint}</p></div>)}</section>
      {filtered.length === 0 ? <div role="status" className={`${panel} p-8 text-center`}><h2 className="font-semibold">{leads.length ? 'Nenhum lead corresponde aos filtros' : 'Sua carteira ainda está vazia'}</h2><p className={`mt-2 text-sm ${muted}`}>{leads.length ? 'Ajuste os filtros para explorar outros mercados.' : 'Cadastre ou importe leads para começar a segmentação.'}</p></div> : <>
        <div className="grid items-start gap-5 xl:grid-cols-2">
          <section aria-label="Por segmento de negócio" className={`${panel} p-5`}><div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-sm font-semibold">Por segmento de negócio</h2><span className={`text-xs ${muted}`}>{segmentGroups.length} segmentos</span></div>{groupRows(segmentGroups, false, allSegments)}{segmentGroups.length > 10 && <button className="mt-3 text-xs text-[var(--primary)] underline" onClick={() => setAllSegments(!allSegments)}>{allSegments ? 'Mostrar menos segmentos' : `Ver todos os ${segmentGroups.length} segmentos`}</button>}</section>
          <section aria-label="Por localização" className={`${panel} p-5`}><div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="flex items-center gap-2 text-sm font-semibold"><Icon name="Globe2" size={16} /> Por localização</h2><div aria-label="Agrupar localização por" className="inline-flex rounded-lg bg-[var(--surface)] p-1">{(['country', 'region', 'city'] as Level[]).map((item, index) => <button key={item} type="button" aria-pressed={level === item} onClick={() => { setLevel(item); setAllLocations(false); }} className={`rounded-md px-3 py-1.5 text-xs ${level === item ? 'bg-[var(--primary)] text-[var(--on-primary)]' : muted}`}>{['País', 'Estado', 'Cidade'][index]}</button>)}</div></div><p className={`mb-2 text-xs ${muted}`}>Clique em um grupo para filtrar e detalhar.</p>{groupRows(locationGroups, true, allLocations)}{locationGroups.length > 10 && <button className="mt-3 text-xs text-[var(--primary)] underline" onClick={() => setAllLocations(!allLocations)}>{allLocations ? 'Mostrar menos locais' : `Ver todos os ${locationGroups.length} locais`}</button>}</section>
        </div>
        <div className={`${panel} flex flex-wrap items-center gap-3 px-5 py-4`}><h2 className="mr-auto text-sm font-semibold">Distribuição por tier</h2>{[...tiers].sort().map(([tier, count]) => <span key={tier} className={`rounded-full bg-[var(--surface)] px-3 py-1 text-xs ${muted}`}>{tier}: <strong>{number(count)}</strong></span>)}</div>
        <section className={`${panel} overflow-hidden`} aria-label="Leads do recorte"><div className="flex items-center justify-between gap-3 p-5"><div><h2 className="text-sm font-semibold">Leads do recorte</h2><p className={`mt-1 text-xs ${muted}`}>Revise a localização de cada contato.</p></div><span className={`text-xs ${muted}`}>{number(filtered.length)} leads</span></div><div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead className={`border-y border-[var(--outline)] bg-[var(--surface)] ${muted}`}><tr>{['Lead / empresa', 'Segmento', 'Localização', 'Tier', ''].map((column, index) => <th key={index} scope="col" className="px-5 py-3 font-medium">{column || <span className="sr-only">Ações</span>}</th>)}</tr></thead><tbody>{filtered.slice(currentPage * 20, currentPage * 20 + 20).map(lead => <tr key={lead.id} className="border-b border-[var(--outline)] last:border-0"><td className="min-w-40 max-w-72 px-5 py-4"><p className="font-semibold">{lead.name}</p>{lead.company && lead.company !== lead.name && <p className={`mt-1 ${muted}`}>{lead.company}</p>}</td><td className="max-w-60 px-5 py-4">{lead.segment || 'A classificar'}</td><td className="min-w-48 px-5 py-4">{geographyLabel(leadGeography(lead))}</td><td className="px-5 py-4">{lead.tier || '—'}</td><td className="px-5 py-4"><button className="whitespace-nowrap text-[var(--primary)] underline" aria-label={`Editar localização de ${lead.name}`} onClick={() => setEditing(lead)}>Editar localização</button></td></tr>)}</tbody></table></div><div className={`flex flex-wrap items-center justify-between gap-3 border-t border-[var(--outline)] px-5 py-4 text-xs ${muted}`}><span>{currentPage * 20 + 1}–{Math.min((currentPage + 1) * 20, filtered.length)} de {number(filtered.length)}</span><div className="flex gap-3"><button disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)} className="disabled:opacity-30">Anterior</button><button disabled={(currentPage + 1) * 20 >= filtered.length} onClick={() => setPage(currentPage + 1)} className="disabled:opacity-30">Próxima</button></div></div></section>
      </>}
    </>}
    {editing && <GeographyEditor lead={editing} onClose={() => setEditing(null)} onSave={onSave} />}
  </div>;
}
