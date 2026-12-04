'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/infrastructure/supabase/client';
import { ListLeadsUseCase } from '@/domains/crm/application/crm.use-cases';
import { SupabaseLeadRepository } from '@/infrastructure/supabase/repositories/lead.repository';

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Dashboard</h2>
        <p className="text-muted-foreground">Visão geral do seu pipeline comercial</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4">
        <MetricCard title="Leads totais" value="0" subtitle="Neste mês" trend="+12%" />
        <MetricCard title="Em Contato" value="0" subtitle="Leads ativos" trend="+3" />
        <MetricCard title="Qualificados" value="0" subtitle="Próximos a fechar" trend="+1" />
        <MetricCard title="Convertidos" value="0" subtitle="Vendas fechadas" trend="+2" />
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        <div className="md:col-span-8 lg:col-span-9">
          <RecentLeads />
        </div>
        <div className="md:col-span-4 lg:col-span-3">
          <QuickStats />
        </div>
      </div>
    </div>
  );
}

function MetricCard({
  title,
  value,
  subtitle,
  trend,
}: {
  title: string;
  value: string | number;
  subtitle: string;
  trend: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
      <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
      <div className="flex items-baseline gap-1 mt-2">
        <span className="text-3xl font-semibold">{value}</span>
      </div>
      <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
      <p className="text-xs text-foreground mt-2">{trend}</p>
    </div>
  );
}

function RecentLeads() {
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
        setLeads(data.slice(0, 5));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro inesperado');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="h-64 flex items-center justify-center">Carregando...</div>;
  if (error) return <div className="p-4 rounded bg-muted border border-border text-foreground text-sm">{error}</div>;

  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
      <h3 className="text-sm font-semibold mb-4">Leads Recentes</h3>
      {leads.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum lead encontrado.</p>
      ) : (
        <ul className="space-y-3">
          {leads.map((lead) => (
            <li key={lead.id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-accent transition-colors">
              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
                {lead.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{lead.name}</p>
                <p className="text-xs text-muted-foreground truncate">{lead.company}</p>
              </div>
              <span className={`text-xs px-2 py-1 rounded ${
                lead.status === 'Convertido' ? 'bg-muted text-foreground'
                : lead.status === 'Qualificado' ? 'bg-[#EFF6FF] text-[#2563EB]'
                : lead.status === 'Em Contato' ? 'bg-muted text-foreground'
                : lead.status === 'Desqualificado' ? 'bg-muted text-foreground'
                : 'bg-neutral-100 text-neutral-700'
              }`}>{lead.status}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function QuickStats() {
  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
      <h3 className="text-sm font-semibold mb-4">Resumo</h3>
      <div className="space-y-4">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Taxa de conversão</span>
          <span className="font-medium">— %</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Ticket médio</span>
          <span className="font-medium">—</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Leads neste mês</span>
          <span className="font-medium">—</span>
        </div>
      </div>
    </div>
  );
}
