> **Legacy document (pre-Cloudflare).** Describes the old Fastify/Vercel runtime. Kept for history. Where it conflicts with `../../covenant.md` or `cloudflare/README.md`, those win.

# Integration Notes — Artist Success Orchestrator

## Harness Binding
This agent package conforms to the Artispreneur Multi-Agent System (AGENTS_MASTER.md).
- **Orchestrator Parent:** `artist-success-orchestrator`
- **Web App Desk:** `Executive Orchestration`
- **Output Schema:** Conforms to `schemas/agent-output.schema.json`

## Invocation Example
```typescript
import { runPipeline } from './src/orchestrator.js';

const result = await runPipeline({
  jobId: 'uuid',
  tenantId: 'tenant-123',
  artistId: 'artist-456',
  intake: { intent: 'Execute Artist Success Orchestrator task' }
});
console.log(result.nextAction);
```
