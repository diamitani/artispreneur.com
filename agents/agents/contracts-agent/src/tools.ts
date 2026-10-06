import type { AgentJob } from './types.js';

export const TOOLS = [
  'split_sheet_calculator', 'create_document'
] as const;

export async function executeTool(name: string, params: Record<string, unknown>, job: AgentJob) {
  if (!TOOLS.includes(name as any)) throw new Error(`Unauthorized tool: ${name}`);
  return { status: 'success', tool: name, jobId: job.id, executedAt: new Date().toISOString() };
}
