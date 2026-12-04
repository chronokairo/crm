'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/infrastructure/supabase/client';
import { ListCustomersUseCase } from '@/domains/crm/application/crm.use-cases';
import { SupabaseCustomerRepository } from '@/infrastructure/supabase/repositories/customer.repository';

export default function EmpresasPage() {
  const [customers, setCustomers] = useState<any[]>([]);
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
        const repo = new SupabaseCustomerRepository();
        const useCase = new ListCustomersUseCase(repo);
        const data = await useCase.execute(user.id);
        setCustomers(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro inesperado');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="h-screen flex items-center justify-center">Carregando...</div>;
  if (error) return <div className="p-4 rounded bg-muted border border-border text-foreground text-sm">{error}</div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold">Empresas</h2>
        <p className="text-muted-foreground">Cadastro de empresas clientes</p>
      </div>

      {customers.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">Nenhuma empresa cadastrada.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border bg-muted/50 text-xs text-muted-foreground">
                <th className="px-4 py-3 font-medium">Nome</th>
                <th className="px-4 py-3 font-medium">E-mail</th>
                <th className="px-4 py-3 font-medium">Telefone</th>
                <th className="px-4 py-3 font-medium">Tags</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {customers.map((customer) => (
                <tr key={customer.id} className="hover:bg-accent transition-colors">
                  <td className="px-4 py-3 text-sm font-medium">{customer.name}</td>
                  <td className="px-4 py-3 text-sm">{customer.email || '—'}</td>
                  <td className="px-4 py-3 text-sm">{customer.phone || '—'}</td>
                  <td className="px-4 py-3 text-sm">
                    {(customer.tags || []).map((tag: string) => (
                      <span key={tag} className="text-xs px-2 py-0.5 rounded bg-muted text-muted-foreground">
                        {tag}
                      </span>
                    ))}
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
