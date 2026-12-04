import type { OpportunityEntity } from '@/domains/crm/infra/supabase/opportunities.repository';
export type PipelineStage = { id: string; pipeline_id: string; default_win_probability: number };
export function pipelineSummary(opportunities: OpportunityEntity[], pipelineId: string | undefined, stages: PipelineStage[]) {
  const deals = pipelineId ? opportunities.filter(o => o.pipeline_id === pipelineId) : [];
  const open = deals.filter(o => o.status === 'Open');
  return {
    deals, open,
    won: deals.filter(o => o.status === 'Won').length,
    lost: deals.filter(o => o.status === 'Lost').length,
    openValue: open.reduce((sum, o) => sum + Number(o.value || 0), 0),
    weightedValue: open.reduce((sum, o) => sum + Number(o.value || 0) * (o.win_probability ?? stages.find(s => s.id === o.stage_id)?.default_win_probability ?? 0) / 100, 0),
    unassigned: open.filter(o => !stages.some(s => s.id === o.stage_id && s.pipeline_id === pipelineId)),
  };
}
