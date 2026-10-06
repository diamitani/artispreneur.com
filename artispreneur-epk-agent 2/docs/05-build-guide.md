![Artispreneur](../assets/brand/artispreneur_logo_96.png)

# Build Guide · Artispreneur EPK Agent → artistepks.com
**Art Means Business.** · POP artifact J · v1.0 · Phases PreD → D1 → D2 → D3 → D4 · Tasks ordered N → A → P → O inside each phase

How to use it: work top to bottom and tick each box only when its "Done when" is true. A ✅ means it was
done and verified on Oct 2, 2026. The web-app phases follow the spec's six build phases (0 Tokens → 6 Deploy).
**If an agent changes a formula or threshold, reject the change. Those live in the spec and `config/epk.v1.json`.**

---

## PreD: research and decisions

- [x] **PreD.1 [N] Lock the spec** ✅. Done when: *Section Build Spec v1.0* is in the project and `config/epk.v1.json` mirrors it.
- [x] **PreD.2 [N] Audit the 0** ✅. Four skills, the v2 template, the Pat Dia run and the n8n bundle were read. Done when: `docs/00-intent-brief.md` lists what exists.
- [ ] **PreD.3 [N] Sign off the open config questions** (Pat). Done when: Pat replies yes/changes to:
  - [ ] engagement caps 6% rate / 0.5% comments / 12 posts
  - [ ] `min_public_count` = 1,000
  - [ ] fees USD-only for launch
  - [ ] "Sound Summary™" trademark check (legal)
  - Any change = edit `config/epk.v1.json`, bump `config_version`, run `python scripts/test_agent.py`.

## D1: design

- [x] **D1.1 [N] Section contract + view matrix** ✅ (`references/templates-and-sections.md`). Done when: two themes render identical structure (test).
- [x] **D1.2 [P] Official theme tokens** ✅ (`assets/themes/artispreneur.css`). Done when: G7 finds no hex outside the 7 tokens.
- [ ] **D1.3 [O] Artist help copy for the form** (Pat). Done when: each intake field has a one-line "why it matters" (source: `references/questionnaire.md`).

## D2: develop

### Engine (this package)
- [x] **D2.1 [N] Stages 1–5, facts ledger, gates G1–G6** ✅. `python scripts/flow.py examples/pat-dia/submission.json` → needs_input (G1, G6).
- [x] **D2.2 [N] Writer + audit + cache, render, G7, Jev** ✅. `python scripts/build.py examples/nova-reyes-fixture/submission.json --out out/ --inspect` → ready, PASS.
- [ ] **D2.3 [N] Move n8n workflow 00 onto the engine.**
  - [ ] In `00-epk-core-pipeline`, replace the merge/assemble/render/package calls with one HTTP Request node:
        `POST {{service_url}}/v1/build` · header `X-EPK-Key: <EPK Service Key credential>` · body `{"submission": <intake + snapshot>, "theme": "artispreneur"}`.
  - [ ] Map extractor output to `snapshot` (`catalog_rows`, `previews`, `spotify`, `social`, `credits`, `link_checks`, `fetched_at`). Shape: `references/data-contract.md`.
  - [ ] Upload each returned file (`files[].b64`) to Supabase Storage `epk/{slug}/v{version}/`, and write `state.json` into `epk_submissions.state`.
  - Done when: a test intake yields a `ready` or `needs_input` callback with 7 files in the bucket.
- [ ] **D2.4 [A] Remove hard-coded model ids** (backend QA WARN). Replace `claude-sonnet-4-20250514` in workflows 00/01/02 and `generator/lib.py` with a Config node value / env `EPK_WRITER_MODEL`. Done when: `python scripts/backend_checks.py --repo automation/n8n` shows no `hardcoded_model`.
- [ ] **D2.5 [P] Writer node in n8n.** One AI node (temperature 0), input = `writer.py --prompt` text, output saved as `writer_output`, then `/v1/build` again. Max 3 retries using G3 failures. Done when: a rebuild with the same plan hash makes zero model calls.

