/**
 * Music Talent Index master-workbook import CLI.
 *
 * Examples:
 *   npx tsx scripts/talent-index-workbook-import.ts \
 *     --file ~/workspace/your_files/artispreneur-music-talent-index/Artispreneur_Music_Talent_Index_Master.xlsx \
 *     --license "Patrick-owned master workbook; internal storage" --dry-run
 *   ... --local-proof /tmp/talent-index-proof.sqlite
 *   ... --check-preview-target
 *   ... --apply-preview
 *
 * Default mode is dry-run (plan + aggregate reconciliation, no writes).
 * --local-proof builds a throwaway SQLite mirror, applies the plan twice,
 * proves idempotency and public-view separation, then deletes the file
 * unless --keep-local-proof is passed. The proof file contains private
 * contact values; keep it outside the repo.
 * --apply-preview writes only to a Supabase project proven non-production
 * by TALENT_INDEX_PREVIEW_* env vars (see import-workbook-db.ts). There is
 * no production mode. Migrations 063 + 064 must already exist on the
 * preview project; this CLI never runs DDL.
 *
 * Output is aggregate counts only. Private emails/phones, raw rows, and
 * credentials are never printed.
 */
import { createHash } from "node:crypto";
import { createReadStream, existsSync, rmSync, chmodSync } from "node:fs";
import { createRequire } from "node:module";
import { basename } from "node:path";
import {
  buildWorkbookImportPlan,
  type WorkbookRow,
  type WorkbookSheets,
} from "../lib/talent-index/import-workbook";
import {
  applyPlanToPreviewSupabase,
  assertPreviewTarget,
  runSqliteProof,
} from "../lib/talent-index/import-workbook-db";

function arg(name: string): string | null {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] ?? null : null;
}
function flag(name: string): boolean {
  return process.argv.includes(name);
}

async function fileSha256(path: string): Promise<string> {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) {
    hash.update(chunk as Buffer);
  }
  return hash.digest("hex");
}

function cellValue(value: unknown): unknown {
  if (value === null || value === undefined) return undefined;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record["text"] === "string") return record["text"];
    if (record["result"] !== undefined) return cellValue(record["result"]);
    if (typeof record["hyperlink"] === "string") return record["hyperlink"];
    return undefined;
  }
  return value;
}

/** Columns kept per sheet. Entities emails_private/phones_private and
 * review-queue names are dropped at parse time and never held in memory
 * beyond the streaming row. */
const ENTITY_COLUMNS = [
  "entity_id", "name", "entity_type", "categories", "city", "state",
  "country", "genre", "artist_type", "platform_source", "website_urls",
  "soundcloud_urls", "instagram_urls", "spotify_urls", "youtube_urls",
  "facebook_urls", "twitter_handles", "email_count", "phone_count",
  "contact_route_exists", "source_record_count", "source_datasets",
  "source_labels", "verified_values", "marketing_statuses",
  "match_confidence", "match_reasons", "description", "bio", "followers",
];
const CONTACT_COLUMNS = [
  "entity_id", "contact_type", "value_private", "source_datasets",
  "source_labels", "verified_values", "marketing_statuses",
  "source_record_count",
];
const SOURCE_COLUMNS = [
  "entity_id", "source_dataset", "source_file", "source_sheet",
  "source_row", "source_record_id", "entity_type", "category", "name",
  "city", "state", "country", "genre", "url", "soundcloud_url",
  "instagram_url", "spotify_url", "source_label", "platform_source",
  "match_reasons",
];
const REVIEW_COLUMNS = [
  "entity_id_a", "type_a", "categories_a", "records_a",
  "entity_id_b", "type_b", "categories_b", "records_b", "reason", "decision",
];

type SheetKind =
  | "entities"
  | "artists"
  | "industry"
  | "contactPoints"
  | "sourceRecords"
  | "reviewQueue"
  | "scorecard"
  | "ignore";

