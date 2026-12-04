"use client";

import React from 'react';
import { Icon } from '@chronokairo/ui';

const mockOrcamentos = [
  { id: '1', cliente: 'TechCorp Inc', descricao: 'Licença ERP Enterprise + implementação', valor: 'R$ 248.000,00', validade: '20/08/2026', status: 'Aberto' },
  { id: '2', cliente: 'Global Logistics', descricao: 'Módulo fiscal e notas fiscais eletrônicas', valor: 'R$ 96.500,00', validade: '18/08/2026', status: 'Aceito' },
  { id: '3', cliente: 'Nova Energia Ltda', descricao: 'Plataforma de faturamento integrada', valor: 'R$ 132.000,00', validade: '05/07/2026', status: 'Expirado' },
  { id: '4', cliente: 'Vetor Saúde', descricao: 'Gestão de contratos e aditivos', valor: 'R$ 54.800,00', validade: '10/08/2026', status: 'Recusado' },
  { id: '5', cliente: 'AgroMax Campo', descricao: 'ERP completo para agronegócio', valor: 'R$ 312.400,00', validade: '25/08/2026', status: 'Aberto' },
];

export const ComOrcamentosLayout: React.FC = () => {
  return (
    <div className="bg-background text-on-background h-screen flex font-sans overflow-hidden w-full">
      <div className="flex-1 flex flex-col min-w-0">
        <main className="flex-1 p-4 md:p-gutter lg:p-lg overflow-y-auto bg-background">
          <div className="flex justify-between items-end mb-xl">
            <div>
              <h2 className="font-display-lg text-display-lg text-primary mb-1">Comercial / Orçamentos</h2>
              <p className="font-body-lg text-body-lg text-on-surface-variant">
                Orçamentos emitidos e prazo de validade para negociação.
              </p>
            </div>
            <div className="flex gap-2">
              <button className="h-9 px-4 border border-outline-variant text-on-surface font-label-md rounded hover:bg-surface-container-low transition-colors flex items-center gap-2">
                <Icon name="FileText" size={18} /> Modelos de Orçamento
              </button>
              <button className="h-9 px-4 bg-secondary text-on-secondary font-label-md rounded hover:bg-secondary/90 transition-colors flex items-center gap-2 shadow-sm">
                <Icon name="FileText" size={18} /> Novo Orçamento
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-gutter mb-xl">
            <div className="bg-surface border border-outline-variant/50 rounded-lg p-5 flex flex-col">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase">Orçamentos Abertos</span>
              <div className="font-display-lg text-[28px] font-bold text-primary my-2 font-data-tabular">15</div>
              <span className="text-secondary text-xs font-data-tabular">R$ 640k em aberto</span>
            </div>
            <div className="bg-surface border border-outline-variant/50 rounded-lg p-5 flex flex-col">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase">Valor Médio</span>
              <div className="font-display-lg text-[28px] font-bold text-primary my-2 font-data-tabular">R$ 42.600,00</div>
              <span className="text-on-surface-variant text-xs font-data-tabular">Por orçamento</span>
            </div>
            <div className="bg-surface border border-outline-variant/50 rounded-lg p-5 flex flex-col">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase">Taxa de Conversão</span>
              <div className="font-display-lg text-[28px] font-bold text-primary my-2 font-data-tabular">31,2%</div>
              <span className="text-secondary text-xs font-data-tabular">Orçamentos aceitos</span>
            </div>
            <div className="bg-surface border border-outline-variant/50 rounded-lg p-5 flex flex-col">
              <span className="font-label-md text-label-md text-on-surface-variant uppercase">Validade Média</span>
              <div className="font-display-lg text-[28px] font-bold text-primary my-2 font-data-tabular">15 dias</div>
              <span className="text-on-surface-variant text-xs font-data-tabular">Prazo padrão</span>
            </div>
          </div>

          <div className="bg-surface border border-outline-variant/50 rounded-lg overflow-hidden flex flex-col">
            <div className="p-5 border-b border-outline-variant/30 flex justify-between items-center bg-white">
              <h3 className="font-headline-sm text-headline-sm text-primary">Orçamentos Recentes</h3>
              <button className="text-secondary font-label-md text-xs hover:underline">Ver Todos</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-outline-variant/30 bg-surface-container-low/50 font-label-md text-[12px] text-on-surface-variant">
                    <th className="py-3 px-5">Cliente</th>
                    <th className="py-3 px-5">Descrição</th>
                    <th className="py-3 px-5 text-right">Valor</th>
                    <th className="py-3 px-5">Validade</th>
                    <th className="py-3 px-5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="font-data-tabular text-[14px]">
                  {mockOrcamentos.map((orc) => (
                    <tr key={orc.id} className="border-b border-outline-variant/10 hover:bg-surface-container-low/30 transition-colors">
                      <td className="py-3 px-5 font-medium text-primary">{orc.cliente}</td>
                      <td className="py-3 px-5 text-on-surface-variant">{orc.descricao}</td>
                      <td className="py-3 px-5 text-right font-medium text-primary">{orc.valor}</td>
                      <td className="py-3 px-5 text-on-surface-variant">{orc.validade}</td>
                      <td className="py-3 px-5 text-center">
                        {orc.status === 'Aberto' && <span className="px-2 py-0.5 rounded-full bg-tertiary-container/20 text-on-tertiary-container text-xs font-semibold">Aberto</span>}
                        {orc.status === 'Aceito' && <span className="px-2 py-0.5 rounded-full bg-secondary-container/30 text-on-secondary-container text-xs font-semibold">Aceito</span>}
                        {orc.status === 'Expirado' && <span className="px-2 py-0.5 rounded-full bg-surface-variant text-on-surface-variant text-xs font-semibold">Expirado</span>}
                        {orc.status === 'Recusado' && <span className="px-2 py-0.5 rounded-full bg-error-container/40 text-on-error-container text-xs font-semibold">Recusado</span>}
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



