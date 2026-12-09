import type { EpkJob } from './types.js';
export const PIPELINE = ['validate_intake','compile_master','enrich_music','enrich_social','analyze_links','compile_enhanced','build_discography','generate_bios','generate_design_system','render_html','render_pdf','quality_review'] as const;
export async function runEpkPipeline(job: EpkJob, invoke: (stage: string, job: EpkJob) => Promise<void>) {
  if (!job.id || !job.tenantId) throw new Error('Job must be tenant-scoped.');
  for (const stage of PIPELINE) await invoke(stage, job);
  return { jobId: job.id, status: 'ready_for_approval', nextAction: 'Request preview approval; deployment remains disabled until approved.' };
}
