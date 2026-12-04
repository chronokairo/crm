"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { LeadsHeader } from './LeadsHeader';
import { LeadsTable, LeadRow, toLeadRow } from './LeadsTable';
import { LeadQuickView } from './LeadQuickView';
import { useLeads } from '@/domains/crm/ui/hooks/useLeads';
import { LeadForm } from './LeadForm';
import { LeadConversionDialog } from './LeadConversionDialog';
import { Icon } from '@chronokairo/ui';

export const CrmLayout: React.FC = () => {
  const { leads, loading, error, deleteLead, refresh, saveLead, changeStatus, organizationId } = useLeads();
  const leadRows = useMemo(() => leads.map(toLeadRow), [leads]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null | undefined>(undefined);
  const [converting,setConverting]=useState(false);
  const [detailWidth, setDetailWidth] = useState(384);
  const selectedLead = leadRows.find(lead => lead.id === selectedId) || null;

  useEffect(() => {
    setSelectedId(null); setEditingId(undefined);
  }, [organizationId]);

  return (
    <div className="flex flex-col gap-4 min-h-full min-w-0">
      {/* Breadcrumb Header */}
      <div className="flex items-center gap-2 text-slate-400 text-xs tabular-nums">
        <span className="hover:text-foreground cursor-pointer transition-colors font-bold">CRM</span>
        <Icon name="ChevronRight" size={14} />
        <span className="text-on-surface font-bold">Lead Discovery</span>
      </div>

      <LeadsHeader onCreate={() => setEditingId(null)} onRefresh={() => void refresh()} disabled={loading || !organizationId} />
      {!loading && !organizationId && <p role="alert" className="text-sm text-on-surface-variant">Entre na sua conta e selecione uma organização para trabalhar com leads.</p>}

      {/* Content Split Layout */}
      <div className="flex flex-1 items-start gap-4 min-h-0 min-w-0">
        <LeadsTable
          key={organizationId || 'anonymous'}
          organizationId={organizationId}
          onRetry={() => void refresh()}
          onCreate={() => setEditingId(null)}
          leads={leadRows}
          loading={loading}
          error={error}
          selectedLeadId={selectedLead?.id || null}
          onSelectLead={(lead) => setSelectedId(lead.id)}
        />
        <LeadQuickView
          width={detailWidth}
          onWidthChange={setDetailWidth}
          lead={selectedLead}
          key={selectedId}
          organizationId={organizationId}
          onClose={() => setSelectedId(null)}
          onEdit={() => setEditingId(selectedId)}
          onConvert={() => setConverting(true)}
          onStatusChange={changeStatus}
          onDelete={async (id) => {
            await deleteLead(id);
            setSelectedId(null);
          }}
        />
      </div>
      {editingId !== undefined && <LeadForm key={editingId || 'new'} leads={leads} lead={leads.find(lead => lead.id === editingId)} onClose={() => setEditingId(undefined)} onSave={async (payload, id) => { const saved = await saveLead(payload, id); setSelectedId(saved.id); }} />}
      {converting&&selectedId&&<LeadConversionDialog lead={leads.find(l=>l.id===selectedId)!} leads={leads} onClose={()=>setConverting(false)} onDone={()=>{setConverting(false);void refresh();}}/>}
    </div>
  );
};
