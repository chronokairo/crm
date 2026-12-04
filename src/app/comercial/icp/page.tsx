"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/shared/supabase";
import { useOrganization } from "@/ui/providers/OrganizationProvider";
import { parseSignals, validateIcp, type IcpValue } from "@/domain/icp";
import { getIcpLeads, type IcpLeadRow } from "@/infra/supabase/icp-leads.repository";
import { Icon } from '@chronokairo/ui';
import { Icon as UiSvgIcon, isIconName } from '@chronokairo/ui';


interface IcpRow extends IcpValue { id: string }

const EMPTY: IcpValue = { name: "", icon: "Target" as const, pain: "", offer: "", ticket: "", fit_signals: [] };
const inputStyle = "w-full rounded-lg border border-outline-variant bg-surface-container-low px-3 py-2 text-sm text-primary";

export default function IcpAnalysisPage() {
  const { currentOrganizationId } = useOrganization();
  const [leads, setLeads] = useState<IcpLeadRow[]>([]);
  const [icps, setIcps] = useState<IcpRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<{ id?: string; value: IcpValue; signalsText: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const loadVersion = useRef(0);

  const load = useCallback(async () => {
    const version = ++loadVersion.current;
    if (!currentOrganizationId) { setLeads([]); setIcps([]); setLoading(false); return; }
    setLoading(true);
    setError("");
    setLeads([]);
    setIcps([]);
    try {
      const [allLeads, icpsResult] = await Promise.all([
        getIcpLeads(currentOrganizationId),
        supabase.from("crm_icps").select("id,name,icon,pain,offer,ticket,fit_signals").eq("organization_id", currentOrganizationId).order("name"),
      ]);
      if (version !== loadVersion.current) return;
      if (icpsResult.error) throw icpsResult.error;
      setLeads(allLeads);
      setIcps((icpsResult.data as IcpRow[]) ?? []);
    } catch (cause) {
      if (version === loadVersion.current) setError(cause instanceof Error ? cause.message : "Não foi possível carregar a análise de ICP.");
    } finally { if (version === loadVersion.current) setLoading(false); }
  }, [currentOrganizationId]);

  useEffect(() => { void load(); return () => { ++loadVersion.current; }; }, [load]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing || !currentOrganizationId) return;
    setError(""); setSaving(true);
    try {
      const payload = validateIcp({ ...editing.value, fit_signals: parseSignals(editing.signalsText) });
      const { error: failure } = editing.id
        ? await supabase.from("crm_icps").update(payload).eq("id", editing.id).eq("organization_id", currentOrganizationId)
        : await supabase.from("crm_icps").insert({ ...payload, organization_id: currentOrganizationId });
      if (failure) throw failure;
      setEditing(null);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível salvar o ICP.");
    } finally { setSaving(false); }
  };

  const remove = async (icp: IcpRow) => {
    if (!currentOrganizationId || !confirm(`Excluir "${icp.name}"?`)) return;
    const { error: failure } = await supabase.from("crm_icps").delete().eq("id", icp.id).eq("organization_id", currentOrganizationId);
    if (failure) { setError(failure.message); return; }
    await load();
  };

  const porSegmento = leads.reduce<Record<string, number>>((acc, l) => {
    const key = l.segment?.trim() || "A classificar";
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});
  const porTier = leads.reduce<Record<string, number>>((acc, l) => {
    const key = l.tier ?? "-";
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});

  return (
    <div className="flex flex-col gap-5 min-w-0">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs tabular-nums text-[var(--on-surface-variant)] mb-1">
            <span>Comercial IA</span>
            <span>/</span>
            <span className="font-bold text-[var(--primary)]">ICP Analysis</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--on-surface)]">
            Perfil de Cliente Ideal (ICP)
          </h1>
          <p className="text-xs text-[var(--on-surface-variant)]">
            Definição dos segmentos-alvo e aderência medida pelos leads reais do CRM.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing({ value: { ...EMPTY }, signalsText: "" })}
          className="shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[var(--primary)] text-[var(--on-primary)] text-xs font-bold cursor-pointer"
        >
          <Icon name="Plus" className="text-base" />
          Novo ICP
        </button>
      </div>

      {error && <p role="alert" className="text-xs text-foreground">{error}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {icps.map((icp) => (
          <div key={icp.id} className="p-5 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
            <div className="flex items-center gap-2 mb-3">
                <UiSvgIcon name={isIconName(icp.icon) ? icp.icon : 'Target'} size="1em" className="text-[var(--primary)]" />
              <h2 className="text-sm font-bold text-[var(--on-surface)] flex-1 min-w-0 truncate">{icp.name}</h2>
              <button
                type="button"
                onClick={() => setEditing({ id: icp.id, value: icp, signalsText: icp.fit_signals.join(", ") })}
                className="p-1 rounded text-[var(--on-surface-variant)] hover:text-[var(--on-surface)] cursor-pointer"
                aria-label={`Editar ${icp.name}`}
              >
                <Icon name="Edit" className="text-base" />
              </button>
              <button
                type="button"
                onClick={() => remove(icp)}
                className="p-1 rounded text-[var(--on-surface-variant)] hover:text-foreground cursor-pointer"
                aria-label={`Excluir ${icp.name}`}
              >
                <Icon name="Trash2" className="text-base" />
              </button>
            </div>
            <dl className="text-xs space-y-2">
              <div>
                <dt className="tabular-nums text-[10px] text-[var(--on-surface-variant)] uppercase font-semibold tracking-wide">Dor típica</dt>
                <dd className="text-[var(--on-surface)]">{icp.pain || "—"}</dd>
              </div>
              <div>
                <dt className="tabular-nums text-[10px] text-[var(--on-surface-variant)] uppercase font-semibold tracking-wide">Oferta ChronoKairo</dt>
                <dd className="text-[var(--on-surface)]">{icp.offer || "—"}</dd>
              </div>
              <div>
                <dt className="tabular-nums text-[10px] text-[var(--on-surface-variant)] uppercase font-semibold tracking-wide">Ticket alvo</dt>
                <dd className="text-[var(--on-surface)] tabular-nums">{icp.ticket || "—"}</dd>
              </div>
              <div>
                <dt className="tabular-nums text-[10px] text-[var(--on-surface-variant)] uppercase font-semibold tracking-wide">Sinais de fit</dt>
                <dd className="flex flex-wrap gap-1.5 mt-1">
                  {icp.fit_signals.length === 0 ? (
                    <span className="text-[var(--on-surface-variant)]">—</span>
                  ) : icp.fit_signals.map((s) => (
                    <span key={s} className="px-2 py-0.5 rounded bg-[var(--surface-container-high)] text-[10px] tabular-nums text-[var(--on-surface-variant)]">
                      {s}
                    </span>
                  ))}
                </dd>
              </div>
            </dl>
          </div>
        ))}
        {!loading && icps.length === 0 && (
          <p className="text-xs tabular-nums text-[var(--on-surface-variant)] lg:col-span-2">
            Nenhum ICP cadastrado ainda — use &quot;Novo ICP&quot; para definir o primeiro perfil.
          </p>
        )}
      </div>

      {editing && (
        <dialog
          open
          aria-labelledby="icp-form-title"
          onCancel={(event) => { event.preventDefault(); if (!saving) setEditing(null); }}
          className="w-[calc(100%-2rem)] max-w-2xl max-h-[90dvh] overflow-y-auto rounded-2xl bg-[var(--surface)] text-[var(--on-surface)] border border-[var(--outline)] p-5 backdrop:bg-black/50"
        >
          <form onSubmit={submit}>
            <h2 id="icp-form-title" className="text-lg font-bold mb-4">{editing.id ? "Editar ICP" : "Novo ICP"}</h2>
            <fieldset disabled={saving} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1 text-xs font-semibold sm:col-span-2">Nome
                <input className={inputStyle} required autoFocus value={editing.value.name}
                  onChange={(e) => setEditing({ ...editing, value: { ...editing.value, name: e.target.value } })} />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">Ícone (material symbols)
                <input className={inputStyle} required value={editing.value.icon}
                  onChange={(e) => setEditing({ ...editing, value: { ...editing.value, icon: e.target.value } })} />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">Ticket alvo
                <input className={inputStyle} value={editing.value.ticket}
                  onChange={(e) => setEditing({ ...editing, value: { ...editing.value, ticket: e.target.value } })} />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold sm:col-span-2">Dor típica
                <textarea className={inputStyle} rows={2} value={editing.value.pain}
                  onChange={(e) => setEditing({ ...editing, value: { ...editing.value, pain: e.target.value } })} />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold sm:col-span-2">Oferta ChronoKairo
                <textarea className={inputStyle} rows={2} value={editing.value.offer}
                  onChange={(e) => setEditing({ ...editing, value: { ...editing.value, offer: e.target.value } })} />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold sm:col-span-2">Sinais de fit (separados por vírgula)
                <input className={inputStyle} value={editing.signalsText}
                  onChange={(e) => setEditing({ ...editing, signalsText: e.target.value })} />
              </label>
            </fieldset>
            {error && <p role="alert" className="text-sm text-foreground mt-3">{error}</p>}
            <div className="flex justify-end gap-3 mt-5">
              <button type="button" disabled={saving} onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-[var(--outline)] disabled:opacity-50 cursor-pointer">Cancelar</button>
              <button disabled={saving} className="px-4 py-2 rounded-lg bg-[var(--primary)] text-[var(--on-primary)] disabled:opacity-50 cursor-pointer">{saving ? "Salvando…" : "Salvar ICP"}</button>
            </div>
          </form>
        </dialog>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-5 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
          <h3 className="text-sm font-bold text-[var(--on-surface)] mb-3 flex items-center gap-2">
            <Icon name="PieChart" className="text-[var(--primary)] text-base" />
            Leads por segmento (dados vivos)
            <span className="ml-auto text-xs tabular-nums">{loading ? "…" : `${leads.length} leads`}</span>
          </h3>
          {loading ? (
            <p className="text-xs tabular-nums text-[var(--on-surface-variant)]">carregando...</p>
          ) : Object.keys(porSegmento).length === 0 ? (
            <p className="text-xs tabular-nums text-[var(--on-surface-variant)]">Sem leads ainda — o Prospector roda às 06:15 (Manaus).</p>
          ) : (
            <div className="space-y-2">
              {Object.entries(porSegmento).map(([seg, n]) => (
                <div key={seg} className="flex items-center justify-between text-xs">
                  <span className="tabular-nums text-[var(--on-surface-variant)]">{seg}</span>
                  <span className="tabular-nums font-bold text-[var(--primary)]">{n}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="p-5 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
          <h3 className="text-sm font-bold text-[var(--on-surface)] mb-3 flex items-center gap-2">
            <Icon name="Trophy" className="text-[var(--primary)] text-base" />
            Distribuição por tier
          </h3>
          {loading ? (
            <p className="text-xs tabular-nums text-[var(--on-surface-variant)]">carregando...</p>
          ) : Object.keys(porTier).length === 0 ? (
            <p className="text-xs tabular-nums text-[var(--on-surface-variant)]">Sem leads ainda.</p>
          ) : (
            <div className="space-y-2">
              {Object.entries(porTier).map(([tier, n]) => (
                <div key={tier} className="flex items-center justify-between text-xs">
                  <span className="tabular-nums text-[var(--on-surface-variant)]">Tier {tier}</span>
                  <span className="tabular-nums font-bold text-foreground">{n}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
