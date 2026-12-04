"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/shared/supabase";
import { useOrganization } from "@/ui/providers/OrganizationProvider";
import { Icon } from '@chronokairo/ui';

interface LeadRow { status: string; estimated_value: number | null }

const ETAPAS = ["Novo", "Em Contato", "Qualificado", "Convertido"] as const;

export default function ConversoesPage() {
  const { currentOrganizationId } = useOrganization();
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentOrganizationId) return;
    setLoading(true);
    supabase
      .from("leads")
      .select("status,estimated_value")
      .eq("record_type", "company")
      .eq("organization_id", currentOrganizationId)
      .limit(1000)
      .then(({ data }) => {
        setLeads((data as LeadRow[]) ?? []);
        setLoading(false);
      });
  }, [currentOrganizationId]);

  const contagem = (status: string) => leads.filter((l) => l.status === status);
  const valor = (status: string) =>
    contagem(status).reduce((acc, l) => acc + Number(l.estimated_value ?? 0), 0);
  const desqualificados = contagem("Desqualificado").length;
  const total = leads.length;

  const taxa = (de: number, para: number) =>
    de > 0 ? Math.round((para / de) * 100) : 0;

  return (
    <div className="flex flex-col gap-5 min-w-0">
      <div>
        <div className="flex items-center gap-2 text-xs tabular-nums text-[var(--on-surface-variant)] mb-1">
          <span>Comercial IA</span>
          <span>/</span>
          <span className="font-bold text-[var(--primary)]">Conversion Analytics</span>
        </div>
        <h1 className="text-xl font-bold tracking-tight text-[var(--on-surface)]">Analytics de Conversão</h1>
        <p className="text-xs text-[var(--on-surface-variant)]">
          Funil real medido sobre o ciclo de vida dos leads no CRM.
        </p>
      </div>

      {loading && <p className="text-xs tabular-nums text-[var(--on-surface-variant)]">carregando...</p>}

      {!loading && total === 0 && (
        <div className="p-8 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)] text-center">
          <p className="text-xs tabular-nums text-[var(--on-surface-variant)]">
            Sem leads ainda — o funil se povoa com a corrida do Prospector (06:15, Manaus).
          </p>
        </div>
      )}

      {!loading && total > 0 && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {ETAPAS.map((etapa, i) => {
              const n = contagem(etapa).length;
              const anterior = i > 0 ? contagem(ETAPAS[i - 1]).length : 0;
              return (
                <div key={etapa} className="p-4 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
                  <span className="text-[11px] tabular-nums text-[var(--on-surface-variant)] block">{etapa}</span>
                  <span className="text-2xl font-bold text-[var(--on-surface)] mt-1 block tabular-nums">{n}</span>
                  <span className="text-[10px] tabular-nums text-foreground mt-1 block">
                    {i === 0
                      ? `entrada · R$ ${valor(etapa).toLocaleString("pt-BR")}`
                      : `${taxa(anterior > 0 ? total : total, n)}% do total · R$ ${valor(etapa).toLocaleString("pt-BR")}`}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="p-5 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
            <h3 className="text-sm font-bold text-[var(--on-surface)] mb-4 flex items-center gap-2">
              <Icon name="Shuffle" className="text-[var(--primary)] text-base" />
              Funil
            </h3>
            <div className="space-y-3">
              {ETAPAS.map((etapa, i) => {
                const n = contagem(etapa).length;
                const largura = total > 0 ? Math.max((n / total) * 100, 4) : 0;
                const cor =
                  i === 3 ? "bg-foreground/70" : i === 2 ? "bg-[var(--primary)]/70" : "bg-[var(--primary)]/40";
                return (
                  <div key={etapa} className="flex items-center gap-3">
                    <span className="text-[10px] tabular-nums text-[var(--on-surface-variant)] w-24 text-right">
                      {etapa}
                    </span>
                    <div className="flex-1 h-6 rounded bg-[var(--surface)] border border-[var(--outline)] overflow-hidden">
                      <div className={`h-full ${cor} flex items-center px-2`}>
                        <span className="text-[10px] tabular-nums font-bold text-white/90">{n}</span>
                      </div>
                    </div>
                    <span className="text-[10px] tabular-nums text-[var(--on-surface-variant)] w-20">
                      {largura.toFixed(0)}%
                    </span>
                  </div>
                );
              })}
              <div className="flex items-center gap-3 pt-2 border-t border-[var(--outline)]">
                <span className="text-[10px] tabular-nums text-foreground w-24 text-right">Desqualificado</span>
                <span className="text-xs tabular-nums text-[var(--on-surface-variant)]">{desqualificados}</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)] text-xs tabular-nums text-[var(--on-surface-variant)]">
            Total: {total} leads · Conversão geral (Convertido/total):{" "}
            <span className="font-bold text-foreground">{taxa(total, contagem("Convertido").length)}%</span> ·
            Pipeline vivo: R$ {leads.reduce((a, l) => a + Number(l.estimated_value ?? 0), 0).toLocaleString("pt-BR")}
          </div>
        </>
      )}
    </div>
  );
}
