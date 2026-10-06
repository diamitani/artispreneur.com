import { describe, it, expect } from 'vitest';
import { runPipeline } from '../src/orchestrator.js';
import type { AgentJob } from '../src/types.js';

describe('Artist Success Orchestrator Pipeline', () => {
  it('executes pipeline and enforces Single Next Win', async () => {
    const job: AgentJob = {
      id: 'test-job-uuid',
      tenantId: 'tenant-001',
      artistId: 'artist-001',
      status: 'draft',
      intake: { intent: 'Test execution' },
      artifacts: []
    };

    const completed = await runPipeline(job);
    expect(completed.status).toBe('completed');
    expect(completed.nextAction).toBeDefined();
    expect(completed.nextAction?.action).toBeTruthy();
    expect(completed.nextAction?.deadlineDays).toBeGreaterThan(0);
  });
});
