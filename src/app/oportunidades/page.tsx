'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/infrastructure/supabase/client';
import { ListLeadsUseCase } from '@/domains/crm/application/crm.use-cases';
import { SupabaseLeadRepository } from '@/infrastructure/supabase/repositories/lead.repository';

export default function OportunidadesPage() {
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
        // Oportunidades = leads qualificados ou em contato (estágios avançados do funil)
        const oportunidades = data.filter(
          (l) =>
            l.status === 'Qualificado' ||
            l.status === 'Em Contato' ||
            l.status === 'Convertido',
        );
        setLeads(oportunidades);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro inesperado');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading)
    return <div className="h-screen flex items-center justify-center">Carregando...</div>;
  if (error)
    return (
      <div className="p-4 rounded bg-muted border border-border text-foreground text-sm">
        {error}
      </div>
    );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Oportunidades</h2>
        <p className="text-muted-foreground">
          Leads em estágios avançados do funil de vendas
        </p>
      </div>

      {leads.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">Nenhuma oportunidade encontrada.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-xs text-muted-foreground">
                <th className="px-4 py-3 font-medium">Nome</th>
                <th className="px-4 py-3 font-medium">Empresa</th>
                <th className="px-4 py-3 font-medium">E-mail</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Valor est.</th>
                <th className="px-4 py-3 font-medium">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {leads.map((lead) => (
                <tr key={lead.id} className="hover:bg-accent transition-colors">
                  <td className="px-4 py-3 text-sm font-medium">
                    <a href={`/leads/${lead.id}`}>{lead.name}</a>
                  </td>
                  <td className="px-4 py-3 text-sm">{lead.company}</td>
                  <td className="px-4 py-3 text-sm">{lead.email || '—'}</td>
                  <td className="px-4 py-3 text-sm">
                    <span className={`text-xs px-2 py-1 rounded ${
                      lead.status === 'Convertido'
                        ? 'bg-muted text-foreground'
                        : lead.status === 'Qualificado'
                        ? 'bg-[#EFF6FF] text-[#2563EB]'
                        : 'bg-muted text-foreground'
                    }`}>
                      {lead.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm tabular-nums">
                    {lead.estimatedValue != null
                      ? 'R$ ' + Number(lead.estimatedValue).toLocaleString('pt-BR')
                      : '—'}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <a
                      href={`/leads/${lead.id}`}
                      className="text-xs px-2 py-1 rounded bg-[#2563EB] text-white hover:bg-[#2563EB]"
                    >
                      Ver detalhes
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
