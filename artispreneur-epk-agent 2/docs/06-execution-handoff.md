![Artispreneur](../assets/brand/artispreneur_logo_96.png)

# Execution Handoff · Artispreneur EPK Agent
**Art Means Business.** · POP artifact K · v1.0 · Oct 2, 2026 · From: Claude (skill build) · To: coding agent (Cursor / Antigravity / Claude Code) + Jev QA agent

## 1. Context
**Done:** the deterministic engine (`scripts/`), config, themes, references, fixtures, the `/v1/build`
endpoint, POP docs and diagrams. 14/14 engine tests pass, the service tests pass, the fixture reaches ready/PASS.
**Handed off:** Build Guide D2.3–D2.5 (n8n onto the engine) and the web app phases 0–6.
**Expected output:** artistepks.com takes an intake and returns a ready kit (7 files + public URL after approval).
**Current state:** phase D2 · about 55% · blockers: PreD.3 sign-off, live accounts (Supabase, n8n, Vercel) · next milestone M2 service live.

## 2. The execution prompt (copy-paste)

```
You are building the Artispreneur EPK generator for artistepks.com.
The spec is "Artispreneur EPK — Section Build Spec & Agent Implementation Plan" v1.0 and its reference
implementation is the skill package artispreneur-epk-agent (SKILL.md, config/epk.v1.json, scripts/).
Follow them exactly. If something is not in the spec, ask; do not invent.

STACK (locked): Next.js 15 App Router, TypeScript strict, Tailwind CSS, shadcn/ui, Zod, Supabase
(Postgres + Storage), Claude API, Vercel. Reuse the n8n workflows and the Python epk-service
(POST /v1/build runs the reference engine; /analyze-audio; PDF render) through their HTTP endpoints.

NON-NEGOTIABLE RULES
1. Facts, numbers, ordering and layout come from pure functions (the engine or lib/epk/ ports with
   Vitest tests). The model never outputs a number.
2. The only AI call is the Writer: input = slot plan + facts; output = JSON {slot_id: {text, fact_ids[]}};
   temperature 0; cache by sha256(facts + plan + prompt_version). Save model id and prompt_version in state.
3. Platform reads are saved as snapshots with fetched_at. Render reads the snapshot, never the live API.
4. Unknown or unconfirmed values hide their block and are added to open_items. Never guess.
5. Sorting always has a tiebreaker. Rounding is half-up. Dates format as "Mar 30, 2024".
6. Thresholds live in config/epk.v1.json (mirror as config/epk.v1.ts). Do not change values.
7. Design: only --ap-red #C0272D, --ap-gold #F5C100, --ap-white #FFFFFF, --ap-ink #1A1A1A,
   --ap-gray #4A4A4A, --ap-parchment #F9F6EF, --ap-gold-tint #FFF8D6; Playfair Display + Inter.
   No other hex values. No red text on gold. One red primary button per screen. No gradients.
8. Accessibility: WCAG AA, visible focus ring, alt text from data, prefers-reduced-motion, no
   horizontal scroll at 390 px.
9. Every kit footer: "Built with Artispreneur · Art Means Business."

TASK LIST: Build Guide (docs/05-build-guide.md) D2.3, D2.4, D2.5, then web Phase 0 → Phase 6.
Do one phase at a time. At the end of each phase list the files you changed and how to test them.

RESOURCES: SKILL.md · references/section-flow.md · references/data-contract.md · references/writer.md ·
docs/diagrams/*.svg · scripts/build.py · scripts/test_agent.py · automation/README.md

SUCCESS CRITERIA
[ ] python scripts/test_agent.py → 14/14
[ ] Pat Dia snapshot → "Insufficient data" + "Warm, minor-key Alternative/Downtempo at a slow 78 BPM, mostly compact tracks."
[ ] Nova fixture → ready, Jev PASS, 7 files, each PDF ≤ 4 pages
[ ] Regression hashes identical to the last approved build

WORK STYLE: I am a non-technical founder. Explain each step in plain words, give exact commands,
and tell me what I should see when it works.

ESCALATION: on any abort condition below, stop and message Patrick Diamitani.
Start with: Do Build Guide D2.3 only.
```

## 3. Guardrails
**Hard stops (never without Pat):** delete files outside the project · expose secrets · push or deploy to
production · write to Asana · send emails/messages · destructive DB commands (DROP, TRUNCATE) · publish a
kit · change `config/epk.v1.json` values · weaken a gate.
**Confirm first:** batch operations over 10 records · writes to production Supabase · anything outside
the Build Guide · paid API calls over $1 · deployment config changes · new themes.
**Autonomous:** read files and APIs · write new files in the project · run tests and scripts · fill
templates · generate docs and diagrams · branches and commits (no push to main) · SELECT queries.

## 4. Abort conditions
Missing credentials · API down · a task that needs a spec change · data-integrity risk · a security issue
(stop on any secret finding) · cost > 20% over plan · conflicting instructions · > 2× estimated time with no path.

## 5. Handoff chain
| Date | From | To | Phase | Reason |
|---|---|---|---|---|
| Oct 2, 2026 | Claude (Cowork) | Pat | D2 | engine + docs delivered for review |
| on approval | Pat | coding agent | D2.3 → Phase 6 | build the product |
| each phase | coding agent | Jev QA agent | D4 | full-build QA before Pat's release tap |

## 6. Key resources
Build Guide `docs/05-build-guide.md` · Master Doc `docs/03-project-master-doc.md` · KPI `docs/02-kpi-tracking.md` ·
diagrams `docs/diagrams/` · JTBD `docs/01-jtbd.md` · scripts `scripts/` (run `python scripts/<name>.py`) ·
APIs: `POST /v1/build` (header `X-EPK-Key`), Apple iTunes Lookup, Spotify Web API (client credentials),
YouTube Data API v3 (API key), Supabase (service role in n8n only). Credentials: pointers in the Master Doc key sheet.

## 7. Status updates
Per phase: `Project · Phase · Progress · Completed · Next · Blockers`, by Asana comment or chat to Pat.

## 8. Handoff complete when
[ ] the agent acknowledges · [ ] resources open · [ ] D2.3 started · [ ] update format confirmed · [ ] guardrails accepted.
