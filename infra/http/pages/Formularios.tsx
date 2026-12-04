'use client';
// @ts-nocheck
// ─── LEGACY — movido de chronokairo/thinktrack (Módulo Nexus) — DÉBITO: unificar com formularios nativo (marketing) (ver ADR-0007) ───
import { useState, useEffect, useCallback } from "react";
import { T } from '@chronokairo/ui';
import { formulariosApi, type Formulario, type FormularioTipo, type FormularioStatus } from "@/domains/crm/application/legacy/formularios.api";
import { Icon, FileText, Link2, Eye } from '@chronokairo/ui';

const TIPOS: FormularioTipo[] = ["Briefing", "Proposta", "NPS"];

const BLANK_FORM: { nome: string; descricao: string; campos: number; tipo: FormularioTipo; status: FormularioStatus } = {
  nome: "",
  descricao: "",
  campos: 0,
  tipo: "Briefing",
  status: "ativo",
};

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

const TIPO_COLOR: Record<string, { bg: string; text: string }> = {
  Briefing: { bg: T.blueBg, text: T.blue },
  Proposta: { bg: T.purpleBg, text: T.purple },
  NPS: { bg: T.greenBg, text: T.green },
};

const Formularios = () => {
  const [formularios, setFormularios] = useState<Formulario[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedForm, setSelectedForm] = useState<Formulario | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [newForm, setNewForm] = useState({ ...BLANK_FORM });
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<"todos" | "ativo" | "inativo">("todos");

  const loadFormularios = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await formulariosApi.list();
      setFormularios(data);
    } catch (e) {
      setError("Erro ao carregar formulários. Verifique a conexão.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadFormularios(); }, [loadFormularios]);

  const filtered = formularios.filter(f => {
    const matchSearch = f.nome.toLowerCase().includes(search.toLowerCase()) || f.descricao.toLowerCase().includes(search.toLowerCase());
    const matchStatus = filterStatus === "todos" || f.status === filterStatus;
    return matchSearch && matchStatus;
  });

  const totalRespostas = formularios.reduce((s, f) => s + f.respostas, 0);
  const ativos = formularios.filter(f => f.status === "ativo").length;
  const briefings = formularios.filter(f => f.tipo === "Briefing").length;

  const handleCreateForm = async () => {
    if (!newForm.nome.trim() || saving) return;
    setSaving(true);
    try {
      const created = await formulariosApi.create({
        ...newForm,
        respostas: 0,
        dataCriacao: new Date().toISOString().split("T")[0],
      });
      setFormularios(prev => [created, ...prev]);
      setNewForm({ ...BLANK_FORM });
      setShowNewModal(false);
    } catch {
      setError("Erro ao criar formulário.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (form: Formulario) => {
    const newStatus: FormularioStatus = form.status === "ativo" ? "inativo" : "ativo";
    try {
      await formulariosApi.update(form.id, { status: newStatus });
      setFormularios(prev => prev.map(f => f.id === form.id ? { ...f, status: newStatus } : f));
    } catch {
      setError("Erro ao atualizar status.");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Excluir este formulário?")) return;
    try {
      await formulariosApi.remove(id);
      setFormularios(prev => prev.filter(f => f.id !== id));
      if (selectedForm?.id === id) setSelectedForm(null);
    } catch {
      setError("Erro ao excluir formulário.");
    }
  };

  return (
    <div style={{ background: T.bg0, minHeight: "100vh", padding: "28px 32px" }}>
      <div style={{ maxWidth: 1400, margin: "0 auto" }}>

        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 12 }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 700, color: T.text1, margin: 0 }}>Formulários</h1>
            <p style={{ fontSize: 13, color: T.text3, marginTop: 4 }}>Gerencie formulários de briefing, proposta e pesquisa de satisfação</p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onClick={loadFormularios}
              disabled={loading}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", background: T.bg1, border: `1px solid ${T.border}`, borderRadius: 8, fontSize: 13, fontWeight: 500, color: T.text2, cursor: "pointer", opacity: loading ? 0.6 : 1 }}
            >
              <Icon name="RefreshCw" size={14} /> Atualizar
            </button>
            <button
              onClick={() => setShowNewModal(true)}
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", background: T.accent, border: "none", borderRadius: 8, fontSize: 13, fontWeight: 600, color: "#fff", cursor: "pointer" }}
            >
              <Icon name="Plus" size={14} /> Novo Formulário
            </button>
          </div>
        </div>

        {/* Error banner */}
        {error && (
          <div style={{ marginBottom: 16, padding: "10px 16px", background: "var(--muted)", border: "1px solid var(--foreground)", borderRadius: 8, fontSize: 13, color: "var(--foreground)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            {error}
            <button onClick={() => setError(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--foreground)", padding: 0 }}><Icon name="X" size={14} /></button>
          </div>
        )}

        {/* KPIs */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14, marginBottom: 24 }}>
          <KPI icon={FileText} label="Total de Formulários" value={formularios.length} color={T.blue} />
          <KPI icon={Eye} label="Ativos" value={ativos} color={T.green} />
          <KPI icon={Link2} label="Briefings" value={briefings} color={T.purple} />
          <KPI icon={FileText} label="Total de Respostas" value={totalRespostas.toLocaleString("pt-BR")} color={T.amber} />
        </div>

        {/* Filters */}
        <div style={{ display: "flex", gap: 10, marginBottom: 18, flexWrap: "wrap", alignItems: "center" }}>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar formulário..."
            style={{ flex: 1, minWidth: 220, padding: "8px 12px", border: `1px solid ${T.border}`, borderRadius: 8, fontSize: 13, color: T.text1, background: T.bg1, outline: "none" }}
          />
          {(["todos", "ativo", "inativo"] as const).map(s => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              style={{
                padding: "7px 16px", borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: "pointer", border: "1px solid",
                background: filterStatus === s ? T.accent : T.bg1,
                color: filterStatus === s ? "#fff" : T.text2,
                borderColor: filterStatus === s ? T.accent : T.border,
              }}
            >
              {s === "todos" ? "Todos" : s === "ativo" ? "Ativos" : "Inativos"}
            </button>
          ))}
        </div>

        {/* Table */}
        <div style={{ background: T.bg1, border: `1px solid ${T.border}`, borderRadius: 12, overflow: "hidden" }}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: T.bg2, borderBottom: `1px solid ${T.border}` }}>
                  {["Formulário", "Tipo", "Campos", "Respostas", "Status", "Ações"].map((h, i) => (
                    <th key={h} style={{ padding: "10px 16px", textAlign: i >= 2 ? "center" : "left", fontSize: 11, fontWeight: 700, color: T.text3, textTransform: "uppercase", letterSpacing: "0.06em", whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((form, idx) => (
                  <tr key={form.id} style={{ borderBottom: `1px solid ${T.border}`, background: idx % 2 === 0 ? T.bg1 : T.bg0 }}>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ fontWeight: 600, fontSize: 14, color: T.text1 }}>{form.nome}</div>
                      <div style={{ fontSize: 12, color: T.text3, marginTop: 2 }}>{form.descricao}</div>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      {(() => {
                        const colors = TIPO_COLOR[form.tipo] ?? { bg: T.bg3, text: T.text3 };
                        return (
                          <span style={{ display: "inline-block", padding: "3px 10px", background: colors.bg, color: colors.text, borderRadius: 20, fontSize: 12, fontWeight: 500 }}>{form.tipo}</span>
                        );
                      })()}
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "center" }}>
                      <span style={{ fontSize: 14, fontWeight: 600, color: T.text2 }}>{form.campos}</span>
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "center" }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: T.blue }}>{form.respostas.toLocaleString("pt-BR")}</span>
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "center" }}>
                      <span style={{
                        display: "inline-block", padding: "3px 10px", borderRadius: 20, fontSize: 12, fontWeight: 600,
                        background: form.status === "ativo" ? T.greenBg : T.bg3,
                        color: form.status === "ativo" ? T.green : T.text3,
                      }}>
                        {form.status === "ativo" ? "Ativo" : "Inativo"}
                      </span>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ display: "flex", justifyContent: "center", gap: 4 }}>
                        <button onClick={() => setSelectedForm(form)} style={{ width: 32, height: 32, borderRadius: 8, border: `1px solid ${T.border}`, background: T.bg1, color: T.blue, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title="Ver Integrações"><Icon name="Code" size={14} /></button>
                        <button onClick={() => handleToggleStatus(form)} style={{ width: 32, height: 32, borderRadius: 8, border: `1px solid ${T.border}`, background: T.bg1, color: T.text2, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={form.status === "ativo" ? "Desativar" : "Ativar"}><Icon name="Edit" size={14} /></button>
                        <button onClick={() => handleDelete(form.id)} style={{ width: 32, height: 32, borderRadius: 8, border: `1px solid ${T.border}`, background: T.bg1, color: T.red, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title="Excluir"><Icon name="Trash2" size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {loading && (
                  <tr><td colSpan={6} style={{ padding: 40, textAlign: "center", color: T.text3, fontSize: 14 }}>Carregando formulários...</td></tr>
                )}
                {!loading && filtered.length === 0 && (
                  <tr><td colSpan={6} style={{ padding: 40, textAlign: "center", color: T.text3, fontSize: 14 }}>Nenhum formulário encontrado.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer count */}
        <div style={{ marginTop: 12, fontSize: 12, color: T.text3 }}>
          Exibindo {filtered.length} de {formularios.length} formulários
        </div>
      </div>

      {/* Modal Novo Formulário */}
      {showNewModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ background: T.bg1, borderRadius: 14, width: "100%", maxWidth: 500, boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 24px", borderBottom: `1px solid ${T.border}` }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: T.text1, margin: 0 }}>Novo Formulário</h2>
              <button onClick={() => setShowNewModal(false)} style={{ background: "none", border: "none", cursor: "pointer", color: T.text3, padding: 4 }}><Icon name="X" size={18} /></button>
            </div>
            <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: T.text2, marginBottom: 6 }}>Nome do Formulário *</label>
                <input
                  value={newForm.nome}
                  onChange={e => setNewForm(f => ({ ...f, nome: e.target.value }))}
                  placeholder="Ex: Briefing de Projeto Web"
                  style={{ width: "100%", boxSizing: "border-box", padding: "8px 12px", border: `1px solid ${T.border}`, borderRadius: 8, fontSize: 13, color: T.text1, background: T.bg0, outline: "none" }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: T.text2, marginBottom: 6 }}>Descrição</label>
                <textarea
                  value={newForm.descricao}
                  onChange={e => setNewForm(f => ({ ...f, descricao: e.target.value }))}
                  placeholder="Descreva o objetivo do formulário..."
                  rows={3}
                  style={{ width: "100%", boxSizing: "border-box", padding: "8px 12px", border: `1px solid ${T.border}`, borderRadius: 8, fontSize: 13, color: T.text1, background: T.bg0, outline: "none", resize: "vertical" }}
                />
              </div>
              <div style={{ display: "flex", gap: 14 }}>
                <div style={{ flex: 1 }}>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: T.text2, marginBottom: 6 }}>Tipo</label>
                  <select
                    value={newForm.tipo}
                    onChange={e => setNewForm(f => ({ ...f, tipo: e.target.value as FormularioTipo }))}
                    style={{ width: "100%", padding: "8px 12px", border: `1px solid ${T.border}`, borderRadius: 8, fontSize: 13, color: T.text1, background: T.bg0, outline: "none" }}
                  >
                    {TIPOS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: T.text2, marginBottom: 6 }}>Status</label>
                  <select
                    value={newForm.status}
                    onChange={e => setNewForm(f => ({ ...f, status: e.target.value as "ativo" | "inativo" }))}
                    style={{ width: "100%", padding: "8px 12px", border: `1px solid ${T.border}`, borderRadius: 8, fontSize: 13, color: T.text1, background: T.bg0, outline: "none" }}
                  >
                    <option value="ativo">Ativo</option>
                    <option value="inativo">Inativo</option>
                  </select>
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 4 }}>
                <button onClick={() => setShowNewModal(false)} style={{ padding: "8px 16px", background: T.bg2, border: `1px solid ${T.border}`, borderRadius: 8, fontSize: 13, fontWeight: 500, color: T.text2, cursor: "pointer" }}>Cancelar</button>
                <button onClick={handleCreateForm} disabled={!newForm.nome.trim() || saving} style={{ padding: "8px 20px", background: T.accent, border: "none", borderRadius: 8, fontSize: 13, fontWeight: 600, color: "#fff", cursor: (newForm.nome.trim() && !saving) ? "pointer" : "not-allowed", opacity: (newForm.nome.trim() && !saving) ? 1 : 0.5 }}>{saving ? "Salvando..." : "Criar Formulário"}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Integrações */}
      {selectedForm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 50, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ background: T.bg1, borderRadius: 14, width: "100%", maxWidth: 640, maxHeight: "90vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 24px", borderBottom: `1px solid ${T.border}` }}>
              <div>
                <h2 style={{ fontSize: 16, fontWeight: 700, color: T.text1, margin: 0 }}>Integrações</h2>
                <p style={{ fontSize: 12, color: T.text3, margin: "2px 0 0" }}>{selectedForm.nome}</p>
              </div>
              <button onClick={() => setSelectedForm(null)} style={{ background: "none", border: "none", cursor: "pointer", color: T.text3, padding: 4 }}><Icon name="X" size={18} /></button>
            </div>
            <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: 24 }}>

              {/* Embed */}
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <div style={{ width: 28, height: 28, borderRadius: 8, background: T.blueBg, display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="Code" size={14} color={T.blue} /></div>
                  <span style={{ fontWeight: 600, fontSize: 14, color: T.text1 }}>Código Embed</span>
                </div>
                <p style={{ fontSize: 13, color: T.text3, marginBottom: 8 }}>Cole este código no seu site para incorporar o formulário:</p>
                <div style={{ background: T.bg2, border: `1px solid ${T.border}`, borderRadius: 8, padding: "12px 14px", fontFamily: "monospace", fontSize: 12, color: T.text2, overflowX: "auto" }}>
                  {`<iframe src="https://crm.seudominio.br/forms/${selectedForm.id}" width="100%" height="600" frameborder="0"></iframe>`}
                </div>
              </div>

              {/* Webhook */}
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <div style={{ width: 28, height: 28, borderRadius: 8, background: T.purpleBg, display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="Webhook" size={14} color={T.purple} /></div>
                  <span style={{ fontWeight: 600, fontSize: 14, color: T.text1 }}>Webhook</span>
                </div>
                <p style={{ fontSize: 13, color: T.text3, marginBottom: 8 }}>Configure um webhook para receber notificações de novas respostas:</p>
                <div style={{ display: "flex", gap: 8 }}>
                  <input type="text" placeholder="https://seu-site.com/webhook" style={{ flex: 1, padding: "8px 12px", border: `1px solid ${T.border}`, borderRadius: 8, fontSize: 13, color: T.text1, background: T.bg0, outline: "none" }} />
                  <button style={{ padding: "8px 16px", background: T.accent, color: "#fff", border: "none", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Salvar</button>
                </div>
              </div>

              {/* API */}
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <div style={{ width: 28, height: 28, borderRadius: 8, background: T.greenBg, display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="ExternalLink" size={14} color={T.green} /></div>
                  <span style={{ fontWeight: 600, fontSize: 14, color: T.text1 }}>API Endpoint</span>
                </div>
                <p style={{ fontSize: 13, color: T.text3, marginBottom: 8 }}>Endpoint da API para enviar dados programaticamente:</p>
                <div style={{ background: T.bg2, border: `1px solid ${T.border}`, borderRadius: 8, padding: "12px 14px" }}>
                  <div style={{ fontFamily: "monospace", fontSize: 12, marginBottom: 6 }}>
                    <span style={{ fontWeight: 700, color: T.green }}>POST</span>{" "}
                    <span style={{ color: T.text2 }}>{`https://crm.seudominio.br/api/forms/${selectedForm.id}/submit`}</span>
                  </div>
                  <p style={{ fontSize: 12, color: T.text3, margin: 0 }}>Envie os dados do formulário como JSON no corpo da requisição.</p>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Formularios;
