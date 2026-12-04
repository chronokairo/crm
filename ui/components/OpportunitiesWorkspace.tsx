"use client";
import React, { useEffect, useMemo, useState } from "react";
import { useCrm } from "@/domains/crm/ui/hooks/useCrm";
import { pipelineSummary } from "@/domains/crm/domain/opportunity-pipeline";
import type { OpportunityEntity } from "@/domains/crm/ui/hooks/useCrm";
import { qualification,leadScore,temperature } from '@/domains/crm/domain/sales-workspace';
import { useSalesWorkspace } from '../hooks/useSalesWorkspace';
import { Icon } from '@chronokairo/ui';
import { Icon as UiSvgIcon, type IconName as UiSvgIconName } from '@chronokairo/ui';

const STAGE_COLORS = [
  "border-foreground/50",
  "border-foreground/50",
  "border-foreground/50",
  "border-foreground/50",
  "border-foreground/50",
];
function daysSince(dateIso: string): number {
  const diff = Date.now() - new Date(dateIso).getTime();
  return Math.max(0, Math.floor(diff / 86_400_000));
}
function brl(value: number): string {
  return Number(value || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
function companyOf(opp: OpportunityEntity): string {
  return opp.customers?.name || opp.lead_name || "—";
}
export function OpportunitiesWorkspace({ view = "board" }: { view?: "board" | "list" }) {
  const {
    opportunities,
    pipelines,
    stages,
    customers,
    leads,
    employees,
    loading,
    saving,
    error,
    createOpportunity,
    moveOpportunity,
    closeOpportunity,
    deleteOpportunity,
    refresh,
    organizationId,
  } = useCrm();
  const [pipelineId, setPipelineId] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [ownerFilter,setOwnerFilter]=useState('');
  const [temperatureFilter,setTemperatureFilter]=useState('');
  const sales=useSalesWorkspace();
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropStageId, setDropStageId] = useState<string | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  useEffect(() => { setShowNew(false); setPipelineId(""); setMenuId(null); setDragId(null); setFormError(null); }, [organizationId]);
  const activePipeline = pipelines.find((p) => p.id === pipelineId) || pipelines.find((p) => p.is_default) || pipelines[0] || null;
  const columns = useMemo(() => {
    if (!activePipeline) return [];
    const mine = stages.filter((s) => s.pipeline_id === activePipeline.id);
    return mine;
  }, [activePipeline, stages]);
  const { deals: pipelineDeals, open: openDeals, won, lost, openValue, weightedValue, unassigned } = pipelineSummary(opportunities, activePipeline?.id, columns);
  const visibleDeals = pipelineDeals.filter(o => (statusFilter === "all" || o.status === statusFilter) && (!ownerFilter||o.commercial_owner_id===ownerFilter)&&(!temperatureFilter||temperature(leadScore(qualification(leads.find(l=>l.id===o.lead_id)?.notes)))===temperatureFilter)&&`${o.title} ${companyOf(o)} ${o.internal_code}`.toLocaleLowerCase("pt-BR").includes(query.toLocaleLowerCase("pt-BR")));
  const handleDrop = async (stageId: string) => {
    setDropStageId(null);
    if (!dragId || saving) return;
    const card = openDeals.find((o) => o.id === dragId);
    setDragId(null);
    if (!card || card.stage_id === stageId) return;
    try {
      await moveOpportunity(dragId, stageId);
    } catch {
      // erro já exposto via `error` do hook
    }
  };
  const handleClose = async (id: string, status: "Won" | "Lost") => {
    setMenuId(null);
    try {
      await closeOpportunity(id, status);
    } catch {
      // erro já exposto via `error` do hook
    }
  };
  const handleDelete = async (id: string) => {
    setMenuId(null);
    if (!window.confirm("Excluir esta oportunidade?")) return;
    try {
      await deleteOpportunity(id);
    } catch {
      // erro já exposto via `error` do hook
    }
  };
  return (
    <div className="flex flex-col gap-5 min-w-0 h-full" onClick={() => setMenuId(null)}>
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs tabular-nums text-[var(--on-surface-variant)] mb-1">
            <span>Comercial</span>
            <span>/</span>
            <span className="font-bold text-[var(--primary)]">{view === "board" ? "Pipeline de vendas" : "Oportunidades"}</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--on-surface)]">
            {view === "board" ? "Pipeline de vendas" : "Oportunidades"}
          </h1>
          <p className="text-xs text-[var(--on-surface-variant)]">
            {activePipeline ? activePipeline.name : "Acompanhamento visual de negócios em andamento por etapa do ciclo de vendas."}
            {won + lost > 0 && (
              <span className="ml-2">
                <span className="text-foreground font-bold">{won} ganha(s)</span>
                {" • "}
                <span className="text-foreground font-bold">{lost} perdida(s)</span>
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-3 py-1.5 rounded-lg bg-[var(--surface-container)] border border-[var(--outline)] text-xs tabular-nums text-[var(--on-surface)]">
            Valor em aberto: <strong className="text-foreground">{brl(openValue)}</strong>
            <span className="text-[var(--on-surface-variant)]"> • Valor ponderado: {brl(Math.round(weightedValue))}</span>
          </span>
          <button
            type="button"
            disabled={loading || saving || !activePipeline || columns.length === 0}
            onClick={(e) => { e.stopPropagation(); setFormError(null); setShowNew(true); }}
            className="px-3.5 py-2 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] font-semibold text-xs flex items-center gap-1.5 shadow-sm hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Icon name="Plus" className="text-sm" />
            Nova oportunidade
          </button>
        </div>
      </div>
      {error && (
        <div className="px-3 py-2 rounded-xl bg-foreground/10 border border-foreground/30 text-xs text-foreground font-semibold">
          {error}
        </div>
      )}
      <div className="flex flex-wrap gap-3 text-sm">
        <label>Funil <select aria-label="Funil de vendas" value={activePipeline?.id || ""} onChange={e => { setPipelineId(e.target.value); setShowNew(false); }} className="bg-[var(--surface)] border rounded p-2">{pipelines.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <button type="button" disabled={loading || saving} onClick={() => void refresh()}>Atualizar</button>
        <input aria-label="Buscar no pipeline" placeholder="Buscar oportunidade…" value={query} onChange={e=>setQuery(e.target.value)} className="bg-[var(--surface)] border rounded p-2"/>
        <select aria-label="Responsável comercial" value={ownerFilter} onChange={e=>setOwnerFilter(e.target.value)} className="bg-[var(--surface)] border rounded p-2"><option value="">Todos os responsáveis</option>{employees.map(e=><option key={e.id} value={e.id}>{e.full_name}</option>)}</select>
        <select aria-label="Temperatura do lead" value={temperatureFilter} onChange={e=>setTemperatureFilter(e.target.value)} className="bg-[var(--surface)] border rounded p-2"><option value="">Todas as qualificações</option>{['Quente','Morno','Frio','Sem qualificação'].map(t=><option key={t}>{t}</option>)}</select>
      </div>
      {unassigned.length > 0 && <p role="alert">{unassigned.length} oportunidade(s) em aberto com etapa indisponível. Consulte a lista de oportunidades e revise o cadastro das etapas.</p>}
      {view === "list" && <section className="overflow-auto">
        <div className="flex gap-3 mb-3"><input aria-label="Buscar oportunidades" placeholder="Buscar título, cliente ou código" value={query} onChange={e => setQuery(e.target.value)} className="border rounded p-2 bg-[var(--surface)]" /><select aria-label="Status da oportunidade" value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="border rounded p-2 bg-[var(--surface)]"><option value="all">Todos os status</option><option value="Open">Em aberto</option><option value="Won">Ganhas</option><option value="Lost">Perdidas</option></select></div>
        {loading ? <p>Carregando oportunidades…</p> : !activePipeline ? <p>Nenhum funil cadastrado para esta organização.</p> : <table className="w-full text-sm text-left"><thead><tr>{["Oportunidade", "Cliente ou lead", "Etapa", "Valor", "Status", "Ações"].map(label => <th key={label} className="p-2">{label}</th>)}</tr></thead><tbody>{visibleDeals.map(o => <tr key={o.id} className="border-t"><td className="p-2">{o.title}<small className="block">{o.internal_code}</small></td><td className="p-2">{companyOf(o)}</td><td className="p-2">{o.status === "Open" ? <select aria-label={`Etapa de ${o.title}`} value={o.stage_id} disabled={saving} onChange={e => void moveOpportunity(o.id, e.target.value).catch(() => {})} className="bg-[var(--surface)] border rounded">{!columns.some(s => s.id === o.stage_id) && <option value={o.stage_id}>Etapa indisponível</option>}{columns.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select> : columns.find(s => s.id === o.stage_id)?.name || "Etapa indisponível"}</td><td className="p-2">{brl(o.value)}</td><td className="p-2">{{Open: "Em aberto", Won: "Ganha", Lost: "Perdida"}[o.status]}</td><td className="p-2">{o.status === "Open" && <><button disabled={saving} onClick={() => void handleClose(o.id, "Won")}>Ganhar</button>{" · "}<button disabled={saving} onClick={() => void handleClose(o.id, "Lost")}>Perder</button>{" · "}</>}<button disabled={saving} onClick={() => void handleDelete(o.id)}>Excluir</button></td></tr>)}</tbody></table>}
        {!loading && activePipeline && visibleDeals.length === 0 && <p>Nenhuma oportunidade encontrada.</p>}
      </section>}
      {/* KANBAN BOARD */}
      {view === "board" && <div className="flex-1 min-h-[500px] overflow-x-auto pb-4 snap-x">
        {loading ? (
          <div className="py-20 text-center text-xs tabular-nums text-[var(--on-surface-variant)]">Carregando pipeline…</div>
        ) : columns.length === 0 ? (
          <div className="py-20 text-center text-xs tabular-nums text-[var(--on-surface-variant)]">
            Nenhum pipeline cadastrado para esta organização.
          </div>
        ) : (
          <div className="flex gap-4 w-max lg:w-full lg:min-w-[1100px] h-full">
            {columns.map((stage, index) => {
              const stageCards = visibleDeals.filter((c) => c.status==='Open'&&c.stage_id === stage.id);
              const stageTotal = stageCards.reduce((acc, c) => acc + Number(c.value || 0), 0);
              const color = STAGE_COLORS[index % STAGE_COLORS.length];
              return (
                <div
                  key={stage.id}
                  onDragOver={(e) => { e.preventDefault(); setDropStageId(stage.id); }}
                  onDragLeave={() => setDropStageId((current) => (current === stage.id ? null : current))}
                  onDrop={() => void handleDrop(stage.id)}
                  className={`flex-1 flex flex-col rounded-xl bg-[var(--surface-container-low)] border min-w-[220px] snap-start transition-colors ${
                    dropStageId === stage.id ? "border-[var(--primary)]" : "border-[var(--outline)]"
                  }`}
                >
                  <div className={`p-3 border-b border-[var(--outline)] border-t-2 ${color}`}>
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-[var(--on-surface)]">{stage.name}</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] tabular-nums font-bold bg-[var(--surface-container-high)] text-[var(--on-surface-variant)]">
                        {stageCards.length}
                      </span>
                    </div>
                    <div className="text-[11px] tabular-nums text-[var(--on-surface-variant)] mt-1">
                      {brl(stageTotal)}
                      <span className="ml-1 opacity-70">{stage.default_win_probability}%</span>
                    </div>
                  </div>
                  <div className="p-2 space-y-2 flex-1 overflow-y-auto min-h-[120px]">
                    {stageCards.map((card) => (
                      <div
                        key={card.id}
                        draggable={!saving}
                        onDragStart={(e) => { e.dataTransfer.effectAllowed = "move"; setDragId(card.id); }}
                        onDragEnd={() => { setDragId(null); setDropStageId(null); }}
                        className={`p-3 rounded-lg bg-[var(--surface)] border border-[var(--outline)] hover:border-[var(--primary)] transition-all cursor-grab active:cursor-grabbing shadow-xs relative ${
                          dragId === card.id ? "opacity-50" : ""
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <span className="inline-block px-1.5 py-0.5 rounded text-[9px] font-bold tabular-nums bg-[var(--surface-container-high)] text-[var(--on-surface-variant)] mb-1.5">
                            {card.win_probability}% • {card.internal_code}
                            <span className="block">{temperature(leadScore(qualification(leads.find(l=>l.id===card.lead_id)?.notes)))} · {card.commercial_owner?.full_name||'Sem responsável'}</span>
                            <span className="block">{sales.data.proposals.filter(p=>p.opportunity_id===card.id).length} propostas · {sales.data.views.filter(v=>sales.data.proposals.some(p=>p.id===v.proposal_id&&p.opportunity_id===card.id)).length} visualizações</span>
                          </span>
                          <button
                            type="button"
                            aria-label="Ações da oportunidade"
                            onClick={(e) => { e.stopPropagation(); setMenuId((current) => (current === card.id ? null : card.id)); }}
                            className="p-0.5 -m-0.5 rounded text-[var(--on-surface-variant)] hover:text-[var(--primary)] hover:bg-[var(--surface-container)]"
                          >
                            <Icon name="EllipsisVertical" size={16} />
                          </button>
                        </div>
                        {menuId === card.id && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute right-2 top-8 z-20 w-40 rounded-xl bg-[var(--surface)] border border-[var(--outline)] shadow-lg p-1 text-xs"
                          >
                            <MenuItem label="Marcar como ganha" icon="Trophy" onClick={() => void handleClose(card.id, "Won")} />
                            <MenuItem label="Marcar como perdida" icon="ThumbsDown" onClick={() => void handleClose(card.id, "Lost")} />
                            <MenuItem label="Excluir" icon="Trash2" danger onClick={() => void handleDelete(card.id)} />
                          </div>
                        )}
                        <h4 className="text-xs font-semibold text-[var(--on-surface)] line-clamp-2">{card.title}</h4>
                        <p className="text-[11px] text-[var(--on-surface-variant)] mt-1 truncate">{companyOf(card)}</p>
                        <div className="mt-2.5 pt-2 border-t border-[var(--outline)]/50 flex items-center justify-between text-[11px]">
                          <span className="font-bold tabular-nums text-[var(--primary)]">{brl(Number(card.value || 0))}</span>
                          <span className="text-[10px] tabular-nums text-[var(--on-surface-variant)] flex items-center gap-1">
                            <Icon name="CalendarDays" size={12} />
                            {daysSince(card.updated_at)}d
                          </span>
                        </div>
                      </div>
                    ))}
                    {stageCards.length === 0 && (
                      <div className="py-8 text-center text-xs tabular-nums text-[var(--on-surface-variant)] opacity-60">
                        {dropStageId === stage.id ? "Solte para mover" : "Nenhuma oportunidade nesta etapa"}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      }
      {showNew && (
        <NewDealModal
          stages={columns.map((s) => ({ id: s.id, name: s.name }))}
          customers={customers.map((c) => ({ id: c.id, name: c.name }))}
          employees={employees.map((e) => ({ id: e.id, name: e.full_name }))}
          saving={saving}
          formError={formError}
          onClose={() => setShowNew(false)}
          onSubmit={async (input) => {
            setFormError(null);
            try {
              await createOpportunity({ ...input, pipelineId: activePipeline?.id });
              setShowNew(false);
            } catch (err) {
              setFormError(err instanceof Error ? err.message : "Falha ao criar oportunidade");
            }
          }}
        />
      )}
    </div>
  );
}
const MenuItem = ({ label, icon, danger = false, onClick }: { label: string; icon: UiSvgIconName; danger?: boolean; onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left transition-colors ${
      danger
        ? "text-foreground hover:bg-foreground/10"
        : "text-[var(--on-surface)] hover:bg-[var(--surface-container)]"
    }`}
  >
    <UiSvgIcon name={icon} size="1em" className="text-[15px]" />
    {label}
  </button>
);
interface NewDealInput {
  title: string;
  customerId: string;
  value: number;
  leadSource: string;
  commercialOwnerId: string;
  technicalOwnerId: string;
  legalOwnerId: string;
  stageId?: string;
}
const LEAD_SOURCES = ["Website", "Indicação", "Outbound", "Evento", "Parceiro"];
const NewDealModal = ({ stages, customers, employees, saving, formError, onClose, onSubmit }: {
  stages: { id: string; name: string }[];
  customers: { id: string; name: string }[];
  employees: { id: string; name: string }[];
  saving: boolean;
  formError: string | null;
  onClose: () => void;
  onSubmit: (input: NewDealInput) => Promise<void>;
}) => {
  const [title, setTitle] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [value, setValue] = useState("");
  const [leadSource, setLeadSource] = useState("Outbound");
  const [commercialOwnerId, setCommercialOwnerId] = useState("");
  const [technicalOwnerId, setTechnicalOwnerId] = useState("");
  const [legalOwnerId, setLegalOwnerId] = useState("");
  const [stageId, setStageId] = useState(stages[0]?.id || "");
  const inputClass =
    "w-full h-9 px-2.5 rounded-lg border border-[var(--outline)] bg-[var(--surface)] text-xs text-[var(--on-surface)] focus:outline-none focus:border-[var(--primary)]";
  const labelClass = "flex flex-col gap-1 text-[11px] tabular-nums font-bold uppercase text-[var(--on-surface-variant)]";
  const ownerSelect = (label: string, val: string, set: (v: string) => void) => (
    <label className={labelClass}>
      {label} *
      <select value={val} onChange={(e) => set(e.target.value)} required className={inputClass}>
        <option value="">Selecionar…</option>
        {employees.map((e) => (
          <option key={e.id} value={e.id}>{e.name}</option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/50" />
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (!Number.isFinite(Number(value)) || Number(value) < 0) return;
          if (!title.trim() || !customerId || !commercialOwnerId || !technicalOwnerId || !legalOwnerId) return;
          void onSubmit({
            title: title.trim(),
            customerId,
            value: Number(value) || 0,
            leadSource,
            commercialOwnerId,
            technicalOwnerId,
            legalOwnerId,
            stageId: stageId || undefined,
          });
        }}
        className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--surface)] border border-[var(--outline)] p-5 flex flex-col gap-3 shadow-xl"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm text-[var(--on-surface)]">Nova oportunidade</h3>
          <button type="button" onClick={onClose} aria-label="Fechar" className="p-1 rounded-lg text-[var(--on-surface-variant)] hover:text-[var(--primary)] hover:bg-[var(--surface-container)]">
            <Icon name="X" size={18} />
          </button>
        </div>
        {formError && (
          <p className="text-[11px] text-foreground font-semibold">{formError}</p>
        )}
        <label className={labelClass}>
          Título *
          <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Ex.: Implantação ERP — Matriz" className={inputClass} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className={labelClass}>
            Cliente *
            <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} required className={inputClass}>
              <option value="">Selecionar…</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Origem *
            <select value={leadSource} onChange={(e) => setLeadSource(e.target.value)} className={inputClass}>
              {LEAD_SOURCES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className={labelClass}>
            Valor (R$)
            <input value={value} onChange={(e) => setValue(e.target.value)} type="number" min="0" step="0.01" placeholder="0" className={inputClass} />
          </label>
          <label className={labelClass}>
            Etapa inicial
            <select value={stageId} onChange={(e) => setStageId(e.target.value)} className={inputClass}>
              {stages.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </label>
        </div>
        {ownerSelect("Responsável comercial", commercialOwnerId, setCommercialOwnerId)}
        {ownerSelect("Resp. técnico *", technicalOwnerId, setTechnicalOwnerId)}
        {ownerSelect("Resp. jurídico *", legalOwnerId, setLegalOwnerId)}
        <div className="flex gap-2 mt-1">
          <button type="button" onClick={onClose} className="flex-1 h-9 rounded-xl border border-[var(--outline)] text-xs font-semibold text-[var(--on-surface)] hover:bg-[var(--surface-container)] transition-colors">
            Cancelar
          </button>
          <button type="submit" disabled={saving} className="flex-1 h-9 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] text-xs font-bold hover:opacity-90 transition-opacity disabled:opacity-50">
            {saving ? "Criando…" : "Criar oportunidade"}
          </button>
        </div>
      </form>
    </div>
  );
};
