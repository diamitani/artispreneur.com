/**
 * Generator script for Artispreneur's 33 Canonical Skills
 * Produces production-grade SKILL.md packages with TypeSafe AI (Jev System One)
 * and Vercel AI Gateway specifications for all 33 catalog products.
 */
import fs from "fs";
import path from "path";
import { PRODUCTS, formatPriceCents, type Product } from "../lib/products";
import { SKILL_PACKAGES, type SkillPackage } from "../lib/skills/catalog";

interface SkillMetadata {
  ownerAgent: string;
  deskKind: string;
  schema: string;
  department: string;
  claimCheck: boolean;
  needsSandbox: boolean;
  proFeature: boolean;
}

const METADATA_MAP: Record<string, SkillMetadata> = {
  // Studio
  "create-an-epk": {
    ownerAgent: "epk-builder",
    deskKind: "press",
    schema: "schemas/project.schema.json",
    department: "epk_builder",
    claimCheck: true,
    needsSandbox: false,
    proFeature: false,
  },
  "create-an-artist-bio": {
    ownerAgent: "brand-strategist",
    deskKind: "press",
    schema: "schemas/agent-output.schema.json",
    department: "epk_builder",
    claimCheck: true,
    needsSandbox: false,
    proFeature: false,
  },
  "create-brand-logo": {
    ownerAgent: "brand-strategist",
    deskKind: "business",
    schema: "schemas/agent-output.schema.json",
    department: "promotion_pr",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },
  "write-brand-guidelines": {
    ownerAgent: "brand-strategist",
    deskKind: "business",
    schema: "schemas/agent-output.schema.json",
    department: "promotion_pr",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },

  // Contracts
  "create-split-sheet-agreement": {
    ownerAgent: "contracts-agent",
    deskKind: "legal",
    schema: "schemas/agent-output.schema.json",
    department: "business_legal",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },
  "license-music": {
    ownerAgent: "contracts-agent",
    deskKind: "legal",
    schema: "schemas/outreach.schema.json",
    department: "sync_licensing",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },

  // Legal entity
  "get-ein": {
    ownerAgent: "legal-business-setup-agent",
    deskKind: "legal",
    schema: "schemas/project.schema.json",
    department: "business_legal",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },
  "create-llc": {
    ownerAgent: "legal-business-setup-agent",
    deskKind: "legal",
    schema: "schemas/project.schema.json",
    department: "business_legal",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },
  "create-c-corp": {
    ownerAgent: "legal-business-setup-agent",
    deskKind: "legal",
    schema: "schemas/project.schema.json",
    department: "business_legal",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },

  // Finance
  "open-business-bank-account": {
    ownerAgent: "finance-manager",
    deskKind: "finance",
    schema: "schemas/project.schema.json",
    department: "business_legal",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },
  "manage-business-expenses": {
    ownerAgent: "finance-manager",
    deskKind: "finance",
    schema: "schemas/agent-output.schema.json",
    department: "business_legal",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },
  "file-business-taxes": {
    ownerAgent: "finance-manager",
    deskKind: "finance",
    schema: "schemas/project.schema.json",
    department: "business_legal",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },
  "track-royalties-on-dsps": {
    ownerAgent: "finance-manager",
    deskKind: "finance",
    schema: "schemas/project.schema.json",
    department: "release_distribution",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },
  "write-a-business-plan": {
    ownerAgent: "career-strategist",
    deskKind: "finance",
    schema: "schemas/project.schema.json",
    department: "business_legal",
    claimCheck: true,
    needsSandbox: false,
    proFeature: false,
  },

  // Publishing & PRO
  "register-with-pro": {
    ownerAgent: "legal-business-setup-agent",
    deskKind: "legal",
    schema: "schemas/project.schema.json",
    department: "business_legal",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },
  "register-tracks-with-pro": {
    ownerAgent: "legal-business-setup-agent",
    deskKind: "legal",
    schema: "schemas/project.schema.json",
    department: "business_legal",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },
  "claim-tracks-with-pro": {
    ownerAgent: "legal-business-setup-agent",
    deskKind: "legal",
    schema: "schemas/project.schema.json",
    department: "business_legal",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },

  // Release & DSP
  "set-up-dsp": {
    ownerAgent: "distribution-manager",
    deskKind: "distribution",
    schema: "schemas/project.schema.json",
    department: "release_distribution",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },
  "release-music-with-dsp": {
    ownerAgent: "distribution-manager",
    deskKind: "distribution",
    schema: "schemas/campaign.schema.json",
    department: "release_distribution",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },

  // Catalogue
  "extract-metadata-from-track": {
    ownerAgent: "distribution-manager",
    deskKind: "distribution",
    schema: "schemas/project.schema.json",
    department: "release_distribution",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },
  "transcribe-lyrics": {
    ownerAgent: "content-producer",
    deskKind: "content",
    schema: "schemas/agent-output.schema.json",
    department: "content_creation",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },
  "upload-track-to-catalogue": {
    ownerAgent: "distribution-manager",
    deskKind: "distribution",
    schema: "schemas/project.schema.json",
    department: "release_distribution",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },

  // Content & marketing
  "create-content-calendar": {
    ownerAgent: "content-producer",
    deskKind: "content",
    schema: "schemas/campaign.schema.json",
    department: "content_creation",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },
  "generate-social-media-content": {
    ownerAgent: "content-producer",
    deskKind: "content",
    schema: "schemas/campaign.schema.json",
    department: "content_creation",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },
  "create-lyric-video": {
    ownerAgent: "content-producer",
    deskKind: "content",
    schema: "schemas/campaign.schema.json",
    department: "content_creation",
    claimCheck: false,
    needsSandbox: true,
    proFeature: false,
  },
  "write-music-video-treatment": {
    ownerAgent: "content-producer",
    deskKind: "content",
    schema: "schemas/campaign.schema.json",
    department: "content_creation",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },
  "upload-music-video-to-youtube": {
    ownerAgent: "content-producer",
    deskKind: "content",
    schema: "schemas/campaign.schema.json",
    department: "content_creation",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },
  "analyze-social-media-engagement": {
    ownerAgent: "pr-manager",
    deskKind: "content",
    schema: "schemas/agent-output.schema.json",
    department: "promotion_pr",
    claimCheck: true,
    needsSandbox: false,
    proFeature: false,
  },

  // Merch
  "create-merch-designs": {
    ownerAgent: "brand-strategist",
    deskKind: "merch",
    schema: "schemas/project.schema.json",
    department: "content_creation",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },
  "set-up-merch-drop-shipping": {
    ownerAgent: "brand-strategist",
    deskKind: "merch",
    schema: "schemas/project.schema.json",
    department: "business_legal",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },

  // Outreach
  "add-music-to-collaborative-playlist": {
    ownerAgent: "pr-manager",
    deskKind: "booking",
    schema: "schemas/outreach.schema.json",
    department: "booking_touring",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },

  // Meta
  "build-an-agent": {
    ownerAgent: "artist-success-orchestrator",
    deskKind: "main",
    schema: "schemas/project.schema.json",
    department: "general_inquiry",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },
  "build-a-skill": {
    ownerAgent: "artist-success-orchestrator",
    deskKind: "main",
    schema: "schemas/project.schema.json",
    department: "general_inquiry",
    claimCheck: false,
    needsSandbox: false,
    proFeature: false,
  },
};

