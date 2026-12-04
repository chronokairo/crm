"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/shared/supabase";
import { useOrganization } from "@/ui/providers/OrganizationProvider";

interface AbordagemRow {
  id: string;
  summary: string | null;
  details: string | null;
  created_at: string;
  leads: { company: string | null; name: string } | null;
}

export default function AbordagensPage() {
  const { currentOrganizationId } = useOrganization();
  const [rows, setRows] = useState<AbordagemRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentOrganizationId) return;
    setLoading(true);
    supabase
      .from("crm_activities")
      .select("id,summary,details,created_at,leads(company,name)")
      .eq("organization_id", currentOrganizationId)
      .eq("type", "abordagem")
      .order("created_at", { ascending: false })
      .limit(50)
      .then(({ data }) => {
        setRows((data as AbordagemRow[]) ?? []);
        setLoading(false);
      });
  }, [currentOrganizationId]);

  return (
    <div className="flex flex-col gap-5 min-w-0">
      <div>
        <div className="flex items-center gap-2 text-xs tabular-nums text-[var(--on-surface-variant)] mb-1">
          <span>Comercial IA</span>
          <span>/</span>
          <span className="font-bold text-[var(--primary)]">Email Personalization</span>
        </div>
        <h1 className="text-xl font-bold tracking-tight text-[var(--on-surface)]">
          Abordagens Personalizadas
        </h1>
        <p className="text-xs text-[var(--on-surface-variant)]">
          Rascunhos gerados pelo Agent 02 (SDR) todos os dias às 07:15 (Manaus) — prontos para sua aprovação.
          Aprovadas, viram primeiro contato.
        </p>
      </div>

      {loading && (
        <p className="text-xs tabular-nums text-[var(--on-surface-variant)]">carregando...</p>
      )}

      {!loading && rows.length === 0 && (
        <div className="p-8 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)] text-center">
          <p className="text-xs tabular-nums text-[var(--on-surface-variant)]">
            Nenhuma abordagem rascunhada ainda. O SDR gera as primeiras quando houver leads do Prospector
            (corrida diária às 06:15, Manaus).
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4">
        {rows.map((row) => (
          <div key={row.id} className="p-5 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <h3 className="text-sm font-bold text-[var(--on-surface)]">
                  {row.leads?.company ?? row.leads?.name ?? "Lead"}
                </h3>
                <p className="text-[10px] tabular-nums text-[var(--on-surface-variant)] mt-0.5">
                  {row.summary} · {new Date(row.created_at).toLocaleString("pt-BR")}
                </p>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums bg-foreground/15 text-foreground border border-foreground/30 whitespace-nowrap">
                aguarda aprovação
              </span>
            </div>
            <p className="text-xs text-[var(--on-surface)] whitespace-pre-wrap leading-relaxed">
              {row.details}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
