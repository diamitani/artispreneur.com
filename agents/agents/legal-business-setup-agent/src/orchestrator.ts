import type { AgentJob } from './types.js';

export const PIPELINE = [
  'audit_business_readiness', 'structure_entity', 'guide_ein', 'setup_pro_affiliation', 'protect_royalties', 'finalize_checklist'
] as const;

export async function runPipeline(job: AgentJob, invokeStage?: (stage: string) => Promise<void>) {
  if (!job.id || !job.tenantId) throw new Error('Job must be tenant-scoped.');
  for (const stage of PIPELINE) {
    if (invokeStage) await invokeStage(stage);
  }
  job.status = 'completed';
  job.nextAction = {
    action: 'Review generated deliverables and confirm single next win',
    desk: 'business',
    deadlineDays: 3
  };
  return job;
}
