import Fastify from 'fastify';
import { randomUUID } from 'node:crypto';
import { runPipeline } from './orchestrator.js';
import type { AgentJob } from './types.js';

const app = Fastify({ logger: true });
const jobs = new Map<string, AgentJob>();

app.post('/v1/legal-business/jobs', async (req, reply) => {
  const body = req.body as any;
  const id = randomUUID();
  const job: AgentJob = {
    id,
    tenantId: body?.tenant_id ?? 'default',
    artistId: body?.artist_id ?? 'default',
    status: 'draft',
    intake: body?.intake ?? {},
    artifacts: []
  };
  jobs.set(id, job);
  return reply.code(201).send({ id, status: 'draft' });
});

app.get('/v1/legal-business/jobs/:jobId', async (req, reply) => {
  const { jobId } = req.params as { jobId: string };
  const job = jobs.get(jobId);
  return job ? job : reply.code(404).send({ error: 'not_found' });
});

app.post('/v1/legal-business/jobs/:jobId/run', async (req, reply) => {
  const { jobId } = req.params as { jobId: string };
  const job = jobs.get(jobId);
  if (!job) return reply.code(404).send({ error: 'not_found' });
  const result = await runPipeline(job);
  return reply.code(202).send(result);
});

const PORT = Number(process.env.PORT ?? 3000);
if (process.env.NODE_ENV !== 'test') {
  app.listen({ port: PORT, host: '0.0.0.0' }).catch(err => {
    app.log.error(err);
    process.exit(1);
  });
}

export { app };
