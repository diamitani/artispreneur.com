![Artispreneur](../assets/brand/artispreneur_logo_96.png)

# PRD · Artispreneur EPK Agent v1
**Art Means Business.** · POP artifact E · v1.0

## Problem
Independent artists lose bookings, press and brand deals because their story lives in scattered links
and unverifiable claims. AI kit generators make it worse: they invent numbers, pad bios and look generic.
Bookers decide in seconds and distrust anything they can't check.

## Solution
A deterministic engine with one creative step. The artist fills a four-step intake. Platforms are read
into a timestamped snapshot. Code computes every fact, ordering, band and score. A Writer (any model)
fills fixed bio slots, and an audit rejects anything it can't trace. The kit renders in four audience
views in the Artispreneur theme, then gates G1–G7 and a Jev QA verdict decide whether it is ready.

## In scope (v1)
Stages 1–5 of the spec · facts ledger · 4 views · 7-file output · official theme · writer cache by plan
hash · One Must Act plan · Jev QA · `/v1/build` service · n8n automation · examples and tests ·
LLM-agnostic skill package.

## Out of scope (v1)
Payments for kits · non-USD fees · auto-publishing without approval · editing facts by instruction ·
scraping behind logins · Spotify/Apple engagement scoring (not public) · multi-language kits.

## Success criteria
- Same submission + snapshot → byte-identical files (regression hashes).
- No number in any kit comes from a model; every bio sentence cites ≥ 1 fact id.
- Pat Dia snapshot gives "Insufficient data" and "Warm, minor-key Alternative/Downtempo at a slow 78 BPM, mostly compact tracks." ✅
- A complete intake reaches `ready` with Jev PASS on the first build after the Writer step ✅ (fixture).
- Each view ≤ 4 Letter pages; no sideways scroll at 390 px; AA contrast; only theme tokens ✅.

## Non-functional requirements
Determinism (rule list in `references/section-flow.md`) · privacy (fees/rates/split/phone/DOB) ·
security (header-key auth, https-only links, private-host block, RLS, no secrets in artifacts) ·
performance (engine < 5 s without PDFs; 4 PDFs < 20 s) · cost (≤ 1 Writer call per new plan hash) ·
accessibility (WCAG AA, focus ring, alt text, reduced motion) · portability (standard-library engine).

## Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Platform APIs hide counts (Spotify followers, Instagram) | high | medium | "Insufficient data" rule, connected accounts, never guess |
| Writer can't reach length with few facts | medium | medium | G3 → needs_review with exact failures; the artist statement is required |
| Engagement thresholds wrong for small artists | medium | medium | `min_public_count` + spec sign-off; versioned config |
| n8n workflows not import-tested live | high | high | D3 test plan before launch; WARN until fixed |
| Hard-coded model ids in n8n | certain | low | D2 task: move to Config node (backend QA WARN) |
| Sound Summary™ trademark | unknown | medium | legal check before public launch |
| Photo rights | medium | medium | brief notes the assumption; artist confirms at intake |
