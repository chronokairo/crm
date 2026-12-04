"use client";

import React, { useState } from "react";
import { Icon } from '@chronokairo/ui';

interface NegotiationDeal {
  id: string;
  client: string;
  dealName: string;
  initialValue: number;
  negotiatedValue: number;
  discountPct: string;
  approvalStatus: "Aprovado" | "Em Análise" | "Alçada da Diretoria";
  closeDate: string;
  closer: string;
  probability: string;
}

const INITIAL_NEGOTIATIONS: NegotiationDeal[] = [
  {
    id: "neg-1",
    client: "CHRONOKAIROA Centro Universitário",
    dealName: "ERP Enterprise + Suporte Dedicado 24x7",
    initialValue: 160000,
    negotiatedValue: 145000,
    discountPct: "9.3%",
    approvalStatus: "Aprovado",
    closeDate: "10/09/2026",
    closer: "Carlos Mendes",
    probability: "85%",
  },
  {
    id: "neg-2",
    client: "Amazon Indústria Eletrônica",
    dealName: "Módulo Fiscal Suframa + Integração ERP Legado",
    initialValue: 135000,
    negotiatedValue: 120000,
    discountPct: "11.1%",
    approvalStatus: "Em Análise",
    closeDate: "15/09/2026",
    closer: "Lucas Rocha",
    probability: "75%",
  },
  {
    id: "neg-3",
    client: "Rede Hospitalar Santa Cecília",
    dealName: "Platform Suite Completa (9 SaaS)",
    initialValue: 320000,
    negotiatedValue: 270000,
    discountPct: "15.6%",
    approvalStatus: "Alçada da Diretoria",
    closeDate: "25/09/2026",
    closer: "Beatriz Lima",
    probability: "60%",
  },
];

export default function NegociacaoPage() {
  const [deals] = useState<NegotiationDeal[]>(INITIAL_NEGOTIATIONS);

  return (
    <div className="flex flex-col gap-5 min-w-0">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs tabular-nums text-[var(--on-surface-variant)] mb-1">
            <span>Vendas</span>
            <span>/</span>
            <span className="font-bold text-[var(--primary)]">Mesa de Negociação</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--on-surface)]">
            Negociação de Contratos & Alçadas de Desconto
          </h1>
          <p className="text-xs text-[var(--on-surface-variant)]">
            Acompanhamento de concessões, alçadas executivas e fechamentos em fase de minuta final.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="px-3.5 py-2 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] font-semibold text-xs flex items-center gap-1.5 shadow-sm hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Icon name="FileText" className="text-sm" />
            Solicitar Alçada Especial
          </button>
        </div>
      </div>

      {/* METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
          <span className="text-[11px] tabular-nums text-[var(--on-surface-variant)] block">
            Volume em Negociação Ativa
          </span>
          <span className="text-2xl font-bold text-[var(--on-surface)] mt-1 block tabular-nums">
            R$ 535.000,00
          </span>
          <span className="text-[10px] text-foreground tabular-nums mt-1 block">
            3 propostas em revisão jurídica
          </span>
        </div>

        <div className="p-4 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
          <span className="text-[11px] tabular-nums text-[var(--on-surface-variant)] block">
            Desconto Médio Concedido
          </span>
          <span className="text-2xl font-bold text-[var(--on-surface)] mt-1 block tabular-nums">
            12.0%
          </span>
          <span className="text-[10px] text-foreground tabular-nums mt-1 block">
            Dentro da margem de segurança (&lt; 15%)
          </span>
        </div>

        <div className="p-4 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
          <span className="text-[11px] tabular-nums text-[var(--on-surface-variant)] block">
            Probabilidade Ponderada
          </span>
          <span className="text-2xl font-bold text-[var(--on-surface)] mt-1 block tabular-nums">
            R$ 394.000,00
          </span>
          <span className="text-[10px] text-[var(--primary)] tabular-nums mt-1 block">
            Forecast real ponderado por prob.
          </span>
        </div>
      </div>

      {/* TABLE */}
      <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] overflow-hidden">
        <div className="p-3 border-b border-[var(--outline)] flex items-center justify-between">
          <h2 className="text-xs font-bold tabular-nums uppercase tracking-wider text-[var(--on-surface)]">
            Propostas em Mesa de Negociação
          </h2>
          <span className="text-xs tabular-nums text-[var(--on-surface-variant)]">
            {deals.length} negociações
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--outline)] bg-[var(--surface-container-low)] text-[var(--on-surface-variant)] tabular-nums text-[11px]">
              <tr>
                <th className="px-4 py-3">Cliente / Oportunidade</th>
                <th className="px-4 py-3 tabular-nums">Valor Inicial</th>
                <th className="px-4 py-3 tabular-nums">Valor Negociado</th>
                <th className="px-4 py-3 tabular-nums">Desconto</th>
                <th className="px-4 py-3 tabular-nums">Probabilidade</th>
                <th className="px-4 py-3">Status de Alçada</th>
                <th className="px-4 py-3 tabular-nums">Previsão Fechamento</th>
                <th className="px-4 py-3">Closer</th>
                <th className="px-4 py-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--outline)]">
              {deals.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-[var(--surface-container)] transition-colors"
                >
                  <td className="px-4 py-3">
                    <span className="font-semibold text-[var(--on-surface)] block">
                      {item.client}
                    </span>
                    <span className="text-[11px] text-[var(--on-surface-variant)]">
                      {item.dealName}
                    </span>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-[var(--on-surface-variant)] line-through">
                    R$ {item.initialValue.toLocaleString("pt-BR")},00
                  </td>
                  <td className="px-4 py-3 tabular-nums font-bold text-[var(--on-surface)]">
                    R$ {item.negotiatedValue.toLocaleString("pt-BR")},00
                  </td>
                  <td className="px-4 py-3 tabular-nums font-bold text-foreground">
                    {item.discountPct}
                  </td>
                  <td className="px-4 py-3 tabular-nums font-bold text-foreground">
                    {item.probability}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                        item.approvalStatus === "Aprovado"
                          ? "bg-foreground/15 text-foreground border border-foreground/30"
                          : item.approvalStatus === "Em Análise"
                          ? "bg-foreground/15 text-foreground border border-foreground/30"
                          : "bg-[#2563EB]/15 text-[#2563EB] border border-[#2563EB]/30"
                      }`}
                    >
                      {item.approvalStatus}
                    </span>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-[var(--on-surface-variant)]">
                    {item.closeDate}
                  </td>
                  <td className="px-4 py-3 text-[var(--on-surface)]">
                    {item.closer}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      className="px-2.5 py-1 rounded-lg bg-[var(--primary)] text-[var(--on-primary)] font-semibold text-[11px] hover:opacity-90 transition-opacity cursor-pointer"
                    >
                      Avançar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

