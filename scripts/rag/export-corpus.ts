/**
 * Export RAG corpus from Academy lessons, Free Package SOPs, desk briefs,
 * skill playbooks, and pricing rules → content/rag/corpus.json
 *
 *   npx tsx scripts/rag/export-corpus.ts
 *   npm run rag:export
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { DESKS, DESK_KINDS } from "../../lib/desks/config";
import { getSkills } from "../../lib/skills/catalog";
import {
  FREE_PACKAGE_STEPS,
  START_PATH_LINE_ITEMS,
  getCourses,
  TAGLINE,
} from "../../lib/content";
import {
  formatPriceCents,
  PRODUCTS,
} from "../../lib/products";
import type { RagChunk, RagSourceKind } from "../../lib/rag/types";

const ROOT = join(process.cwd());
const OUT_DIR = join(ROOT, "content", "rag");
const LESSONS_DIR = join(ROOT, "data", "lessons");
const TODAY = new Date().toISOString().slice(0, 10);

function chunkId(kind: RagSourceKind, ...parts: string[]): string {
  return [kind, ...parts].map((p) => p.replace(/[^a-z0-9_-]+/gi, "-").toLowerCase()).join("__");
}

/** Split markdown on ## headings; keep intro as its own chunk when long enough. */
function splitMarkdown(md: string, maxChars = 2200): { title: string; text: string }[] {
  const parts = md.split(/(?=^##\s+)/m).map((p) => p.trim()).filter(Boolean);
  const out: { title: string; text: string }[] = [];
  for (const part of parts) {
    const m = part.match(/^##\s+(.+?)(?:\n|$)/);
    const heading = m?.[1]?.trim() ?? "Overview";
    const body = part.trim();
    if (body.length <= maxChars) {
      out.push({ title: heading, text: body });
      continue;
    }
    // Further split long chapters on ### 
    const subs = body.split(/(?=^###\s+)/m).map((s) => s.trim()).filter(Boolean);
    if (subs.length <= 1) {
      for (let i = 0; i < body.length; i += maxChars) {
        out.push({ title: `${heading} (part ${Math.floor(i / maxChars) + 1})`, text: body.slice(i, i + maxChars) });
      }
    } else {
      for (const sub of subs) {
        const sm = sub.match(/^###\s+(.+?)(?:\n|$)/);
        const st = sm?.[1]?.trim() ?? heading;
        if (sub.length <= maxChars) out.push({ title: `${heading}: ${st}`, text: sub });
        else {
          for (let i = 0; i < sub.length; i += maxChars) {
            out.push({
              title: `${heading}: ${st} (part ${Math.floor(i / maxChars) + 1})`,
              text: sub.slice(i, i + maxChars),
            });
          }
        }
      }
    }
  }
  return out.filter((c) => c.text.length >= 80);
}

function courseSlugToSkillHint(slug: string): string | null {
  const map: Record<string, string> = {
    "how-to-register-an-e-i-n": "get-ein",
    "how-to-setup-an-llc": "create-llc",
    "how-to-setup-a-business-bank-account": "open-business-bank-account",
    "how-to-register-with-a-p-r-o": "register-with-pro",
    "how-to-add-songs-to-your-pro": "register-with-pro",
    "how-to-distribute-your-music": "release-music-with-dsp",
    "how-to-brand-yourself-as-an-artist": "create-an-epk",
    "how-to-copyright-your-music": "license-music",
    "how-to-license-your-music": "license-music",
    "how-to-file-business-taxes": "write-a-business-plan",
  };
  return map[slug] ?? null;
}

function deskForCourse(slug: string): string | null {
  const skill = courseSlugToSkillHint(slug);
  if (!skill) return null;
  const sk = getSkills().find((s) => s.slug === skill);
  return sk?.desk ?? null;
}

function exportAcademy(): RagChunk[] {
  const chunks: RagChunk[] = [];
  if (!existsSync(LESSONS_DIR)) return chunks;
  const courses = getCourses();
  const files = readdirSync(LESSONS_DIR).filter((f) => f.endsWith(".md"));
  for (const file of files) {
    const slug = file.replace(/\.md$/, "");
    const course = courses.find((c) => c.slug === slug);
    const raw = readFileSync(join(LESSONS_DIR, file), "utf-8");
    const sections = splitMarkdown(raw);
    const skillId = courseSlugToSkillHint(slug);
    const desk = deskForCourse(slug);
    sections.forEach((sec, i) => {
      chunks.push({
        id: chunkId("academy", slug, String(i + 1)),
        title: `${course?.title ?? slug}: ${sec.title}`,
        desk,
        skillId,
        sourceKind: "academy",
        sourceUrl: `/academy/${slug}`,
        lastUpdated: TODAY,
        text: sec.text,
        keywords: [slug, course?.category ?? "", skillId ?? ""].filter(Boolean),
      });
    });
  }
  return chunks;
}

function exportFreePackage(): RagChunk[] {
  return FREE_PACKAGE_STEPS.map((step) => ({
    id: chunkId("free_package", `step-${step.n}`),
    title: `Free Package · Step ${step.n}: ${step.title}`,
    desk: "business",
    skillId: courseSlugToSkillHint(step.courseSlug ?? "") ,
    sourceKind: "free_package" as const,
    sourceUrl: "/free",
    lastUpdated: TODAY,
    text:
      `${step.title}\n\n${step.description}` +
      (step.note ? `\n\nTiming note: ${step.note}` : "") +
      (step.courseSlug ? `\n\nRelated Academy course: /academy/${step.courseSlug}` : "") +
      `\n\nGuided setup on /free is free. Paid agent runs are labeled on Services / All-Access. ` +
      `Never invent IRS or state fees — EIN is $0 from the IRS; LLC is state fee only.`,
    keywords: ["free package", "ein", "llc", "pro", "bank", step.title.toLowerCase()],
  }));
}

function exportDeskPlaybooks(): RagChunk[] {
  return DESK_KINDS.map((kind) => {
    const d = DESKS[kind];
    return {
      id: chunkId("desk_playbook", kind),
      title: `${d.name} playbook`,
      desk: kind,
      skillId: null,
      sourceKind: "desk_playbook" as const,
      sourceUrl: `/app/desks`,
      lastUpdated: TODAY,
      text:
        `${d.name} — ${d.tagline}\n\nAgent brief:\n${d.brief}\n\n` +
        `Starters:\n` +
        d.starters.map((s) => `- ${s.title}: ${s.prompt}`).join("\n") +
        `\n\nLibrary item types: ${d.itemTypes.join(", ")}.`,
      keywords: [kind, d.name.toLowerCase(), ...d.itemTypes],
    };
  });
}

function exportSkillPlaybooks(): RagChunk[] {
  return getSkills().map((s) => ({
    id: chunkId("skill_playbook", s.slug),
    title: `Skill: ${s.name}`,
    desk: s.desk,
    skillId: s.slug,
    sourceKind: "skill_playbook" as const,
    sourceUrl: `/services/${s.slug}`,
    lastUpdated: TODAY,
    text:
      `${s.name} (${formatPriceCents(s.amountCents)}) — ${s.tagline}\n\n` +
      `${s.blurb}\n\n` +
      `Deliverables:\n${s.deliverables.map((x) => `- ${x}`).join("\n")}\n\n` +
      `Ask first:\n${s.inputs.map((x) => `- ${x}`).join("\n")}\n\n` +
      `Steps:\n${s.steps.map((x, i) => `${i + 1}. ${x}`).join("\n")}\n\n` +
      `Guardrails:\n${s.guardrails.map((x) => `- ${x}`).join("\n")}\n\n` +
      `Playbook:\n${s.playbook}`,
    keywords: [s.slug, s.category, s.desk, ...s.deliverables.slice(0, 3)],
  }));
}

/** Label-operations knowledge base (agents/references/label-operations). */
function exportLabelOps(): RagChunk[] {
  const file = join(ROOT, "agents", "references", "label-operations", "master-music-label-operating-structure.md");
  if (!existsSync(file)) return [];
  const raw = readFileSync(file, "utf-8").replace(/^---\n[\s\S]*?\n---\n/, "");
  return splitMarkdown(raw).map((sec, i) => ({
    id: chunkId("label_ops", String(i + 1), sec.title.slice(0, 40)),
    title: `Label operations: ${sec.title}`,
    desk: "business",
    skillId: null,
    sourceKind: "label_ops" as const,
    sourceUrl: "/label",
    lastUpdated: TODAY,
    text: sec.text,
    keywords: ["label", "record label", "llc", "c corp", "sole proprietor", "ein", "operating agreement", "bylaws", "articles of organization", "incorporation", "legalzoom", "rocket lawyer", "secretary of state", "royalties", "recoupment", "distribution", "isrc"],
  }));
}

function exportPricing(): RagChunk[] {
  // Pricing ladder (Patrick, 2026-10-28). The All-Access cost label in
  // lib/content.ts (START_PATH_LINE_ITEMS, WS1/WS4 owned, not edited here)
  // still carries the prior annual price at base, and the All-Access blurb
  // in lib/products.ts (WS4 owned) still carries the prior annual price,
  // so this export overrides both with the
  // ladder instead of copying them verbatim. Once WS4 updates those sources,
  // the overrides below stay correct and can be simplified to a passthrough.
  const lines = START_PATH_LINE_ITEMS.map((i) => {
    const costLabel = i.id === "all-access" ? "$9.99/mo" : i.costLabel;
    const ceiling = i.inSoftwareCeiling
      ? " (counts toward the $100 software plus federal ceiling)"
      : " (NOT in $100 ceiling, pay state or official)";
    return `- ${i.label}: ${costLabel}${ceiling}\n  ${i.detail}`;
  }).join("\n");

  const products = PRODUCTS.map((p) => {
    if (p.slug === "all-access") {
      return `- ${p.name} (${p.slug}): $9.99/mo : Full Agent Access: $9.99 per month, billed monthly. All 7 team agents, 5x token capacity, directory CSV export, and the full Academy. Every Artist Shop skill is free for signed-in members. Free includes 20 assistant messages/day on free models. Bring your own free AI key for unlimited.`;
    }
    if (p.slug === "label") {
      return `- ${p.name} (${p.slug}): $25 per seat per month, planned and waitlist only, not available for purchase : ${p.blurb}`;
    }
    return p.availability === "planned"
      ? `- ${p.name} (${p.slug}): planned, not available for purchase — ${p.blurb}`
      : `- ${p.name} (${p.slug}): ${formatPriceCents(p.amountCents)}` +
          (p.billingModel === "subscription" ? "/mo" : " one-time") +
          ` — ${p.blurb}`;
  }).join("\n");

  return [
    {
      id: chunkId("pricing", "100-path"),
      title: "The $100 path — start a music business",
      desk: "business",
      skillId: "get-ein",
      sourceKind: "pricing",
      sourceUrl: "/start",
      lastUpdated: TODAY,
      text:
        `${TAGLINE}\n\nStart your music business for $100 or less (software + federal EIN).\n\n` +
        `Honest cost checklist:\n${lines}\n\n` +
        `Rules:\n` +
        `- IRS EIN = $0. Never invent an EIN fee.\n` +
        `- LLC filing = state fee only; amount varies by state — do NOT invent a dollar figure; send artist to their Secretary of State.\n` +
        `- Free = $0 forever.\n` +
        `- All-Access = $9.99/mo, billed monthly. The free plan includes 20 assistant messages/day on free models, and artists can bring their own free AI key for unlimited use. Paid plans include a larger token allowance; state that plainly as a plan fact when it is relevant.\n` +
        `- Pro = $200/mo, billed monthly, includes everything in All-Access, plus 20x token capacity, priority processing and expanded allowances.\n` +
        `- Label = $25 per seat per month, billed monthly, planned and waitlist only; it is not available for purchase. Quote the $25 per seat per month figure only as a planned price, never as a live checkout price.\n` +
        `- PRO membership terms belong to ASCAP/BMI/SESAC — do not invent dues.\n` +
        `- Guided Free Package steps on /free are free; paid agent assists are labeled on /services and /pricing.\n` +
        `Canonical pages: /start, /pricing, /free.`,
      keywords: ["100", "$100", "pricing", "ein", "llc", "all-access", "fee", "cost", "price"],
    },
    {
      id: chunkId("pricing", "catalog"),
      title: "Product & subscription pricing catalog",
      desk: "main",
      skillId: null,
      sourceKind: "pricing",
      sourceUrl: "/pricing",
      lastUpdated: TODAY,
      text:
        `Canonical product prices (lib/products.ts). Do not invent other list prices.\n\n${products}\n\nSubscription ladder (Patrick, 2026-10-28; all billed monthly):\n- Free: $0 forever\n- All-Access: $9.99 per month\n- Pro: $200 per month\n- Label: $25 per seat per month, planned and waitlist only, not available for purchase`,
      keywords: ["price", "pricing", "subscription", "all-access", "label", "skill"],
    },
  ];
}

function main() {
  const chunks: RagChunk[] = [
    ...exportPricing(),
    ...exportFreePackage(),
    ...exportDeskPlaybooks(),
    ...exportSkillPlaybooks(),
    ...exportAcademy(),
    ...exportLabelOps(),
  ];

  mkdirSync(OUT_DIR, { recursive: true });
  const payload = {
    exportedAt: new Date().toISOString(),
    tagline: TAGLINE,
    retrieval: {
      weekend: "keyword (lib/rag/retrieve.ts)",
      prodEmbeddings: "RAG_EMBEDDINGS=1 + OPENAI_API_KEY / EMBEDDING_API_KEY",
      pgvector: "supabase/migrations/011_rag_chunks.sql (apply when ready)",
    },
    count: chunks.length,
    chunks,
  };
  writeFileSync(join(OUT_DIR, "corpus.json"), JSON.stringify(payload, null, 2));

  const byKind: Record<string, number> = {};
  for (const c of chunks) byKind[c.sourceKind] = (byKind[c.sourceKind] ?? 0) + 1;

  const readme =
    `# RAG corpus (WL-5)\n\n` +
    `Generated by \`npm run rag:export\` on ${payload.exportedAt}.\n\n` +
    `**Chunks:** ${chunks.length}\n\n` +
    `| Kind | Count |\n|------|-------|\n` +
    Object.entries(byKind)
      .map(([k, n]) => `| ${k} | ${n} |`)
      .join("\n") +
    `\n\n## Weekend vs prod\n\n` +
    `- **Shipped:** keyword/FTS retrieval over this JSON — works with no embedding secrets.\n` +
    `- **Prod:** set \`RAG_EMBEDDINGS=1\` + \`OPENAI_API_KEY\` (or \`EMBEDDING_API_KEY\`) for hybrid embeddings; ` +
    `optionally apply \`supabase/migrations/011_rag_chunks.sql\` for pgvector persistence.\n` +
    `- Re-run export after Academy / pricing / skill playbook edits.\n`;

  writeFileSync(join(OUT_DIR, "README.md"), readme);
  console.log(`Wrote ${chunks.length} chunks → content/rag/corpus.json`);
  console.log(byKind);
}

main();
