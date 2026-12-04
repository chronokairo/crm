'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/infrastructure/supabase/client';
import { ListLeadsUseCase } from '@/domains/crm/application/crm.use-cases';
import { SupabaseLeadRepository } from '@/infrastructure/supabase/repositories/lead.repository';

export default function LeadsPage() {
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState<string | null>(null);
  const [sendResult, setSendResult] = useState<{ ok: boolean; id?: string; error?: string } | null>(null);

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

  const handleSend = async (leadId: string) => {
    setSending(leadId);
    setSendResult(null);
    try {
      const res = await fetch(`/api/leads/send-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: leadId }),
      });
      const result = await res.json();
      setSendResult(result);

      if (result.ok) {
        // Atualiza a lista local
        setLeads((prev) =>
          prev.map((l) =>
            l.id === leadId ? { ...l, status: 'Em Contato' } : l
          )
        );
      }
    } catch (err) {
      setSendResult({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setSending(null);
    }
  };

  if (loading) return <div className="h-screen flex items-center justify-center">Carregando...</div>;
  if (error) return <div className="p-4 rounded bg-muted border border-border text-foreground text-sm">{error}</div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Leads</h2>
        <p className="text-muted-foreground">Gerencie seus prospects e oportunidades</p>
      </div>

      {sendResult && (
        <div
          className={`p-3 rounded-md ${
            sendResult.ok ? 'bg-muted border border-border text-foreground' : 'bg-muted border border-border text-foreground'
          }`}
        >
          {sendResult.ok ? `E-mail enviado com sucesso (ID: ${sendResult.id})` : `Falha ao enviar: ${sendResult.error}`}
        </div>
      )}

      {leads.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">Nenhum lead encontrado.</p>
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
                      lead.status === 'Convertido' ? 'bg-muted text-foreground'
                      : lead.status === 'Qualificado' ? 'bg-[#EFF6FF] text-[#2563EB]'
                      : lead.status === 'Em Contato' ? 'bg-muted text-foreground'
                      : lead.status === 'Desqualificado' ? 'bg-muted text-foreground'
                      : 'bg-neutral-100 text-neutral-700'
                    }`}>{lead.status}</span>
                  </td>
                  <td className="px-4 py-3 text-sm tabular-nums">
                    {lead.estimatedValue != null
                      ? 'R$ ' + Number(lead.estimatedValue).toLocaleString('pt-BR')
                      : '—'}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    {!lead.email ? (
                      <span className="text-xs text-muted-foreground">Sem e-mail</span>
                    ) : sending === lead.id ? (
                      <span className="text-xs text-muted-foreground animate-pulse">Enviando...</span>
                    ) : (
                      <button
                        onClick={() => handleSend(lead.id)}
                        className="text-xs px-2 py-1 rounded bg-[#2563EB] text-white hover:bg-[#2563EB] disabled:opacity-50"
                        disabled={sending !== null}
                      >
                        Enviar e-mail
                      </button>
                    )}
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
