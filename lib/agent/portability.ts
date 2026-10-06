import { z } from "zod";
import type { DeskKind } from "@/lib/desks/config";
import { DESKS, DESK_KINDS } from "@/lib/desks/config";
import { getSkills, skillsForDesk, getSkill, type Skill } from "@/lib/skills/catalog";
import { SYSTEM_PROMPT } from "@/lib/agent/system-prompt";

export const AgentPackageSchema = z.object({
  format: z.literal("artispreneur-agent"),
  version: z.string().default("1.0.0"),
  exportedAt: z.string(),
  agent: z.object({
    id: z.string().optional(),
    name: z.string().min(1).max(100),
    tagline: z.string().max(200).optional().nullable(),
    kind: z.string(),
    baseKind: z.enum(DESK_KINDS),
    systemPrompt: z.string(),
    tools: z.array(z.string()).default([]),
    skills: z.array(z.string()).default([]),
    memory: z.record(z.string(), z.unknown()).optional(),
  }),
  playbooks: z.array(
    z.object({
      slug: z.string(),
      name: z.string(),
      department: z.string(),
      instructions: z.string(),
    })
  ).default([]),
  instructions: z.object({
    claude: z.string().optional(),
    openInterpreter: z.string().optional(),
    cursor: z.string().optional(),
  }).optional(),
});

export type AgentPackage = z.infer<typeof AgentPackageSchema>;

/**
 * Generate platform-specific installation instructions for an agent.
 */
export function generatePlatformInstructions(agentName: string, systemPrompt: string) {
  return {
    claude: `### Claude Project Instructions for ${agentName}
1. Create a new Project in Claude (claude.ai).
2. Set Project Name to "${agentName}".
3. Paste the following into "Project Instructions":

${systemPrompt}`,
    openInterpreter: `### Open-Interpreter Instructions
Run with custom system message:
interpreter --custom_instructions "${systemPrompt.replace(/"/g, '\\"')}"`,
    cursor: `### Cursor / IDE Rule (.cursorrules)
Add to .cursorrules:
You are ${agentName}, an autonomous music business agent operating under the Artispreneur framework.
${systemPrompt}`,
  };
}

/**
 * Build a full, portable Agent Package ready for export.
 */
export function buildAgentPackage(params: {
  deskId?: string;
  name: string;
  tagline?: string | null;
  kind: string;
  baseKind: DeskKind;
  skillsFilter?: string[];
}): AgentPackage {
  const { deskId, name, tagline, kind, baseKind, skillsFilter } = params;
  const deskInfo = DESKS[baseKind] || DESKS.main;

  const relevantSkills: Skill[] = (skillsFilter && skillsFilter.length > 0)
    ? skillsFilter.map(getSkill).filter((s): s is Skill => Boolean(s))
    : skillsForDesk(baseKind);

  const systemPrompt = `${SYSTEM_PROMPT}

[Active Team Assignment]: ${name} (${kind})
[Mission]: ${tagline || deskInfo.tagline}
[Primary Department]: ${baseKind.toUpperCase()}
[Installed Skills]: ${relevantSkills.map((s) => s.slug).join(", ")}`;

  return {
    format: "artispreneur-agent",
    version: "1.0.0",
    exportedAt: new Date().toISOString(),
    agent: {
      id: deskId,
      name,
      tagline: tagline || deskInfo.tagline,
      kind,
      baseKind,
      systemPrompt,
      tools: [
        "search_directory",
        "create_document",
        "run_computer_code",
        "compile_sandbox_deliverable",
        "create_video",
        "use_skill",
      ],
      skills: relevantSkills.map((s) => s.slug),
      memory: {
        platform: "Artispreneur Music Business OS",
        deskKind: kind,
        baseKind,
      },
    },
    playbooks: relevantSkills.map((s) => ({
      slug: s.slug,
      name: s.name,
      department: s.category || s.desk,
      instructions: s.playbook,
    })),
    instructions: generatePlatformInstructions(name, systemPrompt),
  };
}

/**
 * Parse an incoming Agent Package or Skill Markdown file.
 */
export function parseImportedContent(raw: string): {
  type: "agent" | "skill";
  name: string;
  tagline: string;
  baseKind: DeskKind;
  content: AgentPackage | { slug: string; name: string; playbook: string };
} {
  // Check if it's JSON
  try {
    const json = JSON.parse(raw);
    const parsed = AgentPackageSchema.parse(json);
    return {
      type: "agent",
      name: parsed.agent.name,
      tagline: parsed.agent.tagline || "Imported autonomous agent team",
      baseKind: parsed.agent.baseKind,
      content: parsed,
    };
  } catch {
    // Check if it's Markdown / SKILL.md
    const frontmatterMatch = /^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/.exec(raw);
    if (frontmatterMatch) {
      const frontmatter = frontmatterMatch[1];
      const body = frontmatterMatch[2];

      const nameMatch = /^name:\s*(.+)$/m.exec(frontmatter);
      const slugMatch = /^slug:\s*(.+)$/m.exec(frontmatter);
      const name = nameMatch ? nameMatch[1].trim().replace(/^["']|["']$/g, "") : "Custom Imported Skill";
      const slug = slugMatch ? slugMatch[1].trim().replace(/^["']|["']$/g, "") : "custom-imported-skill";

      return {
        type: "skill",
        name,
        tagline: `Imported playbook: ${name}`,
        baseKind: "custom" as any in DESK_KINDS ? "main" : "main",
        content: {
          slug,
          name,
          playbook: body.trim(),
        },
      };
    }

    throw new Error("Invalid file format. Please upload an Artispreneur Agent JSON or standard SKILL.md file.");
  }
}
