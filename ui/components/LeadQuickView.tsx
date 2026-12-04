'use client';

import React from 'react';
import { formatBrPhone, formatTaxId, whatsappUrl } from '@/domains/crm/ui/lib/format';
import { LEAD_STATUSES, type LeadMarket } from '@/domains/crm/domain/lead-management';
import { leadActivitiesRepository, type LeadActivity, ACTIVITY_TYPES } from '@/domains/crm/infra/supabase/lead-activities.repository';
import { errorMessage } from '@/domains/crm/ui/hooks/useLeads';
import { CompanyPeoplePanel } from './CompanyPeoplePanel';
import { CompanyBranchesPanel } from './CompanyBranchesPanel';
import { PanelResizeHandle } from './PanelResizeHandle';
import { Icon } from '@chronokairo/ui';
import { Icon as UiSvgIcon, type IconName as UiSvgIconName } from '@chronokairo/ui';


export interface LeadDetail {
  id: string;
  name: string;
  company: string;
  value: string;
  status: 'Novo' | 'Em Contato' | 'Qualificado' | 'Desqualificado' | 'Convertido';
  email: string;
  phone: string;
  location: string;
  cnpj: string;
  segment: string;
  approach: string;
  source?: string;
  group?: string;
  externalId?: string;
  notes?: string;
  sources?: string[];
  market?: LeadMarket;
  activities: { title: string; time: string; author: string; isLatest?: boolean }[];
}

interface LeadQuickViewProps {
  lead: LeadDetail | null;
  onClose: () => void;
  onDelete: (id: string) => Promise<void>;
  organizationId: string | null;
  onEdit: () => void;
  onConvert?: () => void;
  width?: number;
  onWidthChange?: (width: number) => void;
  onStatusChange: (id: string, status: LeadDetail['status']) => Promise<void>;
}

const EMPTY = <span className="text-on-surface-variant">Não informado</span>;

