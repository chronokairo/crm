'use client';
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { T, typography, spacing, borderRadius, shadows, transitions } from '@chronokairo/ui';
import { Button } from '@chronokairo/ui';
import { Card } from '@chronokairo/ui';
import { Input } from '@chronokairo/ui';
import { EmptyState } from '@chronokairo/ui';
import { PageHeader } from '@chronokairo/ui';
import { usePermissions } from '@chronokairo/auth';
import {
    getClientes, deleteCliente,
    type Cliente, type ClienteTipo,
} from '@/domains/crm/application/clientes.service';
import ClienteFormModal from '@/domains/crm/infra/http/ClienteFormModal';
import { Icon, ChevronDown, TrendingUp, MoreVertical, Calendar, CreditCard, Mail, Phone, Users, ShieldCheck, Briefcase } from '@chronokairo/ui';

const STATUS_COLORS: Record<string, string> = {
    'Prospecção': T.info,
    'Reunião': T.accent,
    'Proposta': T.purple,
    'Negociação': T.warning,
    'Contrato': T.success,
    'Perdido': T.danger,
};

const ALL_STATUS = ['Todos', 'Prospecção', 'Reunião', 'Proposta', 'Negociação', 'Contrato', 'Perdido'];
const ALL_ORIGENS = ['Todas Origens', 'Indicação', 'Site', 'Rede social', 'Evento', 'Outro'];
const ALL_SORTS = ['Mais recentes', 'Maior faturamento', 'Nome A–Z'];

const displayName = (c: Cliente) => c.tipo === 'PJ' ? (c.nomeFantasia || c.nomeCompleto) : c.nomeCompleto;
const displayDoc = (c: Cliente) => c.tipo === 'PJ' ? c.cnpj : c.cpf;

const fmt = (v: number) =>
    v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });

// ── Sub-components ─────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
    const color = STATUS_COLORS[status ?? ''] ?? T.text3;
    return (
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10px] font-black uppercase tracking-widest transition-all hover:scale-105"
            style={{
                borderColor: `${color}30`,
                color,
                background: `${color}05`,
                ...typography.micro,
                letterSpacing: '0.1em'
            }}>
            <div className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
            {status}
        </div>
    );
}

function TipoBadge({ tipo }: { tipo: ClienteTipo }) {
    const isPF = tipo === 'PF';
    const color = isPF ? T.warning : T.info;
    return (
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-[9px] font-black uppercase tracking-tighter"
            style={{
                color,
                background: `${color}15`,
                ...typography.caption,
                letterSpacing: '0.05em'
            }}>
            {isPF ? <Icon name="User" size={10} /> : <Icon name="Building2" size={10} />}
            {isPF ? 'Pessoa Física' : 'Pessoa Jurídica'}
        </div>
    );
}

function ClientAvatar({ name, size = 40 }: { name: string; size?: number }) {
    const initials = (name || '').split(' ').slice(0, 2).map(w => w?.[0] ?? '').join('').toUpperCase();
    return (
        <div className="rounded-2xl flex items-center justify-center font-black tracking-tighter shrink-0 shadow-sm"
            style={{
                width: size,
                height: size,
                background: `linear-gradient(135deg, ${T.bg2} 0%, ${T.bg3} 100%)`,
                color: T.text1,
                ...typography.h3,
                fontSize: size * 0.35,
                border: `1px solid ${T.border}`,
                borderRadius: borderRadius.lg,
                letterSpacing: '0.05em'
            }}>
            {initials}
        </div>
    );
}

