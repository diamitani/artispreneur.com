import type { AgentJob } from './types.js';

export const PIPELINE = [
  'analyze_story_angle', 'draft_press_release', 'query_media_directory', 'craft_personalized_pitches', 'audit_outbound_quality'
] as const;

export async function runPipeline(job: AgentJob, invokeStage?: (stage: string) => Promise<void>) {
  if (!job.id || !job.tenantId) throw new Error('Job must be tenant-scoped.');
  for (const stage of PIPELINE) {
    if (invokeStage) await invokeStage(stage);
  }
  job.status = 'completed';
  job.nextAction = {
    action: 'Review generated deliverables and confirm single next win',
    desk: 'promotion',
    deadlineDays: 3
  };
  return job;
}
