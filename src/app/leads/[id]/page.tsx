'use client';

import { useEffect, useState } from 'react';

export default function LeadViewPage({
  params,
}: {
  params: { id: string };
}) {
  const [lead, setLead] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { id } = params;

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch(`/api/leads/${id}`);
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || 'Lead não encontrado');
        } else {
          setLead(data.lead);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro inesperado');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="flex items-center justify-center h-64">
          Carregando...
        </div>
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-semibold">Lead não encontrado</h1>
        <p className="text-muted-foreground mt-2">
          Não existe um lead com este ID.
        </p>
        <a
          href="/leads"
          className="mt-4 inline-block px-4 py-2 rounded bg-[#2563EB] text-white hover:bg-[#2563EB]"
        >
          Voltar para os leads
        </a>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Lead</h1>
        <a
          href={`/leads/${id}/edit`}
          className="px-4 py-2 rounded bg-[#2563EB] text-white text-sm hover:bg-[#2563EB]"
        >
          Editar
        </a>
      </div>

      <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <dt className="text-xs font-medium text-muted-foreground">Nome</dt>
            <dd className="text-sm font-medium">{lead.name}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-xs font-medium text-muted-foreground">Empresa</dt>
            <dd className="text-sm">{lead.company}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-xs font-medium text-muted-foreground">E-mail</dt>
            <dd className="text-sm">{lead.email || '—'}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-xs font-medium text-muted-foreground">Telefone</dt>
            <dd className="text-sm">{lead.phone || '—'}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-xs font-medium text-muted-foreground">Segmento</dt>
            <dd className="text-sm">{lead.segment || '—'}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-xs font-medium text-muted-foreground">Tier</dt>
            <dd className="text-sm">{lead.tier || '—'}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-xs font-medium text-muted-foreground">Localização</dt>
            <dd className="text-sm">{lead.location || '—'}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-xs font-medium text-muted-foreground">Fonte</dt>
            <dd className="text-sm">{lead.source || '—'}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-xs font-medium text-muted-foreground">Status</dt>
            <dd className={`text-sm font-medium ${statusColor(lead.status)}`}>
              {lead.status}
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-xs font-medium text-muted-foreground">Valor est.</dt>
            <dd className="text-sm tabular-nums">
              {lead.estimatedValue != null
                ? 'R$ ' + Number(lead.estimatedValue).toLocaleString('pt-BR')
                : '—'}
            </dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-xs font-medium text-muted-foreground">Abordagem</dt>
            <dd className="text-sm">{lead.approach || '—'}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="text-xs font-medium text-muted-foreground">Criado em</dt>
            <dd className="text-sm tabular-nums">
              {new Date(lead.created_at).toLocaleString('pt-BR')}
            </dd>
          </div>
        </dl>

        {lead.notes && (
          <div className="mt-4 pt-4 border-t border-border">
            <dt className="text-xs font-medium text-muted-foreground">Notas</dt>
            <dd className="text-sm text-muted-foreground whitespace-pre-wrap">
              {lead.notes}
            </dd>
          </div>
        )}

        {lead.tags && lead.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="text-xs font-medium text-muted-foreground">Tags</span>
            {lead.tags.map((tag: string) => (
              <span
                key={tag}
                className="text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="mt-6 flex gap-3">
        <a
          href="/leads"
          className="px-4 py-2 rounded bg-muted text-muted-foreground hover:bg-accent text-sm"
        >
          Voltar para os leads
        </a>
        <a
          href={`/leads/${id}/edit`}
          className="px-4 py-2 rounded bg-[#2563EB] text-white hover:bg-[#2563EB] text-sm"
        >
          Editar lead
        </a>
      </div>
    </div>
  );
}

function statusColor(status: string): string {
  switch (status) {
    case 'Convertido': return 'text-foreground';
    case 'Qualificado': return 'text-[#2563EB]';
    case 'Em Contato': return 'text-foreground';
    case 'Desqualificado': return 'text-foreground';
    default: return 'text-neutral-700';
  }
}
