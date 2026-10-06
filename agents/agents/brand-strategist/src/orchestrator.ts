import type { AgentJob } from './types.js';

export const PIPELINE = [
  'discover_narrative', 'craft_positioning', 'design_visual_system', 'create_brand_assets', 'audit_design_taste'
] as const;

export async function runPipeline(job: AgentJob, invokeStage?: (stage: string) => Promise<void>) {
  if (!job.id || !job.tenantId) throw new Error('Job must be tenant-scoped.');
  for (const stage of PIPELINE) {
    if (invokeStage) await invokeStage(stage);
  }
  job.status = 'completed';
  job.nextAction = {
    action: 'Review generated deliverables and confirm single next win',
    desk: 'brand',
    deadlineDays: 3
  };
  return job;
}
