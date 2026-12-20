/**
 * Music Talent Index import CLI.
 *
 * Examples:
 *   npx tsx scripts/talent-index-import.ts --sample 1000 --dry-run
 *   npx tsx scripts/talent-index-import.ts --sample 1000 --apply-local /tmp/talent-store.json
 *   npx tsx scripts/talent-index-import.ts --file data.csv --source "Partner feed" \
 *     --license "Partner agreement" --contact-basis "public_business_contact" --dry-run
 *
 * Default mode is dry-run. --apply-local writes a JSON store for local proof.
 * There is deliberately no production apply flag in V1: production migration
 * and import require Patrick's separate approval.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import {
  emptyStore,
  importRows,
  parseCsv,
  type TalentStore,
} from "../lib/talent-index/import-pipeline";
import { syntheticSampleRows } from "../lib/talent-index/sample";
import { buildScorecard } from "../lib/talent-index/scorecard";
import { searchEntities } from "../lib/talent-index/search";
import { assertPublicPayload } from "../lib/talent-index/privacy";
import type { SourceManifest } from "../lib/talent-index/types";

function arg(name: string): string | null {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] ?? null : null;
}
function flag(name: string): boolean {
  return process.argv.includes(name);
}

function main() {
  const sampleCount = arg("--sample") ? parseInt(arg("--sample") as string, 10) : null;
  const file = arg("--file");
  const applyLocal = arg("--apply-local");
  const mode = applyLocal ? "apply-local" : "dry-run";

  let rows: Record<string, unknown>[];
  let contents: string | null = null;
  let manifest: SourceManifest;

  if (sampleCount) {
    rows = syntheticSampleRows(sampleCount);
    manifest = {
      name: "synthetic-sample",
      sourceType: "manual",
      licenseOrTerms: "Synthetic test data generated locally. Not real people.",
      contactBasis: "public_business_contact",
    };
  } else if (file) {
    contents = readFileSync(file, "utf8");
    rows = file.endsWith(".json")
      ? (JSON.parse(contents) as Record<string, unknown>[])
      : parseCsv(contents);
    manifest = {
      name: arg("--source") ?? file,
      sourceType: "import",
      licenseOrTerms: arg("--license") ?? "",
      contactBasis: arg("--contact-basis") ?? "",
    };
    if (!manifest.licenseOrTerms || !manifest.contactBasis) {
      console.error(
        "Refusing import without --license and --contact-basis. Rights and contact basis must be documented first.",
      );
      process.exit(2);
    }
  } else {
    console.error("Usage: --sample 1000 [--dry-run|--apply-local store.json] or --file data.csv --source NAME --license TERMS --contact-basis BASIS [--dry-run]");
    process.exit(2);
  }

  let store: TalentStore = emptyStore();
  if (applyLocal && existsSync(applyLocal)) {
    store = JSON.parse(readFileSync(applyLocal, "utf8")) as TalentStore;
  }

  const first = importRows(store, rows, manifest, {
    mode,
    fileName: file,
    fileContents: contents,
  });
  store = first.store;

  // Idempotency proof: importing the same rows again must create nothing new.
  const second = importRows(store, rows, manifest, {
    mode: "apply-local",
    fileName: file,
    fileContents: contents,
  });
  store = second.store;

  const scorecard = buildScorecard(store);
  const searchProof = searchEntities(store.entities, { role: "producer", limit: 5 });
  const privateValues = store.contactPoints
    .map((p) => p.value)
    .filter((v): v is string => Boolean(v));
  assertPublicPayload(searchProof, privateValues);

  if (applyLocal) {
    writeFileSync(applyLocal, JSON.stringify(store, null, 2));
  }

  console.log(
    JSON.stringify(
      {
        mode,
        synthetic: Boolean(sampleCount),
        firstImport: first.report,
        secondImport: second.report,
        scorecard,
        searchProof: {
          query: "role=producer",
          total: searchProof.total,
          returned: searchProof.results.length,
          privateValuesLeaked: false,
        },
        storePath: applyLocal,
      },
      null,
      2,
    ),
  );
}

main();
