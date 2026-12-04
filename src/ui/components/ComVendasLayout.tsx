"use client";

import React from 'react';
import { Icon } from '@chronokairo/ui';

const mockVendas = [
  { id: '1', cliente: 'TechCorp Inc', produto: 'Licença ERP Enterprise', canal: 'Direto', valor: 'R$ 248.000,00', data: '08/08/2026', status: 'Concluída' },
  { id: '2', cliente: 'Global Logistics', produto: 'Implementação fiscal', canal: 'Indireto', valor: 'R$ 96.500,00', data: '07/08/2026', status: 'Em andamento' },
  { id: '3', cliente: 'Vetor Saúde', produto: 'Solução de contratos', canal: 'Marketplace', valor: 'R$ 54.800,00', data: '05/08/2026', status: 'Cancelada' },
  { id: '4', cliente: 'AgroMax Campo', produto: 'Módulo agro + CRM', canal: 'Direto', valor: 'R$ 132.000,00', data: '04/08/2026', status: 'Concluída' },
  { id: '5', cliente: 'Construtora Alfa', produto: 'Gestão de projetos', canal: 'Parceria', valor: 'R$ 78.900,00', data: '02/08/2026', status: 'Concluída' },
];

export const ComVendasLayout: React.FC = () => {
  return (
    <div className="bg-background text-on-background h-screen flex font-sans overflow-hidden w-full">
      <div className="flex-1 flex flex-col min-w-0">
        <main className="flex-1 p-4 md:p-gutter lg:p-lg overflow-y-auto bg-background">
          <div className="flex justify-between items-end mb-xl">
            <div>
              <h2 className="font-display-lg text-display-lg text-primary mb-1">Comercial / Vendas</h2>
              <p className="font-body-lg text-body-lg text-on-surface-variant">
                Faturamento, canais de venda e pedidos registrados.
              </p>
            </div>
            <div className="flex gap-2">
              <button className="h-9 px-4 border border-outline-variant text-on-surface font-label-md rounded hover:bg-surface-container-low transition-colors flex items-center gap-2">
                <Icon name="BarChart3" size={18} /> Relatório de Vendas
              </button>
              <button className="h-9 px-4 bg-secondary text-on-secondary font-label-md rounded hover:bg-secondary/90 transition-colors flex items-center gap-2 shadow-sm">
                <Icon name="Store" size={18} /> Registrar Venda
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-gutter mb-xl">
            <div className="bg-surface border border-outline-variant/50 rounded-lg p-5 flex flex-col">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase">Faturamento do Mês</span>
              <div className="font-display-lg text-[28px] font-bold text-primary my-2 font-data-tabular">R$ 1,42M</div>
              <span className="text-secondary text-xs font-data-tabular">+12,5% vs mês anterior</span>
            </div>
            <div className="bg-surface border border-outline-variant/50 rounded-lg p-5 flex flex-col">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase">Pedidos no Período</span>
              <div className="font-display-lg text-[28px] font-bold text-primary my-2 font-data-tabular">38</div>
              <span className="text-on-surface-variant text-xs font-data-tabular">Média de 1,2/dia</span>
            </div>
            <div className="bg-surface border border-outline-variant/50 rounded-lg p-5 flex flex-col">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase">Ticket Médio</span>
              <div className="font-display-lg text-[28px] font-bold text-primary my-2 font-data-tabular">R$ 37.400,00</div>
              <span className="text-on-surface-variant text-xs font-data-tabular">Por pedido</span>
            </div>
            <div className="bg-surface border border-outline-variant/50 rounded-lg p-5 flex flex-col">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase">Canal Principal</span>
              <div className="font-display-lg text-[28px] font-bold text-primary my-2 font-data-tabular">Direto</div>
              <span className="text-secondary text-xs font-data-tabular">52% do faturamento</span>
            </div>
          </div>

          <div className="bg-surface border border-outline-variant/50 rounded-lg overflow-hidden flex flex-col">
            <div className="p-5 border-b border-outline-variant/30 flex justify-between items-center bg-white">
              <h3 className="font-headline-sm text-headline-sm text-primary">Vendas Registradas</h3>
              <button className="text-secondary font-label-md text-xs hover:underline">Ver Todos</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant/30 bg-surface-container-low/50 font-label-md text-[12px] text-on-surface-variant">
                    <th className="py-3 px-5">Cliente</th>
                    <th className="py-3 px-5">Produto/Serviço</th>
                    <th className="py-3 px-5">Canal</th>
                    <th className="py-3 px-5 text-right">Valor</th>
                    <th className="py-3 px-5">Data</th>
                    <th className="py-3 px-5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="font-data-tabular text-[14px]">
                  {mockVendas.map((venda) => (
                    <tr key={venda.id} className="border-b border-outline-variant/10 hover:bg-surface-container-low/30 transition-colors">
                      <td className="py-3 px-5 font-medium text-primary">{venda.cliente}</td>
                      <td className="py-3 px-5 text-on-surface-variant">{venda.produto}</td>
                      <td className="py-3 px-5 text-on-surface-variant">{venda.canal}</td>
                      <td className="py-3 px-5 text-right font-medium text-primary">{venda.valor}</td>
                      <td className="py-3 px-5 text-on-surface-variant">{venda.data}</td>
                      <td className="py-3 px-5 text-center">
                        {venda.status === 'Concluída' && <span className="px-2 py-0.5 rounded-full bg-secondary-container/30 text-on-secondary-container text-xs font-semibold">Concluída</span>}
                        {venda.status === 'Em andamento' && <span className="px-2 py-0.5 rounded-full bg-tertiary-container/20 text-on-tertiary-container text-xs font-semibold">Em andamento</span>}
                        {venda.status === 'Cancelada' && <span className="px-2 py-0.5 rounded-full bg-error-container/40 text-on-error-container text-xs font-semibold">Cancelada</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};



