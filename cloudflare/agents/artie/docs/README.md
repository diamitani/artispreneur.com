# Artie

One agent. `sub-agents/<specialist>.md` is a role, `sub-agents/<specialist>--<name>.md` is a checklist, and `skills/<id>/SKILL.md` names its owner in `specialist:`.

To add a skill: create the folder, set `specialist:`, list it in `covenant.md` and in that specialist's `used_by_skills`, then run `npm run agents:build`.

Specialists are instructions loaded into one model call. They are not separate running models.
