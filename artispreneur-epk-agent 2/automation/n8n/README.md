# EPK automation for n8n

Two webhooks, one shared pipeline:

- `POST /webhook/epk-intake` builds a new kit from artist details and links.
- `POST /webhook/epk-edit` changes an existing kit, or resumes one that stopped, from where it left off.

**Every run, new or edit, ends with the same outputs, enforced by code:** the HTML kit (4 audience views), one PDF per view, the brief (`_brief.md`, sections 1 to 7) and the discography CSV. The `Package outputs` step calls the service's `/package`, and `Contract check` throws if any file is missing or empty, so a run can never be marked ready without them.

> **Not import-tested.** This was built and checked offline: the five workflow files pass a structural lint, every node parameter was checked against the installed n8n node definitions (except the two AI Agent nodes, which cannot be loaded outside n8n and were written from the n8n starter template), the Code steps pass 29 tests, and the Python service passes 30 tests including a real HTML + PDF + brief build. Nothing here has run inside a live n8n, Supabase or Anthropic account. Follow the test plan below before you trust it.

## What is an agent and what is deterministic

| Step | Type | Why |
|---|---|---|
| Validate the webhook body, make the slug and ids, block private hosts | Code | Same input must give the same result, and it is the security boundary |
| Intake Planner | **Agent** (AI Agent + web search tool) | Judgment: is this one artist, what angle, what is missing |
| Plan guard | Code | The agent may ask a question; code decides what is allowed to continue |
| Read Apple, Spotify, YouTube | API calls + Code | Facts come from platforms, never from a model |
| Merge facts, engagement, counts, audit, patch whitelist | Python service | Pure functions, unit tested, no network, no model |
| Analyze audio | Python service (librosa) | Measured, labelled "indicative" |
| Analyst, Writer | **LLM chain** with fixed JSON schema | Prose only, no tools, no choices |
| Writer retry loop | Code + audit | The audit lists exact failures; the Writer gets them and tries again, max 3 |
| Edit Planner | **Agent** (AI Agent + read section tool) | Judgment: turn "make it warmer" into safe edits |
| Apply patch | Python service | Whitelist of editable paths; facts are protected |
| Resume | Code | "resume" never needs a model |
| HTML, PDFs, brief, CSV | Python service | Same state always gives the same files |
| Save checkpoints, locks | Supabase | Resume and no double edits |

The rule: a model writes words and makes judgment calls; everything that must be true or repeatable is code.

## Files

- `workflows/00-epk-core-pipeline.json` the pipeline (sub-workflow).
- `workflows/01-epk-intake.json`, `02-epk-editor.json` the two webhooks.
- `workflows/03-epk-platform-extractor.json` reads one link (sub-workflow).
- `workflows/04-epk-error-handler.json` alert only.
- `epk-service/` the Python service (Dockerfile included). `supabase.sql` the table and bucket.
- `test-payloads/` intake and edit examples. `generator/` the scripts that wrote the workflow files, plus the linters.

## Setup

1. **Service.** Deploy `epk-service` anywhere that runs Docker (Render, Fly, Railway). Set env `EPK_SERVICE_KEY` to a long random string. Check `GET /health`.
2. **Supabase.** Create a project, run `supabase.sql`. Copy the project URL and the **service role** key.
3. **n8n credentials** (names matter only for matching on import; you can re-select them in each node):
   - `EPK Service Key`: Header Auth, name `X-EPK-Key`, value = your service key.
   - `EPK Webhook Key`: Header Auth, name `X-EPK-Key`, a different random value. Callers send it to the webhooks.
   - `EPK Supabase`: Supabase API, host + service role key.
   - `Anthropic`: Anthropic API key.
   - `Spotify OAuth2`: OAuth2 API, grant type Client Credentials, access token URL `https://accounts.spotify.com/api/token`, client id and secret from developer.spotify.com.
   - `YouTube API Key`: Query Auth, name `key`, value from Google Cloud (YouTube Data API v3).
   - `Firecrawl`: Bearer Auth with your Firecrawl key.
