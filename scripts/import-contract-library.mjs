#!/usr/bin/env node
/**
 * Import the Contract Agent library into The Artist Vault.
 *
 * Source of truth for the templates is the contract_agent repo
 * (backend/app/agent/{contracts,templates,questionnaires}). This script
 * copies them into one JSON file the app reads server-side:
 *
 *   content/contracts/library.json
 *
 * Usage (re-run whenever templates change in contract_agent):
 *   node scripts/import-contract-library.mjs ../contract_agent/backend/app/agent
 */
import { createRequire } from "node:module";
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

const require = createRequire(import.meta.url);
let yaml;
try {
  yaml = require("js-yaml");
} catch {
  console.error("js-yaml is not installed. Run `npm install` first.");
  process.exit(1);
}

const src = resolve(process.argv[2] ?? "../contract_agent/backend/app/agent");
const out = resolve("content/contracts/library.json");

const NOTES_MARKER = /\n-{3,}\s*\n+## Notes for the drafting agent/;

function section(markdown, heading) {
  const re = new RegExp(`^## ${heading}[^\\n]*\\n([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`, "m");
  const m = re.exec(markdown);
  return m ? m[1].trim() : "";
}

const records = readdirSync(join(src, "contracts"))
  .filter((f) => f.endsWith(".yaml"))
  .sort()
  .map((file) => {
    const r = yaml.load(readFileSync(join(src, "contracts", file), "utf8"));
    const rawTemplate = readFileSync(join(src, "templates", r.template_file), "utf8");
    const questionnaire = readFileSync(join(src, "questionnaires", r.questionnaire_file), "utf8");
    const split = rawTemplate.split(NOTES_MARKER);
    return {
      id: r.id,
      title: r.title,
      status: r.status,
      category: r.category,
      rightsAffected: r.rights_affected,
      parties: r.parties,
      moneyFields: r.money_fields,
      rightsGrantNotes: r.rights_grant_notes,
      controlFields: r.control_fields,
      riskFlags: r.risk_flags,
      intakeQuestions: r.intake_questions,
      whenToUse: section(questionnaire, "When to use this document"),
      template: split[0].trim(),
      agentNotes: split[1] ? split[1].trim() : "",
      questionnaire: questionnaire.trim(),
    };
  });

mkdirSync(resolve("content/contracts"), { recursive: true });
writeFileSync(
  out,
  JSON.stringify({ source: "diamitani/contract_agent", importedAt: new Date().toISOString().slice(0, 10), contracts: records }, null, 1) + "\n",
);
console.log(`Imported ${records.length} contracts → ${out}`);
