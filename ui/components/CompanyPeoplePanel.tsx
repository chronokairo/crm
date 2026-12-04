'use client';
import React, { useEffect, useState } from 'react';
import { getCompanyPeople, type CompanyPerson } from '@/domains/crm/infra/supabase/company-people.repository';

export function CompanyPeoplePanel({ organizationId, leadId }: { organizationId: string; leadId: string }) {
  const [people, setPeople] = useState<CompanyPerson[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true; setPeople([]); setError(''); setLoading(true);
    getCompanyPeople(organizationId, leadId).then(rows => { if (active) setPeople(rows); })
      .catch(cause => { if (active) setError(cause?.message || 'Não foi possível carregar os sócios.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [organizationId, leadId]);
  return <section aria-label="Sócios e administradores"><h4 className="text-xs font-semibold mb-2">Sócios e administradores ({people.length})</h4>
    {loading ? <p className="text-xs text-on-surface-variant">Carregando quadro societário…</p> : error ? <p role="alert" className="text-xs text-error">{error}</p> : people.length === 0 ? <p className="text-xs text-on-surface-variant">Quadro societário ainda não cadastrado.</p> : <div className="space-y-3">{people.slice(0, 8).map(person => <div key={person.id} className="rounded-lg border border-outline-variant p-2"><p className="text-xs font-semibold">{person.name}</p><p className="mt-1 text-[11px] text-on-surface-variant">{person.role}</p>{person.email && <a className="block text-xs break-all underline" href={`mailto:${person.email}`}>{person.email}</a>}{person.source_url && <a className="text-[10px] underline text-on-surface-variant" href={person.source_url} target="_blank" rel="noopener noreferrer">Fonte do vínculo societário</a>}</div>)}{people.length > 8 && <a href="/contatos" className="text-xs underline">Ver todos em Contatos</a>}</div>}
  </section>;
}
