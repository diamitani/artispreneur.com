import type { AgentJob } from './types.js';

export const PIPELINE = [
  'transcribe_lyrics', 'engineer_hooks', 'develop_calendar', 'script_treatments', 'package_social_assets'
] as const;

export async function runPipeline(job: AgentJob, invokeStage?: (stage: string) => Promise<void>) {
  if (!job.id || !job.tenantId) throw new Error('Job must be tenant-scoped.');
  for (const stage of PIPELINE) {
    if (invokeStage) await invokeStage(stage);
  }
  job.status = 'completed';
  job.nextAction = {
    action: 'Review generated deliverables and confirm single next win',
    desk: 'content',
    deadlineDays: 3
  };
  return job;
}
