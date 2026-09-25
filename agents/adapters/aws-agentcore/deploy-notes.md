# AWS AgentCore Deployment Notes (No-Code-Friendly)

## Goal
Run the ROSTR-defined master agent ("Artie") as a persistent runtime on AWS,
with a Hermes-style always-on agent process, so the artist gets a
continuous Claude-Code-like experience rather than a stateless chatbot.

## Steps
1. **Provision:** Launch an AWS AgentCore runtime (or EC2 instance if using
   a raw Hermes deployment) in `us-east-1` (or your preferred region).
2. **Attach identity:** Load `SOUL.md`, `AGENTS.md`, and
   `manifests/*.yaml` as the agent's system context at boot.
3. **Register tools:** Expose each Skill in `skills/` as a callable tool;
   map Supabase table access and the `directory-search` query as scoped
   tool functions (not raw file access).
4. **Connect data plane:** Point the runtime at Supabase using
   `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` from `.env.example`.
5. **Connect backups:** Configure a nightly job (EventBridge + Lambda, or
   a Make.com scenario) that snapshots Supabase → S3 bucket
   (`S3_BUCKET_BACKUPS`), then mirrors to GCS (`GCS_BUCKET_BACKUPS`) for
   redundancy across cloud providers.
6. **Expose interface:** Front the runtime with your Claude-Code-like
   workspace UI (chat pane, knowledge base, projects, outputs folder) per
   prior design notes — the UI calls the AgentCore endpoint per session.
7. **Test routing:** Run the `prompts/artist-onboarding.md` script end to
   end to confirm ArtistContext gets created in Supabase and a sub-agent
   handoff (e.g. epk-builder) succeeds.

## Redundancy checklist
- [ ] S3 versioning enabled on `S3_BUCKET_BACKUPS`
- [ ] Lifecycle rule to tier older backups to Glacier/Infrequent Access
- [ ] GCS mirror bucket receiving the same nightly snapshot
- [ ] Supabase point-in-time recovery enabled (paid tier) or scheduled
      `pg_dump` exports as a free-tier alternative