function generateSkillMarkdown(product: Product, pkg: SkillPackage, meta: SkillMetadata): string {
  const toolsFormatted = pkg.tools.map((t) => `  - ${t}`).join("\n");
  const inputsFormatted = pkg.inputs.map((i) => `- **${i}**`).join("\n");
  const deliverablesFormatted = pkg.deliverables.map((d) => `- ${d}`).join("\n");
  const stepsFormatted = pkg.steps.map((s, idx) => `${idx + 1}. **${s}**`).join("\n");
  const guardrailsFormatted = pkg.guardrails.map((g) => `- ${g}`).join("\n");

  return `---
name: ${product.slug}
title: "${product.name}"
owner_agent: ${meta.ownerAgent}
desk: ${meta.deskKind}
category: "${product.group}"
price: "${formatPriceCents(product.amountCents)}"
minutes: ${pkg.minutes}
version: "1.0.0"
output_schema: ${meta.schema}
tools:
${toolsFormatted}
gateway_model: openai/gpt-4o-mini
jev_evaluation:
  department: ${meta.department}
  intent_confidence_threshold: 0.80
  needs_sandbox: ${meta.needsSandbox}
  has_unverified_claims: ${meta.claimCheck}
  requires_pro: ${meta.proFeature}
  system_one_prompt: "Does the user prompt intend to execute ${product.name.toLowerCase()} (${product.slug})?"
---

# ${product.name} — Artispreneur Skill Package

> **Tagline:** ${pkg.tagline}  
> **Desk:** \`${meta.deskKind}\` · **Specialist Agent:** \`${meta.ownerAgent}\` · **Estimated Time:** ${pkg.minutes} min · **Pricing:** ${formatPriceCents(product.amountCents)}

---

## 1. Executive Summary & Purpose

${product.blurb}

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **${product.name}** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"${pkg.starter}"*
- An artist needs to complete or update their **${product.name.toLowerCase()}** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** \`${product.slug.replace(/-/g, " ")}\`, \`${product.name.toLowerCase()}\`, \`${product.group.toLowerCase()}\`.

---

## 3. TypeSafe AI (Jev System One) & Vercel AI Gateway Execution Blueprint

This skill is powered by Artispreneur's dual-engine AI architecture:

### A. Sub-50ms TypeSafe AI (Jev System One) Evaluation
Before generating heavy content or calling tools, TypeSafe's Jev model evaluates artist readiness and regulatory risk:
- **Department Routing:** Classified as \`${meta.department}\`.
- **Claim Verification:** \`${meta.claimCheck ? "Active" : "Bypassed"}\` — detects numeric streaming statistics, chart awards, or press quotes requiring factual sourcing.
- **Compute Sandbox:** \`${meta.needsSandbox ? "Required (video/media compilation)" : "Not required"}\`.
- **Pro Entitlement:** \`${meta.proFeature ? "Pro-gated" : "Standard one-time or subscription access"}\`.

### B. Vercel AI Gateway Streaming Model Execution
Once validated, execution routes through the Vercel AI Gateway (\`AI_GATEWAY_API_KEY\`):
- **Model:** \`openai/gpt-4o-mini\` (or configured \`AI_MODEL\`).
- **Streaming & Tools:** Dispatches tool calls (\`${pkg.tools.join(", ")}\`) to generate structured deliverables directly into the artist's Library.
- **Fail-Safe Contract:** If the AI Gateway is temporarily unreachable, execution degrades gracefully to deterministic heuristic playbooks.

---

## 4. Required Artist Inputs

Before drafting or finalizing, interview the artist for the following details:
${inputsFormatted}

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
${stepsFormatted}

### Agent Internal Execution Instructions
\`\`\`text
${pkg.playbook}
\`\`\`

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
${deliverablesFormatted}

Deliverables are persisted via \`create_document\` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

${guardrailsFormatted}
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "${pkg.starter}"

### Step 1: Jev System One Evaluation (<50ms)
\`\`\`json
{
  "department": "${meta.department}",
  "departmentConfidence": 0.96,
  "hasUnverifiedClaims": ${meta.claimCheck},
  "needsSandbox": ${meta.needsSandbox},
  "requiresPro": ${meta.proFeature}
}
\`\`\`

### Step 2: Agent Response (via Vercel AI Gateway)
The agent opens with an encouraging, professional tone, asks the necessary clarifying questions from **Section 4**, verifies prerequisites, and guides the artist through the structured steps.

### Step 3: Tool Invocation & Delivery
The agent executes the required tool call (e.g. \`create_document\`), linking the finished deliverable to the artist's workspace Library.

---
*Artispreneur Skill Specification · Version 1.0.0 · Art Means Business.*
`;
}

function main() {
  const skillsDir = path.resolve(__dirname, "../agents/skills");
  if (!fs.existsSync(skillsDir)) {
    fs.mkdirSync(skillsDir, { recursive: true });
  }

  const generatedSlugs: string[] = [];

  for (const product of PRODUCTS) {
    if (product.billingModel !== "one-time" || product.slug === "directory-download") {
      continue;
    }

    const pkg = SKILL_PACKAGES[product.slug];
    const meta = METADATA_MAP[product.slug];

    if (!pkg || !meta) {
      console.warn(`[WARN] Skipping ${product.slug}: missing pkg or meta`);
      continue;
    }

    const targetFolder = path.join(skillsDir, product.slug);
    if (!fs.existsSync(targetFolder)) {
      fs.mkdirSync(targetFolder, { recursive: true });
    }

    const skillMdContent = generateSkillMarkdown(product, pkg, meta);
    const targetFile = path.join(targetFolder, "SKILL.md");
    fs.writeFileSync(targetFile, skillMdContent, "utf8");
    generatedSlugs.push(product.slug);
  }

  console.log(`Successfully generated ${generatedSlugs.length} skills in agents/skills/!`);
}

main();
