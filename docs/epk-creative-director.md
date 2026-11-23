# Creative-director EPK pipeline

## Implemented

`creativeBrief` is saved inside the existing private package inputs, without a schema migration. Chat can collect family, mood, focus and review notes. The saved-kit art-direction editor can rebuild the same private kit without another generation charge. Facts, contacts, bios, releases and computed metrics are shared across designs.

- `lib/epk/creative/direction.ts`: normalized brief and transparent selection rationale. An explicit family always wins. Intimate/catalog briefs select Paper gallery; electric/live briefs select Signal poster; cinematic/story and no-brief builds keep Midnight editorial. This is rule-based art direction, not an unmetered model call. Notes are review context, not code or a source of new facts.
- `lib/epk/designs/render.ts`: shared escaped content slots, different hero composition by family.
- `lib/epk/designs/paper-gallery/styles.ts`: warm paper/forest, serif display, framed split portrait, gallery releases and print styles.
- `lib/epk/designs/signal-poster/styles.ts`: acid yellow/ink, poster headline, split photo/info band, horizontal release index and print styles.
- Midnight editorial retains the proven original screen/print styles in `epk-builder-engine.ts` for compatibility.
- `lib/epk/creative/layout-qa.ts`: browser-measured overflow checks. At most two fit revisions, then export fails honestly if overflow remains. Intentional ticker/skip/decorative elements are excluded.
- `lib/epk/pdf.ts`: owner-checked PDF route uses those checks before producing the designed PDF.
- `components/epk/EpkDesignEditor.tsx`: family selection, brief, saved review notes, same-kit rebuild.

The complete package exposes `creativeDirection` with selected family, reason, source, revisionLimit and review status. All audience views are pinned to the same family. Existing saved HTML is not silently rewritten.

## Visual-review truth

Geometry checks are not aesthetic judgment. `visual_review_required` remains explicit in the saved build metadata and UI. An artist still needs to inspect actual pages, crops and long-copy flow before sharing. No screenshot-reading model or supposed eleven-agent autonomous creative team was added. A future metered creative/visual reviewer can be integrated under an approved budget and data-sharing scope.

The implementation was rendered locally against the real Pat Dia sample. Desktop and375px mobile screenshots were inspected, and three-page general PDFs for all three families generated. The two new families' complete PDFs were inspected and the poster portrait crop corrected. These fixtures are verification, not a claim that every possible input produces exactly three pages.

## Guardrails

No new migrations, environment/settings, billing, spend, email activation or outbound sends. Email draft PR159 remains separate. HTTPS-image validation, restricted renderer fetches, owner checks, entitlement handling and factual claims audit are retained. A family change is design only; it cannot publish or email the kit.
