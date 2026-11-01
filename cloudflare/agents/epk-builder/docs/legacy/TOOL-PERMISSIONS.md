> **Legacy document (pre-Cloudflare).** Describes the old Fastify/Vercel runtime. Kept for history. Where it conflicts with `../../covenant.md` or `cloudflare/README.md`, those win.

# Tool and Permission Matrix

| Tool / integration | Use | Minimum permission | Write behavior | Guardrail |
|---|---|---:|---|---|
| Submission compiler | Normalize form/files | Workspace read | Artifact write | Validated schema only |
| Object storage | Read uploads/write artifacts | Job-scoped signed URLs | Write artifacts | Malware scan and content-type allowlist |
| LLM provider | Structured analysis/writing | Server API key | None outside job artifacts | JSON schema output; no secret/tool access |
| Composio/MCP connectors | Authorized source access | Per-provider OAuth scopes | Read by default | Explicit artist/workspace connection; timestamps/provenance |
| Spotify API | Artist/track metadata | App token/OAuth where needed | Read | Rate limiting, cache, source attribution |
| Social providers | Profile/public metrics | Authorized scopes | Read | Never bypass platform access controls |
| Press/web fetcher | Analyze submitted URLs | Allowlisted outbound fetch | Read | SSRF protection, size/time limits, robots/terms compliance |
| Canva | Optional design export | Explicit connected account | Create/export only after approval | Never overwrite a design by default |
| PDF renderer | HTML-to-PDF | Local isolated worker | Artifact write | Block remote CSS/scripts; deterministic rendering |
| Vercel | Preview/production deploy | Scoped project token | Deployment | Approval required; preview first; production confirmation |

All tools require a correlation ID (`job_id`), audit event, timeout, structured errors, and a retry policy. External side effects require an approved action token bound to job, action, artifact hash, and destination.
