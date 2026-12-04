'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/infrastructure/supabase/client';
import { ListLeadsUseCase } from '@/domains/crm/application/crm.use-cases';
import { SupabaseLeadRepository } from '@/infrastructure/supabase/repositories/lead.repository';

const STATUS_ORDER: string[] = ['Novo', 'Em Contato', 'Qualificado', 'Desqualificado', 'Convertido'];

export default function PipelinePage() {
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setError('Não autenticado');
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

  const columns = STATUS_ORDER.map((status) => ({
    status,
    items: leads.filter((l) => l.status === status),
  }));

  if (loading) return <div className="h-screen flex items-center justify-center">Carregando...</div>;
  if (error) return <div className="p-4 rounded bg-muted border border-border text-foreground text-sm">{error}</div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Pipeline</h2>
        <p className="text-muted-foreground">Kanban de leads por estágio</p>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
        {columns.map((col) => (
          <div
            key={col.status}
            className="flex flex-col gap-3 w-72 min-w-[300px]"
          >
            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-card border border-border mb-2">
              <span className="text-sm font-semibold">{col.status}</span>
              <span className="text-xs font-medium bg-muted text-muted-foreground px-2 py-0.5 rounded">
                {col.items.length}
              </span>
            </div>
            <div className="min-h-[200px] bg-muted/20 rounded-xl p-2">
              {col.items.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                  Vazio
                </div>
              ) : (
                <ul className="space-y-2">
                  {col.items.map((lead) => (
                    <li key={lead.id} className="p-3 rounded-lg bg-card border border-border text-sm">
                      <p className="font-medium truncate">{lead.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{lead.company}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
