# Automation: n8n + EPK service

This folder holds the hands-off version of the agent: webhooks in, finished kit out.

```
artistepks.com form / Booking Manager / Brand Manager
        │  POST /webhook/epk-intake  (X-EPK-Key)
        ▼
n8n 01-intake ──► 03-platform-extractor (Apple, Spotify, YouTube, Firecrawl)   ← RAG DAL: facts from platforms
        │
        ▼
n8n 00-core-pipeline ──► EPK service  POST /v1/build  {submission}
                               │  scripts/build.py (same engine as every harness)
                               │  flow S1-S8 → One Must Act plan → render → Jev QA
                               ▼
                         files + response.yaml ──► Supabase Storage + epk_submissions row ──► callback_url
```

- `n8n/` is the original bundle (workflows 00–04, Python service, `supabase.sql`, test payloads). Read `n8n/README.md` for setup, import order and the test plan.
- **New in v1:** the service exposes `POST /v1/build`, which runs this package's deterministic engine (`scripts/build.py`). Build the image from the **package root** so the scripts and themes are included:
  `docker build -f automation/n8n/epk-service/Dockerfile.agent -t artispreneur-epk-service .`
- The older service endpoints (`/merge-facts`, `/render`, `/package`, …) still work. The Build Guide (docs/04-build-guide.md, task D2.3) moves workflow 00 onto `/v1/build` so there is one engine.

## Status, stated exactly

| Checked | Result |
|---|---|
| Service unit tests (`epk-service/test_pipeline.py`) | ALL PASS (30), run 2026-10-01 |
| n8n Code-node tests (`generator/test_code_nodes.js`) | 29 pass, 0 fail |
| Workflow graph lint (`generator/lint_graph.py`) | clean |
| `POST /v1/build` via FastAPI TestClient | 200, 10 files, bad key → 401 |
| Backend checks + Jev adjudication (`scripts/backend_checks.py`) | **WARN**: 5 hard-coded model ids (move to Config); 1 test-fixture http URL judged false positive. No secrets, webhooks use header auth, table has RLS |

**Not checked:** import into a live n8n, a live Supabase project, a live webhook smoke test, the Docker image build. Those are D3 tasks in the Build Guide and need your accounts.
