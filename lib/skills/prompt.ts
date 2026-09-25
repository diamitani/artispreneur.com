import { getSkills, skillsForDesk } from "./catalog";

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
    return `- ${s.slug}: ${s.name} — ${s.tagline}${status}`;
  });
  return `

Artist Shop skills (one agent, many skills):
- When a request matches a skill below, call use_skill with its slug FIRST, then follow the playbook it returns.
- When you save the finished deliverable (create_document / create_video / create_sub_agent), pass the same slug as \`skill\`.
- Locked skills: give brief general guidance, then tell the artist the price and that they can unlock it at /services/<slug> (or everything with All-Access, $9.99/mo). Never produce a locked skill's full deliverable.
${lines.join("\n")}`;
}

/** Desk (sub-agent) specialization, appended to the desk brief. */
export function buildDeskSkillFocus(baseKind: string, mission?: string | null): string {
  const skills = skillsForDesk(baseKind);
  const focus = skills.length ? `\n- This desk's specialist skills: ${skills.map((s) => s.slug).join(", ")}.` : "";
  const why = mission ? `\n- This sub-agent's mission: ${mission}` : "";
  return focus + why;
}
