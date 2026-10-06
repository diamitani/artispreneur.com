# Artispreneur EPK Agent

The official Artispreneur backend agent for electronic press kits. It takes an artist's intake (form answers, files, links, platform data) and builds a complete EPK in four views: Booking, Media, Brand Partnership, and General.

**Core rule (Spec v1.0):** code decides every fact, number, order and layout. The language model writes only in fixed slots, and every sentence it writes must cite a fact. The same input always gives the same kit.

Works with any LLM and any agent harness (Claude, ChatGPT, Cursor, n8n, a plain script). The engine is plain Python, so it runs without a model.

---

## Install it in your agent

1. Unzip this folder anywhere your agent can read files.
2. Point your agent at `SKILL.md`. That file is the agent's instructions.
   - **Claude / Cowork / Claude Code:** add the folder as a skill.
   - **Other harnesses:** load `SKILL.md` as the system prompt, or reference it from your agent config.
3. Install the requirements once:

```bash
pip install playwright pypdf pillow
python -m playwright install chromium
```

`pdftoppm` (from poppler) is optional and used for page previews.

## Quick start

Build the fictional test artist (should finish `ready` with Jev QA `PASS`):

```bash
python scripts/build.py examples/nova-reyes-fixture/submission.json --out out/nova
```

Build the spec reference case (finishes `needs_input` and lists what's missing):

```bash
python scripts/build.py examples/pat-dia/submission.json --out out/pat-dia
```

Run the self-tests (14 should pass):

```bash
python scripts/test_agent.py
```

Useful flags: `--theme artispreneur|noir`, `--no-pdf`, `--inspect` (390 px mobile check), `--check-links`, `--prev <old_state.json>`.

## What a build produces

The 7-file contract:

| File | What it is |
|---|---|
| `<slug>_epk.html` | One web page with all 4 views and a view switcher |
| `<slug>_booking.pdf` | Booking view, 4 Letter pages or fewer |
| `<slug>_media.pdf` | Media view |
| `<slug>_brand.pdf` | Brand Partnership view |
| `<slug>_general.pdf` | General view |
| `<slug>_brief.md` | Plain-language brief: status, gaps, next actions |
| `<slug>_discography.csv` | Full catalog for spreadsheets |

Plus working files: `_state.json` (every fact and gate), `_plan.yaml` (One Must Act plan), `_qa.json` (Jev QA verdict), `_response.yaml` (status for the calling system).

## How a build runs

1. **Intake** – checks required fields, files and links (Gate G1)
2. **Facts** – every claim goes in a ledger with its source (G2)
3. **Bio** – a fixed plan; the Writer fills the slots, then an audit checks them (G3)
4. **Catalog + Sound Summary™** – merges releases and computes the sound line (G4)
5. **Social + Engagement Score** – a fixed formula with fixed tier sentences (G5)
6. **Add-ons** – rider, hospitality, fees and rates based on artist type (G6)
7. **Render + QA** – One Must Act plan, render, Jev QA verdict (G7)

The result is `ready`, `needs_input`, `needs_review`, or `failed`. The agent never publishes, emails anyone, or shows fees without the artist's opt-in.

## The Writer (the only model step)

```bash
python scripts/writer.py submission.json --prompt > writer_prompt.md   # the prompt to paste into any LLM
python scripts/writer.py submission.json --save reply.json             # audits the reply, then caches it
python scripts/writer.py submission.json --call                        # calls EPK_WRITER_ENDPOINT directly
```

Set `EPK_WRITER_ENDPOINT`, `EPK_WRITER_MODEL` and `EPK_WRITER_API_KEY` in your environment or your harness vault. Never put keys in files.

## Folder map

| Folder | Contents |
|---|---|
| `SKILL.md` | Agent instructions |
| `config/epk.v1.json` | Every threshold, view rule and question set |
| `scripts/` | The engine: stages, render, QA, plan, tests |
| `assets/` | Page template, themes (artispreneur, noir), logos |
| `references/` | Detailed rules: data contract, writer, truth rules, QA, edge cases |
| `examples/` | Pat Dia (spec case) and Nova Reyes (fictional fixture), with outputs |
| `automation/` | n8n workflows and the FastAPI service (`POST /v1/build`) |
| `docs/` | POP docs: intent brief, JTBD, KPIs, master doc, PRD, build guide, coding-agent handoff, QA report, diagrams. Open `docs/index.html` for the hub. |

---

Built with Artispreneur · Art Means Business.
