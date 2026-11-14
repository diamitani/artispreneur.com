# Complete Toolkit plugin (`plugins/artispreneur/`, v2.0.0)

One installable package with everything Artispreneur provides as skills:

| What | Count | Where |
|---|---|---|
| Artist skills (the 48 Artist Shop skills, rewritten into one strict template) | 48 | `plugins/artispreneur/skills/<slug>/` |
| Label Team roles (one skill per role, each playbook in `references/`) | 42 roles, 264 playbooks | `plugins/artispreneur/skills/label-<role>/` |
| Label Team router (roster, "who handles X") | 1 | `skills/label-team/` |
| Live-tool helpers (fall back to the full skills when the MCP is not connected) | 4 | `get-started`, `plan-release`, `check-release-readiness`, `draft-epk` |

`plugins/artispreneur/catalog.json` is the machine-readable list (slug, name, kind, group, desk, description, path). `.claude-plugin/marketplace.json` at the repo root makes the repo installable as a Claude Code marketplace.

## Where each part comes from

- **Artist skills**: authored in the plugin itself (they are the source). The site's source of truth for *which* skills exist is still `lib/products.ts`; `tests/complete-toolkit.test.ts` fails if the plugin and `getMarketplaceSkillProducts()` ever disagree.
- **Label roles**: generated from `agents/label-team/<id>/` (SOUL, SKILLS, TOOLS, REFERENCES, `agent.json`) by `scripts/plugin/build_label_skills.py`. Do not hand-edit `skills/label-*`. Edit `agents/label-team/` and regenerate.
- **catalog.json**: generated from the SKILL.md files on disk.

## Commands

```sh
python3 scripts/plugin/build_label_skills.py            # regenerate label-* skills
python3 scripts/plugin/build_label_skills.py --check    # CI-style freshness check
npx tsx scripts/plugin/build-plugin-catalog.ts          # regenerate catalog.json
npx tsx --test tests/complete-toolkit.test.ts           # drift + spec checks (also in npm test)
claude plugin validate plugins/artispreneur             # Claude's own plugin validator
claude plugin validate .                                # marketplace manifest
```

After changing a role in `agents/label-team/`, run the label build, then the catalog build.

## What the checks cover

Every skill: name matches its folder and the Agent Skills naming rules, description under 1024 characters, every relative link and every hand-off resolves, and it appears in `README.md` and `SKILLS.md`. Label roles: one skill per roster entry, one playbook file per `agent.json` skill. The public MCP allowlist (`lib/mcp/public.ts`) is asserted to contain no `label-*` slug.

## Decisions that are Patrick's (not made in this change)

1. **Visibility.** This repo is private. Anyone installing from `/plugin marketplace add diamitani/artispreneur.com` needs repo access. A public install needs a public repo (or a public copy of `plugins/` plus `.claude-plugin/marketplace.json`). Shipping the Label Team playbooks in a public package also publishes content that is private today.
2. **License.** No `LICENSE` file exists. The plugin directory check requires one (`claude plugin validate plugins/artispreneur --profile directory`).
3. **Public MCP.** `docs/public-mcp.md` says label-workforce packs are excluded by design, so `PUBLIC_SKILL_SLUGS` is unchanged. Adding label roles to `/mcp`, `/v1/skills` or the downloads catalog (`lib/downloads/catalog.ts`, which has prices) is a separate allowlist and pricing decision.
4. **ChatGPT.** `chatgpt-plugin/` (1.1.3) is untouched; `plugins/artispreneur/plugin.json` is the 2.0.0 manifest to resubmit as a new version.
5. **Stale pricing.** `agents/skills/README.md` still says All-Access $9.99 and Label $99; `get_pricing` says $20 and $25 per seat. The plugin carries no prices and links to `/pricing`.
