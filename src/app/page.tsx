'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/infrastructure/supabase/client';
import { ListLeadsUseCase } from '@/domains/crm/application/crm.use-cases';
import { SupabaseLeadRepository } from '@/infrastructure/supabase/repositories/lead.repository';

export default function HomePage() {
  const [leads, setLeads] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setError('Nao autenticado');
          setLoading(false);
          return;
        }
        const repo = new SupabaseLeadRepository();
        const useCase = new ListLeadsUseCase(repo);
        const data = await useCase.execute(user.id);
        setLeads(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro inesperado');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <main className="max-w-6xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">CRM — Leads</h1>
        <p className="text-neutral-500">Carregando...</p>
      </main>
    );
  }

  return (
    <main className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">CRM — Leads</h1>

      {error && (
        <div className="mb-4 p-3 rounded bg-muted border border-border text-foreground text-sm">
          {error}
        </div>
      )}

      <div className="grid gap-4">
        {leads.length === 0 && !error && (
          <p className="text-neutral-500">Nenhum lead encontrado.</p>
        )}
        {leads.map((lead) => (
          <article
            key={lead.id}
            className="p-4 rounded border border-neutral-200 bg-white"
          >
            <h2 className="text-lg font-semibold">{lead.name}</h2>
            <p className="text-neutral-600 text-sm">{lead.company}</p>
            <div className="flex gap-2 mt-2">
              <span
                className={`px-2 py-1 rounded text-xs font-medium ${
                  lead.status === 'Convertido'
                    ? 'bg-muted text-foreground'
                    : lead.status === 'Qualificado'
                    ? 'bg-[#EFF6FF] text-[#2563EB]'
                    : lead.status === 'Em Contato'
                    ? 'bg-muted text-foreground'
                    : lead.status === 'Desqualificado'
                    ? 'bg-muted text-foreground'
                    : 'bg-neutral-100 text-neutral-700'
                }`}
              >
                {lead.status}
              </span>
              {lead.tier && (
                <span className="px-2 py-1 rounded bg-neutral-100 text-neutral-700 text-xs">
                  Tier {lead.tier}
                </span>
              )}
            </div>
            {lead.estimatedValue != null && (
              <p className="text-sm tabular-nums mt-1">
                R$ {Number(lead.estimatedValue).toLocaleString('pt-BR')}
              </p>
            )}
          </article>
        ))}
      </div>
    </main>
  );
}
