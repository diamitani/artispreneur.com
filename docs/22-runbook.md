# 22 — Runbook & Incident Response

> **Status**: `draft`  
> **Owner**: Engineering / Ops  
> **Last updated**: 2026-09-29  
> **WAF pillar**: Operational Excellence, Reliability

---

## 1. Deployment

### Production Deploy (Vercel)

```bash
# Automatic: every push to `main` deploys via Vercel Git Integration.
# Manual: if needed, deploy from CLI:
npx vercel --prod
```

**Pre-deploy checklist:**
- [ ] CI pipeline passes (lint + typecheck + build)
- [ ] No Sentry high-severity alerts open
- [ ] Stripe webhook endpoint verified active
- [ ] Supabase migrations applied to production

### Database Migrations

```bash
# Check which migrations are present in production (read-only):
psql "$SUPABASE_DB_URL" -f scripts/db/verify-schema.sql

# Connect to production Supabase
supabase db push --db-url "$SUPABASE_DB_URL"

# Or apply a specific migration:
psql "$SUPABASE_DB_URL" -f supabase/migrations/NNN_name.sql
```

**Rules:**
1. Migrations are additive and rerunnable (`CREATE TABLE IF NOT EXISTS`, `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`)
2. Never drop columns or tables without a deprecation migration first
3. Test every migration on a branch database before production
4. Several historical migration pairs share a numeric prefix (for example `044_agent_files.sql` + `044_computer_paid_meter.sql`, and `052_lock_down_anon_exposure.sql` + `052_storage_addons.sql`). Do **not** rename applied migrations; verify and apply every file explicitly when checking by prefix.

---

## 2. Rollback

### Application Rollback (Vercel)

```bash
# List recent deployments
npx vercel ls

# Promote a previous deployment to production
npx vercel promote <deployment-url>
```

Or use the Vercel Dashboard → Deployments → "..." → Promote to Production.

**Rollback SLA:** < 5 minutes (Vercel instant promotion).

### Database Rollback

Supabase PITR (Point-in-Time Recovery):
1. Dashboard → Settings → Database → Backups → Point-in-Time Recovery
2. Select a timestamp before the bad migration
3. Restore to a new project, verify, then swap connection strings

**RPO (Recovery Point Objective):** 24h (daily backups) → upgrade to 5-minute PITR on paid Supabase plan.  
**RTO (Recovery Target Objective):** 8h manual → 15 minutes with automated restore scripts.

---

## 3. Backup Strategy

| Data | Backup method | Frequency | Retention |
|---|---|---|---|
| Postgres (profiles, catalog, desks) | Supabase automated backups | Daily | 7 days (free), 30 days (Pro) |
| Supabase Storage (artist assets) | S3-compatible, replicated | Continuous | As long as stored |
| Stripe data (payments, subscriptions) | Stripe retains all data | Real-time | Indefinite |
| Git repository | GitHub | Every push | Indefinite |
| Environment secrets | Vercel environment variables | Versioned | Current |

**Action required:** Enable Supabase PITR (Pro plan, $25/mo) before accepting paid users.

---

## 4. Monitoring & Alerts

### Health Check

```
GET /api/health → 200 OK (public, no auth)
```

Set up uptime monitoring (UptimeRobot, Better Stack, or Vercel Checks) hitting `/api/health` every 60 seconds.

### Alert Channels

| Severity | Channel | Response time |
|---|---|---|
| **Sev-1** (site down, payments broken) | Sentry + SMS/PagerDuty | < 1 hour |
| **Sev-2** (feature degraded, elevated errors) | Sentry + Slack | < 4 hours |
| **Sev-3** (cosmetic, non-blocking) | Sentry backlog | Next business day |

### Key Metrics to Monitor

- **Error rate**: Sentry → Alerts → When 5xx rate > 1% for 5 minutes
- **API latency**: Vercel → Observability → p95 response time
- **Stripe webhook failures**: Stripe Dashboard → Webhooks → Failed events
- **AI spend**: Token budget table → daily aggregation vs. cost cap
- **Signup funnel**: PostHog → signup → intake → first_desk → checkout

---

## 5. Incident Response

### Triage Template

```
**Incident**: [Brief title]
**Severity**: Sev-1 / Sev-2 / Sev-3
**Impact**: [Who is affected, how many users]
**Timeline**: [When it started, when detected]
**Status**: Investigating / Identified / Resolved
**Root cause**: [TBD / determined]
**Resolution**: [What was done]
**Action items**: [Prevent recurrence]
```

### Escalation Path

1. **First responder** (engineer on-call): Investigate, contain, communicate
2. **Founder** (Patrick): Notified on all Sev-1, approves customer communication
3. **External**: Stripe support, Supabase support, Vercel support as needed

### Post-Incident

Every Sev-1 and Sev-2 gets a blameless postmortem within 48 hours:
1. What happened?
2. What was the impact?
3. How was it detected?
4. What was the root cause?
5. What prevented faster detection/resolution?
6. What will we change? (with timeline and owner)

---

## 6. Secret Rotation

| Secret | Rotation | Method |
|---|---|---|
| Supabase service role key | On compromise | Supabase Dashboard → Settings → API |
| Stripe secret key | On compromise | Stripe Dashboard → API Keys → Roll |
| Stripe webhook secret | On compromise or endpoint change | Stripe Dashboard → Webhooks |
| AI Gateway key | On compromise | Vercel AI Gateway → Settings |
| Sentry auth token | Annual or on compromise | Sentry → Settings → Auth Tokens |

**Rules:**
- Never commit secrets to Git (`.env.local` is `.gitignore`d)
- Never log secret values (lib/env.ts validates presence only)
- Never expose secrets to the client bundle (only `NEXT_PUBLIC_*` vars are client-safe)
- Rotate immediately on any suspected compromise + postmortem

---

## 7. On-Call Schedule

**Phase 1 (pre-funding):** Founder-on-call. Patrick monitors Sentry alerts via email/Slack.

**Phase 2 (post-funding):** Engineering rotation with PagerDuty or Opsgenie. 1-week rotations.
