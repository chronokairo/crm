'use client';
// @ts-nocheck
// ─── LEGACY — movido de chronokairo/thinktrack (Módulo Forge) — DÉBITO: rotear em crm + adaptar dados (ver ADR-0007) ───
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { T } from '@chronokairo/ui';
import { contratosApi, type Contrato, type ContractType, type ContractStatus } from '@/domains/crm/application/contratos.api';
import { Icon } from '@chronokairo/ui';

// ── Config ────────────────────────────────────────────────────────────────────

const TYPE_CFG: Record<ContractType, { label: string; color: string; bg: string }> = {
    projeto_fixo: { label: 'Projeto Fixo', color: T.blue, bg: T.blueBg },
    retainer_mensal: { label: 'Retainer Mensal', color: T.purple, bg: T.purpleBg },
    suporte: { label: 'Suporte', color: T.amber, bg: T.amberBg },
};

const STATUS_CFG: Record<ContractStatus, { label: string; color: string; bg: string; icon: React.ReactNode }> = {
    ativo: { label: 'Ativo', color: T.green, bg: T.greenBg, icon: <Icon name="CheckCircle" size={12} /> },
    vencendo: { label: 'Vencendo', color: T.amber, bg: T.amberBg, icon: <Icon name="AlertTriangle" size={12} /> },
    renovando: { label: 'Renovando', color: T.blue, bg: T.blueBg, icon: <Icon name="RefreshCw" size={12} /> },
    encerrado: { label: 'Encerrado', color: T.red, bg: T.redBg, icon: <Icon name="XCircle" size={12} /> },
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatCurrency(value: number) {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

function formatDate(iso: string) {
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
}

function daysUntil(iso: string): number {
    const now = new Date();
    const target = new Date(iso);
    return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

// ── Sub-components ────────────────────────────────────────────────────────────

function Badge({ label, color, bg, icon }: { label: string; color: string; bg: string; icon?: React.ReactNode }) {
    return (
        <span
            className="inline-flex items-center gap-1"
            style={{ fontSize: 11, fontWeight: 500, color, background: bg, padding: '2px 8px', borderRadius: 12 }}
        >
            {icon}
            {label}
        </span>
    );
}

function StatCard({ label, value, sub, color }: { label: string; value: string | number; sub?: string; color?: string }) {
    return (
        <div
            className="flex flex-col gap-1"
            style={{ background: T.bg1, border: `1px solid ${T.border}`, borderRadius: 10, padding: '16px 20px', minWidth: 0 }}
        >
            <span style={{ fontSize: 11, color: T.text3, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</span>
            <span style={{ fontSize: 22, fontWeight: 700, color: color ?? T.text1, lineHeight: 1.1 }}>{value}</span>
            {sub && <span style={{ fontSize: 11, color: T.text3 }}>{sub}</span>}
        </div>
    );
}

// ── Modal ─────────────────────────────────────────────────────────────────────

const EMPTY_FORM = {
    cliente: '',
    tipo: 'projeto_fixo' as ContractType,
    valor: '',
    dataInicio: '',
    dataVencimento: '',
    renovacaoAutomatica: false,
    status: 'ativo' as ContractStatus,
    responsavel: '',
    descricao: '',
};

function NovoContratoModal({
    onClose,
    onSave,
}: {
    onClose: () => void;
    onSave: (c: Omit<Contrato, 'id'>) => Promise<void>;
}) {
    const [form, setForm] = useState(EMPTY_FORM);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    const set = (field: string, value: unknown) =>
        setForm(prev => ({ ...prev, [field]: value }));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.cliente || !form.dataInicio || !form.dataVencimento || !form.responsavel) {
            setError('Preencha os campos obrigatórios.');
            return;
        }
        setSaving(true);
        setError('');
        try {
            await onSave({
                ...form,
                valor: Number(form.valor) || 0,
            });
            onClose();
        } catch {
            setError('Erro ao salvar contrato. Tente novamente.');
            setSaving(false);
        }
    };

    const inputStyle: React.CSSProperties = {
        width: '100%', fontSize: 13, color: T.text1,
        background: T.bg0, border: `1px solid ${T.border}`,
        borderRadius: 7, padding: '8px 10px', outline: 'none', boxSizing: 'border-box',
    };

    return (
        <div
            style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            onClick={e => { if (e.target === e.currentTarget) onClose(); }}
        >
            <form
                onSubmit={handleSubmit}
                style={{ background: T.bg1, border: `1px solid ${T.border}`, borderRadius: 12, padding: 28, width: 540, maxHeight: '90vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}
                onClick={e => e.stopPropagation()}
            >
                <div className="flex items-center justify-between">
                    <h2 style={{ fontSize: 16, fontWeight: 700, color: T.text1 }}>Novo Contrato</h2>
                    <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: T.text3, padding: 4 }}>
                        <Icon name="XCircle" size={18} />
                    </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div style={{ gridColumn: '1/-1' }}>
                        <label style={{ fontSize: 12, color: T.text3, display: 'block', marginBottom: 4 }}>Cliente *</label>
                        <input style={inputStyle} value={form.cliente} onChange={e => set('cliente', e.target.value)} placeholder="Nome do cliente" required />
                    </div>

                    <div>
                        <label style={{ fontSize: 12, color: T.text3, display: 'block', marginBottom: 4 }}>Tipo *</label>
                        <select style={inputStyle} value={form.tipo} onChange={e => set('tipo', e.target.value as ContractType)}>
                            <option value="projeto_fixo">Projeto Fixo</option>
                            <option value="retainer_mensal">Retainer Mensal</option>
                            <option value="suporte">Suporte</option>
                        </select>
                    </div>

                    <div>
                        <label style={{ fontSize: 12, color: T.text3, display: 'block', marginBottom: 4 }}>Status *</label>
                        <select style={inputStyle} value={form.status} onChange={e => set('status', e.target.value as ContractStatus)}>
                            <option value="ativo">Ativo</option>
                            <option value="vencendo">Vencendo</option>
                            <option value="renovando">Renovando</option>
                            <option value="encerrado">Encerrado</option>
                        </select>
                    </div>

                    <div>
                        <label style={{ fontSize: 12, color: T.text3, display: 'block', marginBottom: 4 }}>Valor (R$) *</label>
                        <input style={inputStyle} type="number" min="0" step="0.01" value={form.valor} onChange={e => set('valor', e.target.value)} placeholder="0,00" />
                    </div>

                    <div>
                        <label style={{ fontSize: 12, color: T.text3, display: 'block', marginBottom: 4 }}>Responsável *</label>
                        <input style={inputStyle} value={form.responsavel} onChange={e => set('responsavel', e.target.value)} placeholder="Nome do responsável" />
                    </div>

                    <div>
                        <label style={{ fontSize: 12, color: T.text3, display: 'block', marginBottom: 4 }}>Data de início *</label>
                        <input style={inputStyle} type="date" value={form.dataInicio} onChange={e => set('dataInicio', e.target.value)} />
                    </div>

                    <div>
                        <label style={{ fontSize: 12, color: T.text3, display: 'block', marginBottom: 4 }}>Data de vencimento *</label>
                        <input style={inputStyle} type="date" value={form.dataVencimento} onChange={e => set('dataVencimento', e.target.value)} />
                    </div>

                    <div style={{ gridColumn: '1/-1' }}>
                        <label style={{ fontSize: 12, color: T.text3, display: 'block', marginBottom: 4 }}>Descrição</label>
                        <textarea
                            style={{ ...inputStyle, resize: 'vertical', minHeight: 72 }}
                            value={form.descricao}
                            onChange={e => set('descricao', e.target.value)}
                            placeholder="Escopo ou observações do contrato"
                        />
                    </div>

                    <div style={{ gridColumn: '1/-1' }} className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            id="renovacao-auto"
                            checked={form.renovacaoAutomatica}
                            onChange={e => set('renovacaoAutomatica', e.target.checked)}
                        />
                        <label htmlFor="renovacao-auto" style={{ fontSize: 13, color: T.text2, cursor: 'pointer' }}>
                            Renovação automática
                        </label>
                    </div>
                </div>

                {error && <p style={{ fontSize: 12, color: T.red }}>{error}</p>}

                <div className="flex justify-end gap-2 mt-2">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        style={{ fontSize: 13, fontWeight: 500, color: T.text2, background: T.bg2, border: `1px solid ${T.border}`, borderRadius: 8, padding: '8px 16px', cursor: 'pointer' }}
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        style={{ fontSize: 13, fontWeight: 500, color: '#fff', background: T.accent, border: 'none', borderRadius: 8, padding: '8px 16px', cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1, display: 'flex', alignItems: 'center', gap: 6 }}
                    >
                        {saving && <Icon name="Loader2" size={13} className="animate-spin" />}
                        Salvar Contrato
                    </button>
                </div>
            </form>
        </div>
    );
}

// ── Main component ────────────────────────────────────────────────────────────

const Contratos: React.FC = () => {
    const [contratos, setContratos] = useState<Contrato[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [search, setSearch] = useState('');
    const [filterType, setFilterType] = useState<ContractType | 'todos'>('todos');
    const [filterStatus, setFilterStatus] = useState<ContractStatus | 'todos'>('todos');
    const [selected, setSelected] = useState<Contrato | null>(null);
    const [showModal, setShowModal] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        setLoadError('');
        try {
            const data = await contratosApi.list();
            setContratos(data);
        } catch {
            setLoadError('Não foi possível carregar os contratos.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const handleCreate = async (input: Omit<Contrato, 'id'>) => {
        const created = await contratosApi.create(input);
        setContratos(prev => [created, ...prev]);
    };

    const filtered = useMemo(() => {
        return contratos.filter(c => {
            const matchSearch =
                c.cliente.toLowerCase().includes(search.toLowerCase()) ||
                c.id.toLowerCase().includes(search.toLowerCase()) ||
                c.responsavel.toLowerCase().includes(search.toLowerCase());
            const matchType = filterType === 'todos' || c.tipo === filterType;
            const matchStatus = filterStatus === 'todos' || c.status === filterStatus;
            return matchSearch && matchType && matchStatus;
        });
    }, [search, filterType, filterStatus]);

    const stats = useMemo(() => {
        const ativos = contratos.filter(c => c.status === 'ativo' || c.status === 'renovando' || c.status === 'vencendo');
        const mrr = contratos
            .filter(c => c.tipo === 'retainer_mensal' && c.status !== 'encerrado')
            .reduce((s, c) => s + c.valor, 0);
        const vencendo30 = contratos.filter(c => {
            const d = daysUntil(c.dataVencimento);
            return d >= 0 && d <= 30 && c.status !== 'encerrado';
        }).length;
        const totalRecorrente = contratos
            .filter(c => c.status !== 'encerrado')
            .reduce((s, c) => s + (c.tipo === 'retainer_mensal' ? c.valor : c.tipo === 'suporte' ? c.valor : 0), 0);
        return { ativos: ativos.length, mrr, vencendo30, totalRecorrente };
    }, [contratos]);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {showModal && (
                <NovoContratoModal
                    onClose={() => setShowModal(false)}
                    onSave={handleCreate}
                />
            )}

            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 style={{ fontSize: 20, fontWeight: 700, color: T.text1 }}>Contratos</h1>
                    <p style={{ fontSize: 13, color: T.text3, marginTop: 2 }}>
                        Gestão de contratos ativos, renovações e alertas de vencimento.
                    </p>
                </div>
                <button
                    className="flex items-center gap-1.5 transition-colors"
                    style={{
                        fontSize: 13, fontWeight: 500, color: '#fff',
                        background: T.accent, border: 'none', borderRadius: 8,
                        padding: '8px 14px', cursor: 'pointer',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = T.accentHover)}
                    onMouseLeave={e => (e.currentTarget.style.background = T.accent)}
                    onClick={() => setShowModal(true)}
                >
                    <Icon name="Plus" size={14} strokeWidth={2} />
                    Novo Contrato
                </button>
            </div>

            {/* Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
                <StatCard label="Contratos ativos" value={stats.ativos} />
                <StatCard label="MRR (recorrente)" value={formatCurrency(stats.mrr)} color={T.green} />
                <StatCard
                    label="Vencendo em 30 dias"
                    value={stats.vencendo30}
                    color={stats.vencendo30 > 0 ? T.amber : T.text1}
                    sub={stats.vencendo30 > 0 ? 'Requer atenção' : 'Tudo em ordem'}
                />
                <StatCard label="Rec. mensal (suporte)" value={formatCurrency(stats.totalRecorrente)} />
            </div>

            {/* Filters */}
            <div
                className="flex items-center gap-3 flex-wrap"
                style={{ background: T.bg1, border: `1px solid ${T.border}`, borderRadius: 10, padding: '12px 16px' }}
            >
                {/* Search */}
                <div className="flex items-center gap-2 flex-1" style={{ minWidth: 220, maxWidth: 320 }}>
                    <Icon name="Search" size={14} color={T.text3} />
                    <input
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="Buscar por cliente, ID ou responsável…"
                        style={{
                            border: 'none', outline: 'none', background: 'transparent',
                            fontSize: 13, color: T.text1, width: '100%',
                        }}
                    />
                </div>

                <div style={{ width: 1, height: 20, background: T.border }} />

                {/* Type filter */}
                <div className="flex items-center gap-1.5">
                    <Icon name="Filter" size={13} color={T.text3} />
                    <span style={{ fontSize: 12, color: T.text3 }}>Tipo:</span>
                    <select
                        value={filterType}
                        onChange={e => setFilterType(e.target.value as any)}
                        style={{ fontSize: 12, color: T.text2, border: 'none', outline: 'none', background: 'transparent', cursor: 'pointer' }}
                    >
                        <option value="todos">Todos</option>
                        {(Object.keys(TYPE_CFG) as ContractType[]).map(k => (
                            <option key={k} value={k}>{TYPE_CFG[k].label}</option>
                        ))}
                    </select>
                </div>

                <div style={{ width: 1, height: 20, background: T.border }} />

                {/* Status filter */}
                <div className="flex items-center gap-1.5">
                    <span style={{ fontSize: 12, color: T.text3 }}>Status:</span>
                    <select
                        value={filterStatus}
                        onChange={e => setFilterStatus(e.target.value as any)}
                        style={{ fontSize: 12, color: T.text2, border: 'none', outline: 'none', background: 'transparent', cursor: 'pointer' }}
                    >
                        <option value="todos">Todos</option>
                        {(Object.keys(STATUS_CFG) as ContractStatus[]).map(k => (
                            <option key={k} value={k}>{STATUS_CFG[k].label}</option>
                        ))}
                    </select>
                </div>

                <span style={{ fontSize: 12, color: T.text3, marginLeft: 'auto' }}>
                    {filtered.length} contrato{filtered.length !== 1 ? 's' : ''}
                </span>
            </div>

            {/* Table */}
            <div style={{ background: T.bg1, border: `1px solid ${T.border}`, borderRadius: 10, overflow: 'hidden' }}>
                {loading ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '48px 16px', color: T.text3, fontSize: 13 }}>
                        <Icon name="Loader2" size={16} className="animate-spin" /> Carregando contratos…
                    </div>
                ) : loadError ? (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '48px 16px', color: T.red, fontSize: 13 }}>
                        <Icon name="AlertTriangle" size={16} /> {loadError}
                    </div>
                ) : (
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ borderBottom: `1px solid ${T.border}` }}>
                            {['ID', 'Cliente', 'Tipo', 'Valor', 'Vencimento', 'Renovação Auto.', 'Responsável', 'Status'].map(h => (
                                <th key={h} style={{ textAlign: 'left', padding: '10px 16px', fontSize: 11, fontWeight: 600, color: T.text3, textTransform: 'uppercase', letterSpacing: '0.04em', background: T.bg2 }}>
                                    {h}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.length === 0 ? (
                            <tr>
                                <td colSpan={8} style={{ padding: '40px 16px', textAlign: 'center', color: T.text3, fontSize: 13 }}>
                                    Nenhum contrato encontrado.
                                </td>
                            </tr>
                        ) : (
                            filtered.map((c, i) => {
                                const days = daysUntil(c.dataVencimento);
                                const isExpiringSoon = days >= 0 && days <= 30 && c.status !== 'encerrado';
                                return (
                                    <tr
                                        key={c.id}
                                        onClick={() => setSelected(selected?.id === c.id ? null : c)}
                                        style={{
                                            borderBottom: i < filtered.length - 1 ? `1px solid ${T.border}` : 'none',
                                            cursor: 'pointer',
                                            background: selected?.id === c.id ? T.bg2 : 'transparent',
                                            transition: 'background 0.1s',
                                        }}
                                        onMouseEnter={e => { if (selected?.id !== c.id) e.currentTarget.style.background = T.bg0; }}
                                        onMouseLeave={e => { if (selected?.id !== c.id) e.currentTarget.style.background = 'transparent'; }}
                                    >
                                        <td style={{ padding: '12px 16px', fontSize: 12, color: T.text3, fontFamily: 'monospace' }}>{c.id}</td>
                                        <td style={{ padding: '12px 16px', fontSize: 13, fontWeight: 500, color: T.text1 }}>{c.cliente}</td>
                                        <td style={{ padding: '12px 16px' }}>
                                            <Badge label={TYPE_CFG[c.tipo].label} color={TYPE_CFG[c.tipo].color} bg={TYPE_CFG[c.tipo].bg} />
                                        </td>
                                        <td style={{ padding: '12px 16px', fontSize: 13, color: T.text1, fontWeight: 500 }}>
                                            {formatCurrency(c.valor)}
                                            {c.tipo === 'retainer_mensal' && <span style={{ fontSize: 11, color: T.text3 }}>/mês</span>}
                                            {c.tipo === 'suporte' && <span style={{ fontSize: 11, color: T.text3 }}>/mês</span>}
                                        </td>
                                        <td style={{ padding: '12px 16px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                                <span style={{ fontSize: 13, color: T.text1 }}>{formatDate(c.dataVencimento)}</span>
                                                {isExpiringSoon && (
                                                    <span style={{ fontSize: 11, color: T.amber, display: 'flex', alignItems: 'center', gap: 3 }}>
                                                        <Icon name="AlertTriangle" size={11} />
                                                        {days}d
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                                            {c.renovacaoAutomatica
                                                ? <span style={{ color: T.green, display: 'flex', justifyContent: 'center' }}><Icon name="RefreshCw" size={14} /></span>
                                                : <span style={{ color: T.text3, display: 'flex', justifyContent: 'center' }}>—</span>
                                            }
                                        </td>
                                        <td style={{ padding: '12px 16px', fontSize: 13, color: T.text2 }}>{c.responsavel}</td>
                                        <td style={{ padding: '12px 16px' }}>
                                            <Badge
                                                label={STATUS_CFG[c.status].label}
                                                color={STATUS_CFG[c.status].color}
                                                bg={STATUS_CFG[c.status].bg}
                                                icon={STATUS_CFG[c.status].icon}
                                            />
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                    </table>
                )}
            </div>

            {/* Detail panel */}
            {selected && (
                <div style={{ background: T.bg1, border: `1px solid ${T.border}`, borderRadius: 10, padding: '20px 24px' }}>
                    <div className="flex items-start justify-between mb-4">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <Icon name="FileText" size={15} color={T.text3} />
                                <span style={{ fontSize: 12, color: T.text3, fontFamily: 'monospace' }}>{selected.id}</span>
                            </div>
                            <h2 style={{ fontSize: 16, fontWeight: 700, color: T.text1 }}>{selected.cliente}</h2>
                            <p style={{ fontSize: 13, color: T.text3, marginTop: 2 }}>{selected.descricao}</p>
                        </div>
                        <button
                            onClick={() => setSelected(null)}
                            style={{ background: 'none', border: 'none', cursor: 'pointer', color: T.text3, padding: 4 }}
                        >
                            <Icon name="XCircle" size={18} />
                        </button>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 16 }}>
                        {[
                            { label: 'Tipo', value: TYPE_CFG[selected.tipo].label },
                            { label: 'Valor', value: `${formatCurrency(selected.valor)}${selected.tipo !== 'projeto_fixo' ? '/mês' : ''}` },
                            { label: 'Início', value: formatDate(selected.dataInicio) },
                            { label: 'Vencimento', value: formatDate(selected.dataVencimento) },
                            { label: 'Renovação Automática', value: selected.renovacaoAutomatica ? 'Sim' : 'Não' },
                        ].map(({ label, value }) => (
                            <div key={label}>
                                <p style={{ fontSize: 11, color: T.text3, marginBottom: 2, textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 500 }}>{label}</p>
                                <p style={{ fontSize: 13, color: T.text1, fontWeight: 500 }}>{value}</p>
                            </div>
                        ))}
                    </div>

                    {daysUntil(selected.dataVencimento) <= 30 && selected.status !== 'encerrado' && (
                        <div
                            className="flex items-center gap-2 mt-4"
                            style={{ background: T.amberBg, border: `1px solid ${T.amber}30`, borderRadius: 8, padding: '10px 14px' }}
                        >
                            <Icon name="AlertTriangle" size={14} color={T.amber} />
                            <span style={{ fontSize: 13, color: T.amber, fontWeight: 500 }}>
                                Este contrato vence em {daysUntil(selected.dataVencimento)} dia(s).
                                {selected.renovacaoAutomatica ? ' Renovação automática ativada.' : ' Renovação manual necessária.'}
                            </span>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default Contratos;
