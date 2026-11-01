> **Legacy document (pre-Cloudflare).** Describes the old Fastify/Vercel runtime. Kept for history. Where it conflicts with `../../covenant.md` or `cloudflare/README.md`, those win.

# Integration Notes

## Composio / MCP

Expose provider actions behind stable internal tool contracts instead of hard-coding marketplace-specific tool names. Map each provider connection to `tenant_id`, `artist_id`, scopes, freshness, and consent. The core tools should be: `resolve_music_link`, `fetch_social_profile_metrics`, `fetch_video_metadata`, `fetch_drive_asset`, `create_canva_design`, and `deploy_vercel_project`.

The orchestrator selects tools by capability, not vendor. A missing connection produces `needs_review` with a manual-input fallback.

## Audio and link analysis

Audio analysis needs an actual authorized audio file/stream supported by your processing pipeline. Link metadata alone can support release facts but not a claim about sound or lyrics. Press analysis must use submitted links, a safe outbound fetch policy, and stored provenance.

## Canva

Treat Canva as an optional export/design target. The portable HTML/PDF renderer remains the source of truth, so an unavailable Canva connection never blocks core delivery.

## Vercel

Generate a static EPK bundle per job/version. Deploy preview first. Production deployment requires a checksum-bound approval for the exact HTML/artifact version being deployed.
