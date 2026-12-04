'use client';
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { T, typography, spacing, borderRadius, shadows, transitions } from '@chronokairo/ui';
import { Button } from '@chronokairo/ui';
import { Card } from '@chronokairo/ui';
import { Input } from '@chronokairo/ui';
import { EmptyState } from '@chronokairo/ui';
import { PageHeader } from '@chronokairo/ui';
import { trafficLeadsApi, type TrafficLead } from '@/domains/crm/application/trafficLeads.api';
import { Icon, ExternalLink, Loader2, MessageCircle, Phone } from '@chronokairo/ui';

// ── Helpers ───────────────────────────────────────────────────────────────────
const STATUS_STYLES: Record<string, React.CSSProperties> = {
  'Novo': { color: T.info, background: T.infoBg },
  'Em Contato': { color: T.warning, background: T.warningBg },
  'Qualificado': { color: T.success, background: T.successBg },
  'Convertido': { color: T.purple, background: T.purpleBg },
  'Perdido': { color: T.danger, background: T.dangerBg },
};

const ORIGIN_STYLES: Record<string, React.CSSProperties> = {
  'Formulário': { color: T.info, background: T.infoBg },
  'Instagram': { color: T.purple, background: T.purpleBg },
  'Facebook': { color: T.info, background: T.infoBg },
  'Google Ads': { color: T.warning, background: T.warningBg },
  'WhatsApp': { color: T.success, background: T.successBg },
};

const ALL_STATUSES = ['Todos Status', 'Novo', 'Em Contato', 'Qualificado', 'Convertido', 'Perdido'];
const ALL_ORIGINS = ['Todas Origens', 'Formulário', 'Instagram', 'Facebook', 'Google Ads', 'WhatsApp'];
const ALL_UNITS = ['Todas Unidades', 'Unidade Central', 'Unidade Norte', 'Unidade Sul'];
const ALL_PERIODS = ['Todos os dias', 'Hoje', 'Últimos 7 dias', 'Últimos 30 dias', 'Últimos 90 dias'];
const ALL_SORTS = ['Mais recentes', 'Mais antigos', 'Nome A–Z', 'Nome Z–A'];
const PER_PAGE_OPTS = [10, 25, 50];

const SL: React.CSSProperties = {
  ...typography.caption,
  color: T.text3,
  fontWeight: '500',
  letterSpacing: '0.06em',
  textTransform: 'uppercase',
};

// ── Origin icon ───────────────────────────────────────────────────────────────
function OriginIcon({ origin }: { origin: string }) {
  const s = { width: 10, height: 10, flexShrink: 0 } as React.CSSProperties;
  if (origin === 'Instagram') return <Icon name="Camera" style={s} />;
  if (origin === 'Facebook') return <Icon name="ThumbsUp" style={s} />;
  if (origin === 'WhatsApp') return <Icon name="MessageCircle" style={s} />;
  if (origin === 'Google Ads') return <Icon name="Globe" style={s} />;
  return <Icon name="Filter" style={s} />;  // Formulário
}

// ── Origin badge ──────────────────────────────────────────────────────────────
function OriginBadge({ origin }: { origin: string }) {
  const style = ORIGIN_STYLES[origin] ?? { color: T.text2, background: T.bg2 };
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: spacing.xs, fontSize: 11, fontWeight: 500, padding: `${spacing.xs} ${spacing.sm}`, borderRadius: borderRadius.lg, ...style }}>
      <OriginIcon origin={origin} />
      {origin}
    </span>
  );
}

// ── Lead avatar (first initial + channel color) ───────────────────────────────
function LeadAvatar({ name, origin }: { name: string; origin: string }) {
  const style = ORIGIN_STYLES[origin] ?? { color: T.text2, background: T.bg2 };
  const initials = name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
  return (
    <div style={{
      width: 32, height: 32, borderRadius: borderRadius.md, background: style.background,
      color: style.color as string, display: 'flex', alignItems: 'center',
      justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0,
    }}>
      {initials}
    </div>
  );
}

