# EPK design example library

The EPK builder gets better by studying good examples. This folder is the internal
template library (Jev / One Must Act: *maintain a template library internally for
references*). The agent reads `index.json` before designing or redesigning a template.

## Add an example (no coding needed)
1. Make a folder: `examples/<short-name>/` (e.g. `examples/editorial-serif/`).
2. Drop the design in it as `example.html` (or screenshots as `.png`, or a PDF).
   Remove real personal info you don't want stored (emails, phone numbers).
3. Write `notes.md` with three headings: **What to borrow**, **What to avoid**, **Best for**
   (general, booking, media, brand or one_sheeter). A few bullet points is enough.
4. Add an entry to `index.json` with `"status": "reference"`.
5. Ask the coding agent: *"Promote the `<short-name>` EPK example into a template."*

## What "promote" means (for the coding agent)
- Turn the example into design tokens and a section order inside
  `lib/epk/epk-builder-engine.ts` (a new design preset), keeping every rule the
  engine already enforces: escaped text, https-only links, no invented facts,
  alt text, reduced motion, print stylesheet.
- Add the preset to the test matrix in `tests/epk/epk-builder.test.ts` and run
  `npm run test:epk` and `npm run test:epk:render` (must pass: no sideways
  scroll, ≤ 3 PDF pages).
- Set the example's `status` to `in-engine`.

## Status values
- `reference` — studied for ideas only.
- `in-engine` — rendered by the backend today.
