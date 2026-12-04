'use client';

import { useEffect, useState } from 'react';
import LeadEditForm from './form';

export default async function LeadEditPage({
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
        <h1 className="text-2xl font-semibold">Editar Lead</h1>
        <a
          href={`/leads/${id}`}
          className="px-4 py-2 rounded bg-muted text-muted-foreground text-sm hover:bg-accent"
        >
          Voltar para visualização
        </a>
      </div>

      <LeadEditForm initialLead={lead} />
    </div>
  );
}
