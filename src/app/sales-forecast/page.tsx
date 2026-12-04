"use client";

import React, { useCallback, useEffect, useState } from "react";
import { supabase } from "@/shared/supabase";
import { useOrganization } from "@/ui/providers/OrganizationProvider";
import { Icon } from '@chronokairo/ui';

interface OppRow {
  id: string;
  title: string | null;
  value: number | null;
  status: string | null;
  expected_close_date: string | null;
  crm_stages: { name: string; default_win_probability: number } | null;
}

interface LeadRow { status: string; tier: string | null; estimated_value: number | null }

const META_MENSAL = 10000;

export default function SalesForecastPage() {
  const { currentOrganizationId } = useOrganization();
  const [opps, setOpps] = useState<OppRow[]>([]);
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!currentOrganizationId) return;
    setLoading(true);
    const [{ data: o }, { data: l }] = await Promise.all([
      supabase
        .from("opportunities")
        .select("id,title,value,status,expected_close_date,crm_stages(name,default_win_probability)")
        .eq("organization_id", currentOrganizationId)
        .limit(200),
      supabase
        .from("leads")
        .select("status,tier,estimated_value")
        .eq("record_type", "company")
        .eq("organization_id", currentOrganizationId)
        .limit(1000),
    ]);
    setOpps((o as OppRow[]) ?? []);
    setLeads((l as LeadRow[]) ?? []);
    setLoading(false);
  }, [currentOrganizationId]);

  useEffect(() => {
    void load();
  }, [load]);

  const abertas = opps.filter((o) => o.status === "aberta" || !o.status || o.status === "Ativa");
  const valorTotal = abertas.reduce((a, o) => a + Number(o.value ?? 0), 0);
  const valorPonderado = abertas.reduce(
    (a, o) => a + Number(o.value ?? 0) * (Number(o.crm_stages?.default_win_probability ?? 30) / 100),
    0
  );

  const leadsVivos = leads.filter((l) => l.status !== "Desqualificado");
  const pipelineLeads = leadsVivos.reduce((a, l) => a + Number(l.estimated_value ?? 0), 0);
  const convertidos = leads.filter((l) => l.status === "Convertido");
  const taxaConv = leads.length ? convertidos.length / leads.length : 0;
  const projecaoLeads = pipelineLeads * (taxaConv > 0 ? taxaConv : 0.1);

  const fmt = (v: number) => "R$ " + Math.round(v).toLocaleString("pt-BR");
  const porEstagio = abertas.reduce<Record<string, { valor: number; n: number; prob: number }>>((acc, o) => {
    const key = o.crm_stages?.name ?? "Sem estágio";
    acc[key] ??= { valor: 0, n: 0, prob: Number(o.crm_stages?.default_win_probability ?? 30) };
    acc[key].valor += Number(o.value ?? 0);
    acc[key].n += 1;
    return acc;
  }, {});

  return (
    <div className="flex flex-col gap-5 min-w-0">
      <div>
        <div className="flex items-center gap-2 text-xs tabular-nums text-[var(--on-surface-variant)] mb-1">
          <span>Comercial IA</span>
          <span>/</span>
          <span className="font-bold text-[var(--primary)]">Sales Forecasting</span>
        </div>
        <h1 className="text-xl font-bold tracking-tight text-[var(--on-surface)]">Previsão de Vendas</h1>
        <p className="text-xs text-[var(--on-surface-variant)]">
          Ponderação real por probabilidade de ganho dos estágios + projeção baseada na conversão histórica dos leads.
          Meta de referência: R$ {META_MENSAL.toLocaleString("pt-BR")}/mês.
        </p>
      </div>

      {loading && <p className="text-xs tabular-nums text-[var(--on-surface-variant)]">carregando...</p>}

      {!loading && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-4 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
              <span className="text-[11px] tabular-nums text-[var(--on-surface-variant)] block">Pipeline (oportunidades)</span>
              <span className="text-2xl font-bold text-[var(--on-surface)] mt-1 block tabular-nums">{fmt(valorTotal)}</span>
              <span className="text-[10px] text-[var(--on-surface-variant)] tabular-nums mt-1 block">
                {abertas.length} abertas
              </span>
            </div>
            <div className="p-4 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
              <span className="text-[11px] tabular-nums text-[var(--on-surface-variant)] block">Forecast ponderado</span>
              <span className="text-2xl font-bold text-foreground mt-1 block tabular-nums">{fmt(valorPonderado)}</span>
              <span className="text-[10px] text-[var(--on-surface-variant)] tabular-nums mt-1 block">
                valor × prob. dos estágios
              </span>
            </div>
            <div className="p-4 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
              <span className="text-[11px] tabular-nums text-[var(--on-surface-variant)] block">Pipeline de leads</span>
              <span className="text-2xl font-bold text-[var(--on-surface)] mt-1 block tabular-nums">{fmt(pipelineLeads)}</span>
              <span className="text-[10px] text-[var(--on-surface-variant)] tabular-nums mt-1 block">
                {leadsVivos.length} leads vivos
              </span>
            </div>
            <div className="p-4 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
              <span className="text-[11px] tabular-nums text-[var(--on-surface-variant)] block">Projeção por conversão</span>
              <span className="text-2xl font-bold text-[var(--primary)] mt-1 block tabular-nums">{fmt(projecaoLeads)}</span>
              <span className="text-[10px] text-[var(--on-surface-variant)] tabular-nums mt-1 block">
                taxa histórica: {(taxaConv * 100).toFixed(0)}%
              </span>
            </div>
          </div>

          <div className="p-5 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
            <h3 className="text-sm font-bold text-[var(--on-surface)] mb-4 flex items-center gap-2">
              <Icon name="Kanban" className="text-[var(--primary)] text-base" />
              Oportunidades por estágio
            </h3>
            {Object.keys(porEstagio).length === 0 ? (
              <p className="text-xs tabular-nums text-[var(--on-surface-variant)]">
                Sem oportunidades ainda — a projeção de leads (R$ {fmt(projecaoLeads)}) é a referência atual.
              </p>
            ) : (
              <div className="space-y-3">
                {Object.entries(porEstagio).map(([est, v]) => (
                  <div key={est} className="flex items-center gap-3">
                    <span className="text-[10px] tabular-nums text-[var(--on-surface-variant)] w-32 text-right">
                      {est} ({v.prob}%)
                    </span>
                    <div className="flex-1 h-6 rounded bg-[var(--surface)] border border-[var(--outline)] overflow-hidden">
                      <div
                        className="h-full bg-[var(--primary)]/60 flex items-center px-2"
                        style={{ width: `${valorTotal > 0 ? Math.max((v.valor / valorTotal) * 100, 4) : 0}%` }}
                      >
                        <span className="text-[10px] tabular-nums font-bold text-white/90">{v.n}</span>
                      </div>
                    </div>
                    <span className="text-[10px] tabular-nums text-[var(--on-surface-variant)] w-28">
                      {fmt(v.valor)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)] text-xs tabular-nums text-[var(--on-surface-variant)]">
            Para bater a meta de R$ {META_MENSAL.toLocaleString("pt-BR")}: você precisa de ~
            {projecaoLeads > 0 ? "manter o ritmo atual" : "1 contrato de automação B2B por mês"} —
            o forecast ponderado responde por{" "}
            <span className="font-bold text-foreground">
              {((valorPonderado / META_MENSAL) * 100).toFixed(0)}%
            </span>{" "}
            da meta.
          </div>
        </>
      )}
    </div>
  );
}
