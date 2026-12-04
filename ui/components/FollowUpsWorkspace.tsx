"use client";
import React, { useEffect, useMemo, useState } from "react";
import { ReviewedOutreachDrafts } from './ReviewedOutreachDrafts';
import { useCrm } from "@/domains/crm/ui/hooks/useCrm";
import { followUpStatus, useFollowUps, type FollowUpStatus } from "@/domains/crm/ui/hooks/useFollowUps";
import { FOLLOW_UP_TYPES, FOLLOW_UP_TYPE_LABELS, type FollowUpEntity, type FollowUpType } from "@/domains/crm/infra/supabase/follow-ups.repository";
import { Icon as UiSvgIcon, type IconName as UiSvgIconName } from '@chronokairo/ui';


const TYPE_ICONS: Record<FollowUpType, UiSvgIconName> = { Call: "Phone" as const, Meeting: "Video" as const, Email: "Mail" as const, Task: "CheckSquare" as const };
const STATUS_STYLES: Record<FollowUpStatus, string> = {
  Atrasado: "bg-foreground/15 text-foreground border border-foreground/30",
  Hoje: "bg-foreground/15 text-foreground border border-foreground/30",
  Agendado: "bg-foreground/15 text-foreground border border-foreground/30",
  Concluído: "bg-[var(--surface-container-high)] text-[var(--on-surface-variant)] border border-[var(--outline)]",
};
const FILTERS: Array<"all" | FollowUpStatus> = ["all", "Hoje", "Atrasado", "Agendado", "Concluído"];
const inputClass = "w-full px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--outline)] text-xs text-[var(--on-surface)]";

