> **Legacy document (pre-Cloudflare).** Describes the old Fastify/Vercel runtime. Kept for history. Where it conflicts with `../../covenant.md` or `cloudflare/README.md`, those win.

# Architecture

```mermaid
flowchart LR
  U[Artist/Manager] --> W[Artispreneur Web Intake]
  W --> A[EPK API / Job Store]
  A --> O[EPK Orchestrator]
  O --> I[Intake Compiler]
  O --> M[Music Metadata + Analysis]
  O --> S[Social Analyst]
  O --> P[Press/Link Analyst]
  I --> C[Enhanced Dossier]
  M --> C
  S --> C
  P --> C
  C --> B[Bio Writer]
  C --> D[Design Director]
  B --> R[EPK Renderer]
  D --> R
  R --> Q[Quality Reviewer]
  Q --> X[Preview Assets: HTML/PDF]
  X --> G{Artist Approval}
  G -->|approved| V[Vercel Deployment]
  G -->|not approved| W
```

## Bounded workflow

1. Validate `epk-intake.schema.json`; create a job and immutable input snapshot.
2. Compile submission into `master.md` and normalize source/link registry.
3. Run independent enrichment tasks with per-source timeout, rate-limit handling, consent checks, and provenance capture.
4. Resolve source conflicts and create `enhanced.md`.
5. Generate bios and design tokens based on template and audience.
6. Produce HTML from a template and PDF from the same HTML/CSS source.
7. Validate links, accessibility, content policy, provenance, and print rendering.
8. Save preview artifacts. Require an approval event to publish or deploy.

## Backend integration

The frontend calls the OpenAPI endpoints. Store jobs, artifacts, artifact provenance, consent, source connections, and approvals in your backend. Store asset bytes in object storage, not the database. All vendor API calls run from server-side workers; the browser only receives signed upload/download URLs and sanitized preview data.

## Suggested tables

- `epk_jobs(id, tenant_id, artist_id, status, purpose, template, input_snapshot_uri, created_at, updated_at)`
- `epk_artifacts(id, job_id, type, version, uri, checksum, visibility, created_at)`
- `epk_claims(id, job_id, field_path, value_json, status, provenance_id, visibility)`
- `epk_provenance(id, job_id, source_type, source_url, retrieved_at, connector, confidence, raw_uri)`
- `epk_connections(id, tenant_id, provider, encrypted_token_ref, scopes, expires_at)`
- `epk_approvals(id, job_id, action, approved_by, approved_at, payload_hash)`
- `epk_deployments(id, job_id, provider, preview_url, production_url, status)`

Apply tenant-scoped row-level security and service-role-only access to provider secrets.
