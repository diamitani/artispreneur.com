# agents/: source files the Next.js app compiles

This folder is **not** an agent runtime. The one agent runtime is the
Cloudflare Worker in `cloudflare/` (58 agents in `cloudflare/agents/<slug>/`);
see `cloudflare/README.md`. Live chat (Ask Artie) runs in `app/api/chat`.

What is here, and what reads it:

| Path | What it is | Read by |
|---|---|---|
| `artist-bio/`, `social-content/`, `video-treatment/`, `music-contract/`, `music-license/`, `split-sheet/` | Rostr v2 review agents: `instructions.md` + `skills/<skill>.md` + `manifest.json` | `npm run agents:build` → `lib/rostr/agents.generated.ts` (validated by PAL in `lib/rostr/pal.ts`) |
| `team/*.soul.md` | Desk personalities (manager, publicist, booking...) | `npm run agents:build` → `lib/desks/souls.generated.ts` |
| `build-team/*.soul.md` | Internal product org (14 roles: product, engineering, platform, QA, growth) — delegation briefs for coding-agent sessions working ON the repo. **Not compiled into the app** (see `build-team/README.md`, registry in `manifests/build-team-registry.yaml`) | Humans + harness sessions only; no build step |
| `skills/<slug>/SKILL.md` | Artist-facing skill playbooks | skills catalog (`lib/skills/catalog.ts`), downloads, `lib/rostr/skill-registry.json` |
| `manifests/*.yaml` | Skill and routing registries | `lib/rostr/skills.ts`, `tests/skill-registry-alignment.test.ts` |
| `prompts/*.md` | Prompt templates | `lib/prompts/index.ts`, `scripts/build-prompt-library.ts` |
| `references/` | Source material (EPK, PR, rights, label operations) | RAG export, Cloudflare agent knowledge bases |

After editing anything under an agent folder or `team/`, run:

```bash
npm run agents:build
```

Never hand-edit `lib/rostr/agents.generated.ts`.
