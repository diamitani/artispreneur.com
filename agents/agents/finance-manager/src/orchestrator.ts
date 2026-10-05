import type { AgentJob } from './types.js';

export const PIPELINE = [
  'intake_financials', 'model_budget', 'audit_royalties', 'categorize_expenses', 'calculate_breakeven', 'apply_disclaimers'
] as const;

export async function runPipeline(job: AgentJob, invokeStage?: (stage: string) => Promise<void>) {
  if (!job.id || !job.tenantId) throw new Error('Job must be tenant-scoped.');
  for (const stage of PIPELINE) {
    if (invokeStage) await invokeStage(stage);
  }
  job.status = 'completed';
  job.nextAction = {
    action: 'Review generated deliverables and confirm single next win',
    desk: 'finance',
    deadlineDays: 3
  };
  return job;
}
