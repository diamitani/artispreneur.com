import type { AgentJob } from './types.js';

export const PIPELINE = [
  'audit_readiness', 'validate_metadata', 'schedule_rollout', 'draft_editorial_pitch', 'execute_drop_week'
] as const;

export async function runPipeline(job: AgentJob, invokeStage?: (stage: string) => Promise<void>) {
  if (!job.id || !job.tenantId) throw new Error('Job must be tenant-scoped.');
  for (const stage of PIPELINE) {
    if (invokeStage) await invokeStage(stage);
  }
  job.status = 'completed';
  job.nextAction = {
    action: 'Review generated deliverables and confirm single next win',
    desk: 'release',
    deadlineDays: 3
  };
  return job;
}
