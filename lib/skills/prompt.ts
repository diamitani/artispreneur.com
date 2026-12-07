import { getSkill, getSkills, skillsForDesk } from "./catalog";

type Access = "subscription" | "owned" | "preview" | "locked";

const LABEL: Record<Access, string> = {
  subscription: "unlocked",
  owned: "owned",
  preview: "free preview",
  locked: "locked",
};

/**
 * Compact skill index for the system prompt. Full playbooks load on demand
 * via use_skill (progressive disclosure keeps the prompt small).
 */
export function buildSkillIndex(access: Record<string, Access> | null): string {
  const lines = getSkills().map((s) => {
    const a = access?.[s.slug];
    const status = a ? ` [${LABEL[a]}${a === "locked" ? `, ${s.price}` : ""}]` : "";
    // Keep every exact slug and entitlement; load the full description via use_skill.
    return `- ${s.slug}: ${s.name}${status}`;
  });
  return `

Artist Shop skills (one agent, many skills):
- Use load_workspace_skill with a short query to discover registered/custom skills without loading all playbooks. A registered skill is not proof that every execution tool is configured.
- When a request matches a skill below, call use_skill with its slug FIRST, then follow the playbook it returns.
- When you save the finished deliverable (create_document / create_video / create_sub_agent), pass the same slug as \`skill\`.
- Locked skills: give brief general guidance, then tell the artist the price and that they can unlock it at /services/<slug> (or everything with All-Access, $9.99/month). Never produce a locked skill's full deliverable.
${lines.join("\n")}`;
}

/** Desk (sub-agent) specialization, appended to the desk brief. */
export function buildDeskSkillFocus(baseKind: string, mission?: string | null): string {
  const skills = skillsForDesk(baseKind);
  const focus = skills.length ? `\n- This team's specialist skills: ${skills.map((s) => s.slug).join(", ")}.` : "";
  const why = mission ? `\n- This sub-agent's mission: ${mission}` : "";
  return focus + why;
}

/**
 * When the artist arrives via /app/desks/go?skill=<slug>, inject an explicit
 * instruction so the desk agent loads that playbook first (no orphan starters).
 */
export function buildActiveSkillFocus(slug: string): string {
  const skill = getSkill(slug);
  if (!skill) return "";
  return `

ACTIVE SKILL (attached by the artist from the + menu, Artist Shop or First Session):
- Slug: ${skill.slug}
- Name: ${skill.name}
- Desk: ${skill.desk}
- On the artist's next message, call use_skill with slug "${skill.slug}" BEFORE drafting the deliverable, then follow its playbook.
- Pass skill: "${skill.slug}" when you save via create_document / create_video.
- Starter the artist sees: ${skill.starter}`;
}
