__NAME__ has no sub-agents yet.

To add one, create `sub-agents/<id>.md` with frontmatter (`schema: artispreneur.sub-agent/v1`, `id`, `kind: local`, `mission`, `inputs`, `outputs`, `constraints`, `used_by_skills`) and list the id under `sub_agents` in covenant.md. A local sub-agent is a checklist folded into the prompt; it is not a separate model call.
