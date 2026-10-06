import type { AgentJob } from './types.js';

export const PIPELINE = [
  'benchmark_career_stage', 'diagnose_bottlenecks', 'formulate_roadmap', 'draft_business_plan', 'commit_weekly_wins'
] as const;

export async function runPipeline(job: AgentJob, invokeStage?: (stage: string) => Promise<void>) {
  if (!job.id || !job.tenantId) throw new Error('Job must be tenant-scoped.');
  for (const stage of PIPELINE) {
    if (invokeStage) await invokeStage(stage);
  }
  job.status = 'completed';
  job.nextAction = {
    action: 'Review generated deliverables and confirm single next win',
    desk: 'strategy',
    deadlineDays: 3
  };
  return job;
}
