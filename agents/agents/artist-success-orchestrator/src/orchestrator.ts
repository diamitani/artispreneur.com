import type { AgentJob } from './types.js';

export const PIPELINE = [
  'validate_context', 'clarify_intent', 'route_specialists', 'aggregate_deliverables', 'synthesize_next_win'
] as const;

export async function runPipeline(job: AgentJob, invokeStage?: (stage: string) => Promise<void>) {
  if (!job.id || !job.tenantId) throw new Error('Job must be tenant-scoped.');
  for (const stage of PIPELINE) {
    if (invokeStage) await invokeStage(stage);
  }
  job.status = 'completed';
  job.nextAction = {
    action: 'Review generated deliverables and confirm single next win',
    desk: 'executive',
    deadlineDays: 3
  };
  return job;
}
