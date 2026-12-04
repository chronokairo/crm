'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/infrastructure/supabase/client';

export default function DiscoverLeadsPage() {
  const [icp, setIcp] = useState('');
  const [limit, setLimit] = useState(5);
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [tenantId, setTenantId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    ok: boolean;
    discovered: number;
    created: number;
    leads: any[];
    errors: string[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) setTenantId(user.id);
    };
    loadUser();
  }, []);

  const handleDiscover = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);

    if (!tenantId) {
      setError('Usuário não autenticado. Faça login no CRM primeiro.');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch('/api/leads/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ icp, limit: Number(limit), city, country, tenantId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Erro ao descobrir leads');
      } else {
        setResult(data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Descobrir Leads</h2>
        <p className="text-muted-foreground">
          Encontre empresas via OpenStreetMap, analise sinais de compra, identifique
          decisores, verifique e-mails e salve como leads no CRM.
        </p>
      </div>

      {!tenantId && (
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <p className="text-sm text-muted-foreground">
            Faça login no CRM para usar a descoberta de leads.
          </p>
        </div>
      )}

      {tenantId && (
        <form onSubmit={handleDiscover} className="rounded-xl border border-border bg-card p-6 shadow-sm space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-muted-foreground">ICP (ex: encanador, clínica odontológica)</label>
              <input
                type="text"
                value={icp}
                onChange={(e) => setIcp(e.target.value)}
                placeholder="encanador de emergência"
                className="rounded border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
                required
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-muted-foreground">Limite</label>
              <input
                type="number"
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
                min="1"
                max="20"
                className="rounded border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-muted-foreground">Cidade</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="São Paulo"
                className="rounded border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium text-muted-foreground">País</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="Brasil"
                className="rounded border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-50"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !icp}
            className="w-full py-3 rounded-lg bg-[#2563EB] text-white font-medium hover:bg-[#2563EB] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Descobrindo...' : 'Descobrir leads'}
          </button>
        </form>
      )}

      {error && (
        <div className="p-3 rounded bg-muted border border-border text-foreground text-sm">
          {error}
        </div>
      )}

      {result && (
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold">Resultado</h3>
            <span className="text-xs font-medium bg-muted text-foreground px-2 py-0.5 rounded">
              {result.created} de {result.discovered} criados
            </span>
          </div>

          <div className="grid gap-2 md:grid-cols-3 text-xs mb-4">
            <div className="p-2 rounded bg-muted/50">
              <div className="text-xs text-muted-foreground">Descobertas</div>
              <div className="font-medium">{result.discovered}</div>
            </div>
            <div className="p-2 rounded bg-muted/50">
              <div className="text-xs text-muted-foreground">Criadas no CRM</div>
              <div className="font-medium">{result.created}</div>
            </div>
            <div className="p-2 rounded bg-muted/50">
              <div className="text-xs text-muted-foreground">Erros</div>
              <div className="font-medium">{result.errors.length}</div>
            </div>
          </div>

          {result.errors.length > 0 && (
            <div className="mb-4">
              <h4 className="text-xs font-medium text-muted-foreground mb-2">Erros</h4>
              <ul className="space-y-1 text-sm text-foreground">
                {result.errors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {result.leads.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="px-3 py-2 font-medium">Nome</th>
                    <th className="px-3 py-2 font-medium">Empresa</th>
                    <th className="px-3 py-2 font-medium">E-mail</th>
                    <th className="px-3 py-2 font-medium">Sinais</th>
                    <th className="px-3 py-2 font-medium">Decisores</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {result.leads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-accent transition-colors">
                      <td className="px-3 py-2 font-medium">{lead.name}</td>
                      <td className="px-3 py-2">{lead.company}</td>
                      <td className="px-3 py-2">{lead.email}</td>
                      <td className="px-3 py-2">{lead.signals}</td>
                      <td className="px-3 py-2">{lead.decisionMakers}</td>
                      <td className="px-3 py-2">
                        <span className="text-xs px-1.5 py-0.5 rounded bg-muted text-foreground">
                          {lead.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