export const LeadQuickView: React.FC<LeadQuickViewProps> = ({ lead, onClose, onDelete, organizationId, onEdit, onStatusChange, onConvert, width, onWidthChange }) => {
  const [confirmingDelete, setConfirmingDelete] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);
  const [deleteError, setDeleteError] = React.useState<string | null>(null);
  const [activities, setActivities] = React.useState<LeadActivity[]>([]);
  const [activityError, setActivityError] = React.useState('');
  const [historyLoading, setHistoryLoading] = React.useState(false);
  const [summary, setSummary] = React.useState('');
  const [activityType, setActivityType] = React.useState<LeadActivity['type']>('Note');
  const [savingActivity, setSavingActivity] = React.useState(false);
  const [savingStatus, setSavingStatus] = React.useState(false);
  const [statusError, setStatusError] = React.useState('');
  const [panelWidth, setPanelWidth] = React.useState(384);
  const detailWidth = width ?? panelWidth;
  React.useEffect(() => {
    let active = true; setActivities([]); setActivityError('');
    if (!organizationId || !lead) return;
    setHistoryLoading(true);
    leadActivitiesRepository.list(organizationId, lead.id).then(rows => { if (active) setActivities(rows); }).catch(error => { if (active) setActivityError(errorMessage(error, 'Não foi possível carregar o histórico.')); }).finally(() => { if (active) setHistoryLoading(false); });
    return () => { active = false; };
  }, [organizationId, lead?.id]);

  React.useEffect(() => {
    setConfirmingDelete(false);
    setDeleting(false);
    setDeleteError(null);
  }, [lead?.id]);

  if (!lead) return null;

  const handleDelete = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await onDelete(lead.id);
    } catch {
      setDeleteError('Não foi possível excluir (verifique sua permissão).');
      setDeleting(false);
      setConfirmingDelete(false);
    }
  };

  const wa = whatsappUrl(lead.phone);
  const saveActivity = async (event: React.FormEvent) => {
    event.preventDefault(); if (!organizationId) return; setSavingActivity(true); setActivityError('');
    try { const saved = await leadActivitiesRepository.create(organizationId, lead.id, activityType, summary); setActivities(previous => [saved, ...previous]); setSummary(''); }
    catch (error) { setActivityError(errorMessage(error, 'Não foi possível registrar a atividade.')); }
    finally { setSavingActivity(false); }
  };
  const updateStatus = async (status: LeadDetail['status']) => {
    if (!organizationId || status === lead.status) return; setSavingStatus(true); setStatusError('');
    try {
      await onStatusChange(lead.id, status);
      try { const saved = await leadActivitiesRepository.create(organizationId, lead.id, 'Note', `Status: ${lead.status} → ${status}`); setActivities(previous => [saved, ...previous]); }
      catch { setStatusError('Status salvo, mas não foi possível registrar a mudança no histórico.'); }
    } catch (error) { setStatusError(errorMessage(error, 'Não foi possível alterar o status.')); }
    finally { setSavingStatus(false); }
  };
  const isHml = /\bHML\b/.test(lead.notes || '');
  const mapsUrl = lead.location
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lead.location)}`
    : null;

  return (
    <aside aria-label="Detalhes do lead" style={{ '--detail-width': `${detailWidth}px` } as React.CSSProperties} className="fixed inset-x-2 bottom-2 top-16 z-30 flex sm:left-auto sm:right-4 sm:w-[min(var(--detail-width),calc(100vw-2rem))] 2xl:relative 2xl:inset-auto 2xl:z-auto 2xl:w-[clamp(280px,var(--detail-width),40vw)] bg-surface border border-outline-variant/60 rounded-2xl flex-col shrink-0 shadow-xl">
      <PanelResizeHandle label="Largura dos detalhes" value={detailWidth} min={280} max={640} defaultValue={384} direction={-1} onChange={onWidthChange ?? setPanelWidth} className="-left-1 hidden sm:block" />
      <div className="p-4 border-b border-outline-variant/60 bg-surface flex justify-between items-start shrink-0 gap-2">
        <div className="min-w-0">
          <h3 className="font-bold text-base text-primary leading-tight">{lead.name}</h3>
          <p className="text-[11px] text-on-surface-variant">{lead.market === 'B2C' ? 'Pessoa física (PF)' : lead.market === 'B2B' ? 'Empresa (B2B)' : 'Carteira não classificada'}</p>
          {lead.company && lead.company !== lead.name && (
            <p className="text-xs text-on-surface-variant font-sans flex items-center gap-1 mt-1">
              <Icon name="Building2" size={14} />
              <span className="truncate">{lead.company}</span>
            </p>
          )}
        </div>
        <button
          onClick={onClose}
          aria-label="Fechar"
          className="p-1 text-on-surface-variant hover:text-primary hover:bg-surface-container rounded-lg transition-colors"
        >
          <Icon name="X" size={16} />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto 2xl:overflow-visible p-4 flex flex-col gap-5">
        {onConvert && <button onClick={onConvert} className="rounded-lg bg-primary px-3 py-2.5 text-xs font-semibold text-on-primary hover:opacity-90">Converter em oportunidade</button>}
        {isHml && (
          <div className="flex gap-2 p-2.5 rounded-xl bg-foreground/10 border border-foreground/30 text-[11px] text-foreground">
            <Icon name="AlertTriangle" size={16} />
            Lead de homologação (HML): contatar somente após validação.
          </div>
        )}

        <div className="flex gap-3">
          <div className="flex-1 bg-surface-container-low p-2.5 rounded-xl border border-outline-variant/40">
            <span className="text-[11px] tabular-nums font-bold text-on-surface-variant block mb-1">Etapa do Funil</span>
            <select aria-label="Status do lead" value={lead.status} disabled={savingStatus} onChange={event => void updateStatus(event.target.value as LeadDetail['status'])} className="w-full text-xs bg-surface-container-low border border-outline-variant rounded p-1">{LEAD_STATUSES.map(status => <option key={status}>{status}</option>)}</select>
          </div>
          <div className="flex-1 bg-surface-container-low p-2.5 rounded-xl border border-outline-variant/40">
            <span className="text-[11px] tabular-nums font-bold text-on-surface-variant block mb-1">Valor Estimado</span>
            <span className="text-xs tabular-nums font-bold text-primary">{lead.value}</span>
          </div>
        </div>
        {statusError && <p role="alert" className="text-xs text-error">{statusError}</p>}

        <Section title="Informações de Contato">
          <Item icon="Phone">
            {wa ? (
              <a className="hover:underline tabular-nums" href={wa} target="_blank" rel="noopener noreferrer">
                {formatBrPhone(lead.phone)}
              </a>
            ) : EMPTY}
          </Item>
          <Item icon="Mail">
            {lead.email ? (
              <a className="hover:underline tabular-nums break-all" href={`mailto:${lead.email}`}>{lead.email}</a>
            ) : EMPTY}
          </Item>
          <Item icon="MapPin">
            {mapsUrl ? (
              <a className="hover:underline" href={mapsUrl} target="_blank" rel="noopener noreferrer">{lead.location}</a>
            ) : EMPTY}
          </Item>
        </Section>

        <hr className="border-outline-variant/40" />

        <Section title={lead.market === 'B2C' ? 'Dados da pessoa' : 'Dados da empresa'}>
          <Field label="CNPJ / CPF" value={lead.cnpj ? <span className="tabular-nums">{formatTaxId(lead.cnpj)}</span> : null} />
          <Field label="Segmento" value={lead.segment || null} />
          <Field label="Solução foco" value={lead.approach || null} />
          <Field label="Origem" value={lead.source || null} />
          {(lead.group || lead.externalId) && (
            <Field
              label="Campanha"
              value={[lead.group && `Grupo ${lead.group}`, lead.externalId && `ID ${lead.externalId}`].filter(Boolean).join(' · ')}
            />
          )}
        </Section>
        {!!lead.sources?.length && <Section title="Fontes e turmas"><ul className="list-disc pl-4 space-y-1">{lead.sources.map(source => <li key={source}>{source}</li>)}</ul></Section>}
        {organizationId && lead.market !== 'B2C' && <details className="rounded-xl border border-outline-variant/50 p-3"><summary className="cursor-pointer text-xs font-semibold">Sócios e filiais</summary><div className="mt-4 space-y-5"><CompanyPeoplePanel organizationId={organizationId} leadId={lead.id} /><CompanyBranchesPanel key={`${organizationId}:${lead.id}`} organizationId={organizationId} parent={{ leadId: lead.id }} parentDocument={lead.cnpj} /></div></details>}

        {lead.notes && (
          <>
            <hr className="border-outline-variant/40" />
            <Section title="Observações">
              <p className="text-xs text-on-surface whitespace-pre-line leading-relaxed">{lead.notes}</p>
            </Section>
          </>
        )}

        <hr className="border-outline-variant/40" />

        <div>
          <h4 className="text-xs tabular-nums font-bold text-on-surface-variant mb-3 uppercase tracking-wider">Atividades Recentes</h4>
          <div className="relative pl-4 border-l-2 border-outline-variant/40 space-y-3.5 ml-1">
            {historyLoading && <p className="text-xs">Carregando histórico…</p>}
            {!historyLoading && !activityError && activities.length === 0 && (
              <p className="text-xs text-on-surface-variant">Nenhuma atividade registrada.</p>
            )}
            {activities.map((act, index) => (
              <div key={index} className="relative">
                <div
                  className={`absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full border-2 border-surface ${
                    index === 0 ? 'bg-primary' : 'bg-outline-variant'
                  }`}
                />
                <p className="text-xs text-primary font-semibold">{act.summary}</p>
                <p className="text-[11px] text-on-surface-variant tabular-nums mt-0.5">{new Date(act.created_at).toLocaleString('pt-BR')} · {ACTIVITY_LABELS[act.type]}</p>
              </div>
            ))}
          </div>
          <form onSubmit={saveActivity} className="flex flex-col gap-2 mt-4">
            <select aria-label="Tipo de atividade" className="rounded border border-outline-variant bg-surface-container-low p-2 text-xs" value={activityType} disabled={savingActivity} onChange={event => setActivityType(event.target.value as LeadActivity['type'])}>{ACTIVITY_TYPES.map(type => <option value={type} key={type}>{ACTIVITY_LABELS[type]}</option>)}</select>
            <textarea aria-label="Resumo da atividade" placeholder="Registre uma interação ou próxima ação" required rows={2} className="rounded border border-outline-variant bg-surface-container-low p-2 text-xs" value={summary} disabled={savingActivity} onChange={event => setSummary(event.target.value)} />
            <button disabled={savingActivity || !organizationId} className="rounded bg-primary text-on-primary p-2 text-xs disabled:opacity-50">{savingActivity ? 'Registrando…' : 'Registrar atividade'}</button>
          </form>
          {activityError && <p role="alert" className="text-xs text-error mt-2">{activityError}</p>}
        </div>
      </div>

      <div className="p-3 border-t border-outline-variant/60 bg-surface shrink-0 flex flex-col gap-2">
        <button onClick={onEdit} disabled={deleting || savingStatus} className="h-8 rounded-xl border border-outline-variant text-primary text-xs font-bold">Editar lead</button>
        {deleteError && (
          <p className="text-[11px] text-error font-semibold">{deleteError}</p>
        )}
        {confirmingDelete ? (
          <>
            <p className="text-xs text-primary">
              Excluir <span className="font-bold">{lead.name}</span>? Esta ação não pode ser desfeita.
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmingDelete(false)}
                disabled={deleting}
                className="flex-1 h-8 border border-outline-variant text-primary rounded-xl text-xs font-semibold hover:bg-surface-container transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 h-8 bg-error text-on-error rounded-xl text-xs font-bold hover:opacity-90 transition-all shadow-2xs disabled:opacity-50"
              >
                {deleting ? 'Excluindo…' : 'Confirmar exclusão'}
              </button>
            </div>
          </>
        ) : (
          <div className="flex gap-2">
            {wa ? (
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 h-8 bg-primary text-on-primary rounded-xl text-xs font-bold hover:opacity-90 transition-all shadow-2xs flex items-center justify-center gap-1.5"
              >
                <Icon name="MessageSquare" size={16} />
                WhatsApp
              </a>
            ) : (
              <button disabled className="flex-1 h-8 bg-surface-container text-on-surface-variant rounded-xl text-xs font-bold cursor-not-allowed">
                Sem telefone
              </button>
            )}
            <button
              onClick={() => setConfirmingDelete(true)}
              title="Excluir lead"
              aria-label="Excluir lead"
              className="h-8 w-10 shrink-0 border border-error/40 text-error rounded-xl text-xs font-bold hover:bg-error/10 transition-colors flex items-center justify-center"
            >
              <Icon name="Trash2" size={16} />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
const ACTIVITY_LABELS: Record<LeadActivity['type'], string> = { Call: 'Ligação', Meeting: 'Reunião', Email: 'E-mail', Note: 'Nota', Task: 'Tarefa' };

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div>
    <h4 className="text-xs tabular-nums font-bold text-on-surface-variant mb-2.5 uppercase tracking-wider">{title}</h4>
    <div className="space-y-2.5 text-xs">{children}</div>
  </div>
);

const Item = ({ icon, children }: { icon: UiSvgIconName; children: React.ReactNode }) => (
  <div className="flex items-start gap-2.5 text-primary">
    <UiSvgIcon name={icon} size="1em" className="text-on-surface-variant text-[16px] shrink-0" />
    <div className="min-w-0">{children}</div>
  </div>
);

const Field = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div>
    <span className="block text-[10px] tabular-nums font-bold uppercase text-on-surface-variant">{label}</span>
    <span className="text-primary">{value ?? EMPTY}</span>
  </div>
);
