"use client";

import React, { useCallback, useEffect, useState } from "react";
import { supabase } from "@/shared/supabase";
import { useOrganization } from "@/ui/providers/OrganizationProvider";

interface LeadRow {
  id: string;
  name: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  tax_id: string | null;
  tier: string | null;
  status: string;
  segment: string | null;
  estimated_value: number | null;
}

function scoreLead(l: LeadRow): number {
  let s = 0;
  s += l.tier === "A" ? 70 : l.tier === "B" ? 45 : l.tier === "C" ? 25 : 15;
  if (l.tax_id) s += 15;
  if (l.email && l.phone) s += 10; else if (l.email || l.phone) s += 6;
  const v = Number(l.estimated_value ?? 0);
  if (v >= 10000) s += 10; else if (v >= 5000) s += 5;
  if (l.status && l.status !== "Novo") s += 10;
  return Math.min(100, s);
}

const band = (s: number) => (s >= 80 ? { label: "HOT", cls: "text-foreground bg-foreground/15 border-foreground/30" } : s >= 50 ? { label: "WARM", cls: "text-foreground bg-foreground/15 border-foreground/30" } : { label: "COLD", cls: "text-[#2563EB] bg-[#2563EB]/15 border-[#2563EB]/30" });

export default function LeadScoringPage() {
  const { currentOrganizationId } = useOrganization();
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!currentOrganizationId) return;
    setLoading(true);
    const { data } = await supabase
      .from("leads")
      .select("id,name,company,email,phone,tax_id,tier,status,segment,estimated_value")
      .eq("record_type", "company")
      .eq("organization_id", currentOrganizationId)
      .neq("status", "Desqualificado")
      .limit(500);
    setLeads((data as LeadRow[]) ?? []);
    setLoading(false);
  }, [currentOrganizationId]);

  useEffect(() => {
    void load();
  }, [load]);

  const scored = leads
    .map((l) => ({ lead: l, score: scoreLead(l) }))
    .sort((a, b) => b.score - a.score);
  const hot = scored.filter((s) => s.score >= 80);
  const warm = scored.filter((s) => s.score >= 50 && s.score < 80);
  const cold = scored.filter((s) => s.score < 50);

  return (
    <div className="flex flex-col gap-5 min-w-0">
      <div>
        <div className="flex items-center gap-2 text-xs tabular-nums text-[var(--on-surface-variant)] mb-1">
          <span>Comercial IA</span>
          <span>/</span>
          <span className="font-bold text-[var(--primary)]">Lead Scoring</span>
        </div>
        <h1 className="text-xl font-bold tracking-tight text-[var(--on-surface)]">Pontuação de Oportunidades</h1>
        <p className="text-xs text-[var(--on-surface-variant)]">
          Score calculado sobre os dados reais do CRM: tier do ICP (peso maior), CNPJ verificável, canal de
          contato viável, tamanho estimado do contrato e sinal de engajamento. Hot ≥ 80 · Warm 50–79 · Cold &lt; 50.
        </p>
      </div>

      {loading && <p className="text-xs tabular-nums text-[var(--on-surface-variant)]">carregando...</p>}

      {!loading && (
        <>
          <div className="grid grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
              <span className="text-[11px] tabular-nums text-[var(--on-surface-variant)] block">HOT (≥80)</span>
              <span className="text-3xl font-bold text-foreground tabular-nums mt-1 block">{hot.length}</span>
              <span className="text-[10px] tabular-nums text-[var(--on-surface-variant)]">prioridade máxima</span>
            </div>
            <div className="p-4 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
              <span className="text-[11px] tabular-nums text-[var(--on-surface-variant)] block">WARM (50–79)</span>
              <span className="text-3xl font-bold text-foreground tabular-nums mt-1 block">{warm.length}</span>
              <span className="text-[10px] tabular-nums text-[var(--on-surface-variant)]">nutrir e qualificar</span>
            </div>
            <div className="p-4 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
              <span className="text-[11px] tabular-nums text-[var(--on-surface-variant)] block">COLD (&lt;50)</span>
              <span className="text-3xl font-bold text-[#2563EB] tabular-nums mt-1 block">{cold.length}</span>
              <span className="text-[10px] tabular-nums text-[var(--on-surface-variant)]">enriquecer dados</span>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] overflow-hidden">
            <div className="p-3 border-b border-[var(--outline)] text-xs tabular-nums text-[var(--on-surface-variant)]">
              Ranking — {scored.length} leads pontuados
            </div>
            {scored.length === 0 ? (
              <p className="p-6 text-center text-xs tabular-nums text-[var(--on-surface-variant)]">
                Sem leads para pontuar ainda.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[var(--outline)] bg-[var(--surface-container-low)] text-[var(--on-surface-variant)] tabular-nums text-[11px]">
                    <tr>
                      <th className="px-4 py-3">Empresa</th>
                      <th className="px-4 py-3">Segmento</th>
                      <th className="px-4 py-3">Tier</th>
                      <th className="px-4 py-3 w-48">Score</th>
                      <th className="px-4 py-3 text-right">Banda</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--outline)]">
                    {scored.map(({ lead, score }) => (
                      <tr key={lead.id} className="hover:bg-[var(--surface-container)] transition-colors">
                        <td className="px-4 py-2.5 font-semibold text-[var(--on-surface)]">{lead.company ?? lead.name}</td>
                        <td className="px-4 py-2.5 tabular-nums text-[var(--on-surface-variant)]">{lead.segment ?? "-"}</td>
                        <td className="px-4 py-2.5 tabular-nums">{lead.tier ?? "-"}</td>
                        <td className="px-4 py-2.5">
                          <div className="h-1.5 rounded-full bg-[var(--surface-container-high)] overflow-hidden">
                            <div
                              className={`h-full rounded-full ${score >= 80 ? "bg-foreground" : score >= 50 ? "bg-foreground" : "bg-[#2563EB]"}`}
                              style={{ width: `${score}%` }}
                            />
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums border ${band(score).cls}`}>
                            {score} · {band(score).label}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <p className="text-[10px] tabular-nums text-[var(--on-surface-variant)]">
            Score = tier (A 70 / B 45 / C 25) + CNPJ 15 + contato (10 ambos / 6 um) + valor (10 se ≥10k / 5 se ≥5k) +
            engajamento 10 (status ≠ Novo). Máx 100.
          </p>
        </>
      )}
    </div>
  );
}
