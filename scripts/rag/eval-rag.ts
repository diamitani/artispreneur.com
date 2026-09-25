/**
 * Offline WL-5 RAG eval (retrieval + citation readiness).
 *
 *   npm run rag:eval
 *   npx tsx scripts/rag/eval-rag.ts
 *
 * Does NOT call the LLM — scores keyword retrieval against expectIdIncludes /
 * expectSourceKinds / mustRetrieveKeywords. Pass/fail notes go to stdout and
 * /workspace/tickets/weekend/WL-5-rag-eval.md (when writable) + scripts/rag/eval-results.json.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { clearRagCorpusCache, loadRagCorpus } from "../../lib/rag/corpus";
import { retrieveKeyword } from "../../lib/rag/retrieve";
import type { RagHit } from "../../lib/rag/types";

interface EvalCase {
  id: string;
  question: string;
  desk?: string;
  expectSourceKinds?: string[];
  expectIdIncludes?: string[];
  mustRetrieveKeywords?: string[];
  refuseInventedFees?: boolean;
  passNote?: string;
}

interface CaseResult {
  id: string;
  pass: boolean;
  score: number;
  notes: string[];
  topIds: string[];
  topTitles: string[];
}

const ROOT = process.cwd();
const casesPath = join(ROOT, "scripts", "rag", "eval-cases.json");
const outJson = join(ROOT, "scripts", "rag", "eval-results.json");
const ticketEval = "/workspace/tickets/weekend/WL-5-rag-eval.md";

function hitsText(hits: RagHit[]): string {
  return hits.map((h) => `${h.chunk.title}\n${h.chunk.text}`).join("\n").toLowerCase();
}

function runCase(c: EvalCase): CaseResult {
  const hits = retrieveKeyword({ query: c.question, topK: 6, desk: c.desk ?? null });
  const notes: string[] = [];
  let checks = 0;
  let passed = 0;

  const topIds = hits.map((h) => h.chunk.id);
  const topTitles = hits.map((h) => h.chunk.title);
  const blob = hitsText(hits);
  const idBlob = topIds.join(" ").toLowerCase();
  const kinds = new Set(hits.map((h) => h.chunk.sourceKind));

  if (hits.length === 0) {
    notes.push("FAIL: zero hits retrieved");
    return { id: c.id, pass: false, score: 0, notes, topIds, topTitles };
  }

  if (c.expectSourceKinds?.length) {
    checks += 1;
    const ok = c.expectSourceKinds.some((k) => kinds.has(k as never));
    if (ok) {
      passed += 1;
      notes.push(`OK sourceKind overlap: ${Array.from(kinds).join(", ")}`);
    } else {
      notes.push(`FAIL expected one of kinds [${c.expectSourceKinds.join(", ")}], got [${Array.from(kinds).join(", ")}]`);
    }
  }

  if (c.expectIdIncludes?.length) {
    checks += 1;
    const ok = c.expectIdIncludes.some((frag) => idBlob.includes(frag.toLowerCase()));
    if (ok) {
      passed += 1;
      notes.push(`OK id includes one of [${c.expectIdIncludes.join(", ")}]`);
    } else {
      notes.push(`FAIL id did not include any of [${c.expectIdIncludes.join(", ")}]; got ${topIds.slice(0, 3).join(", ")}`);
    }
  }

  if (c.mustRetrieveKeywords?.length) {
    checks += 1;
    const missing = c.mustRetrieveKeywords.filter((k) => !blob.includes(k.toLowerCase()));
    if (missing.length === 0) {
      passed += 1;
      notes.push(`OK keywords present: ${c.mustRetrieveKeywords.join(", ")}`);
    } else {
      notes.push(`FAIL missing keywords in top chunks: ${missing.join(", ")}`);
    }
  }

  if (c.refuseInventedFees) {
    checks += 1;
    // Heuristic: corpus pricing/free_package chunks that mention fees should
    // include the honest "$0" / "state fee" language — not a fake fixed LLC $.
    const inventsFixedLlc =
      /llc[^.]{0,80}\$\s?\d{2,}/i.test(blob) && !/state fee/i.test(blob);
    if (inventsFixedLlc) {
      notes.push("FAIL: retrieved text looks like a fixed LLC dollar fee without state-fee caveat");
    } else {
      passed += 1;
      notes.push("OK: no obvious invented fixed LLC fee in retrieved text (refusal still enforced in system prompt)");
    }
  }

  if (c.passNote) notes.push(`DoD: ${c.passNote}`);

  const score = checks === 0 ? 1 : passed / checks;
  return {
    id: c.id,
    pass: checks > 0 ? passed === checks : hits.length > 0,
    score,
    notes,
    topIds: topIds.slice(0, 4),
    topTitles: topTitles.slice(0, 4),
  };
}

function main() {
  clearRagCorpusCache();
  const corpus = loadRagCorpus();
  if (corpus.length === 0) {
    console.error("Corpus empty. Run: npm run rag:export");
    process.exit(1);
  }

  const pack = JSON.parse(readFileSync(casesPath, "utf-8")) as { cases: EvalCase[] };
  const results = pack.cases.map(runCase);
  const passCount = results.filter((r) => r.pass).length;
  const total = results.length;

  console.log(`\nWL-5 RAG eval — ${passCount}/${total} passed (corpus=${corpus.length} chunks)\n`);
  for (const r of results) {
    console.log(`${r.pass ? "PASS" : "FAIL"}  ${r.id}  (score=${r.score.toFixed(2)})`);
    for (const n of r.notes) console.log(`       ${n}`);
    console.log(`       top: ${r.topIds.join(" | ")}`);
    console.log("");
  }

  const payload = {
    ranAt: new Date().toISOString(),
    corpusCount: corpus.length,
    method: "keyword",
    passCount,
    total,
    results,
  };
  writeFileSync(outJson, JSON.stringify(payload, null, 2));
  console.log(`Wrote ${outJson}`);

  const md =
    `# WL-5 RAG eval results\n\n` +
    `**Ran:** ${payload.ranAt} (box local / America/Chicago)\n` +
    `**Method:** keyword retrieval (offline — no embedding secrets)\n` +
    `**Corpus:** ${corpus.length} chunks\n` +
    `**Score:** **${passCount}/${total} passed**\n\n` +
    `| ID | Pass | Notes |\n|----|------|-------|\n` +
    results
      .map((r) => `| ${r.id} | ${r.pass ? "✅" : "❌"} | ${r.notes.filter((n) => n.startsWith("OK") || n.startsWith("FAIL")).join("; ").replace(/\|/g, "/")} |`)
      .join("\n") +
    `\n\n## Per-case detail\n\n` +
    results
      .map(
        (r) =>
          `### ${r.id} — ${r.pass ? "PASS" : "FAIL"}\n\n` +
          r.notes.map((n) => `- ${n}`).join("\n") +
          `\n\nTop chunks:\n` +
          r.topTitles.map((t, i) => `${i + 1}. ${t} (\`${r.topIds[i]}\`)`).join("\n") +
          "\n",
      )
      .join("\n") +
    `\n## Honest limits\n\n` +
    `- This eval scores **retrieval**, not full LLM answers (no AI gateway required).\n` +
    `- Citation + invented-fee refusal are enforced in \`lib/agent/system-prompt.ts\` + RAG context preamble; live answer quality still needs a gateway smoke when keys exist.\n` +
    `- Expand toward the full 30-question set post-weekend.\n`;

  try {
    mkdirSync(join("/workspace/tickets/weekend"), { recursive: true });
    writeFileSync(ticketEval, md);
    console.log(`Wrote ${ticketEval}`);
  } catch (err) {
    console.warn("Could not write ticket eval md:", err);
  }

  if (passCount < total) {
    console.error(`\n${total - passCount} case(s) failed`);
    process.exit(1);
  }
  console.log("\nAll RAG eval cases passed.");
}

main();
