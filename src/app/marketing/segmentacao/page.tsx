"use client";

import React, { useEffect, useState } from 'react';
import { useOrganization } from '@/ui/providers/OrganizationProvider';
import { getSegmentationLeads, saveLeadGeography } from '@/infra/supabase/segmentation.repository';
import { SegmentationDashboard } from '@/ui/components/SegmentationDashboard';
import type { Geography, SegmentationLead } from '@/domain/geography';

function OrganizationSegmentation({ organizationId }: { organizationId: string }) {
  const [leads, setLeads] = useState<SegmentationLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true); setError(''); setLeads([]);
    getSegmentationLeads(organizationId).then(data => { if (active) setLeads(data); })
      .catch(cause => { if (active) setError(cause?.message || 'Não foi possível carregar a segmentação.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [organizationId, attempt]);
  const save = async (id: string, geo: Geography) => {
    const updated = await saveLeadGeography(organizationId, id, geo);
    setLeads(previous => previous.map(lead => lead.id === id ? updated : lead));
  };
  return <SegmentationDashboard leads={leads} loading={loading} error={error} onRetry={() => setAttempt(previous => previous + 1)} onSave={save} />;
}

export default function SegmentacaoPage() {
  const { currentOrganizationId, loading } = useOrganization();
  if (!currentOrganizationId) return <p role="status">{loading ? 'Carregando organização…' : 'Selecione uma organização para analisar a carteira.'}</p>;
  return <OrganizationSegmentation key={currentOrganizationId} organizationId={currentOrganizationId} />;
}