### Web app (spec phases 0–4, coding agent, one phase at a time)
Paste the prompt from `06-execution-handoff.md`, add "Do Phase N only", and check "done when" yourself.
- [ ] **Phase 0 [N] Tokens.** `styles/artispreneur.css` + Tailwind theme mapped to the 7 tokens; Playfair Display + Inter loaded. Done when: a test page shows red, gold, parchment, Playfair and Inter, and a search finds no other hex values.
- [ ] **Phase 1 [N] Intake form** at `/intake`: 4 steps (shadcn), Zod schema from `references/data-contract.md`, uploads to Supabase Storage `epk/{slug}/uploads/`, confirmation email. Done when: Pat Dia's details submit and a row appears in `epk_submissions` with status `intake_complete`.
- [ ] **Phase 2 [P] Facts and formulas** in `lib/epk/` (TypeScript port of `scripts/stage3_catalog.py`, `stage4_social.py`, open items) with Vitest. Done when: `npm test` passes and the Pat Dia snapshot gives "Insufficient data" and the Sound bands from the spec. *(Or call `/v1/build` and skip the port. Decide at Phase 2.)*
- [ ] **Phase 3 [P] Writer**: one Claude API call per kit, JSON schema, temperature 0, cached by plan hash, audit + retry ≤ 3. Done when: re-running the same kit makes zero API calls and a bio with a banned word is rejected.
- [ ] **Phase 4 [P] Render**: kit pages at `/epk/[slug]/[view]` for 4 views; PDFs via the service. Done when: all 4 views load at 390 px and on desktop, PDFs download, and the footer reads "Built with Artispreneur · Art Means Business."

## D3: deploy

- [ ] **D3.1 [N] Deploy the service.**
  - [ ] `docker build -f automation/n8n/epk-service/Dockerfile.agent -t artispreneur-epk-service .` (from the package root)
  - [ ] Deploy to Render/Fly; set `EPK_SERVICE_KEY`; check `GET /health` → `{"ok": true}`.
  - [ ] `curl -X POST $URL/v1/build -H "X-EPK-Key: $KEY" -H "Content-Type: application/json" -d @nova.json` → `exit_code 0`, 11 files.
- [ ] **D3.2 [N] Import n8n** in order 03, 00, 04, 01, 02; wire workflow ids; fill each Config node; set error workflow 04; activate 01, 02. Follow the test plan in `automation/n8n/README.md` (steps 1–7).
- [ ] **D3.3 [N] Supabase**: run `automation/n8n/supabase.sql`; confirm RLS is on, with no public policies on the table.
- [ ] **Phase 5 [A] QA gates live**: G1–G7 as code in the app, plus a status page for the artist (ready / needs_input / needs_review). Done when: breaking a link or removing the email stops the run with a clear message.
- [ ] **Phase 6 [O] Deploy artistepks.com** on Vercel; env vars; the n8n intake webhook points at the new API. Done when: a new submission on the live site produces 7 files and a public kit URL **after the artist approves**.

## D4: debug and iterate

- [ ] **D4.1 [N] Regression on every change**: `python scripts/test_agent.py` + rebuild both fixtures and compare file hashes with the last approved build. Done when: identical, or the change is approved and the hashes are re-baselined.
- [ ] **D4.2 [A] Jev loop**: on BLOCK/WARN, the owning step fixes; rerun with `--prev old_qa.json`; close only on a clean re-run.
- [ ] **D4.3 [P] Pat Dia to ready**: confirm the email, add the statement + 2 stated facts, answer Q-WRITE (PRO) and rates or skip them, add a 2400×1350 photo. Done when: `build.py` → ready.
- [ ] **D4.4 [O] Monthly**: KPI review (`02-kpi-tracking.md`), config version log, new themes only through the section contract.
