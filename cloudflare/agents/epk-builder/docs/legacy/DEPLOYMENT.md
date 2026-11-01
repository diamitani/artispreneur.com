> **Legacy document (pre-Cloudflare).** Describes the old Fastify/Vercel runtime. Kept for history. Where it conflicts with `../../covenant.md` or `cloudflare/README.md`, those win.

# Deployment Guide

## Recommended topology

- **Web:** Next.js on Vercel, calling server-side EPK API routes.
- **API/orchestrator:** Node 20 TypeScript service with queue worker.
- **Database:** Postgres with tenant isolation/RLS.
- **Storage:** S3-compatible bucket or Vercel Blob for uploads/artifacts.
- **Queue:** Durable queue for enrichment/render jobs; use idempotency keys.
- **Observability:** structured logs, traces, error monitoring, and per-job audit events.

## Vercel flow

1. Create a preview deployment for each approved EPK version.
2. Validate preview URL, canonical URL, asset access, and noindex policy.
3. Present the preview to the artist/manager.
4. Store explicit approval linked to the HTML artifact checksum.
5. Promote/deploy to production with a scoped Vercel token.
6. Record deployment ID and URL; preserve prior deployment for rollback.

## Security baseline

- Enforce authentication and tenant authorization on every job/artifact endpoint.
- Use signed uploads with MIME, extension, size, and hash validation.
- Strip EXIF location metadata from public images unless intentionally retained.
- Encrypt sensitive contacts and riders; publish only fields in the approved public allowlist.
- Verify outbound URLs against SSRF rules; do not allow private IP ranges or metadata endpoints.
- Rate limit intake, run, preview, and deployment routes.
- Never pass backend API keys, Vercel tokens, OAuth refresh tokens, or database URLs to client code.