async function readWorkbook(path: string): Promise<WorkbookSheets> {
  const require = createRequire(import.meta.url);
  const ExcelJS = require("exceljs") as {
    stream: {
      xlsx: {
        WorkbookReader: new (
          path: string,
          options: Record<string, string>,
        ) => AsyncIterable<AsyncIterable<{ values: unknown[] }>>;
      };
    };
  };
  const reader = new ExcelJS.stream.xlsx.WorkbookReader(path, {
    sharedStrings: "cache",
    hyperlinks: "ignore",
    styles: "ignore",
    worksheets: "emit",
  });

  const sheets: WorkbookSheets = {
    entities: [],
    contactPoints: [],
    sourceRecords: [],
    reviewQueue: [],
    artistEntityIds: [],
    industryEntityIds: [],
    scorecard: {},
  };
  // Entities, Artists, and Industry share one header shape; workbook order
  // distinguishes them. Any other order fails the count reconciliation.
  let entityShapedSheets = 0;

  for await (const worksheet of reader) {
    let header: string[] | null = null;
    let kind: SheetKind = "ignore";
    let columns: string[] = [];
    for await (const row of worksheet) {
      const values = row.values;
      if (!header) {
        header = values
          .slice(1)
          .map((value) => String(cellValue(value) ?? ""));
        const headerSet = new Set(header);
        if (headerSet.has("emails_private") && headerSet.has("categories")) {
          entityShapedSheets += 1;
          kind =
            entityShapedSheets === 1
              ? "entities"
              : entityShapedSheets === 2
                ? "artists"
                : "industry";
          columns = ENTITY_COLUMNS;
        } else if (headerSet.has("value_private")) {
          kind = "contactPoints";
          columns = CONTACT_COLUMNS;
        } else if (headerSet.has("source_dataset") && headerSet.has("source_row")) {
          kind = "sourceRecords";
          columns = SOURCE_COLUMNS;
        } else if (headerSet.has("entity_id_a")) {
          kind = "reviewQueue";
          columns = REVIEW_COLUMNS;
        } else if (headerSet.has("metric") && headerSet.has("value")) {
          kind = "scorecard";
          columns = ["metric", "value"];
        }
        continue;
      }
      if (kind === "ignore") continue;
      const record: WorkbookRow = {};
      header.forEach((name, index) => {
        if (!columns.includes(name)) return;
        const value = cellValue(values[index + 1]);
        if (value !== undefined && value !== "") record[name] = value;
      });
      if (Object.keys(record).length === 0) continue;
      switch (kind) {
        case "entities":
          sheets.entities.push(record);
          break;
        case "artists":
          if (record["entity_id"]) {
            sheets.artistEntityIds.push(String(record["entity_id"]));
          }
          break;
        case "industry":
          if (record["entity_id"]) {
            sheets.industryEntityIds.push(String(record["entity_id"]));
          }
          break;
        case "contactPoints":
          sheets.contactPoints.push(record);
          break;
        case "sourceRecords":
          sheets.sourceRecords.push(record);
          break;
        case "reviewQueue":
          sheets.reviewQueue.push(record);
          break;
        case "scorecard": {
          const metric = String(record["metric"] ?? "");
          const value = Number(record["value"]);
          if (metric && Number.isFinite(value)) {
            sheets.scorecard[metric] = value;
          }
          break;
        }
      }
    }
  }
  return sheets;
}

async function main() {
  if (flag("--check-preview-target")) {
    try {
      const target = assertPreviewTarget(process.env);
      console.log(
        JSON.stringify(
          {
            previewTargetConfigured: true,
            projectRef: target.projectRef,
            note: "Target passed non-production guards. No write was made.",
          },
          null,
          2,
        ),
      );
    } catch (error) {
      console.log(
        JSON.stringify(
          {
            previewTargetConfigured: false,
            blocker: error instanceof Error ? error.message : String(error),
          },
          null,
          2,
        ),
      );
      process.exitCode = 3;
    }
    return;
  }

  const file = arg("--file");
  const license = arg("--license");
  if (!file || !license) {
    console.error(
      'Usage: --file WORKBOOK.xlsx --license "TERMS" [--contact-basis "BASIS"] ' +
        "[--dry-run | --local-proof PATH [--keep-local-proof] | --apply-preview]",
    );
    process.exit(2);
  }
  if (!existsSync(file)) {
    console.error("Workbook file not found.");
    process.exit(2);
  }

  const sheets = await readWorkbook(file);
  const plan = buildWorkbookImportPlan(sheets, {
    fileName: basename(file),
    fileSha256: await fileSha256(file),
    licenseOrTerms: license,
    contactBasis: arg("--contact-basis"),
  });

  const localProof = arg("--local-proof");
  if (localProof) {
    if (existsSync(localProof)) rmSync(localProof);
    const proof = runSqliteProof(localProof, plan);
    chmodSync(localProof, 0o600);
    const keep = flag("--keep-local-proof");
    if (!keep) rmSync(localProof);
    console.log(
      JSON.stringify(
        {
          mode: "local-proof",
          report: plan.report,
          proof: {
            ...proof,
            dbPath: keep ? localProof : "(deleted after proof)",
          },
        },
        null,
        2,
      ),
    );
    if (!proof.idempotent || !proof.leakage.clean) process.exitCode = 4;
    return;
  }

  if (flag("--apply-preview")) {
    const target = assertPreviewTarget(process.env);
    const applied = await applyPlanToPreviewSupabase(plan, target);
    console.log(
      JSON.stringify(
        { mode: "apply-preview", report: plan.report, applied },
        null,
        2,
      ),
    );
    return;
  }

  console.log(
    JSON.stringify({ mode: "dry-run", report: plan.report }, null, 2),
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
