'use client';
// @ts-nocheck
// ─── LEGACY — movido de chronokairo/thinktrack (Módulo Forge) — DÉBITO: rotear em crm + adaptar dados (ver ADR-0007) ───
import React, { useState, useMemo, useEffect } from 'react';
import { T } from '@chronokairo/ui';
import { propostasService, type Proposta, type PropostaStatus, type NewPropostaInput } from '@/domains/crm/application/propostas.api';
import { Icon } from '@chronokairo/ui';

// ── Status config ─────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<PropostaStatus, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
    rascunho: { label: 'Rascunho', color: T.text3, bg: T.bg2, icon: <Icon name="Edit" size={11} /> },
    enviada: { label: 'Enviada', color: T.blue, bg: T.blueBg, icon: <Icon name="Send" size={11} /> },
    em_negociacao: { label: 'Em Negociação', color: T.amber, bg: T.amberBg, icon: <Icon name="Clock" size={11} /> },
    aceita: { label: 'Aceita', color: T.green, bg: T.greenBg, icon: <Icon name="CheckCircle" size={11} /> },
    recusada: { label: 'Recusada', color: T.red, bg: T.redBg, icon: <Icon name="XCircle" size={11} /> },
};

const ALL_STATUSES: Array<{ key: string; label: string }> = [
    { key: 'todos', label: 'Todos' },
    { key: 'rascunho', label: 'Rascunho' },
    { key: 'enviada', label: 'Enviada' },
    { key: 'em_negociacao', label: 'Em Negociação' },
    { key: 'aceita', label: 'Aceita' },
    { key: 'recusada', label: 'Recusada' },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmt(value: number) {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
}

function fmtDate(d: string) {
    return new Date(d + 'T00:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ── Sub-components ────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: PropostaStatus }) {
    const c = STATUS_CONFIG[status];
    return (
        <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 4,
            fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 10,
            color: c.color, background: c.bg,
        }}>
            {c.icon}
            {c.label}
        </span>
    );
}

function StackTag({ tag }: { tag: string }) {
    return (
        <span style={{
            fontSize: 11, fontWeight: 500, padding: '2px 7px', borderRadius: 6,
            color: T.text2, background: T.bg2, border: `1px solid ${T.border}`,
        }}>
            {tag}
        </span>
    );
}

function VersionBadge({ version, active }: { version: string; active?: boolean }) {
    return (
        <span style={{
            fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 4,
            color: active ? T.bg1 : T.text2,
            background: active ? T.accent : T.bg2,
            border: `1px solid ${active ? T.accent : T.border}`,
        }}>
            {version}
        </span>
    );
}

// ── Action menu ───────────────────────────────────────────────────────────────