// ── KPI card ──────────────────────────────────────────────────────────────────
function KpiCard({ label, value, icon, bg, fg }: { label: string; value: number | string; icon: React.ReactNode; bg: string; fg: string }) {
  return (
    <div style={{ background: T.bg1, border: `1px solid ${T.border}`, borderRadius: borderRadius.lg, padding: spacing.lg, display: 'flex', flexDirection: 'column', gap: spacing.lg, boxShadow: shadows.card }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ width: 28, height: 28, borderRadius: borderRadius.md, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', color: fg }}>
          {icon}
        </div>
      </div>
      <div>
        <p style={{ fontSize: 22, fontWeight: 600, color: T.text1, lineHeight: 1 }}>{value}</p>
        <p style={{ fontSize: 11, fontWeight: 500, color: T.text3, marginTop: spacing.xs }}>{label}</p>
      </div>
    </div>
  );
}

// ── Select ────────────────────────────────────────────────────────────────────
function Select({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        style={{
          appearance: 'none', WebkitAppearance: 'none',
          padding: '7px 30px 7px 10px', borderRadius: borderRadius.md,
          border: `1px solid ${T.border}`, background: T.bg1,
          fontSize: 12, color: T.text1, cursor: 'pointer', outline: 'none',
        }}
      >
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
      <Icon name="ChevronDown" size={12} color={T.text3} style={{ position: 'absolute', right: 8, pointerEvents: 'none' }} />
    </div>
  );
}

// ── Component ─────────────────────────────────────────────────────────────────
const Leads: React.FC = () => {
  const [leads, setLeads] = useState<TrafficLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('Todos Status');
  const [origin, setOrigin] = useState('Todas Origens');
  const [unit, setUnit] = useState('Todas Unidades');
  const [period, setPeriod] = useState('Últimos 7 dias');
  const [sort, setSort] = useState('Mais recentes');
  const [perPage, setPerPage] = useState(25);
  const [page, setPage] = useState(1);
  const [lastUpdated, setLastUpdated] = useState(new Date().toLocaleTimeString('pt-BR'));

  const loadLeads = useCallback(async () => {
    setLoading(true);
    try {
      const data = await trafficLeadsApi.list();
      setLeads(data);
    } catch (err) {
      console.error('Erro ao carregar leads:', err);
    } finally {
      setLoading(false);
      setLastUpdated(new Date().toLocaleTimeString('pt-BR'));
    }
  }, []);

  useEffect(() => { loadLeads(); }, [loadLeads]);

  const filtered = useMemo(() => {
    let list = [...leads];
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(l => l.name.toLowerCase().includes(q) || l.email.toLowerCase().includes(q) || l.phone.includes(q));
    }
    if (status !== 'Todos Status') list = list.filter(l => l.status === status);
    if (origin !== 'Todas Origens') list = list.filter(l => l.origin === origin);
    if (unit !== 'Todas Unidades') list = list.filter(l => l.unit === unit);
    if (period === 'Hoje') {
      const today = new Date().toISOString().slice(0, 10);
      list = list.filter(l => l.date === today);
    } else if (period === 'Últimos 7 dias') {
      const c = new Date(); c.setDate(c.getDate() - 7);
      list = list.filter(l => new Date(l.date) >= c);
    } else if (period === 'Últimos 30 dias') {
      const c = new Date(); c.setDate(c.getDate() - 30);
      list = list.filter(l => new Date(l.date) >= c);
    } else if (period === 'Últimos 90 dias') {
      const c = new Date(); c.setDate(c.getDate() - 90);
      list = list.filter(l => new Date(l.date) >= c);
    }
    list.sort((a, b) => {
      if (sort === 'Mais recentes') return b.date.localeCompare(a.date);
      if (sort === 'Mais antigos') return a.date.localeCompare(b.date);
      if (sort === 'Nome A–Z') return a.name.localeCompare(b.name, 'pt-BR');
      if (sort === 'Nome Z–A') return b.name.localeCompare(a.name, 'pt-BR');
      return 0;
    });
    return list;
  }, [leads, search, status, origin, unit, period, sort]);

  // KPI counts from all leads (not filtered, for overview)
  const kpi = useMemo(() => ({
    total: leads.length,
    novo: leads.filter(l => l.status === 'Novo').length,
    emContato: leads.filter(l => l.status === 'Em Contato').length,
    qualificado: leads.filter(l => l.status === 'Qualificado').length,
    convertido: leads.filter(l => l.status === 'Convertido').length,
  }), [leads]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const pageData = filtered.slice((page - 1) * perPage, page * perPage);
  const resetPage = () => setPage(1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: spacing.md }}>
      {/* ── Header ── */}
      <PageHeader
        icon={<Icon name="Users" size={18} />}
        title="Leads"
        subtitle="Leads capturados via landing pages e formulários"
        actions={
          <div style={{ display: 'flex', alignItems: 'center', gap: spacing.sm }}>
            <span style={{ fontSize: 11, color: T.text3 }}>Atualizado: {lastUpdated}</span>
            <button
              onClick={loadLeads}
              disabled={loading}
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                fontSize: 12, fontWeight: 500, color: T.text2,
                padding: `spacing.sm $spacing.md`, borderRadius: borderRadius.md,
                border: `1px solid ${T.border}`, background: T.bg1,
                cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.6 : 1,
                transition: 'background 0.2s'
              }}
              onMouseEnter={(e: React.MouseEvent) => { if (!loading) (e.currentTarget as HTMLElement).style.background = T.bg2; }}
              onMouseLeave={(e: React.MouseEvent) => ((e.currentTarget as HTMLElement).style.background = T.bg1)}
            >
              <Icon name="RefreshCw" size={13} strokeWidth={1.8} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
              Atualizar
            </button>
          </div>
        }
      />

      {/* ── KPI row ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
        <KpiCard label="Total de Leads" value={kpi.total} icon={<Icon name="Users" size={14} strokeWidth={1.8} />} bg={T.accentBg} fg={T.text1} />
        <KpiCard label="Novos" value={kpi.novo} icon={<Icon name="AlertCircle" size={14} strokeWidth={1.8} />} bg={T.infoBg} fg={T.info} />
        <KpiCard label="Em Contato" value={kpi.emContato} icon={<Icon name="Clock" size={14} strokeWidth={1.8} />} bg={T.warningBg} fg={T.warning} />
        <KpiCard label="Qualificados" value={kpi.qualificado} icon={<Icon name="TrendingUp" size={14} strokeWidth={1.8} />} bg={T.successBg} fg={T.success} />
        <KpiCard label="Convertidos" value={kpi.convertido} icon={<Icon name="CheckCircle" size={14} strokeWidth={1.8} />} bg={T.purpleBg} fg={T.purple} />
      </div>

      {/* ── Filters ── */}
      <div style={{ background: T.bg1, border: `1px solid ${T.border}`, borderRadius: borderRadius.lg, padding: '14px 18px', marginBottom: spacing.lg }}>
        <p style={{ ...SL, marginBottom: spacing.md }}>Filtros</p>
        <div className="flex flex-wrap gap-2">
          <div style={{ position: 'relative', flex: '1 1 220px' }}>
            <Icon name="Search" size={13} color={T.text3} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
            <input
              type="text"
              placeholder="Buscar por nome, email, telefone…"
              value={search}
              onChange={e => { setSearch(e.target.value); resetPage(); }}
              style={{ width: '100%', boxSizing: 'border-box', padding: `\${spacing.sm} \${spacing.md} 7px 30px`, borderRadius: borderRadius.md, border: `1px solid ${T.border}`, background: T.bg1, fontSize: 12, color: T.text1, outline: 'none' }}
            />
          </div>
          <Select value={status} onChange={v => { setStatus(v); resetPage(); }} options={ALL_STATUSES} />
          <Select value={origin} onChange={v => { setOrigin(v); resetPage(); }} options={ALL_ORIGINS} />
          <Select value={unit} onChange={v => { setUnit(v); resetPage(); }} options={ALL_UNITS} />
          <Select value={period} onChange={v => { setPeriod(v); resetPage(); }} options={ALL_PERIODS} />
        </div>
        <div className="flex gap-2 mt-2">
          <Select value={sort} onChange={v => { setSort(v); resetPage(); }} options={ALL_SORTS} />
        </div>
      </div>

      {/* ── Table ── */}
      <div style={{ background: T.bg1, border: `1px solid ${T.border}`, borderRadius: borderRadius.lg, overflow: 'hidden' }}>
        {/* Table header bar */}
        <div className="flex items-center justify-between" style={{ padding: '12px 18px', borderBottom: `1px solid ${T.border}` }}>
          <p style={{ fontSize: 13, fontWeight: 600, color: T.text1 }}>
            Lista de Leads
            <span style={{ fontSize: 11, fontWeight: 400, color: T.text3, marginLeft: 6 }}>({filtered.length} resultado{filtered.length !== 1 ? 's' : ''})</span>
          </p>
          <div className="flex items-center gap-2">
            <span style={{ ...SL }}>Por página:</span>
            <Select value={String(perPage)} onChange={v => { setPerPage(Number(v)); resetPage(); }} options={PER_PAGE_OPTS.map(String)} />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table style={{ width: '100%', minWidth: 820, borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: T.bg0 }}>
                {['Lead', 'Contato', 'Interesse', 'Status', 'Origem', 'Data', 'Ações'].map(h => (
                  <th key={h} style={{ ...SL, padding: `spacing.sm $spacing.lg`, textAlign: 'left', whiteSpace: 'nowrap', borderBottom: `1px solid ${T.border}` }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageData.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: '52px 16px', textAlign: 'center', color: T.text3, fontSize: 13 }}>
                    Nenhum lead encontrado com os filtros aplicados.
                  </td>
                </tr>
              ) : pageData.map((lead: TrafficLead, idx: number) => (
                <tr
                  key={lead.id}
                  style={{ borderBottom: idx === pageData.length - 1 ? 'none' : `1px solid ${T.border}` }}
                  onMouseEnter={(e: React.MouseEvent) => ((e.currentTarget as HTMLElement).style.background = T.bg0)}
                  onMouseLeave={(e: React.MouseEvent) => ((e.currentTarget as HTMLElement).style.background = 'transparent')}
                >
                  {/* Lead */}
                  <td style={{ padding: `${spacing.sm} ${spacing.lg}` }}>
                    <div className="flex items-center gap-2">
                      <LeadAvatar name={lead.name} origin={lead.origin} />
                      <div>
                        <p style={{ fontSize: 13, fontWeight: 600, color: T.text1 }}>{lead.name.split(' ')[0]}</p>
                        <p style={{ fontSize: 11, color: T.text3, marginTop: spacing.xs }}>{lead.name.split(' ').slice(1).join(' ')}</p>
                      </div>
                    </div>
                  </td>

                  {/* Contact */}
                  <td style={{ padding: `${spacing.sm} ${spacing.lg}` }}>
                    <div className="flex items-center gap-1 mb-1" style={{ fontSize: 12, color: T.text2 }}>
                      <Icon name="Mail" size={11} strokeWidth={1.6} color={T.text3} />
                      <span style={{ maxWidth: 190, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{lead.email}</span>
                    </div>
                    <div className="flex items-center gap-1" style={{ fontSize: 11, color: T.text3 }}>
                      <Icon name="Phone" size={11} strokeWidth={1.6} />
                      {lead.phone}
                    </div>
                  </td>

                  {/* Interest */}
                  <td style={{ padding: `${spacing.sm} ${spacing.lg}` }}>
                    <p style={{ fontSize: 13, fontWeight: 500, color: T.text1 }}>{lead.interest}</p>
                    <p style={{ fontSize: 11, color: T.text3, marginTop: spacing.xs }}>{lead.unit}</p>
                  </td>

                  {/* Status */}
                  <td style={{ padding: `${spacing.sm} ${spacing.lg}`, whiteSpace: 'nowrap' }}>
                    <span style={{ fontSize: 11, fontWeight: 500, padding: '3px 9px', borderRadius: borderRadius.lg, ...STATUS_STYLES[lead.status] }}>
                      {lead.status}
                    </span>
                  </td>

                  {/* Origin */}
                  <td style={{ padding: `${spacing.sm} ${spacing.lg}`, whiteSpace: 'nowrap' }}>
                    <OriginBadge origin={lead.origin} />
                  </td>

                  {/* Date */}
                  <td style={{ padding: `${spacing.sm} ${spacing.lg}`, whiteSpace: 'nowrap', fontSize: 12, color: T.text2 }}>
                    {lead.date}
                  </td>

                  {/* Actions */}
                  <td style={{ padding: `${spacing.sm} ${spacing.lg}`, whiteSpace: 'nowrap' }}>
                    <div className="flex items-center gap-1">
                      {([
                        { icon: MessageCircle, title: 'Mensagem' },
                        { icon: Phone, title: 'Ligar' },
                        { icon: ExternalLink, title: 'Ver detalhes' },
                      ] as const).map(({ icon: Icon, title }) => (
                        <button key={title} title={title}
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: borderRadius.sm, border: `1px solid ${T.border}`, background: T.bg1, cursor: 'pointer', color: T.text3 }}
                          onMouseEnter={(e: React.MouseEvent) => { (e.currentTarget as HTMLElement).style.background = T.bg2; (e.currentTarget as HTMLElement).style.color = T.text1; }}
                          onMouseLeave={(e: React.MouseEvent) => { (e.currentTarget as HTMLElement).style.background = T.bg1; (e.currentTarget as HTMLElement).style.color = T.text3; }}
                        >
                          <Icon size={12} strokeWidth={1.6} />
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between" style={{ padding: '10px 18px', borderTop: `1px solid ${T.border}`, background: T.bg0 }}>
            <span style={{ fontSize: 11, color: T.text3 }}>
              {(page - 1) * perPage + 1}–{Math.min(page * perPage, filtered.length)} de {filtered.length}
            </span>
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1)
                .filter(p => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                .reduce<(number | '…')[]>((acc: (number | '…')[], p: number, i: number, arr: number[]) => {
                  if (i > 0 && (p as number) - (arr[i - 1] as number) > 1) acc.push('…');
                  acc.push(p);
                  return acc;
                }, [])
                .map((p, i) =>
                  p === '…' ? (
                    <span key={`e${i}`} style={{ fontSize: 12, color: T.text3, padding: '0 4px' }}>…</span>
                  ) : (
                    <button key={p} onClick={() => setPage(p as number)}
                      style={{
                        minWidth: 28, height: 28, borderRadius: borderRadius.sm, fontSize: 12, cursor: 'pointer',
                        border: `1px solid ${p === page ? T.accent : T.border}`,
                        background: p === page ? T.accent : T.bg1,
                        color: p === page ? '#fff' : T.text2,
                        fontWeight: p === page ? 500 : 400,
                      }}
                    >{p}</button>
                  )
                )}
            </div>
            <span style={{ fontSize: 11, color: T.text3 }}>Pág. {page}/{totalPages}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default Leads;


