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
  segment: string | null;
  tier: string | null;
  status: string;
}

interface ActivityRow {
  id: string;
  lead_id: string | null;
  summary: string | null;
  details: string | null;
  created_at: string;
}

export default function LeadEnrichmentPage() {
  const { currentOrganizationId } = useOrganization();
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [fila, setFila] = useState<ActivityRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!currentOrganizationId) return;
    setLoading(true);
    const [{ data: l }, { data: a }] = await Promise.all([
      supabase
        .from("leads")
        .select("id,name,company,email,phone,tax_id,segment,tier,status")
        .eq("record_type", "company")
        .eq("organization_id", currentOrganizationId)
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("crm_activities")
        .select("id,lead_id,summary,details,created_at")
        .eq("organization_id", currentOrganizationId)
        .eq("type", "enriquecimento")
        .order("created_at", { ascending: false })
        .limit(20),
    ]);
    setLeads((l as LeadRow[]) ?? []);
    setFila((a as ActivityRow[]) ?? []);
    setLoading(false);
  }, [currentOrganizationId]);

  useEffect(() => {
    void load();
  }, [load]);

  const faltando = (lead: LeadRow) => {
    const f: string[] = [];
    if (!lead.email) f.push("e-mail");
    if (!lead.phone) f.push("telefone");
    if (!lead.tax_id) f.push("CNPJ");
    if (!lead.segment) f.push("segmento");
    return f;
  };

  const solicitar = async (lead: LeadRow) => {
    const campos = faltando(lead);
    if (campos.length === 0) return;
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from("crm_activities").insert({
      organization_id: currentOrganizationId,
      lead_id: lead.id,
      user_id: user?.id ?? crypto.randomUUID(),
      type: "enriquecimento",
      summary: "Pendente — enriquecer dados comerciais",
      details: `Campos faltantes: ${campos.join(", ")}. Enriquecer com fontes públicas (BrasilAPI/CNPJ, site, redes) e atualizar o lead.`,
    });
    setMsg(error ? "Erro ao enfileirar: " + error.message : `Enriquecimento enfileirado p/ ${lead.company ?? lead.name} — o agente processa a cada ~30 min.`);
    if (!error) void load();
  };

  const incompletos = leads.filter((l) => faltando(l).length > 0);

  return (
    <div className="flex flex-col gap-5 min-w-0">
      <div>
        <div className="flex items-center gap-2 text-xs tabular-nums text-[var(--on-surface-variant)] mb-1">
          <span>Comercial IA</span>
          <span>/</span>
          <span className="font-bold text-[var(--primary)]">Lead Enrichment</span>
        </div>
        <h1 className="text-xl font-bold tracking-tight text-[var(--on-surface)]">
          Enriquecimento de Dados Comerciais
        </h1>
        <p className="text-xs text-[var(--on-surface-variant)]">
          Leads com dados faltantes. Solicite o enriquecimento — o agente da ChronoKairo completa com fontes
          públicas (CNPJ, site, contato público) e atualiza o CRM.
        </p>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)] text-xs tabular-nums text-foreground">
          {msg}
        </div>
      )}

      {loading && <p className="text-xs tabular-nums text-[var(--on-surface-variant)]">carregando...</p>}

      {!loading && incompletos.length === 0 && (
        <div className="p-8 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)] text-center">
          <p className="text-xs tabular-nums text-[var(--on-surface-variant)]">
            Todos os {leads.length} leads estão completos — nada a enriquecer.
          </p>
        </div>
      )}

      {incompletos.length > 0 && (
        <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] overflow-hidden">
          <div className="p-3 border-b border-[var(--outline)] text-xs tabular-nums text-[var(--on-surface-variant)]">
            {incompletos.length} leads com dados incompletos
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--outline)] bg-[var(--surface-container-low)] text-[var(--on-surface-variant)] tabular-nums text-[11px]">
                <tr>
                  <th className="px-4 py-3">Empresa</th>
                  <th className="px-4 py-3">Tier</th>
                  <th className="px-4 py-3">Campos faltantes</th>
                  <th className="px-4 py-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--outline)]">
                {incompletos.map((lead) => (
                  <tr key={lead.id} className="hover:bg-[var(--surface-container)] transition-colors">
                    <td className="px-4 py-3 font-semibold text-[var(--on-surface)]">
                      {lead.company ?? lead.name}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{lead.tier ?? "-"}</td>
                    <td className="px-4 py-3">
                      <span className="tabular-nums text-foreground">{faltando(lead).join(", ")}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void solicitar(lead)}
                        className="px-3 py-1.5 rounded-lg bg-[var(--primary)] text-[var(--on-primary)] text-[11px] font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        Enriquecer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {fila.length > 0 && (
        <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] overflow-hidden">
          <div className="p-3 border-b border-[var(--outline)] text-xs tabular-nums text-[var(--on-surface-variant)]">
            Fila de enriquecimento (mais recentes)
          </div>
          <tbody className="divide-y divide-[var(--outline)]">
            {fila.map((a) => (
              <div key={a.id} className="p-3 border-b border-[var(--outline)] flex items-center justify-between gap-3">
                <div className="text-xs">
                  <span className="tabular-nums text-[var(--on-surface-variant)]">
                    {new Date(a.created_at).toLocaleString("pt-BR")}
                  </span>
                  <p className="text-[var(--on-surface)] mt-0.5">{a.details}</p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums whitespace-nowrap border ${
                    (a.summary ?? "").startsWith("Pendente")
                      ? "bg-foreground/15 text-foreground border-foreground/30"
                      : "bg-foreground/15 text-foreground border-foreground/30"
                  }`}
                >
                  {a.summary}
                </span>
              </div>
            ))}
          </tbody>
        </div>
      )}
    </div>
  );
}
