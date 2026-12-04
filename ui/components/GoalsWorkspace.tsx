"use client";
import React, { useEffect, useMemo, useState } from "react";
import { useSalesWorkspace } from "../hooks/useSalesWorkspace";
import { salesWorkspaceRepository } from "@/domains/crm/infra/supabase/sales-workspace.repository";
import { periodKey } from "@/domains/crm/domain/sales-workspace";
import { useCrm, type OpportunityEntity } from "@/domains/crm/ui/hooks/useCrm";
import { Icon as UiSvgIcon } from '@chronokairo/ui';


/**
 * Metas comerciais por responsável comercial (commercial_owner_id) e mês.
 * O realizado e a previsão vêm das oportunidades reais (Supabase). Os valores de meta
 * ficam no Supabase, compartilhados por organização e mês.
 */
type GoalsByPeriod = Record<string, Record<string, number>>;
const storageKey = (orgId: string) => `crm:comercial:metas:${orgId}`;

function brl(value: number) {
  return Number(value || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}
function currentPeriod() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
function inPeriod(iso: string | undefined, period: string) {
  if (!iso) return false;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  return periodKey(iso) === period;
}
function periodLabel(period: string) {
  const [y, m] = period.split("-").map(Number);
  const label = new Date(y, m - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  return label.charAt(0).toUpperCase() + label.slice(1);
}
function pctColor(pct: number) {
  return pct >= 90 ? "text-foreground" : pct >= 70 ? "text-foreground" : "text-foreground";
}

interface RepRow {
  id: string;
  name: string;
  role?: string;
  target: number;
  achieved: number;
  wonCount: number;
  openWeighted: number;
  forecast: number;
}

export function GoalsWorkspace() {
  const { opportunities, employees, loading, error, refresh, organizationId } = useCrm();
  const [period, setPeriod] = useState(currentPeriod);
  const sales = useSalesWorkspace();
  const goals:GoalsByPeriod = sales.data.goals.reduce((all,goal)=>{ all[goal.period] ||= {}; all[goal.period][goal.employee_id]=Number(goal.amount); return all; },{} as GoalsByPeriod);
  const [showConfig, setShowConfig] = useState(false);

  useEffect(() => {
    setShowConfig(false);

  }, [organizationId]);

  const periodGoals = goals[period] ?? {};

  const saveGoals = (next: Record<string, number>) => {
    if (!organizationId) return;
    void sales.run(()=>salesWorkspaceRepository.saveGoals(organizationId,period,next));
  };

  const { rows, teamTarget, teamAchieved, teamForecast, unassignedAchieved } = useMemo(() => {
    const won = opportunities.filter((o) => o.status === "Won" && inPeriod(o.closed_at, period));
    const openInPeriod = opportunities.filter((o) => o.status === "Open" && inPeriod(o.expected_close_date, period));
    const weighted = (o: OpportunityEntity) => Number(o.value || 0) * (Number(o.win_probability || 0) / 100);

    const ids = new Set<string>([
      ...Object.keys(periodGoals).filter((id) => periodGoals[id] > 0),
      ...won.map((o) => o.commercial_owner_id).filter((id): id is string => !!id),
      ...openInPeriod.map((o) => o.commercial_owner_id).filter((id): id is string => !!id),
    ]);

    const built: RepRow[] = [...ids].map((id) => {
      const employee = employees.find((e) => e.id === id);
      const fallbackName = opportunities.find((o) => o.commercial_owner_id === id)?.commercial_owner?.full_name;
      const mineWon = won.filter((o) => o.commercial_owner_id === id);
      const achieved = mineWon.reduce((acc, o) => acc + Number(o.value || 0), 0);
      const openWeighted = openInPeriod.filter((o) => o.commercial_owner_id === id).reduce((acc, o) => acc + weighted(o), 0);
      return {
        id,
        name: employee?.full_name || fallbackName || "Colaborador inativo",
        role: employee?.job_title,
        target: periodGoals[id] ?? 0,
        achieved,
        wonCount: mineWon.length,
        openWeighted,
        forecast: achieved + openWeighted,
      };
    }).sort((a, b) => b.achieved - a.achieved || a.name.localeCompare(b.name, "pt-BR"));

    const unassigned = won.filter((o) => !o.commercial_owner_id).reduce((acc, o) => acc + Number(o.value || 0), 0);
    const unassignedOpen = openInPeriod.filter((o) => !o.commercial_owner_id).reduce((acc, o) => acc + weighted(o), 0);
    const achievedTotal = built.reduce((acc, r) => acc + r.achieved, 0) + unassigned;
    return {
      rows: built,
      teamTarget: built.reduce((acc, r) => acc + r.target, 0),
      teamAchieved: achievedTotal,
      teamForecast: achievedTotal + built.reduce((acc, r) => acc + r.openWeighted, 0) + unassignedOpen,
      unassignedAchieved: unassigned,
    };
  }, [opportunities, employees, periodGoals, period]);

  const teamPct = teamTarget > 0 ? Math.round((teamAchieved / teamTarget) * 100) : 0;
  const forecastPct = teamTarget > 0 ? Math.round((teamForecast / teamTarget) * 100) : 0;

  return (
    <div className="flex flex-col gap-5 min-w-0">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs tabular-nums text-[var(--on-surface-variant)] mb-1">
            <span>Comercial</span>
            <span>/</span>
            <span className="font-bold text-[var(--primary)]">Metas</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--on-surface)]">Metas de vendas & atingimento comercial</h1>
          <p className="text-xs text-[var(--on-surface-variant)]">Realizado = oportunidades ganhas no mês. Previsão = realizado + valor ponderado das oportunidades em aberto com fechamento previsto no mês.</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <label className="text-xs text-[var(--on-surface-variant)] flex items-center gap-2">
            Período
            <input type="month" value={period} onChange={(e) => e.target.value && setPeriod(e.target.value)} className="px-2 py-1.5 rounded-lg bg-[var(--surface)] border border-[var(--outline)] text-xs text-[var(--on-surface)]" />
          </label>
          <button type="button" disabled={loading} onClick={() => void refresh()} className="px-3 py-2 rounded-xl border border-[var(--outline)] text-xs font-semibold text-[var(--on-surface)] hover:bg-[var(--surface-container-high)] cursor-pointer disabled:opacity-50">Atualizar</button>
          <button
            type="button"
            disabled={!organizationId || loading || sales.saving || !sales.isAdmin}
            onClick={() => setShowConfig(true)}
            className="px-3.5 py-2 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] font-semibold text-xs flex items-center gap-1.5 shadow-sm hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
          >
            <UiSvgIcon name="SlidersHorizontal" size="1em" className="text-sm" aria-hidden="true" />
            Configurar metas
          </button>
        </div>
      </div>

      {(error || sales.error) && <div role="alert" className="px-3 py-2 rounded-xl bg-foreground/10 border border-foreground/30 text-xs text-foreground font-semibold">{error || sales.error}</div>}

      {/* OVERALL TARGET CARD */}
      <div className="p-5 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs tabular-nums uppercase font-semibold tracking-wider text-[var(--on-surface-variant)]">Meta global de negócios ganhos — {periodLabel(period)}</span>
            <div className="flex items-baseline gap-3 mt-1.5 flex-wrap">
              <span className="text-3xl font-black tabular-nums text-[var(--on-surface)]">{brl(teamAchieved)}</span>
              <span className="text-sm tabular-nums text-[var(--on-surface-variant)]">/ {teamTarget > 0 ? brl(teamTarget) : "meta não definida"}</span>
            </div>
            {unassignedAchieved > 0 && <span className="block text-[11px] tabular-nums text-[var(--on-surface-variant)] mt-1">Inclui {brl(unassignedAchieved)} ganhos sem responsável comercial.</span>}
          </div>
          <div className="md:text-right">
            <span className={`text-3xl font-black tabular-nums ${teamTarget > 0 ? pctColor(teamPct) : "text-[var(--on-surface-variant)]"}`}>{teamTarget > 0 ? `${teamPct}%` : "—"}</span>
            <span className="block text-[11px] tabular-nums text-[var(--on-surface-variant)]">
              Previsão: {brl(teamForecast)}{teamTarget > 0 && ` (${forecastPct}%)`}
            </span>
          </div>
        </div>
        <div className="w-full h-3 rounded-full bg-[var(--surface-container-high)] mt-4 overflow-hidden border border-[var(--outline)]" role="progressbar" aria-label="Atingimento da meta global" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(teamPct, 100)}>
          <div className="h-full bg-[var(--primary)] transition-all duration-500" style={{ width: `${Math.min(teamPct, 100)}%` }} />
        </div>
      </div>

      {/* REPS TABLE */}
      <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] overflow-hidden">
        <div className="p-3 border-b border-[var(--outline)] flex items-center justify-between">
          <h2 className="text-xs font-bold tabular-nums uppercase tracking-wider text-[var(--on-surface)]">Performance individual por responsável comercial</h2>
          <span className="text-xs tabular-nums text-[var(--on-surface-variant)]">{rows.length} consultor(es)</span>
        </div>
        {loading ? (
          <p className="p-6 text-center text-xs tabular-nums text-[var(--on-surface-variant)]">Carregando metas…</p>
        ) : rows.length === 0 ? (
          <p className="p-6 text-center text-xs tabular-nums text-[var(--on-surface-variant)]">Nenhuma meta ou venda neste período. Use “Configurar metas” para definir as cotas.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--outline)] bg-[var(--surface-container-low)] text-[var(--on-surface-variant)] tabular-nums text-[11px]">
                <tr>
                  <th className="px-4 py-3">Consultor</th>
                  <th className="px-4 py-3">Cargo</th>
                  <th className="px-4 py-3">Meta</th>
                  <th className="px-4 py-3">Realizado</th>
                  <th className="px-4 py-3">Atingimento</th>
                  <th className="px-4 py-3">Previsão</th>
                  <th className="px-4 py-3 text-right">Negócios ganhos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--outline)]">
                {rows.map((rep) => {
                  const pct = rep.target > 0 ? Math.round((rep.achieved / rep.target) * 100) : null;
                  return (
                    <tr key={rep.id} className="hover:bg-[var(--surface-container)] transition-colors">
                      <td className="px-4 py-3 font-semibold text-[var(--on-surface)]">{rep.name}</td>
                      <td className="px-4 py-3 tabular-nums text-[var(--on-surface-variant)]">{rep.role ? <span className="px-2 py-0.5 rounded bg-[var(--surface-container-high)] text-[10px]">{rep.role}</span> : "—"}</td>
                      <td className="px-4 py-3 tabular-nums text-[var(--on-surface)]">{rep.target > 0 ? brl(rep.target) : "—"}</td>
                      <td className="px-4 py-3 tabular-nums font-bold text-[var(--on-surface)]">{brl(rep.achieved)}</td>
                      <td className="px-4 py-3 tabular-nums font-bold">{pct === null ? <span className="text-[var(--on-surface-variant)]">—</span> : <span className={pctColor(pct)}>{pct}%</span>}</td>
                      <td className="px-4 py-3 tabular-nums text-[var(--on-surface-variant)]">{brl(rep.forecast)}</td>
                      <td className="px-4 py-3 tabular-nums text-right font-semibold text-[var(--on-surface)]">{rep.wonCount}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showConfig && (
        <GoalsConfigModal
          period={period}
          employees={employees.map((e) => ({ id: e.id, name: e.full_name, role: e.job_title }))}
          initial={periodGoals}
          onClose={() => setShowConfig(false)}
          onSave={(next) => { saveGoals(next); setShowConfig(false); }}
        />
      )}
    </div>
  );
}

function GoalsConfigModal({ period, employees, initial, onClose, onSave }: {
  period: string;
  employees: Array<{ id: string; name: string; role?: string }>;
  initial: Record<string, number>;
  onClose: () => void;
  onSave: (goals: Record<string, number>) => void;
}) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(employees.map((e) => [e.id, initial[e.id] ? String(initial[e.id]) : ""])),
  );
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const total = Object.values(values).reduce((acc, v) => acc + (Number(v) || 0), 0);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, number> = {};
    for (const [id, raw] of Object.entries(values)) {
      if (raw.trim() === "") continue;
      const n = Number(raw);
      if (!Number.isFinite(n) || n < 0) { setFormError("As metas devem ser valores numéricos maiores ou iguais a zero."); return; }
      if (n > 0) next[id] = n;
    }
    onSave(next);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <form role="dialog" aria-modal="true" aria-labelledby="goals-config-title" onClick={(e) => e.stopPropagation()} onSubmit={submit} className="w-full max-w-lg max-h-[85vh] rounded-2xl bg-[var(--surface-container)] border border-[var(--outline)] p-5 flex flex-col gap-3">
        <div>
          <h2 id="goals-config-title" className="text-sm font-bold text-[var(--on-surface)]">Configurar metas — {periodLabel(period)}</h2>
          <p className="text-[11px] text-[var(--on-surface-variant)]">Meta de faturamento (R$) por responsável comercial. Deixe em branco para não definir.</p>
        </div>
        {formError && <p role="alert" className="text-xs text-foreground font-semibold">{formError}</p>}
        <div className="overflow-y-auto flex flex-col gap-2 pr-1">
          {employees.length === 0 && <p className="text-xs text-[var(--on-surface-variant)]">Nenhum colaborador ativo nesta organização.</p>}
          {employees.map((e) => (
            <label key={e.id} className="grid grid-cols-[1fr_160px] items-center gap-3 text-xs text-[var(--on-surface)]">
              <span className="min-w-0 truncate">{e.name}{e.role && <span className="text-[var(--on-surface-variant)]"> • {e.role}</span>}</span>
              <input
                type="number"
                min={0}
                step="100"
                inputMode="decimal"
                aria-label={`Meta de ${e.name}`}
                value={values[e.id] ?? ""}
                onChange={(ev) => setValues((prev) => ({ ...prev, [e.id]: ev.target.value }))}
                className="w-full px-3 py-2 rounded-lg bg-[var(--surface)] border border-[var(--outline)] text-xs tabular-nums text-[var(--on-surface)]"
                placeholder="0"
              />
            </label>
          ))}
        </div>
        <div className="flex items-center justify-between gap-2 mt-1">
          <span className="text-xs tabular-nums text-[var(--on-surface-variant)]">Meta da equipe: <strong className="text-[var(--on-surface)]">{brl(total)}</strong></span>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="px-3 py-2 rounded-xl border border-[var(--outline)] text-xs font-semibold text-[var(--on-surface)] cursor-pointer">Cancelar</button>
            <button type="submit" className="px-3.5 py-2 rounded-xl bg-[var(--primary)] text-[var(--on-primary)] font-semibold text-xs cursor-pointer">Salvar metas</button>
          </div>
        </div>
      </form>
    </div>
  );
}
