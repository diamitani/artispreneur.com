# EPK skill design sources

## ArtistEPKs

- https://artistepks.com/ and https://artistepks.com/epk-agent: observed audience-specific kits, conversational intake, artist-led design and web/print pairing. Generation sits behind sign-in/plan; no paid comparison was performed. Borrow the sequence, not the site's code or a claim of visual superiority.
- Existing EPK files: `agents/skills/create-an-epk/SKILL.md` (intake and G1–G7), its `references/epk-agent.SKILL.md` (collect, analyze, compile, render, QA), `agents/references/epk/examples/pat-dia-bar/notes.md` (booker-facing fact sheet and contact instructions), and `docs/epk-creative-director.md` (distinct layouts, render QA). No reference artist's personal facts enter the fixture.

## Presenton

- https://docs.presenton.ai/api-guides/presentation-generation-flows (Open Source tab: installed templates, generation, and export) and https://docs.presenton.ai/cloud/guides/create-from-json (Cloud-specific schema-first documentation; design pattern only).
- Reviewed upstream implementation at https://github.com/presenton/presenton/tree/d4b7a8026bcb20194d5e6c3d1a1a2e2912e63bd4 : `servers/fastapi/api/v1/ppt/endpoints/presentation.py` separates incoming outline, layout/structure and rendering/export. `servers/fastapi/models/presentation_structure_model.py` models layout selection; `presentation_layout.py` only re-exports template-dependent types. Root LICENSE is Apache-2.0; root NOTICE includes third-party terms. The reviewed source is a research dependency only. No source, assets, notices, credentials or services are bundled or required: EPK already has responsive Artispreneur layouts and safe Chromium HTML-to-PDF export. If vendoring later, inspect the exact files and transitive dependencies and carry applicable license, attribution, notice and change markings.

### Presenton integration (decks)

- Integrated as an optional backend for slide decks, not for the EPK page: `lib/epk/presenton.ts` builds a facts-only slide outline per press kit type (`lib/epk/kit-types.ts`) and calls an instance the operator configures (`PRESENTON_URL`, `PRESENTON_API_KEY`, optional `PRESENTON_TEMPLATE`, `PRESENTON_LAYOUT`). Self-hosted uses `POST /api/v1/ppt/presentation/generate`; Presenton Cloud uses `POST /api/v3/presentation/generate`, or `POST /api/v3/presentation/from-json` when a template and layout are set, which renders the outline with no AI rewriting (facts locked).
- Route: `POST /api/epk/packages/{id}/deck` (owner-checked, rate-limited). Without configuration it returns the outline with `not_configured`. Results are private review material (`published: false`); nothing is sent or shared. Still no Presenton source, assets or services are bundled.
- Agent skill: `build-press-deck` writes the outline for artist approval; rendering happens in the app after approval.

## Taste Skill (visual and copy checks)

- https://github.com/Leonxlnx/taste-skill (MIT, (c) 2026 Leonxlnx). Its browser checks (few pictures, off-centre, edge text, blank gaps, tap size, contrast) are re-implemented in `lib/epk/creative/taste-audit.ts` for EPK markup, and its copy-tells reference is adapted into `lib/epk/creative/copy-tells.ts` and the `taste-review` agent skill. No scripts or assets are vendored. Run `npm run epk:taste [outDir] [--photos dir] [--only frame]` to render every frame at 1440/768/390 and in print and write `taste-report.md`.

## Implemented differences from the observed baseline

- One strict, saved brief can yield multiple independently rendered layouts with the same artist facts. Rebuilds never ask a model to re-invent the facts. Layout selection and content validation happen before export.
- Private local HTML, print-ready PDF and a machine-readable receipt separate what was rendered from missing intake, unverified links and publish status. Missing optional evidence never becomes a copied placeholder metric or a made-up claim.
- The output is private review material. This entry point does not publish or send; it does not promise enrichment, verified URL ownership, PowerPoint export, or hosted EPK parity.
