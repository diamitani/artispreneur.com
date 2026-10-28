# Development model ledger — artispreneur-pricing-ladder

Base: main @ 94508cd7a69c7fa23fe43f5ba94dc7cd96799c0b (local base-equivalent commit; tree 0-diff verified vs remote main diamitani/artispreneur.com @ 61beb74028b4f7300eb35a57b6013d182a419ff0)
Branch: pricing-ladder-2026-10-28

Reachability probes (record actuals; never claim a model that did not run):
- Coordinator: Muse Spark (parent harness model family).
- Builders (WS1-WS4 subagents): Muse Spark family (same harness). All four workstream agents run on the coordinator's model family; this is recorded honestly, not hidden.
- Gateway available: Vercel AI Gateway key present (boolean check only, value never printed). Tester adjudication will be routed through the gateway on a DIFFERENT model family (probe at test time; record the exact model id here when chosen). Mechanical gate checks (typecheck, build, scans, smoke) are deterministic and model-independent.

Per-workstream development model (honest):
- WS1 pricing surfaces: Muse Spark (subagent)
- WS2 site-wide mentions: Muse Spark (subagent)
- WS3 machine surfaces: Muse Spark (subagent)
- WS4 checkout wiring: Muse Spark (subagent)

TESTER (must be a different model family from builders): TBD at WS5 spawn — gateway model probe pending. If no different family is reachable, the report will say so plainly and stop at the preview/report stage rather than silently testing with the builder's model.
