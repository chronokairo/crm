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

interface LeadRow { company: string | null; segment: string | null; tier: string | null; created_at: string }

export default function ProspectResearchPage() {
  const { currentOrganizationId } = useOrganization();
  const [segmento, setSegmento] = useState("educacao-privada");
  const [cidade, setCidade] = useState("Manaus");
  const [quantidade, setQuantidade] = useState(10);
  const [fila, setFila] = useState<ActivityRow[]>([]);
  const [recentes, setRecentes] = useState<LeadRow[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!currentOrganizationId) return;
    setLoading(true);
    const [{ data: a }, { data: l }] = await Promise.all([
      supabase
        .from("crm_activities")
        .select("id,summary,details,created_at")
        .eq("organization_id", currentOrganizationId)
        .eq("type", "pesquisa")
        .order("created_at", { ascending: false })
        .limit(10),
      supabase
        .from("leads")
        .select("company,segment,tier,created_at")
        .eq("record_type", "company")
        .eq("organization_id", currentOrganizationId)
        .eq("source", "Outbound")
        .order("created_at", { ascending: false })
        .limit(8),
    ]);
    setFila((a as ActivityRow[]) ?? []);
    setRecentes((l as LeadRow[]) ?? []);
    setLoading(false);
  }, [currentOrganizationId]);

  useEffect(() => {
    void load();
  }, [load]);

  const solicitar = async () => {
    const pedido = { segmento, cidade, quantidade: Math.max(3, Math.min(20, quantidade)) };
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from("crm_activities").insert({
      organization_id: currentOrganizationId,
      user_id: user?.id ?? crypto.randomUUID(),
      type: "pesquisa",
      summary: "Pendente — pesquisar empresas",
      details: JSON.stringify(pedido),
    });
    setMsg(
      error
        ? "Erro: " + error.message
        : `Pedido enfileirado: ${pedido.quantidade} empresas de ${pedido.segmento} em ${pedido.cidade}. O agente processa a cada ~30 min e cria os leads automaticamente.`
    );
    if (!error) void load();
  };

  return (
    <div className="flex flex-col gap-5 min-w-0">
      <div>
        <div className="flex items-center gap-2 text-xs tabular-nums text-[var(--on-surface-variant)] mb-1">
          <span>Comercial IA</span>
          <span>/</span>
          <span className="font-bold text-[var(--primary)]">Prospect Research</span>
        </div>
        <h1 className="text-xl font-bold tracking-tight text-[var(--on-surface)]">
          Pesquisa de Clientes Potenciais
        </h1>
        <p className="text-xs text-[var(--on-surface-variant)]">
          Peça uma corrida de prospecção sob demanda — o agente pesquisa empresas com fontes públicas e
          cadastra os leads no CRM automaticamente.
        </p>
      </div>

      <div className="p-5 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="text-xs">
            <span className="block tabular-nums text-[10px] text-[var(--on-surface-variant)] uppercase font-semibold mb-1">Segmento</span>
            <select
              value={segmento}
              onChange={(e) => setSegmento(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--outline)] text-xs text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
            >
              <option value="educacao-privada">Educação privada</option>
              <option value="saude-ocupacional">Saúde ocupacional</option>
            </select>
          </label>
          <label className="text-xs">
            <span className="block tabular-nums text-[10px] text-[var(--on-surface-variant)] uppercase font-semibold mb-1">Cidade</span>
            <input
              type="text"
              value={cidade}
              onChange={(e) => setCidade(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--outline)] text-xs text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
            />
          </label>
          <label className="text-xs">
            <span className="block tabular-nums text-[10px] text-[var(--on-surface-variant)] uppercase font-semibold mb-1">
              Quantidade (3–20)
            </span>
            <input
              type="number"
              min={3}
              max={20}
              value={quantidade}
              onChange={(e) => setQuantidade(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--outline)] text-xs text-[var(--on-surface)] outline-none focus:border-[var(--primary)]"
            />
          </label>
        </div>
        <button
          type="button"
          onClick={() => void solicitar()}
          className="mt-4 px-4 py-2 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] font-semibold text-xs flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer"
        >
          <Icon name="Compass" className="text-sm" />
          Solicitar pesquisa
        </button>
        {msg && <p className="mt-3 text-xs tabular-nums text-foreground">{msg}</p>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] overflow-hidden">
          <div className="p-3 border-b border-[var(--outline)] text-xs tabular-nums text-[var(--on-surface-variant)]">
            Fila de pesquisas
          </div>
          {loading ? (
            <p className="p-4 text-xs tabular-nums text-[var(--on-surface-variant)]">carregando...</p>
          ) : fila.length === 0 ? (
            <p className="p-4 text-xs tabular-nums text-[var(--on-surface-variant)]">Nenhuma pesquisa solicitada ainda.</p>
          ) : (
            fila.map((a) => (
              <div key={a.id} className="p-3 border-b border-[var(--outline)] flex items-center justify-between gap-3 flex-wrap">
                <div className="text-xs min-w-0">
                  <span className="tabular-nums text-[var(--on-surface-variant)]">
                    {new Date(a.created_at).toLocaleString("pt-BR")}
                  </span>
                  <p className="text-[var(--on-surface)] mt-0.5">{a.details}</p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums text-right break-words lg:whitespace-nowrap border ${
                    (a.summary ?? "").startsWith("Pendente")
                      ? "bg-foreground/15 text-foreground border-foreground/30"
                      : "bg-foreground/15 text-foreground border-foreground/30"
                  }`}
                >
                  {a.summary}
                </span>
              </div>
            ))
          )}
        </div>

        <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] overflow-hidden">
          <div className="p-3 border-b border-[var(--outline)] text-xs tabular-nums text-[var(--on-surface-variant)]">
            Últimos leads pesquisados
          </div>
          {loading ? (
            <p className="p-4 text-xs tabular-nums text-[var(--on-surface-variant)]">carregando...</p>
          ) : recentes.length === 0 ? (
            <p className="p-4 text-xs tabular-nums text-[var(--on-surface-variant)]">Sem leads ainda.</p>
          ) : (
            recentes.map((l, i) => (
              <div key={i} className="p-3 border-b border-[var(--outline)] flex items-center justify-between gap-3">
                <span className="text-xs text-[var(--on-surface)]">{l.company}</span>
                <span className="text-[10px] tabular-nums text-[var(--on-surface-variant)]">
                  {l.segment} · tier {l.tier ?? "-"}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
