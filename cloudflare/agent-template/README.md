# Agent Template

Copy this to start a new agent:

```bash
cd cloudflare
npm run agent:new -- my-agent-slug "My Agent Name"
# edit agents/my-agent-slug/covenant.md and skills/first-skill/SKILL.md
npm run agents:build && npm run verify
```

Folders (see `../FORMAT.md` for every field):

| Path | What it is |
|---|---|
| `covenant.md` | Binding contract: identity, rules, completion criteria. Frontmatter is machine-checked; prose is the system prompt. |
| `sub-agents/` | Specialist role briefs (folded into the prompt) or references to agents that report to this one. |
| `skills/<id>/SKILL.md` | Playbooks. `maturity: playbook` runs; `needs-tools` and `template` are refused honestly. |
| `workflows/` | `run-skill.json` is the one executed workflow; others are specifications only. |
| `references/` | Provenance: sources, postings, links. |
| `docs/` | Human documentation. |
| `knowledge-base/` | Catalogue of distilled knowledge (`retrieval: none` in v1). |
| `state-index/` | What state the runtime keeps for this agent (must match the runtime). |
| `evals/` | `evals.json`: thresholds and live cases. Offline cases come from `cloudflare/evals/platform-core.json`. |
| `observability/` | `contract.json`: extends the platform observability contract; may only tighten SLOs. |
