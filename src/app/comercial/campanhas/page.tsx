"use client";

import React, { useCallback, useEffect, useState } from "react";
import { supabase } from "@/shared/supabase";
import { useOrganization } from "@/ui/providers/OrganizationProvider";
import { Icon } from '@chronokairo/ui';

interface ActivityRow {
  id: string;
  summary: string | null;
  details: string | null;
  created_at: string;
}

const OBJETIVOS = [
  { id: "primeira-abordagem", label: "Primeira abordagem (cold outreach)" },
  { id: "reengajar", label: "Reengajar leads parados" },
  { id: "diagnostico", label: "Convite para diagnóstico gratuito" },
  { id: "proposta", label: "Aquecimento pós-proposta" },
];

export default function CampaignGenerationPage() {
  const { currentOrganizationId } = useOrganization();
  const [segmento, setSegmento] = useState("saude-ocupacional");
  const [objetivo, setObjetivo] = useState("primeira-abordagem");
  const [msg, setMsg] = useState<string | null>(null);
  const [fila, setFila] = useState<ActivityRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!currentOrganizationId) return;
    setLoading(true);
    const { data } = await supabase
      .from("crm_activities")
      .select("id,summary,details,created_at")
      .eq("organization_id", currentOrganizationId)
      .eq("type", "campanha")
      .order("created_at", { ascending: false })
      .limit(15);
    setFila((data as ActivityRow[]) ?? []);
    setLoading(false);
  }, [currentOrganizationId]);

  useEffect(() => {
    void load();
  }, [load]);

  const solicitar = async () => {
    const pedido = { segmento, objetivo, oferta: "automações e integrações B2B R$ 5.000–15.000 (n8n, CRM, agentes de IA)" };
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from("crm_activities").insert({
      organization_id: currentOrganizationId,
      user_id: user?.id ?? crypto.randomUUID(),
      type: "campanha",
      summary: "Pendente — gerar campanha",
      details: JSON.stringify(pedido),
    });
    setMsg(
      error
        ? "Erro: " + error.message
        : "Geração enfileirada — o agente cria as mensagens personalizadas por segmento e salva aqui (~30 min)."
    );
    if (!error) void load();
  };

  return (
    <div className="flex flex-col gap-5 min-w-0">
      <div>
        <div className="flex items-center gap-2 text-xs tabular-nums text-[var(--on-surface-variant)] mb-1">
          <span>Comercial IA</span>
          <span>/</span>
          <span className="font-bold text-[var(--primary)]">Campaign Generation</span>
        </div>
        <h1 className="text-xl font-bold tracking-tight text-[var(--on-surface)]">Geração de Campanhas</h1>
        <p className="text-xs text-[var(--on-surface-variant)]">
          Peça campanhas personalizadas — o agente gera as mensagens por segmento/objetivo com a oferta da
          ChronoKairo e salva o material pronto aqui no CRM.
        </p>
      </div>

      <div className="p-5 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="text-xs">
            <span className="block tabular-nums text-[10px] text-[var(--on-surface-variant)] uppercase font-semibold mb-1">Segmento</span>
            <select
              value={segmento}
              onChange={(e) => setSegmento(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--outline)] text-xs text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
            >
              <option value="saude-ocupacional">Saúde ocupacional</option>
              <option value="educacao-privada">Educação privada</option>
            </select>
          </label>
          <label className="text-xs">
            <span className="block tabular-nums text-[10px] text-[var(--on-surface-variant)] uppercase font-semibold mb-1">Objetivo</span>
            <select
              value={objetivo}
              onChange={(e) => setObjetivo(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--outline)] text-xs text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
            >
              {OBJETIVOS.map((o) => (
                <option key={o.id} value={o.id}>{o.label}</option>
              ))}
            </select>
          </label>
        </div>
        <button
          type="button"
          onClick={() => void solicitar()}
          className="mt-4 px-4 py-2 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] font-semibold text-xs flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer"
        >
          <Icon name="Megaphone" className="text-sm" />
          Gerar campanha
        </button>
        {msg && <p className="mt-3 text-xs tabular-nums text-foreground">{msg}</p>}
      </div>

      <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] overflow-hidden">
        <div className="p-3 border-b border-[var(--outline)] text-xs tabular-nums text-[var(--on-surface-variant)]">
          Campanhas e fila de geração
        </div>
        {loading ? (
          <p className="p-4 text-xs tabular-nums text-[var(--on-surface-variant)]">carregando...</p>
        ) : fila.length === 0 ? (
          <p className="p-6 text-center text-xs tabular-nums text-[var(--on-surface-variant)]">
            Nenhuma campanha ainda — solicite a primeira acima.
          </p>
        ) : (
          fila.map((a) => (
            <div key={a.id} className="p-4 border-b border-[var(--outline)]">
              <div className="flex items-center justify-between gap-3 mb-2">
                <span className="tabular-nums text-[10px] text-[var(--on-surface-variant)]">
                  {new Date(a.created_at).toLocaleString("pt-BR")}
                </span>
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
              <pre className="text-[11px] font-mono text-[var(--on-surface)] whitespace-pre-wrap break-words bg-[var(--surface-container-low)] rounded-lg p-3 border border-[var(--outline)]">
                {a.details}
              </pre>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