4. **Import** in this order: 03, 00, 04, 01, 02. Import creates inactive workflows.
5. **Wire the IDs.** In 00, open `Extract platform` and pick workflow 03. In 01 and 02, open `Run core pipeline` and pick workflow 00. (They hold placeholders `__SET_EXTRACTOR_WORKFLOW__` and `__SET_CORE_WORKFLOW__`.)
6. **Config nodes.** Each workflow has a `Config` node. Set `service_url` (your service), `supabase_url`, `bucket` (`epk`), and `alert_webhook` (a Slack-style webhook, optional). Do this in every workflow that has one.
7. **Error workflow.** In the settings of 00, 01, 02 and 03, set Error workflow to 04.
8. Activate 01 and 02. Copy the production webhook URLs.

## Calling it

```
curl -X POST https://YOUR-N8N/webhook/epk-intake -H "X-EPK-Key: <webhook key>" -H "Content-Type: application/json" -d @test-payloads/intake.pat-dia.json
curl -X POST https://YOUR-N8N/webhook/epk-edit   -H "X-EPK-Key: <webhook key>" -H "Content-Type: application/json" -d @test-payloads/edit.shorten-bio.json
```

The webhook answers `202` immediately and posts the result to `callback_url`: `event` is `ready`, `needs_input` (with `questions`) or `needs_review` (with `questions` listing audit failures). `ready` carries `artifacts` with URLs for the HTML, each PDF, the brief and the CSV.

Edits you can send: change wording ("make the media tagline shorter"), change contact or city, add a link (the pipeline re-reads platforms), change tone (rewrites all copy), or `resume` / `retry` to continue a stopped run. Facts (counts, followers, dates) cannot be edited by instruction; they come from the platforms.

## How resume works

State is saved after extract, analyze and write. A stuck run (building or editing for more than 15 minutes) counts as failed. `resume` re-enters at the first unfinished phase. A second edit while one is running gets `409`. The lock is a Supabase update filtered on `version` and `status`, so two simultaneous edits cannot both win.

## Known limits

- Apple lookup returns tracks, so EPs are listed as albums and release grouping follows the collection name. Spotify may hide followers and popularity from new API apps; the kit then says insufficient data. YouTube numbers come from the latest 50 uploads, and engagement is computed on those same videos.
- X, LinkedIn, Instagram and Facebook are skipped on purpose and appear as open items.
- `read_state_section` builds its URL with an n8n expression plus a `{section}` placeholder. This is the one tool whose syntax I could not verify offline; if the agent cannot read sections, test it first.
- Audio analysis uses 30-second previews and is indicative. Run the service where `librosa`, `ffmpeg` and Playwright's Chromium exist (the Dockerfile does this).
- Contact email: the kit uses the submitted email and lists it as an open item until `email_confirmed` is true.
- Each model call uses `claude-sonnet-4-20250514`; change it in the three model nodes if you prefer another.

## Test plan (do in this order)

1. Service alone: `python test_pipeline.py` (needs fastapi, httpx, playwright). Expect ALL PASS.
2. n8n: run workflow 03 manually with `{"url":"https://music.apple.com/us/artist/pat-dia/1739866561","artist_names":["Pat Dia"]}`. Expect `ok: true` and rows.
3. Run 01 with the intake payload. Watch executions of 01 then 00. Expect a `ready` callback and 7 files in the `epk` bucket: the HTML, the brief, the CSV and 4 PDFs.
4. Run 02 with `edit.shorten-bio.json`. Expect a new version, a changed short bio, same 7 outputs.
5. Break it on purpose: stop the service mid-run, then send `edit.resume.json`. Expect it to continue from the saved phase.
6. Send the same edit twice quickly. Expect one `202` and one `409`.
7. In the Writer loop test, confirm the retry sees its own last output (the loop relies on `$('Writer input').first()` returning the latest run).

## Rollback

Everything is additive. Deactivate 01 and 02 to stop intake. Previous builds stay in Storage under `slug/vN/`. To revert a kit, copy an older `state` from your own backup into `epk_submissions.state` and send `resume`.

## Security notes

Webhooks need a header key. Links and callback URLs must be https and cannot point at private hosts. The service refuses audio from any host except Apple and Spotify preview CDNs. Credentials live only in n8n and the service environment. Rotate the service role key if the workflow files are ever shared with real values filled in.
