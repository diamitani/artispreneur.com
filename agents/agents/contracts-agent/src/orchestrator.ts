import type { AgentJob } from './types.js';

export const PIPELINE = [
  'intake_contract', 'extract_clauses', 'audit_red_flags', 'validate_splits', 'assemble_deliverable', 'safety_gate'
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
