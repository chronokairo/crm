'use client';
// @ts-nocheck
// ─── LEGACY — movido de chronokairo/thinktrack (Módulo Nexus) — DÉBITO: unificar com origemLead nativo (marketing) (ver ADR-0007) ───
import { useState, useEffect, useCallback } from "react";
import { T } from '@chronokairo/ui';
import { type CanalOrigem, origemLeadApi } from "@/domains/crm/application/legacy/origemLead.api";
import { Icon, TrendingUp, Users, BarChart3, Target } from '@chronokairo/ui';

const KPI = ({ icon: Icon, label, value, color }: { icon: any; label: string; value: string | number; color: string }) => (
  <div style={{ background: T.bg1, border: `1px solid ${T.border}`, borderRadius: 12, padding: "18px 20px", display: "flex", alignItems: "center", gap: 14 }}>
    <div style={{ width: 40, height: 40, borderRadius: 10, background: color + "18", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <Icon size={18} color={color} />
    </div>
    <div>
      <div style={{ fontSize: 22, fontWeight: 700, color: T.text1, lineHeight: 1.2 }}>{value}</div>
      <div style={{ fontSize: 12, color: T.text3, fontWeight: 500, marginTop: 2 }}>{label}</div>
    </div>
  </div>
);

const OrigemLead = () => {
  const [origens, setOrigens] = useState<CanalOrigem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<"leads" | "conversoes" | "taxa">("leads");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await origemLeadApi.list();
      setOrigens(data);
    } catch (err) {
      console.error("Erro ao carregar origens de lead:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const sorted = [...origens].sort((a, b) => {
    if (sortBy === "leads") return b.leads - a.leads;
    if (sortBy === "conversoes") return b.conversoes - a.conversoes;
    return (b.conversoes / b.leads) - (a.conversoes / a.leads);
  });

  const totalLeads = origens.reduce((s, o) => s + o.leads, 0);
  const totalConversoes = origens.reduce((s, o) => s + o.conversoes, 0);
  const canaisAtivos = origens.length;
  const taxaMedia = ((totalConversoes / totalLeads) * 100).toFixed(1);
  const maxLeads = Math.max(...origens.map(o => o.leads));

  return (
    <div style={{ background: T.bg0, minHeight: "100vh", padding: "28px 32px" }}>
      <div style={{ maxWidth: 1400, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 700, color: T.text1, margin: 0 }}>Origem de Leads</h1>
            <p style={{ fontSize: 13, color: T.text3, marginTop: 4 }}>Análise de canais B2B — indicações, eventos técnicos, inbound e parcerias</p>
          </div>
          <button
            onClick={load}
            disabled={loading}
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", background: T.bg1, border: `1px solid ${T.border}`, borderRadius: 8, fontSize: 13, fontWeight: 500, color: T.text2, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.6 : 1 }}
          >
            <Icon name="RefreshCw" size={14} style={{ animation: loading ? "spin 1s linear infinite" : "none" }} /> Atualizar
          </button>
        </div>

        {/* KPIs */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14, marginBottom: 24 }}>
          <KPI icon={Users} label="Total de Leads" value={totalLeads.toLocaleString("pt-BR")} color={T.blue} />
          <KPI icon={TrendingUp} label="Conversões" value={totalConversoes} color={T.green} />
          <KPI icon={BarChart3} label="Canais Ativos" value={canaisAtivos} color={T.purple} />
          <KPI icon={Target} label="Taxa Média de Conversão" value={`${taxaMedia}%`} color={T.amber} />
        </div>

        {/* Charts row */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>

          {/* Bar chart — leads por canal */}
          <div style={{ background: T.bg1, border: `1px solid ${T.border}`, borderRadius: 12, padding: "20px 24px" }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: T.text1, marginBottom: 16 }}>Volume de Leads por Canal</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {[...origens].sort((a, b) => b.leads - a.leads).map(o => (
                <div key={o.canal}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: T.text2, marginBottom: 4 }}>
                    <span style={{ fontWeight: 500 }}>{o.canal}</span>
                    <span style={{ fontWeight: 600 }}>{o.leads}</span>
                  </div>
                  <div style={{ height: 8, background: T.bg3, borderRadius: 4, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${(o.leads / maxLeads) * 100}%`, background: o.cor, borderRadius: 4, transition: "width 0.6s ease" }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Pie-style share */}
          <div style={{ background: T.bg1, border: `1px solid ${T.border}`, borderRadius: 12, padding: "20px 24px" }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: T.text1, marginBottom: 16 }}>Participação no Total de Leads</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {[...origens].sort((a, b) => b.leads - a.leads).slice(0, 8).map(o => {
                const pct = ((o.leads / totalLeads) * 100).toFixed(1);
                return (
                  <div key={o.canal} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 10, height: 10, borderRadius: "50%", background: o.cor, flexShrink: 0 }} />
                    <div style={{ flex: 1, fontSize: 12, color: T.text2, fontWeight: 500 }}>{o.canal}</div>
                    <div style={{ width: 80, height: 6, background: T.bg3, borderRadius: 3, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${pct}%`, background: o.cor, borderRadius: 3 }} />
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: T.text1, width: 36, textAlign: "right" }}>{pct}%</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Table */}
        <div style={{ background: T.bg1, border: `1px solid ${T.border}`, borderRadius: 12, overflow: "hidden" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: `1px solid ${T.border}` }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: T.text1 }}>Detalhamento por Canal</span>
            <div style={{ display: "flex", gap: 6 }}>
              {(["leads", "conversoes", "taxa"] as const).map(s => (
                <button
                  key={s}
                  onClick={() => setSortBy(s)}
                  style={{ padding: "5px 12px", borderRadius: 6, fontSize: 12, fontWeight: 500, cursor: "pointer", border: "1px solid", background: sortBy === s ? T.accent : T.bg1, color: sortBy === s ? "#fff" : T.text2, borderColor: sortBy === s ? T.accent : T.border }}
                >
                  {s === "leads" ? "Por Leads" : s === "conversoes" ? "Por Conversões" : "Por Taxa"}
                </button>
              ))}
            </div>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: T.bg2, borderBottom: `1px solid ${T.border}` }}>
                  {["#", "Canal", "Leads", "Conversões", "Taxa de Conversão", "CPL (R$)", "Share"].map((h, i) => (
                    <th key={h} style={{ padding: "10px 16px", textAlign: i <= 1 ? "left" : "center", fontSize: 11, fontWeight: 700, color: T.text3, textTransform: "uppercase", letterSpacing: "0.06em", whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sorted.map((o, idx) => {
                  const taxa = ((o.conversoes / o.leads) * 100).toFixed(1);
                  const share = ((o.leads / totalLeads) * 100).toFixed(1);
                  const taxaNum = parseFloat(taxa);
                  return (
                    <tr key={o.canal} style={{ borderBottom: `1px solid ${T.border}`, background: idx % 2 === 0 ? T.bg1 : T.bg0 }}>
                      <td style={{ padding: "12px 16px", fontSize: 13, fontWeight: 700, color: T.text3 }}>{idx + 1}</td>
                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <div style={{ width: 10, height: 10, borderRadius: "50%", background: o.cor, flexShrink: 0 }} />
                          <span style={{ fontWeight: 600, fontSize: 13, color: T.text1 }}>{o.canal}</span>
                        </div>
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "center" }}>
                        <span style={{ fontSize: 14, fontWeight: 700, color: T.blue }}>{o.leads.toLocaleString("pt-BR")}</span>
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "center" }}>
                        <span style={{ fontSize: 14, fontWeight: 700, color: T.green }}>{o.conversoes}</span>
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "center" }}>
                        <span style={{
                          display: "inline-block", padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600,
                          background: taxaNum >= 20 ? T.greenBg : taxaNum >= 10 ? T.amberBg : T.redBg,
                          color: taxaNum >= 20 ? T.green : taxaNum >= 10 ? T.amber : T.red,
                        }}>{taxa}%</span>
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "center" }}>
                        <span style={{ fontSize: 13, color: o.cpl > 0 ? T.text2 : T.text3, fontWeight: o.cpl > 0 ? 600 : 400 }}>
                          {o.cpl > 0 ? `R$ ${o.cpl.toFixed(2).replace(".", ",")}` : "—"}
                        </span>
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "center" }}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                          <div style={{ width: 60, height: 6, background: T.bg3, borderRadius: 3, overflow: "hidden" }}>
                            <div style={{ height: "100%", width: `${share}%`, background: o.cor, borderRadius: 3 }} />
                          </div>
                          <span style={{ fontSize: 12, fontWeight: 600, color: T.text2, minWidth: 32 }}>{share}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div style={{ marginTop: 12, fontSize: 12, color: T.text3 }}>
          {origens.length} canais · {totalLeads.toLocaleString("pt-BR")} leads totais · {totalConversoes} conversões
        </div>
      </div>
    </div>
  );
};

export default OrigemLead;
