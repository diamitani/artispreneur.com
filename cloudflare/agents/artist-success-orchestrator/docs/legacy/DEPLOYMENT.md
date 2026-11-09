> **Legacy document (pre-Cloudflare).** Describes the old Fastify/Vercel runtime. Kept for history. Where it conflicts with `../../covenant.md` or `cloudflare/README.md`, those win.

# Deployment Runbook — Artist Success Orchestrator

## Prerequisites
- Node.js >= 20.x
- PostgreSQL / Supabase with RLS enabled
- Environment variables configured per `.env.example`

## Verification Steps
1. Run manifest validation:
   ```bash
   pnpm validate:manifests
   ```
2. Run test suite:
   ```bash
   pnpm test
   ```
3. Build TypeScript bundle:
   ```bash
   pnpm build
   ```
4. Package skills archive:
   ```bash
   pnpm package:skills
   ```

## Vercel & Container Deployment
Deploy as serverless functions via Next.js route handlers or standalone Fastify container on ECS / Cloud Run.
