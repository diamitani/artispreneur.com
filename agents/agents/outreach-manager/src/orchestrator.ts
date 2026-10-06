import type { AgentJob } from './types.js';

export const PIPELINE = [
  'ingest_contacts', 'segment_pipeline', 'establish_cadence', 'draft_followups', 'enforce_compliance'
] as const;

export async function runPipeline(job: AgentJob, invokeStage?: (stage: string) => Promise<void>) {
  if (!job.id || !job.tenantId) throw new Error('Job must be tenant-scoped.');
  for (const stage of PIPELINE) {
    if (invokeStage) await invokeStage(stage);
  }
  job.status = 'completed';
  job.nextAction = {
    action: 'Review generated deliverables and confirm single next win',
    desk: 'crm',
    deadlineDays: 3
  };
  return job;
}
