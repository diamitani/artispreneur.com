import Fastify from 'fastify';
import { randomUUID } from 'node:crypto';
const app = Fastify({ logger: true });
const jobs = new Map<string, unknown>();
app.post('/v1/epk/jobs', async (request, reply) => { const id = randomUUID(); const body = request.body; jobs.set(id, { id, status: 'draft', input: body }); return reply.code(201).send({ id, status: 'draft' }); });
app.get('/v1/epk/jobs/:jobId', async (request, reply) => { const job = jobs.get((request.params as {jobId:string}).jobId); return job ? job : reply.code(404).send({ error: 'not_found' }); });
app.post('/v1/epk/jobs/:jobId/run', async (request, reply) => { const id=(request.params as {jobId:string}).jobId; if(!jobs.has(id)) return reply.code(404).send({error:'not_found'}); return { id, status: 'queued', pipeline: 'validate → compile → enrich → render → quality review' }; });
app.listen({ port: Number(process.env.PORT ?? 3000), host: '0.0.0.0' });