// ── Detail drawer ─────────────────────────────────────────────────────────────
function ClientDrawer({ client, allClientes, onClose, onEdit, onDelete, canDelete }: { client: Cliente; allClientes: Cliente[]; onClose: () => void; onEdit: () => void; onDelete: () => void; canDelete: boolean }) {
    const [confirmDelete, setConfirmDelete] = useState(false);
    const nome = displayName(client);
    const docStr = displayDoc(client);
    const addr = client.endereco;
    const hasAddr = addr.rua || addr.cidade;

    const linkedPF = client.tipo === 'PJ' && client.responsavelId
        ? allClientes.find(c => c.id === client.responsavelId) : null;
    const linkedPJs = client.tipo === 'PF' && client.empresaIds.length > 0
        ? allClientes.filter(c => client.empresaIds.includes(c.id)) : [];

    return (
        <div className="fixed inset-0 z-[100] flex justify-end animate-in fade-in duration-300" onClick={onClose}>
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
            <div className="relative w-full max-w-[480px] h-full bg-(--bg1) border-l shadow-[0_0_50px_rgba(0,0,0,0.3)] animate-in slide-in-from-right duration-500 overflow-y-auto"
                style={{ borderColor: T.border }} onClick={e => e.stopPropagation()}>

                {/* Header Profile */}
                <div className="p-8 border-b relative overflow-hidden" style={{ borderColor: T.border, background: `linear-gradient(135deg, ${T.bg1} 0%, ${T.bg0} 100%)` }}>
                    <div className="absolute top-0 right-0 p-4">
                        <button onClick={onClose} className="p-2 rounded-xl hover:bg-(--bg2) text-(--text3) transition-all">
                            <X size={20} />
                        </button>
                    </div>

                    <div className="flex flex-col items-center text-center gap-4 mt-4">
                        <ClientAvatar name={nome} size={80} />
                        <div>
                            <h2 className="text-2xl font-black tracking-tight" style={{ color: T.text1 }}>{nome}</h2>
                            <div className="flex items-center justify-center gap-3 mt-2">
                                <TipoBadge tipo={client.tipo} />
                                <StatusBadge status={(client.status ?? '') as string} />
                            </div>
                            {docStr && <p className="text-xs font-black uppercase tracking-widest opacity-30 mt-3" style={{ color: T.text3 }}>{docStr}</p>}
                        </div>
                    </div>
                </div>

                <div className="p-8 space-y-8 pb-32">
                    {/* Primary Actions */}
                    <div className="grid grid-cols-2 gap-4">
                        <button onClick={onEdit} className="flex items-center justify-center gap-2 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all bg-foreground text-white shadow-lg shadow-foreground/20">
                            <Icon name="Pencil" size={14} /> Editar Perfil
                        </button>
                        {canDelete ? (
                            !confirmDelete ? (
                                <button onClick={() => setConfirmDelete(true)} className="flex items-center justify-center gap-2 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all border border-foreground/20 text-foreground hover:bg-foreground/10">
                                    <Icon name="Trash2" size={14} /> Remover
                                </button>
                            ) : (
                                <div className="flex gap-2">
                                    <button onClick={onDelete} className="flex-1 py-4 rounded-2xl font-black text-xs uppercase tracking-widest bg-foreground text-white">Confirmar</button>
                                    <button onClick={() => setConfirmDelete(false)} className="flex-1 py-4 rounded-2xl font-black text-xs uppercase tracking-widest bg-(--bg2) text-(--text2)">Voltar</button>
                                </div>
                            )
                        ) : (
                            <div className="flex items-center justify-center gap-2 py-4 rounded-2xl font-black text-xs uppercase tracking-widest border border-outline-variant/40 text-on-surface-variant opacity-70">
                                <Icon name="ShieldCheck" size={14} /> Remoção restrita a admin
                            </div>
                        )}
                    </div>

                    {/* Contact Grid */}
                    <div className="grid grid-cols-1 gap-4">
                        <h4 className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40 mb-2" style={{ color: T.text3 }}>Intelligence Hub</h4>
                        <div className="grid grid-cols-2 gap-4">
                            <DetailTile icon={Mail} label="E-mail" value={client.email} isLink href={`mailto:${client.email}`} />
                            <DetailTile icon={Phone} label="Telefone" value={client.phone} />
                        </div>
                        {client.origemCadastro && <DetailTile icon={TrendingUp} label="Origem de Entrada" value={client.origemCadastro} />}
                    </div>

                    {/* Linked Records */}
                    {client.tipo === 'PJ' && client.responsavel && (
                        <div className="space-y-4">
                            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40" style={{ color: T.text3 }}>Key Stakeholder</h4>
                            <div className="p-6 rounded-3xl border bg-(--bg2) space-y-4" style={{ borderColor: T.border }}>
                                <div className="flex items-center gap-4">
                                    <div className="w-10 h-10 rounded-2xl bg-foreground/10 text-foreground flex items-center justify-center">
                                        <Icon name="ShieldCheck" size={20} />
                                    </div>
                                    <div>
                                        <p className="text-sm font-black tracking-tight" style={{ color: T.text1 }}>{client.responsavel.nome}</p>
                                        <p className="text-[10px] font-black uppercase tracking-widest opacity-40" style={{ color: T.text3 }}>{client.responsavel.cargo || 'Responsável'}</p>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4 pt-4 border-t" style={{ borderColor: T.border }}>
                                    <div>
                                        <p className="text-[9px] font-black uppercase tracking-widest opacity-30" style={{ color: T.text3 }}>E-mail</p>
                                        <p className="text-[11px] font-bold truncate" style={{ color: T.text1 }}>{client.responsavel.email || '—'}</p>
                                    </div>
                                    <div>
                                        <p className="text-[9px] font-black uppercase tracking-widest opacity-30" style={{ color: T.text3 }}>Phone</p>
                                        <p className="text-[11px] font-bold" style={{ color: T.text1 }}>{client.responsavel.telefone || '—'}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Financial / Project Summary */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="p-6 rounded-3xl border bg-(--bg2)" style={{ borderColor: T.border }}>
                            <div className="flex items-center gap-2 mb-3">
                                <Icon name="DollarSign" size={16} className="text-foreground" />
                                <span className="text-[10px] font-black uppercase tracking-widest opacity-40" style={{ color: T.text3 }}>Lifetime Value</span>
                            </div>
                            <p className="text-xl font-black" style={{ color: T.text1 }}>{fmt(client.faturamento || 0)}</p>
                        </div>
                        <div className="p-6 rounded-3xl border bg-(--bg2)" style={{ borderColor: T.border }}>
                            <div className="flex items-center gap-2 mb-3">
                                <Icon name="Briefcase" size={16} className="text-foreground" />
                                <span className="text-[10px] font-black uppercase tracking-widest opacity-40" style={{ color: T.text3 }}>Active Projects</span>
                            </div>
                            <p className="text-xl font-black" style={{ color: T.text1 }}>{client.projetos?.length || 0}</p>
                        </div>
                    </div>

                    {/* Address & Notes */}
                    <div className="space-y-6">
                        {hasAddr && (
                            <div className="space-y-2">
                                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40" style={{ color: T.text3 }}>Physical Location</h4>
                                <div className="flex items-start gap-3 p-4 rounded-2xl bg-(--bg2)" style={{ color: T.text1 }}>
                                    <Icon name="MapPin" size={16} className="mt-1 opacity-40" />
                                    <p className="text-xs font-medium leading-relaxed">
                                        {[addr.rua, addr.numero, addr.bairro, addr.cidade, addr.estado].filter(Boolean).join(', ')}
                                        {addr.cep && <span className="block mt-1 font-black opacity-30">CEP {addr.cep}</span>}
                                    </p>
                                </div>
                            </div>
                        )}

                        {client.observacoes && (
                            <div className="space-y-2">
                                <h4 className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40" style={{ color: T.text3 }}>Strategic Notes</h4>
                                <div className="p-6 rounded-3xl bg-foreground/5 border border-foreground/10 text-xs font-medium leading-relaxed italic" style={{ color: T.text2 }}>
                                    &quot;{client.observacoes}&quot;
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

const DetailTile = ({ icon: Icon, label, value, isLink, href }: any) => (
    <div className="p-4 rounded-2xl bg-(--bg2) border" style={{ borderColor: T.border }}>
        <div className="flex items-center gap-2 mb-2">
            <Icon size={12} className="opacity-40" style={{ color: T.text1 }} />
            <span className="text-[9px] font-black uppercase tracking-widest opacity-30" style={{ color: T.text3 }}>{label}</span>
        </div>
        {isLink ? (
            <a href={href} className="text-[11px] font-bold text-foreground hover:underline truncate block">{value || '—'}</a>
        ) : (
            <p className="text-[11px] font-bold truncate" style={{ color: T.text1 }}>{value || '—'}</p>
        )}
    </div>
);

// ── States ──────────────────────────────────────────────────────────────────────
type PageState = 'loading' | 'error' | 'denied' | 'empty' | 'ready';

// ── Main page ──────────────────────────────────────────────────────────────────
export default function Clientes() {
    const [clientes, setClientes] = useState<Cliente[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('Todos');
    const [origem, setOrigem] = useState('Todas Origens');
    const [sort, setSort] = useState('Mais recentes');
    const [selected, setSelected] = useState<Cliente | null>(null);
    const [showModal, setShowModal] = useState(false);
    const [editingClient, setEditingClient] = useState<Cliente | null>(null);
    const { isAdmin, isOwner } = usePermissions();
    const canDelete = isAdmin || isOwner;

    const pageState: PageState = useMemo(() => {
        if (loading) return 'loading';
        if (error) return 'error';
        if (clientes.length === 0) return 'empty';
        return 'ready';
    }, [loading, error, clientes.length]);

    const loadClientes = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const list = await getClientes();
            setClientes(list);
        } catch (e: any) {
            const msg = e?.message ?? 'Erro ao carregar clientes.';
            if (msg.includes('não autenticado') || msg.includes('organization')) {
                setError('Acesso negado. Faça login e selecione uma organização.');
            } else {
                setError(msg || 'Erro ao carregar clientes. Verifique a conexão.');
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { loadClientes(); }, [loadClientes]);

    const filtered = useMemo(() => {
        let list = [...clientes];
        if (search.trim()) {
            const q = search.toLowerCase();
            list = list.filter(c =>
                displayName(c).toLowerCase().includes(q) ||
                c.nomeCompleto.toLowerCase().includes(q) ||
                (c.email ?? '').toLowerCase().includes(q) ||
                (c.origemCadastro ?? '').toLowerCase().includes(q)
            );
        }
        if (status !== 'Todos') list = list.filter(c => c.status === status);
        if (origem !== 'Todas Origens') list = list.filter(c => (c.origemCadastro ?? '') === origem);
        if (sort === 'Maior faturamento') list.sort((a, b) => (b.faturamento ?? 0) - (a.faturamento ?? 0));
        else if (sort === 'Nome A–Z') list.sort((a, b) => displayName(a).localeCompare(displayName(b)));
        else list.sort((a, b) => (b.since ?? '').localeCompare(a.since ?? ''));
        return list;
    }, [search, status, origem, sort, clientes]);

    const emNegociacao = clientes.filter(c => ['Prospecção', 'Reunião', 'Proposta', 'Negociação'].includes(c.status ?? '')).length;
    const contrato = clientes.filter(c => c.status === 'Contrato').length;
    const pf = clientes.filter(c => c.tipo === 'PF').length;
    const pj = clientes.filter(c => c.tipo === 'PJ').length;

    const handleDeleteClient = async (c: Cliente) => {
        if (!canDelete) return;
        try { await deleteCliente(c.id); setSelected(null); loadClientes(); } catch (e) { }
    };

    const handleEditClient = (c: Cliente) => {
        setEditingClient(c);
        setSelected(null);
        setShowModal(true);
    };

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
            {/* Page Header */}
            <PageHeader
                icon={<Icon name="Users" size={18} />}
                title="Clientes"
                subtitle="Base de dados de clientes"
            />

            {/* Control Panel */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, flexWrap: 'wrap', padding: `${spacing.md} ${spacing.lg}`, borderRadius: borderRadius.lg, border: `1px solid ${T.border}`, background: T.bg1 }}>

                <div className="flex items-center gap-4">
                    <div style={{ width: 36, height: 36, borderRadius: borderRadius.lg, display: 'flex', alignItems: 'center', justifyContent: 'center', background: T.accentBg }}>
                        <Icon name="Users" size={18} style={{ color: T.accent }} />
                    </div>
                    <div>
                        <h1 style={{ ...typography.display.h2, color: T.text1, margin: 0 }}>Clientes</h1>
                        <p style={{ ...typography.caption, color: T.text3, marginTop: spacing.xs }}>Gestão de clientes PF e PJ</p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <div className="relative group min-w-[240px]">
                        <Icon name="Search" size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-foreground" />
                        <Input
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Pesquisar inteligência..."
                            fullWidth
                            leftIcon={<Icon name="Search" size={14} />}
                            style={{ paddingLeft: '40px' }}
                        />
                    </div>
                    <Button
                        onClick={() => { setEditingClient(null); setShowModal(true); }}
                        size="md"
                        icon={<Icon name="Plus" size={14} />}
                    >
                        Novo Cadastro
                    </Button>
                    <Button
                        onClick={loadClientes}
                        variant="ghost"
                        size="md"
                        icon={<Icon name="RefreshCw" size={18} className={loading ? 'animate-spin' : ''} />}
                    />
                </div>
            </div>

            {/* KPI Metrics */}
            <div className="flex flex-wrap gap-4">
                {[
                    { label: 'Market Base', value: clientes.length, icon: Users, color: '#6366f1' },
                    { label: 'Em Negociação', value: emNegociacao, icon: TrendingUp, color: T.amber },
                    { label: 'Contratos Ativos', value: contrato, icon: ShieldCheck, color: T.green },
                    { label: 'PF / PJ Split', value: `${pf} : ${pj}`, icon: Briefcase, color: T.blue },
                ].map(({ label, value, icon: Icon, color }) => (
                    <div key={label} className="flex-1 min-w-[220px] p-4 border" style={{ background: T.bg1, borderColor: T.border, borderRadius: borderRadius.lg }}>
                        <div className="flex items-center gap-3 mb-4">
                            <div style={{ background: `${color}15`, color }} className="w-10 h-10 rounded-2xl flex items-center justify-center">
                                <Icon size={20} />
                            </div>
                        </div>
                        <p className="text-[10px] font-black uppercase tracking-widest opacity-40 mb-1" style={{ color: T.text3 }}>{label}</p>
                        <h3 className="text-2xl font-black tracking-tight" style={{ color: T.text1 }}>{value}</h3>
                    </div>
                ))}
            </div>

            {/* Main List Container */}
            <div className="rounded-xl border overflow-hidden" style={{ background: T.bg1, borderColor: T.border }}>
                <div className="p-4 border-b flex items-center justify-between" style={{ borderColor: T.border }}>
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-foreground/10 text-foreground flex items-center justify-center">
                            <Icon name="Filter" size={18} />
                        </div>
                        <h2 className="text-lg font-black tracking-tight" style={{ color: T.text1 }}>Market Database</h2>
                    </div>
                    <div className="flex items-center gap-3">
                        <select value={status} onChange={e => setStatus(e.target.value)} className="text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-xl border bg-(--bg1) outline-none" style={{ borderColor: T.border, color: T.text2 }}>
                            {ALL_STATUS.map(o => <option key={o}>{o}</option>)}
                        </select>
                        <select value={sort} onChange={e => setSort(e.target.value)} className="text-[10px] font-black uppercase tracking-widest px-3 py-1.5 rounded-xl border bg-(--bg1) outline-none" style={{ borderColor: T.border, color: T.text2 }}>
                            {ALL_SORTS.map(o => <option key={o}>{o}</option>)}
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr style={{ background: T.bg0 }}>
                                <th className="px-8 py-4 text-[10px] font-black uppercase tracking-widest opacity-50" style={{ color: T.text1 }}>Identidade / Cadastro</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest opacity-50" style={{ color: T.text1 }}>Canal de Contato</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest opacity-50 text-center" style={{ color: T.text1 }}>Modelo</th>
                                <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest opacity-50 text-center" style={{ color: T.text1 }}>Status CRM</th>
                                <th className="px-8 py-4" />
                            </tr>
                        </thead>
                        <tbody>
                            {pageState === 'loading' ? (
                                <tr>
                                    <td colSpan={5} className="py-20 text-center">
                                        <div className="flex flex-col items-center gap-4">
                                            <Icon name="Loader2" size={32} className="animate-spin text-foreground" />
                                            <p className="text-xs font-black uppercase tracking-[0.2em] opacity-30" style={{ color: T.text3 }}>Sincronizando Base...</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : pageState === 'error' ? (
                                <tr>
                                    <td colSpan={5} className="py-20 text-center">
                                        <div className="flex flex-col items-center gap-4 max-w-md mx-auto">
                                            <div className="w-16 h-16 rounded-2xl flex items-center justify-center" style={{ background: `${T.danger}15` }}>
                                                {error?.includes('Acesso negado') ? (
                                                    <Icon name="ShieldOff" size={32} style={{ color: T.danger }} />
                                                ) : (
                                                    <Icon name="AlertTriangle" size={32} style={{ color: T.danger }} />
                                                )}
                                            </div>
                                            <p className="text-sm font-bold" style={{ color: T.text1 }}>
                                                {error?.includes('Acesso negado') ? 'Acesso Negado' : 'Erro ao Carregar'}
                                            </p>
                                            <p className="text-xs" style={{ color: T.text3 }}>{error}</p>
                                            <Button
                                                onClick={loadClientes}
                                                variant="ghost"
                                                size="md"
                                                icon={<Icon name="RefreshCw" size={14} />}
                                            >
                                                Tentar Novamente
                                            </Button>
                                        </div>
                                    </td>
                                </tr>
                            ) : pageState === 'empty' ? (
                                <tr>
                                    <td colSpan={5}>
                                        <div style={{ textAlign: 'center', padding: spacing.xxl }}>
                                            <Icon name="Search" size={48} color={T.text3} style={{ marginBottom: spacing.md, opacity: 0.3 }} />
                                            <p style={typography.sans.body}>Nenhum cliente encontrado</p>
                                            <p style={{ ...typography.caption, color: T.text3 }}>Comece adicionando um novo cliente</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : filtered.map((c) => (
                                <tr key={c.id} onClick={() => setSelected(c)} className="border-b last:border-0 hover:bg-(--bg0) transition-all group cursor-pointer" style={{ borderColor: T.bg3 }}>
                                    <td className="px-8 py-6">
                                        <div className="flex items-center gap-4">
                                            <ClientAvatar name={displayName(c)} />
                                            <div className="min-w-[200px]">
                                                <p className="font-black text-sm tracking-tight mb-1" style={{ color: T.text1 }}>{displayName(c)}</p>
                                                <span className="text-[10px] font-bold opacity-40 uppercase tracking-tighter" style={{ color: T.text3 }}>{displayDoc(c) || 'Doc N/A'}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-6">
                                        <div className="flex flex-col gap-1">
                                            <div className="flex items-center gap-2 text-xs font-medium" style={{ color: T.text2 }}>
                                                <Icon name="Mail" size={12} className="opacity-40" /> {c.email || '—'}
                                            </div>
                                            <div className="flex items-center gap-2 text-[10px] font-black opacity-30" style={{ color: T.text3 }}>
                                                <Icon name="Phone" size={10} /> {c.phone || '—'}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-6 text-center">
                                        <div className="flex justify-center">
                                            <TipoBadge tipo={c.tipo} />
                                        </div>
                                    </td>
                                    <td className="px-6 py-6 text-center">
                                        <div className="flex justify-center">
                                            <StatusBadge status={(c.status ?? '') as string} />
                                        </div>
                                    </td>
                                    <td className="px-8 py-6 text-right">
                                        <button className="p-2.5 rounded-xl hover:bg-(--bg2) transition-all text-gray-400 group-hover:text-foreground">
                                            <Icon name="ExternalLink" size={18} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            {selected && (
                <ClientDrawer
                    client={selected}
                    allClientes={clientes}
                    onClose={() => setSelected(null)}
                    onEdit={() => handleEditClient(selected)}
                    onDelete={() => handleDeleteClient(selected)}
                    canDelete={canDelete}
                />
            )}

            {showModal && (
                <ClienteFormModal
                    editing={editingClient}
                    allClientes={clientes}
                    onClose={() => { setShowModal(false); setEditingClient(null); }}
                    onSaved={() => { setShowModal(false); setEditingClient(null); loadClientes(); }}
                />
            )}
        </div>
    );
}

function X({ size, className }: any) {
    return <Icon name="Plus" size={size} className={className} style={{ transform: 'rotate(45deg)' }} />;
}

