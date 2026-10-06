# Wiring the agent into any harness

The package is plain Markdown + Python. The model reads `SKILL.md`. The scripts do the work. The only
model step is the Writer.

## Claude (Code, Desktop, Cowork, claude.ai skills)
Upload the folder as a skill (or unzip it into `~/.claude/skills/artispreneur-epk-agent/`). Claude reads
`SKILL.md`, runs `python scripts/build.py …`, acts as the Writer through `scripts/writer.py --prompt/--save`,
and looks at `inspect/` images before delivery.

## OpenAI (ChatGPT custom GPT / Assistants / Codex)
Use `SKILL.md` as the instructions. Upload `references/*.md` and `config/epk.v1.json` as knowledge. Enable Code
Interpreter and upload the `scripts/` + `assets/` folders, or call the hosted service (`POST /v1/build`) as an
action. Codex CLI: put the folder in the repo; `AGENTS.md` can point to `SKILL.md`.

## Cursor / Windsurf / Antigravity
Put the folder in the repo; add a rule "For EPK work follow `artispreneur-epk-agent/SKILL.md`". The Next.js
build plan and coding prompt are in `docs/05-build-guide.md` and `docs/06-execution-handoff.md`.

## Vercel AI SDK / LangGraph / CrewAI / custom
Tools to register: `build_epk(submission) → response` (runs `build.py` or calls `/v1/build`),
`writer_prompt(submission) → text`, `writer_save(submission, reply) → audit`, `read_state(slug) → state`.
System prompt = `SKILL.md`. Approval gates (publish, email, deploy, spend) map to human-in-the-loop interrupts.

## n8n (production backend)
`automation/` → the extractor (03) builds the **snapshot**, the service runs `/analyze-audio` for previews, and
the core pipeline (00) calls `POST /v1/build` with `{submission}` (header `X-EPK-Key`). It stores files under
`epk/{slug}/` in Supabase Storage and the state in `epk_submissions.state`, then calls back
`ready | needs_input | needs_review | failed`. The Writer runs as one AI node (temperature 0, model from config)
whose JSON reply is posted to `writer.py --save` logic, i.e. the submission's `writer_output`.

## Environment variables (never in files)

| Var | Used by |
|---|---|
| `EPK_SERVICE_KEY` | service auth (`X-EPK-Key`) |
| `EPK_WRITER_ENDPOINT`, `EPK_WRITER_MODEL`, `EPK_WRITER_API_KEY` | `writer.py --call` |
| `EPK_QA_ENDPOINT`, `EPK_QA_MODEL`, `EPK_QA_API_KEY` / `EPK_JEV_BRIDGE` | `jev_qa.py` judge |
| `EPK_AGENT_SCRIPTS` | service → engine path |

## Requirements
Python 3.10+. `pip install playwright pypdf pillow && playwright install chromium` for PDFs and image checks.
`pdftoppm` (poppler) for page images. The engine itself is standard library only.
