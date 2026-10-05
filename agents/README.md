# Artispreneur Agent Workspace

The Artispreneur Agent Workspace is a portable, runtime-agnostic agent package
for a single master agent ("Artist Success Orchestrator") that delegates to
career-vertical sub-agents, each composed of narrow, reusable Skills.

## Canonical stack (v1 default)
- **Agent runtime:** ROSTR framework, deployed on AWS AgentCore (EC2/Hermes runtime)
- **Data plane:** Supabase (Postgres + Auth + Storage) as system of record
- **Backups:** AWS S3 (primary) + Google Cloud Storage (mirror), versioned + lifecycle-tiered
- **Skill contract:** portable Markdown + YAML frontmatter (translated by adapters)
- **Secondary harnesses:** ChatGPT Agent Builder (Custom GPT) and Claude Managed Agents,
  wired through the `adapters/` compatibility layer so the same SOUL/AGENT/SKILL files
  drive every surface without rewriting logic per platform.

## Folder map
| Folder | Purpose |
|---|---|
| `SOUL.md` | Master agent identity, mission, values, operating protocol, memory model |
| `AGENTS.md` | Registry and index of every sub-agent and how they relate |
| `agents/` | One folder per sub-agent: `AGENT.md`, routing notes, local references |
| `skills/` | One folder per reusable Skill: `SKILL.md` with inputs/outputs/steps |
| `references/` | Grounded source material (courses, templates, directory schema). `references/label-operations/` is the label-operating knowledge base: one master doc + the 128-source CSV it cites |
| `prompts/` | Ready-to-use prompt templates for onboarding, check-ins, campaigns |
| `schemas/` | JSON Schemas for the shared data objects agents read/write |
| `manifests/` | YAML registries: agents, skills, routing policy, safety policy |
| `adapters/` | Deployment glue for ROSTR/AgentCore, ChatGPT Agent Builder, Claude |
| `label-team/` | 42 record-label staff agents (A&R, marketing, ops, rights, finance...) built from real job postings, for people running their own label |
| `<agent-slug>/` with a `manifest.json` | **Runnable Rostr v2 agents** (e.g. `artist-bio/`, `social-content/`, `video-treatment/`): `instructions.md` + `skills/<skill>.md` + `tools/` + `manifest.json`. Validated by PAL and compiled into `lib/rostr/agents.generated.ts` at build (`npm run agents:build`); executed in-app by `/api/harness/runs`. |

## Source material folded into v1
- PR outreach sequencing and intro-email structure, from the existing
  12-week campaign template and standalone intro template.
- Rights & business education: copyright, licensing, PRO registration,
  streaming distribution, and business incorporation guides.
- These are indexed in `references/artispreneur-source-index.md` and
  linked from the PR, Distribution, and Legal/Business Setup skills.

## Quick start (no-code friendly)
1. Create a Supabase project; run `schemas/*.json` → generate matching tables
   (Artist, Project, Campaign, OutreachContact, AgentRun).
2. Deploy the ROSTR agent bundle to AWS AgentCore using `adapters/aws-agentcore/`.
3. Point `adapters/rostr/rostr.config.yaml` at your Supabase URL/keys and S3 bucket.
4. Import the CSV directories (blogs, playlists, radio, venues, press) into
   Supabase tables described in `references/directory-schema.md` — do not ship
   raw CSVs inside the agent context; expose them only via the
   `directory-search` Skill's Supabase query tool.
5. For a fast demo surface, register `adapters/chatgpt-agent-builder/` or
   `adapters/claude-managed-agent/` configs as a Custom GPT / Claude project
   pointing at the same SOUL.md + AGENT.md + SKILL.md files as instructions.

## Status tags
`#agent-workspace-scaffold-complete` — this package
`#next: connect-supabase-schema`, `#next: deploy-aws-agentcore`,
`#next: wire-directory-search-tool`, `#next: contracts-legal-review-flow`
