# Jev QA: judge every build

The deterministic checks (`qa_check.py`: G7 + content) produce **candidate findings**. `jev_qa.py` puts
each one through the Jev 4-question battery and returns a calibrated verdict. Same shape as the
jev-backend-qa skill, tuned for press kits.

## Battery

| Question | Type |
|---|---|
| Is this a real risk for a booker, editor or brand reading the kit? | p(risk) 0–1 |
| Severity | 0–10 (10 = fabricated fact, leaked private data, broken contact) |
| Fix owner | data · copy · design · render · artist |
| False positive? | p 0–1 (e.g. a banned word that is a real song title, an http URL in a test fixture) |

## Verdict

- **BLOCK** if any confirmed hard-block class (secret, private_data, placeholder_email, missing_email, unsourced_number, missing_file, secret_in_code); or a confirmed finding with p ≥ 0.75 and severity ≥ 7; or ≥ 3 confirmed findings with p ≥ 0.60.
- **WARN** if any confirmed finding has 0.40 ≤ p < 0.75.
- **PASS** otherwise. (Confirmed = p ≥ 0.40 and p(false positive) < 0.5.)
- **UNADJUDICATED** if a judge is configured but unreachable. The priors verdict is reported alongside, and the findings are treated as candidates.

## Who judges

1. `EPK_JEV_BRIDGE`: a Jev bridge (e.g. `typesafe-ai/jev` `experimental_evaluate` behind an AI gateway). One POST `{questions:[…]}`.
2. `EPK_QA_MODEL` + `EPK_QA_ENDPOINT` (+ `EPK_QA_API_KEY`): any OpenAI-compatible model, one batched call, temperature 0.
3. Deterministic priors (`PRIORS` in `jev_qa.py`), always computed and used alone when no judge is set.

**Guardrail:** a judge may raise a hard-block finding's risk but can never clear it.

## Rules

- **Judge, don't fix.** QA reports; the owning step fixes; QA re-runs the checks (`build.py --prev <old _qa.json>` logs closed / still open / new). Only a clean re-run closes a finding. Max 3 rounds, then `needs_review`.
- **No deploys.** PASS is a recommendation; the artist approves publishing.
- **No secrets in reports.** Findings cite file and line, never the value.
- **State the verdict exactly as verified.** "HTML and PDFs checked; links not checked" is not "verified live".

## Backend QA (the automation)

`python scripts/backend_checks.py --repo automation/n8n --json-out f.json` (secrets, webhook auth, RLS, route
auth, private-host guard, unbounded reads, hard-coded model ids, http URLs, swallowed exceptions), then
`python scripts/jev_qa.py f.json --backend`. A secret means exit 2: stop and report, and don't audit around a
leak. Current report: `docs/qa/backend-qa-report.md`.
