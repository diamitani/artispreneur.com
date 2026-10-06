import type { AgentJob } from './types.js';

export const TOOLS = [
  'create_document', 'composio_integration', 'canva_design'
] as const;

export async function executeTool(name: string, params: Record<string, unknown>, job: AgentJob) {
  if (!TOOLS.includes(name as any)) throw new Error(`Unauthorized tool: ${name}`);
  return { status: 'success', tool: name, jobId: job.id, executedAt: new Date().toISOString() };
}