function ActionMenu({ proposta, onAction }: { proposta: Proposta; onAction: (action: string, id: string) => void }) {
    const [open, setOpen] = useState(false);
    const actions = [
        { key: 'view', icon: <Icon name="Eye" size={13} />, label: 'Visualizar' },
        { key: 'edit', icon: <Icon name="Edit" size={13} />, label: 'Editar' },
        { key: 'duplicate', icon: <Icon name="Copy" size={13} />, label: 'Duplicar' },
        ...(proposta.status === 'rascunho' ? [{ key: 'send', icon: <Icon name="Send" size={13} />, label: 'Enviar para cliente' }] : []),
        { key: 'delete', icon: <Icon name="Trash2" size={13} />, label: 'Excluir', danger: true },
    ] as Array<{ key: string; icon: React.ReactNode; label: string; danger?: boolean }>;

    return (
        <div style={{ position: 'relative' }}>
            <button
                onClick={(e) => { e.stopPropagation(); setOpen(o => !o); }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: T.text3, padding: 4, borderRadius: 4, display: 'flex' }}
            >
                <Icon name="MoreHorizontal" size={16} />
            </button>
            {open && (
                <div
                    style={{
                        position: 'absolute', right: 0, top: '100%', zIndex: 50,
                        background: T.bg1, border: `1px solid ${T.border}`, borderRadius: 8,
                        padding: '4px 0', minWidth: 180, boxShadow: '0 4px 16px rgba(0,0,0,0.10)',
                    }}
                    onMouseLeave={() => setOpen(false)}
                >
                    {actions.map(a => (
                        <button
                            key={a.key}
                            onClick={(e) => { e.stopPropagation(); onAction(a.key, proposta.id); setOpen(false); }}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 8, width: '100%',
                                padding: '7px 14px', background: 'none', border: 'none', cursor: 'pointer',
                                fontSize: 13, color: a.danger ? T.red : T.text1, textAlign: 'left',
                            }}
                            onMouseEnter={e => (e.currentTarget.style.background = a.danger ? T.redBg : T.bg2)}
                            onMouseLeave={e => (e.currentTarget.style.background = 'none')}
                        >
                            {a.icon} {a.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

// ── Detail drawer ─────────────────────────────────────────────────────────────

function PropostaDrawer({ proposta, onClose }: { proposta: Proposta; onClose: () => void }) {
    const c = STATUS_CONFIG[proposta.status];

    return (
        <div
            style={{
                position: 'fixed', inset: 0, zIndex: 100,
                background: 'rgba(0,0,0,0.35)', display: 'flex', justifyContent: 'flex-end',
            }}
            onClick={onClose}
        >
            <div
                style={{
                    width: 520, height: '100%', background: T.bg1, overflowY: 'auto',
                    boxShadow: '-4px 0 32px rgba(0,0,0,0.13)', display: 'flex', flexDirection: 'column',
                }}
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div style={{ padding: '20px 24px 16px', borderBottom: `1px solid ${T.border}`, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                    <div>
                        <div style={{ fontSize: 11, fontWeight: 500, color: T.text3, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                            Proposta #{proposta.id} · {proposta.currentVersion}
                        </div>
                        <h2 style={{ fontSize: 18, fontWeight: 700, color: T.text1, margin: 0, lineHeight: 1.3 }}>{proposta.title}</h2>
                        <div style={{ fontSize: 13, color: T.text3, marginTop: 4 }}>{proposta.client}</div>
                    </div>
                    <button
                        onClick={onClose}
                        style={{ background: T.bg2, border: 'none', borderRadius: 6, cursor: 'pointer', padding: '6px 10px', fontSize: 13, color: T.text2, flexShrink: 0, marginTop: 2 }}
                    >
                        ✕
                    </button>
                </div>

                <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}>
                    {/* Status + dates */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                        <StatusBadge status={proposta.status} />
                        <span style={{ fontSize: 12, color: T.text3 }}>
                            <Icon name="Calendar" size={11} style={{ display: 'inline', marginRight: 4 }} />
                            Criado em {fmtDate(proposta.createdAt)}
                        </span>
                        {proposta.signedAt && (
                            <span style={{ fontSize: 12, color: T.green }}>
                                <Icon name="CheckCircle" size={11} style={{ display: 'inline', marginRight: 4 }} />
                                Assinado em {fmtDate(proposta.signedAt)}
                            </span>
                        )}
                    </div>

                    {/* KPIs */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
                        {[
                            { icon: <Icon name="DollarSign" size={14} />, label: 'Valor', value: fmt(proposta.value), color: T.green, bg: T.greenBg },
                            { icon: <Icon name="Timer" size={14} />, label: 'Horas', value: `${proposta.estimatedHours}h`, color: T.blue, bg: T.blueBg },
                            { icon: <Icon name="TrendingUp" size={14} />, label: 'Versão Atual', value: proposta.currentVersion, color: T.amber, bg: T.amberBg },
                        ].map(k => (
                            <div key={k.label} style={{ background: k.bg, borderRadius: 8, padding: '10px 12px' }}>
                                <div style={{ color: k.color, marginBottom: 4 }}>{k.icon}</div>
                                <div style={{ fontSize: 16, fontWeight: 700, color: k.color }}>{k.value}</div>
                                <div style={{ fontSize: 11, color: T.text3, marginTop: 2 }}>{k.label}</div>
                            </div>
                        ))}
                    </div>

                    {/* Scope */}
                    <div>
                        <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: T.text3, marginBottom: 8 }}>Escopo</div>
                        <p style={{ fontSize: 14, color: T.text2, lineHeight: 1.65, margin: 0, background: T.bg2, borderRadius: 8, padding: '12px 14px' }}>{proposta.scope}</p>
                    </div>

                    {/* Stack */}
                    <div>
                        <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: T.text3, marginBottom: 8 }}>
                            <Icon name="Code2" size={11} style={{ display: 'inline', marginRight: 5 }} />Stack Tecnológica
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {proposta.stack.map(s => <StackTag key={s} tag={s} />)}
                        </div>
                    </div>

                    {/* Versions */}
                    <div>
                        <div style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: T.text3, marginBottom: 10 }}>
                            <Icon name="Layers" size={11} style={{ display: 'inline', marginRight: 5 }} />Histórico de Versões
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 0, border: `1px solid ${T.border}`, borderRadius: 8, overflow: 'hidden' }}>
                            {proposta.versions.map((v, i) => (
                                <div
                                    key={v.version}
                                    style={{
                                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                        padding: '10px 14px', borderBottom: i < proposta.versions.length - 1 ? `1px solid ${T.border}` : 'none',
                                        background: v.version === proposta.currentVersion ? T.accentBg : T.bg1,
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <VersionBadge version={v.version} active={v.version === proposta.currentVersion} />
                                        <span style={{ fontSize: 12, color: T.text3 }}>
                                            {v.sentAt ? `Enviada em ${fmtDate(v.sentAt)}` : 'Não enviada ainda'}
                                        </span>
                                    </div>
                                    <span style={{ fontSize: 13, fontWeight: 600, color: T.text1 }}>{fmt(v.value)}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Aceite digital */}
                    {proposta.status === 'aceita' && proposta.signedAt ? (
                        <div style={{ background: T.greenBg, borderRadius: 8, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
                            <Icon name="CheckCircle" size={16} color={T.green} />
                            <div>
                                <div style={{ fontSize: 13, fontWeight: 600, color: T.green }}>Aceite Digital Registrado</div>
                                <div style={{ fontSize: 12, color: T.green, opacity: 0.8 }}>Proposta assinada em {fmtDate(proposta.signedAt)}</div>
                            </div>
                        </div>
                    ) : proposta.status !== 'recusada' && proposta.status !== 'rascunho' ? (
                        <div style={{ background: T.amberBg, borderRadius: 8, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
                            <Icon name="AlertCircle" size={16} color={T.amber} />
                            <div style={{ fontSize: 13, color: T.amber }}>Aguardando aceite/assinatura do cliente</div>
                        </div>
                    ) : null}

                    {/* Actions */}
                    <div style={{ display: 'flex', gap: 8, paddingTop: 4 }}>
                        {proposta.status === 'rascunho' && (
                            <button style={{
                                flex: 1, padding: '9px 0', borderRadius: 8, border: 'none', cursor: 'pointer',
                                background: T.accent, color: T.bg1, fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                            }}>
                                <Icon name="Send" size={14} /> Enviar para Cliente
                            </button>
                        )}
                        <button style={{
                            flex: 1, padding: '9px 0', borderRadius: 8, border: `1px solid ${T.border}`, cursor: 'pointer',
                            background: T.bg1, color: T.text1, fontSize: 13, fontWeight: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                        }}>
                            <Icon name="Edit" size={14} /> Editar Proposta
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ── Nova Proposta Modal ───────────────────────────────────────────────────────

const EMPTY_FORM = { title: '', client: '', scope: '', stackRaw: '', estimatedHours: '', value: '', status: 'rascunho' as PropostaStatus };

function NovaPropostaModal({ onClose, onCreated }: { onClose: () => void; onCreated: (p: Proposta) => void }) {
    const [form, setForm] = useState(EMPTY_FORM);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    function set(field: keyof typeof EMPTY_FORM, value: string) {
        setForm(f => ({ ...f, [field]: value }));
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!form.title.trim() || !form.client.trim()) {
            setError('Título e cliente são obrigatórios.');
            return;
        }
        setSaving(true);
        setError(null);
        try {
            const input: NewPropostaInput = {
                title: form.title.trim(),
                client: form.client.trim(),
                scope: form.scope.trim(),
                stack: form.stackRaw.split(',').map(s => s.trim()).filter(Boolean),
                estimatedHours: Number(form.estimatedHours) || 0,
                value: Number(form.value) || 0,
                status: form.status,
                signedAt: null,
            };
            const created = await propostasService.create(input);
            onCreated(created);
        } catch (err) {
            setError('Erro ao salvar proposta. Tente novamente.');
            console.error(err);
        } finally {
            setSaving(false);
        }
    }

    const fieldStyle: React.CSSProperties = {
        width: '100%', padding: '8px 10px', borderRadius: 7,
        border: `1px solid ${T.border}`, background: T.bg2,
        fontSize: 13, color: T.text1, outline: 'none', boxSizing: 'border-box',
    };
    const labelStyle: React.CSSProperties = { fontSize: 12, fontWeight: 600, color: T.text2, marginBottom: 4, display: 'block' };

    return (
        <div
            style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            onClick={onClose}
        >
            <div
                style={{ background: T.bg1, borderRadius: 12, width: 520, maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 8px 40px rgba(0,0,0,0.18)' }}
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 24px', borderBottom: `1px solid ${T.border}` }}>
                    <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: T.text1 }}>Nova Proposta</h2>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: T.text3, display: 'flex' }}><Icon name="X" size={18} /></button>
                </div>

                <form onSubmit={handleSubmit} style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {/* Title */}
                    <div>
                        <label style={labelStyle}>Título *</label>
                        <input style={fieldStyle} value={form.title} onChange={e => set('title', e.target.value)} placeholder="Ex: Plataforma de E-commerce B2B" />
                    </div>

                    {/* Client */}
                    <div>
                        <label style={labelStyle}>Cliente *</label>
                        <input style={fieldStyle} value={form.client} onChange={e => set('client', e.target.value)} placeholder="Nome do cliente ou empresa" />
                    </div>

                    {/* Scope */}
                    <div>
                        <label style={labelStyle}>Escopo</label>
                        <textarea
                            style={{ ...fieldStyle, minHeight: 80, resize: 'vertical' }}
                            value={form.scope}
                            onChange={e => set('scope', e.target.value)}
                            placeholder="Descreva as entregas e funcionalidades previstas..."
                        />
                    </div>

                    {/* Stack */}
                    <div>
                        <label style={labelStyle}>Stack Tecnológica</label>
                        <input style={fieldStyle} value={form.stackRaw} onChange={e => set('stackRaw', e.target.value)} placeholder="React, Node.js, PostgreSQL (separados por vírgula)" />
                    </div>

                    {/* Hours + Value */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        <div>
                            <label style={labelStyle}>Horas Estimadas</label>
                            <input style={fieldStyle} type="number" min="0" value={form.estimatedHours} onChange={e => set('estimatedHours', e.target.value)} placeholder="0" />
                        </div>
                        <div>
                            <label style={labelStyle}>Valor (R$)</label>
                            <input style={fieldStyle} type="number" min="0" value={form.value} onChange={e => set('value', e.target.value)} placeholder="0" />
                        </div>
                    </div>

                    {/* Status */}
                    <div>
                        <label style={labelStyle}>Status inicial</label>
                        <select style={{ ...fieldStyle }} value={form.status} onChange={e => set('status', e.target.value as PropostaStatus)}>
                            <option value="rascunho">Rascunho</option>
                            <option value="enviada">Enviada</option>
                            <option value="em_negociacao">Em Negociação</option>
                            <option value="aceita">Aceita</option>
                            <option value="recusada">Recusada</option>
                        </select>
                    </div>

                    {error && (
                        <div style={{ fontSize: 13, color: T.red, background: T.redBg, borderRadius: 7, padding: '8px 12px' }}>{error}</div>
                    )}

                    {/* Actions */}
                    <div style={{ display: 'flex', gap: 8, paddingTop: 4 }}>
                        <button type="button" onClick={onClose} style={{ flex: 1, padding: '9px 0', borderRadius: 8, border: `1px solid ${T.border}`, background: T.bg1, color: T.text1, fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={saving}
                            style={{ flex: 1, padding: '9px 0', borderRadius: 8, border: 'none', background: T.accent, color: T.bg1, fontSize: 13, fontWeight: 600, cursor: saving ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, opacity: saving ? 0.7 : 1 }}
                        >
                            {saving ? <><Icon name="Loader2" size={14} style={{ animation: 'spin 1s linear infinite' }} /> Salvando…</> : <><Icon name="Plus" size={14} /> Criar Proposta</>}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

// ── KPI strip ─────────────────────────────────────────────────────────────────

function KpiStrip({ propostas }: { propostas: Proposta[] }) {
    const total = propostas.length;
    const pipeline = propostas.filter(p => p.status === 'enviada' || p.status === 'em_negociacao').reduce((s, p) => s + p.value, 0);
    const ganhas = propostas.filter(p => p.status === 'aceita').length;
    const taxa = total > 0 ? Math.round((ganhas / total) * 100) : 0;

    const items = [
        { icon: <Icon name="FileText" size={15} />, label: 'Total', value: total, fmt: (v: number) => String(v), bg: T.accentBg, fg: T.text1 },
        { icon: <Icon name="DollarSign" size={15} />, label: 'Em Pipeline', value: pipeline, fmt: fmt, bg: T.blueBg, fg: T.blue },
        { icon: <Icon name="CheckCircle" size={15} />, label: 'Aceitas', value: ganhas, fmt: (v: number) => String(v), bg: T.greenBg, fg: T.green },
        { icon: <Icon name="TrendingUp" size={15} />, label: 'Taxa de Ganho', value: taxa, fmt: (v: number) => `${v}%`, bg: T.amberBg, fg: T.amber },
    ];

    return (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12, marginBottom: 20 }}>
            {items.map(k => (
                <div key={k.label} style={{ background: T.bg1, border: `1px solid ${T.border}`, borderRadius: 10, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 8, background: k.bg, color: k.fg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        {k.icon}
                    </div>
                    <div>
                        <div style={{ fontSize: 18, fontWeight: 700, color: T.text1, lineHeight: 1 }}>{k.fmt(k.value)}</div>
                        <div style={{ fontSize: 11, color: T.text3, marginTop: 3 }}>{k.label}</div>
                    </div>
                </div>
            ))}
        </div>
    );
}

// ── Main ──────────────────────────────────────────────────────────────────────

const Propostas = () => {
    const [propostas, setPropostas] = useState<Proposta[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('todos');
    const [selected, setSelected] = useState<Proposta | null>(null);
    const [showModal, setShowModal] = useState(false);

    useEffect(() => {
        propostasService.list()
            .then(data => setPropostas(data))
            .catch(() => setLoadError('Não foi possível carregar as propostas.'))
            .finally(() => setLoading(false));
    }, []);

    async function handleAction(action: string, id: string) {
        const p = propostas.find(p => p.id === id);
        if (!p) return;
        if (action === 'view') { setSelected(p); return; }
        if (action === 'delete') {
            if (!window.confirm(`Excluir a proposta "${p.title}"?`)) return;
            await propostasService.delete(id);
            setPropostas(prev => prev.filter(x => x.id !== id));
            if (selected?.id === id) setSelected(null);
        }
        if (action === 'duplicate') {
            const { id: _id, createdAt: _c, updatedAt: _u, currentVersion: _v, versions: _vs, ...rest } = p;
            const copy = await propostasService.create({ ...rest, title: `${p.title} (cópia)`, signedAt: null });
            setPropostas(prev => [copy, ...prev]);
        }
        if (action === 'send') {
            const today = new Date().toISOString().split('T')[0];
            const updatedVersions = p.versions.map(v =>
                v.version === p.currentVersion ? { ...v, sentAt: today } : v
            );
            await propostasService.update(id, { status: 'enviada', versions: updatedVersions });
            setPropostas(prev => prev.map(x => x.id === id ? { ...x, status: 'enviada', versions: updatedVersions, updatedAt: today } : x));
        }
    }

    function handleCreated(p: Proposta) {
        setPropostas(prev => [p, ...prev]);
        setShowModal(false);
    }

    const filtered = useMemo(() => {
        return propostas.filter(p => {
            const matchStatus = statusFilter === 'todos' || p.status === statusFilter;
            const q = search.toLowerCase();
            const matchSearch = !q || p.title.toLowerCase().includes(q) || p.client.toLowerCase().includes(q) || p.stack.some(s => s.toLowerCase().includes(q));
            return matchStatus && matchSearch;
        });
    }, [propostas, search, statusFilter]);

    return (
        <div style={{ padding: 24, minHeight: '100%', background: T.bg0 }}>
            {/* Page header */}
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 20 }}>
                <div>
                    <h1 style={{ fontSize: 22, fontWeight: 700, color: T.text1, margin: 0 }}>Propostas</h1>
                    <p style={{ fontSize: 13, color: T.text3, margin: '4px 0 0' }}>Gerencie e acompanhe propostas comerciais para clientes</p>
                </div>
                <button
                    onClick={() => setShowModal(true)}
                    style={{
                        display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px',
                        background: T.accent, color: T.bg1, border: 'none', borderRadius: 8,
                        fontSize: 13, fontWeight: 600, cursor: 'pointer',
                    }}
                >
                    <Icon name="Plus" size={15} /> Nova Proposta
                </button>
            </div>

            {/* KPIs */}
            <KpiStrip propostas={propostas} />

            {/* Filters */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
                {/* Search */}
                <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
                    <Icon name="Search" size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: T.text3, pointerEvents: 'none' }} />
                    <input
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="Buscar por título, cliente ou tecnologia..."
                        style={{
                            width: '100%', padding: '8px 10px 8px 32px', borderRadius: 8,
                            border: `1px solid ${T.border}`, background: T.bg1,
                            fontSize: 13, color: T.text1, outline: 'none', boxSizing: 'border-box',
                        }}
                    />
                </div>
                {/* Status tabs */}
                <div style={{ display: 'flex', gap: 4, background: T.bg2, padding: 3, borderRadius: 8 }}>
                    {ALL_STATUSES.map(s => (
                        <button
                            key={s.key}
                            onClick={() => setStatusFilter(s.key)}
                            style={{
                                padding: '5px 12px', borderRadius: 6, border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 500,
                                background: statusFilter === s.key ? T.bg1 : 'transparent',
                                color: statusFilter === s.key ? T.text1 : T.text3,
                                boxShadow: statusFilter === s.key ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                                transition: 'all 0.15s',
                            }}
                        >
                            {s.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Table */}
            <div style={{ background: T.bg1, border: `1px solid ${T.border}`, borderRadius: 10, overflow: 'hidden' }}>
                {/* Table header */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: '2fr 1.4fr 120px 90px 100px 100px 36px',
                    padding: '10px 16px',
                    borderBottom: `1px solid ${T.border}`,
                    background: T.bg2,
                }}>
                    {['Proposta', 'Cliente', 'Status', 'Versão', 'Horas', 'Valor', ''].map((h, i) => (
                        <span key={i} style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: T.text3 }}>{h}</span>
                    ))}
                </div>

                {/* Rows */}
                {loading ? (
                    <div style={{ padding: 40, textAlign: 'center', color: T.text3, fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                        <Icon name="Loader2" size={16} style={{ animation: 'spin 1s linear infinite' }} /> Carregando propostas…
                    </div>
                ) : loadError ? (
                    <div style={{ padding: 40, textAlign: 'center', color: T.red, fontSize: 14 }}>{loadError}</div>
                ) : filtered.length === 0 ? (
                    <div style={{ padding: 40, textAlign: 'center', color: T.text3, fontSize: 14 }}>
                        Nenhuma proposta encontrada.
                    </div>
                ) : (
                    filtered.map((p, i) => (
                        <div
                            key={p.id}
                            onClick={() => setSelected(p)}
                            style={{
                                display: 'grid',
                                gridTemplateColumns: '2fr 1.4fr 120px 90px 100px 100px 36px',
                                padding: '13px 16px',
                                borderBottom: i < filtered.length - 1 ? `1px solid ${T.border}` : 'none',
                                alignItems: 'center',
                                cursor: 'pointer',
                                transition: 'background 0.12s',
                            }}
                            onMouseEnter={e => (e.currentTarget.style.background = T.bg0)}
                            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                        >
                            {/* Title + stack */}
                            <div>
                                <div style={{ fontSize: 14, fontWeight: 600, color: T.text1, marginBottom: 4 }}>{p.title}</div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                    {p.stack.slice(0, 3).map(s => <StackTag key={s} tag={s} />)}
                                    {p.stack.length > 3 && <span style={{ fontSize: 11, color: T.text3 }}>+{p.stack.length - 3}</span>}
                                </div>
                            </div>

                            {/* Client */}
                            <div style={{ fontSize: 13, color: T.text2 }}>{p.client}</div>

                            {/* Status */}
                            <div><StatusBadge status={p.status} /></div>

                            {/* Version */}
                            <div style={{ display: 'flex', gap: 4 }}>
                                <VersionBadge version={p.currentVersion} active />
                                {p.versions.length > 1 && (
                                    <span style={{ fontSize: 10, color: T.text3, alignSelf: 'center' }}>{p.versions.length} vers.</span>
                                )}
                            </div>

                            {/* Hours */}
                            <div style={{ fontSize: 13, color: T.text2 }}>{p.estimatedHours}h</div>

                            {/* Value */}
                            <div style={{ fontSize: 13, fontWeight: 600, color: T.text1 }}>{fmt(p.value)}</div>

                            {/* Actions */}
                            <div onClick={e => e.stopPropagation()}>
                                <ActionMenu proposta={p} onAction={handleAction} />
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Detail drawer */}
            {selected && <PropostaDrawer proposta={selected} onClose={() => setSelected(null)} />}

            {/* Nova Proposta modal */}
            {showModal && <NovaPropostaModal onClose={() => setShowModal(false)} onCreated={handleCreated} />}
        </div>
    );
};

export default Propostas;
