'use client';
import React, { useEffect, useMemo, useState } from 'react';
import { useOrganization } from '@/domains/crm/ui/providers/OrganizationProvider';
import { getPeopleDirectory, type CompanyPerson, type PersonReview } from '@/domains/crm/infra/supabase/company-people.repository';
import { geoKey } from '@/domains/crm/domain/geography';

export function CompanyPeopleDirectory() {
  const { currentOrganizationId } = useOrganization();
  const [data, setData] = useState<{ organization: string; people: CompanyPerson[]; review: PersonReview[] } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'people' | 'review'>('people');
  const [page, setPage] = useState(0);
  useEffect(() => {
    let active = true; setData(null); setError(''); setPage(0); setSearch(''); setLoading(!!currentOrganizationId);
    if (currentOrganizationId) getPeopleDirectory(currentOrganizationId).then(result => { if (active) setData({ organization: currentOrganizationId, ...result }); })
      .catch(cause => { if (active) setError(cause?.message || 'Não foi possível carregar os contatos.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [currentOrganizationId, attempt]);
  const people = data?.organization === currentOrganizationId ? data.people : [];
  const review = data?.organization === currentOrganizationId ? data.review : [];
  const rows = useMemo(() => (tab === 'people' ? people : review).filter(person => geoKey([person.name, person.email, 'company_name' in person ? person.company_name : ''].join(' ')).includes(geoKey(search))), [people, review, tab, search]);
  const currentPage = Math.min(page, Math.max(0, Math.ceil(rows.length / 25) - 1));
  const panel = 'rounded-xl border border-outline-variant bg-surface p-5';
  return <div className="flex flex-col gap-5 min-w-0"><header><p className="text-xs text-on-surface-variant">CRM / Contatos</p><h1 className="mt-2 text-2xl font-bold">Pessoas vinculadas a empresas</h1><p className="mt-2 text-sm text-on-surface-variant">Sócios e administradores pertencem ao cadastro da empresa. A carteira comercial contém empresas.</p></header>
    <div className="flex flex-wrap gap-3" aria-label="Tipo de cadastro"><button className={panel} aria-pressed={tab === 'people'} onClick={() => { setTab('people'); setPage(0); }}>Sócios e administradores <strong>{people.length}</strong></button><button className={panel} aria-pressed={tab === 'review'} onClick={() => { setTab('review'); setPage(0); }}>Cadastros para revisão <strong>{review.length}</strong></button></div>
    {loading ? <p role="status">Carregando cadastros…</p> : error ? <div role="alert" className={panel}>{error}<button className="ml-3 underline" onClick={() => setAttempt(attempt + 1)}>Tentar novamente</button></div> : <section className={panel}>
      {tab === 'review' && <p className="mb-4 text-sm text-on-surface-variant">Histórico preservado fora dos leads e clientes. O vínculo com uma empresa precisa de confirmação; nomes iguais, isoladamente, não comprovam sociedade.</p>}
      <input aria-label="Buscar pessoa ou empresa" className="mb-4 w-full rounded-lg border border-outline-variant bg-surface-container-low p-3 text-sm" placeholder="Buscar nome, empresa ou e-mail…" value={search} onChange={event => { setSearch(event.target.value); setPage(0); }} />
      {rows.length === 0 ? <p className="text-sm text-on-surface-variant">Nenhum cadastro encontrado.</p> : <><div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr>{['Pessoa', tab === 'people' ? 'Empresa / vínculo' : 'Origem', 'Contato pessoal', 'Evidência'].map(label => <th className="border-b border-outline-variant p-3" key={label}>{label}</th>)}</tr></thead><tbody>{rows.slice(currentPage * 25, currentPage * 25 + 25).map(person => <tr key={person.id} className="border-b border-outline-variant"><td className="p-3 font-semibold">{person.name}</td><td className="p-3">{'company_name' in person ? <><p>{person.company_name}</p><p className="mt-1 text-on-surface-variant">{person.role}</p></> : 'origin' in person && person.origin === 'lead' ? 'Importação de leads' : 'Cadastro de clientes'}</td><td className="p-3">{person.email || person.phone ? <>{person.email && <a className="block underline" href={`mailto:${person.email}`}>{person.email}</a>}{person.phone && <span className="block">{person.phone}</span>}</> : 'Não informado'}</td><td className="p-3">{'source_url' in person && person.source_url ? <a className="underline" href={person.source_url} target="_blank" rel="noopener noreferrer">Consultar fonte</a> : 'Vínculo pendente'}</td></tr>)}</tbody></table></div><div className="mt-4 flex justify-between text-xs"><span>{currentPage * 25 + 1}–{Math.min(currentPage * 25 + 25, rows.length)} de {rows.length}</span><div className="flex gap-4"><button disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)} className="disabled:opacity-30">Anterior</button><button disabled={(currentPage + 1) * 25 >= rows.length} onClick={() => setPage(currentPage + 1)} className="disabled:opacity-30">Próxima</button></div></div></>}
    </section>}
  </div>;
}