function brl(value: number) {
  return Number(value || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** Converte ISO para o formato aceito por <input type="datetime-local"> no fuso local. */
function toLocalInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatDue(iso: string) {
  const date = new Date(iso);
  const today = new Date();
  const tomorrow = new Date(); tomorrow.setDate(today.getDate() + 1);
  const yesterday = new Date(); yesterday.setDate(today.getDate() - 1);
  const time = date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  if (date.toDateString() === today.toDateString()) return `Hoje às ${time}`;
  if (date.toDateString() === tomorrow.toDateString()) return `Amanhã às ${time}`;
  if (date.toDateString() === yesterday.toDateString()) return `Ontem às ${time}`;
  return `${date.toLocaleDateString("pt-BR")} às ${time}`;
}

function contactOf(item: FollowUpEntity) {
  if (item.lead) return { name: item.lead.name, company: item.lead.company };
  if (item.opportunity) return { name: item.opportunity.title, company: undefined };
  return { name: "Sem vínculo", company: undefined };
}

export function FollowUpsWorkspace() {
  const { items, loading, saving, error, refresh, createFollowUp, setCompleted, reschedule, removeFollowUp, organizationId } = useFollowUps();
  const { leads, opportunities, loading: crmLoading } = useCrm();
  const [filter, setFilter] = useState<"all" | FollowUpStatus>("all");
  const [query, setQuery] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [rescheduleValue, setRescheduleValue] = useState("");
  // Recalcula status periodicamente para que "Hoje" vire "Atrasado" sem recarregar a página.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const timer = window.setInterval(() => setNow(new Date()), 60_000); return () => window.clearInterval(timer); }, []);
  useEffect(() => { setShowNew(false); setRescheduleId(null); }, [organizationId]);

  const withStatus = useMemo(() => items.map(item => ({ item, status: followUpStatus(item, now) })), [items, now]);
  const counts = useMemo(() => {
    const result: Record<FollowUpStatus, number> = { Atrasado: 0, Hoje: 0, Agendado: 0, Concluído: 0 };
    withStatus.forEach(({ status }) => { result[status]++; });
    return result;
  }, [withStatus]);
  const filtered = withStatus.filter(({ item, status }) => {
    if (filter !== "all" && status !== filter) return false;
    if (filter === "all" && status === "Concluído") return false;
    const contact = contactOf(item);
    const haystack = `${item.summary} ${item.details ?? ""} ${contact.name} ${contact.company ?? ""}`.toLocaleLowerCase("pt-BR");
    return haystack.includes(query.toLocaleLowerCase("pt-BR"));
  });

  const run = async (action: () => Promise<unknown>) => { try { await action(); } catch { /* erro exibido via hook */ } };

  const openReschedule = (item: FollowUpEntity) => {
    const base = new Date(Math.max(new Date(item.due_date).getTime(), Date.now()));
    base.setDate(base.getDate() + 1);
    setRescheduleId(item.id);
    setRescheduleValue(toLocalInput(base));
  };

  return (
    <div className="flex flex-col gap-5 min-w-0">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs tabular-nums text-[var(--on-surface-variant)] mb-1">
            <span>Comercial</span>
            <span>/</span>
            <span className="font-bold text-[var(--primary)]">Acompanhamentos</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--on-surface)]">Acompanhamentos & Lembretes de Contato</h1>
          <p className="text-xs text-[var(--on-surface-variant)]">Follow-ups agendados com leads e oportunidades da organização.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" disabled={loading || saving} onClick={() => void refresh()} className="px-3 py-2 rounded-xl border border-[var(--outline)] text-xs font-semibold text-[var(--on-surface)] hover:bg-[var(--surface-container-high)] cursor-pointer disabled:opacity-50">
            Atualizar
          </button>
          <button
            type="button"
            disabled={!organizationId || saving}
            onClick={() => setShowNew(true)}
            className="px-3.5 py-2 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] font-semibold text-xs flex items-center gap-1.5 shadow-sm hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
          >
            <UiSvgIcon name="AlarmClock" size="1em" className="text-sm" aria-hidden="true" />
            Novo acompanhamento
          </button>
        </div>
      </div>

      {error && <div role="alert" className="px-3 py-2 rounded-xl bg-foreground/10 border border-foreground/30 text-xs text-foreground font-semibold">{error}</div>}

      <ReviewedOutreachDrafts organizationId={organizationId} />

      {/* STATUS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {([
          { status: "Atrasado", label: "Atrasados", hint: "Requer contato imediato", color: "text-foreground" },
          { status: "Hoje", label: "Para hoje", hint: "Compromissos do dia", color: "text-foreground" },
          { status: "Agendado", label: "Próximos dias", hint: "Cadência planejada", color: "text-foreground" },
        ] as const).map(card => (
          <button key={card.status} type="button" onClick={() => setFilter(card.status)} className={`text-left p-4 rounded-xl bg-[var(--surface-container)] border cursor-pointer transition-colors ${filter === card.status ? "border-[var(--primary)]" : "border-[var(--outline)]"}`}>
            <span className={`text-xs tabular-nums font-bold uppercase ${card.color}`}>{card.label}</span>
            <span className="text-2xl font-bold text-[var(--on-surface)] mt-2 block tabular-nums">{counts[card.status]}</span>
            <span className="text-[10px] text-[var(--on-surface-variant)] tabular-nums mt-1 block">{card.hint}</span>
          </button>
        ))}
      </div>

      {/* LIST */}
      <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] overflow-hidden">
        <div className="p-3 border-b border-[var(--outline)] flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="Filtrar por status">
            {FILTERS.map(status => (
              <button
                key={status}
                type="button"
                aria-pressed={filter === status}
                onClick={() => setFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${filter === status ? "bg-[var(--primary)] text-[var(--on-primary)] font-bold" : "text-[var(--on-surface-variant)] hover:bg-[var(--surface-container)] hover:text-[var(--on-surface)]"}`}
              >
                {status === "all" ? "Pendentes" : status}
                {status !== "all" && <span className="ml-1 opacity-70">({counts[status]})</span>}
              </button>
            ))}
          </div>
          <input aria-label="Buscar acompanhamentos" placeholder="Buscar assunto, lead ou empresa" value={query} onChange={e => setQuery(e.target.value)} className="px-3 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--outline)] text-xs text-[var(--on-surface)] min-w-[220px]" />
        </div>

        {loading ? (
          <p className="p-6 text-center text-xs tabular-nums text-[var(--on-surface-variant)]">Carregando acompanhamentos…</p>
        ) : filtered.length === 0 ? (
          <p className="p-6 text-center text-xs tabular-nums text-[var(--on-surface-variant)]">Nenhum acompanhamento encontrado.</p>
        ) : (
          <ul className="divide-y divide-[var(--outline)]">
            {filtered.map(({ item, status }) => {
              const contact = contactOf(item);
              const done = status === "Concluído";
              return (
                <li key={item.id} className="p-4 hover:bg-[var(--surface-container)] transition-colors flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-[var(--surface-container-high)] flex items-center justify-center shrink-0 text-[var(--primary)]" title={FOLLOW_UP_TYPE_LABELS[item.type]}>
                      <UiSvgIcon name={TYPE_ICONS[item.type]} size="1em" className="text-base" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`font-semibold text-xs text-[var(--on-surface)] ${done ? "line-through opacity-70" : ""}`}>{item.summary}</span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] tabular-nums font-bold ${STATUS_STYLES[status]}`}>{status}</span>
                      </div>
                      <p className="text-xs text-[var(--on-surface-variant)] mt-1">
                        {contact.name}{contact.company ? ` • ${contact.company}` : ""}
                      </p>
                      {item.details && <p className="text-xs text-[var(--on-surface-variant)] mt-1">{item.details}</p>}
                      <div className="flex items-center gap-3 flex-wrap text-[11px] tabular-nums text-[var(--on-surface-variant)] mt-1.5">
                        <span>{FOLLOW_UP_TYPE_LABELS[item.type]}</span>
                        <span>•</span>
                        <span>Horário: <strong>{formatDue(item.due_date)}</strong></span>
                        {item.opportunity && <><span>•</span><span>Oportunidade: <strong className="text-[var(--primary)]">{item.opportunity.title} ({brl(item.opportunity.value)})</strong></span></>}
                      </div>
                      {rescheduleId === item.id && (
                        <form className="flex items-center gap-2 mt-2" onSubmit={e => { e.preventDefault(); void run(async () => { await reschedule(item.id, rescheduleValue); setRescheduleId(null); }); }}>
                          <input type="datetime-local" required aria-label="Nova data e hora" value={rescheduleValue} onChange={e => setRescheduleValue(e.target.value)} className="px-2 py-1 rounded-lg bg-[var(--surface)] border border-[var(--outline)] text-xs text-[var(--on-surface)]" />
                          <button type="submit" disabled={saving} className="px-2.5 py-1 rounded-lg bg-[var(--primary)] text-[var(--on-primary)] text-xs font-semibold cursor-pointer disabled:opacity-50">Salvar</button>
                          <button type="button" onClick={() => setRescheduleId(null)} className="px-2.5 py-1 rounded-lg border border-[var(--outline)] text-xs cursor-pointer text-[var(--on-surface)]">Cancelar</button>
                        </form>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                    <button type="button" disabled={saving} onClick={() => void run(() => setCompleted(item.id, !done))} className="px-3 py-1.5 rounded-lg border border-[var(--outline)] text-xs font-semibold hover:bg-[var(--surface-container-high)] text-[var(--on-surface)] transition-colors cursor-pointer disabled:opacity-50">
                      {done ? "Reabrir" : "Concluir"}
                    </button>
                    <button type="button" disabled={saving} onClick={() => openReschedule(item)} aria-label={`Reagendar ${item.summary}`} title="Reagendar" className="p-1.5 rounded-lg border border-[var(--outline)] hover:bg-[var(--surface-container-high)] text-[var(--on-surface-variant)] hover:text-[var(--on-surface)] transition-colors cursor-pointer disabled:opacity-50">
                      <UiSvgIcon name="CalendarDays" size="1em" className="text-sm" aria-hidden="true" />
                    </button>
                    <button type="button" disabled={saving} onClick={() => { if (window.confirm("Excluir este acompanhamento?")) void run(() => removeFollowUp(item.id)); }} aria-label={`Excluir ${item.summary}`} title="Excluir" className="p-1.5 rounded-lg border border-[var(--outline)] hover:bg-foreground/10 text-[var(--on-surface-variant)] hover:text-foreground transition-colors cursor-pointer disabled:opacity-50">
                      <UiSvgIcon name="Trash2" size="1em" className="text-sm" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {showNew && (
        <NewFollowUpModal
          leads={leads.map(l => ({ id: l.id, label: l.company ? `${l.name} — ${l.company}` : l.name }))}
          opportunities={opportunities.filter(o => o.status === "Open").map(o => ({ id: o.id, label: `${o.title} (${o.internal_code})` }))}
          loadingOptions={crmLoading}
          saving={saving}
          onClose={() => setShowNew(false)}
          onSubmit={async input => { await createFollowUp(input); setShowNew(false); }}
        />
      )}
    </div>
  );
}

function NewFollowUpModal({ leads, opportunities, loadingOptions, saving, onClose, onSubmit }: {
  leads: Array<{ id: string; label: string }>;
  opportunities: Array<{ id: string; label: string }>;
  loadingOptions: boolean;
  saving: boolean;
  onClose: () => void;
  onSubmit: (input: { type: FollowUpType; summary: string; details?: string; due_date: string; lead_id?: string; opportunity_id?: string }) => Promise<void>;
}) {
  const [type, setType] = useState<FollowUpType>("Call");
  const [summary, setSummary] = useState("");
  const [details, setDetails] = useState("");
  const [dueDate, setDueDate] = useState(() => { const d = new Date(); d.setHours(d.getHours() + 1, 0, 0, 0); return toLocalInput(d); });
  const [linkType, setLinkType] = useState<"lead" | "opportunity">("lead");
  const [linkId, setLinkId] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const options = linkType === "lead" ? leads : opportunities;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!summary.trim()) return setFormError("Informe o assunto.");
    if (!linkId) return setFormError(linkType === "lead" ? "Selecione um lead." : "Selecione uma oportunidade.");
    try {
      await onSubmit({ type, summary, details, due_date: dueDate, ...(linkType === "lead" ? { lead_id: linkId } : { opportunity_id: linkId }) });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Falha ao salvar acompanhamento.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <form role="dialog" aria-modal="true" aria-labelledby="new-follow-up-title" onClick={e => e.stopPropagation()} onSubmit={e => void submit(e)} className="w-full max-w-lg rounded-2xl bg-[var(--surface-container)] border border-[var(--outline)] p-5 flex flex-col gap-3">
        <h2 id="new-follow-up-title" className="text-sm font-bold text-[var(--on-surface)]">Novo acompanhamento</h2>
        {formError && <p role="alert" className="text-xs text-foreground font-semibold">{formError}</p>}
        <label className="text-xs text-[var(--on-surface-variant)] flex flex-col gap-1">Assunto
          <input required value={summary} onChange={e => setSummary(e.target.value)} className={inputClass} placeholder="Ex.: Retornar sobre a proposta" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-xs text-[var(--on-surface-variant)] flex flex-col gap-1">Canal
            <select value={type} onChange={e => setType(e.target.value as FollowUpType)} className={inputClass}>
              {FOLLOW_UP_TYPES.map(t => <option key={t} value={t}>{FOLLOW_UP_TYPE_LABELS[t]}</option>)}
            </select>
          </label>
          <label className="text-xs text-[var(--on-surface-variant)] flex flex-col gap-1">Data e hora
            <input type="datetime-local" required value={dueDate} onChange={e => setDueDate(e.target.value)} className={inputClass} />
          </label>
        </div>
        <div className="grid grid-cols-[auto_1fr] gap-3">
          <label className="text-xs text-[var(--on-surface-variant)] flex flex-col gap-1">Vincular a
            <select value={linkType} onChange={e => { setLinkType(e.target.value as "lead" | "opportunity"); setLinkId(""); }} className={inputClass}>
              <option value="lead">Lead</option>
              <option value="opportunity">Oportunidade</option>
            </select>
          </label>
          <label className="text-xs text-[var(--on-surface-variant)] flex flex-col gap-1">{linkType === "lead" ? "Lead" : "Oportunidade em aberto"}
            <select required value={linkId} onChange={e => setLinkId(e.target.value)} className={inputClass} disabled={loadingOptions}>
              <option value="">{loadingOptions ? "Carregando…" : options.length ? "Selecione" : "Nenhum cadastro disponível"}</option>
              {options.map(o => <option key={o.id} value={o.id}>{o.label}</option>)}
            </select>
          </label>
        </div>
        <label className="text-xs text-[var(--on-surface-variant)] flex flex-col gap-1">Observações
          <textarea rows={3} value={details} onChange={e => setDetails(e.target.value)} className={inputClass} />
        </label>
        <div className="flex justify-end gap-2 mt-1">
          <button type="button" onClick={onClose} className="px-3 py-2 rounded-xl border border-[var(--outline)] text-xs font-semibold text-[var(--on-surface)] cursor-pointer">Cancelar</button>
          <button type="submit" disabled={saving} className="px-3.5 py-2 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] font-semibold text-xs cursor-pointer disabled:opacity-50">{saving ? "Salvando…" : "Salvar"}</button>
        </div>
      </form>
    </div>
  );
}
