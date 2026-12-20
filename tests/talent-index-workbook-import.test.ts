/**
 * Workbook importer tests. Synthetic rows only; no real contact values.
 */
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  buildWorkbookImportPlan,
  scanPublicRows,
  PUBLIC_VIEW_COLUMNS,
  type WorkbookSheets,
} from "../lib/talent-index/import-workbook";
import {
  applyPlanToPreviewSupabase,
  assertPreviewTarget,
  runSqliteProof,
} from "../lib/talent-index/import-workbook-db";

function syntheticSheets(): WorkbookSheets {
  return {
    entities: [
      {
        entity_id: "APX-000001",
        name: "Synthetic Artist",
        entity_type: "Artist",
        categories: "Artist",
        city: "Chicago",
        state: "IL",
        genre: "Hip Hop, Indie, JunkGenre",
        artist_type: "band (independent)",
        platform_source: "SoundCloud",
        soundcloud_urls: "https://soundcloud.com/synthetic-artist",
        email_count: 1,
        phone_count: 1,
        source_datasets: "HubSpot Independent Artists",
        match_confidence: "Single source record",
        description: "Synthetic description",
        bio: "Synthetic bio that must not be imported",
        followers: "1.2K",
      },
      {
        entity_id: "APX-000002",
        name: "Synthetic Radio",
        entity_type: "Industry",
        categories: "Radio",
        city: "Austin",
        state: "TX",
        website_urls:
          "https://example-radio.test; https://example-radio.test/shows",
        email_count: 1,
        phone_count: 0,
        source_datasets: "Master Contacts",
        match_confidence: "High: strong identifier match",
      },
      {
        // Email-like name must be hidden from the public view.
        entity_id: "APX-000003",
        name: "hidden-name@example.test",
        entity_type: "Industry",
        categories: "Press",
        email_count: 0,
        phone_count: 0,
        source_datasets: "Master Contacts",
        match_confidence: "Medium: deterministic name/location/domain match",
      },
      {
        entity_id: "APX-000001",
        name: "Duplicate Id",
        categories: "Artist",
        source_datasets: "HubSpot Independent Artists",
      },
      { entity_id: "APX-000004", name: "", categories: "Artist" },
    ],
    contactPoints: [
      {
        entity_id: "APX-000001",
        contact_type: "email",
        value_private: "Artist@Example.test",
        source_datasets: "HubSpot Independent Artists",
      },
      {
        entity_id: "APX-000001",
        contact_type: "phone",
        value_private: "+1 (312) 555-0100",
        source_datasets: "HubSpot Independent Artists",
      },
      {
        entity_id: "APX-000002",
        contact_type: "email",
        value_private: "radio@example.test",
        source_datasets: "Master Contacts",
      },
      {
        entity_id: "APX-999999",
        contact_type: "email",
        value_private: "orphan@example.test",
        source_datasets: "Master Contacts",
      },
      {
        entity_id: "APX-000002",
        contact_type: "email",
        value_private: "not-an-email",
        source_datasets: "Master Contacts",
      },
      {
        // Duplicate of the first contact after normalization.
        entity_id: "APX-000001",
        contact_type: "email",
        value_private: "artist@example.test",
        source_datasets: "HubSpot Independent Artists",
      },
    ],
    sourceRecords: [
      {
        entity_id: "APX-000001",
        source_dataset: "HubSpot Independent Artists",
        source_file: "artists.xlsx",
        source_sheet: "All",
        source_row: 2,
        source_record_id: "rec-1",
        entity_type: "Artist",
        category: "Artist",
        name: "Synthetic Artist",
      },
      {
        entity_id: "APX-000002",
        source_dataset: "Master Contacts",
        source_file: "contacts.xlsx",
        source_sheet: "All",
        source_row: 3,
        source_record_id: "",
        entity_type: "Industry",
        category: "Radio",
        name: "Synthetic Radio",
      },
      {
        entity_id: "APX-000003",
        source_dataset: "Master Contacts",
        source_file: "contacts.xlsx",
        source_sheet: "All",
        source_row: 4,
        source_record_id: "",
        entity_type: "Industry",
        category: "Press",
        name: "hidden-name@example.test",
      },
    ],
    reviewQueue: [
      {
        entity_id_a: "APX-000001",
        entity_id_b: "APX-000002",
        reason: "Same normalized name",
        decision: "Pending",
        records_a: 1,
        records_b: 2,
      },
      {
        // Same pair reversed: duplicate.
        entity_id_a: "APX-000002",
        entity_id_b: "APX-000001",
        reason: "Same normalized name",
        decision: "Pending",
      },
      {
        entity_id_a: "APX-000001",
        entity_id_b: "APX-000001",
        reason: "Self",
        decision: "Pending",
      },
    ],
    artistEntityIds: ["APX-000001"],
    industryEntityIds: ["APX-000002", "APX-000003"],
    scorecard: {
      "Canonical entities after dedupe": 3,
      "Artist entities": 1,
      "Industry entities": 2,
      "Source records ingested": 3,
      "Unique private contact points": 3,
      "Review queue pairs": 1,
    },
  };
}

function syntheticPlan(contactBasis: string | null = null) {
  return buildWorkbookImportPlan(syntheticSheets(), {
    fileName: "synthetic.xlsx",
    fileSha256: "0".repeat(64),
    licenseOrTerms: "Synthetic test terms",
    contactBasis,
  });
}

test("workbook plan preserves APX ids and quarantines bad rows", () => {
  const plan = syntheticPlan();
  assert.deepEqual(
    plan.entities.map((e) => e.public_id),
    ["APX-000001", "APX-000002", "APX-000003"],
  );
  assert.equal(plan.entities[0]?.entity_type, "group");
  assert.equal(plan.entities[1]?.entity_type, "organization");
  assert.equal(plan.entities[2]?.status, "hidden");
  assert.equal(plan.entities[0]?.summary, null);
  assert.equal(plan.report.quarantine["entity_duplicate_id"], 1);
  assert.equal(plan.report.quarantine["entity_missing_name"], 1);
  assert.equal(plan.report.quarantine["entity_name_email_like_hidden"], 1);
  assert.equal(plan.report.quarantine["entity_bio_excluded_rights_review"], 1);
  assert.equal(plan.report.quarantine["contact_orphan_entity"], 1);
  assert.equal(plan.report.quarantine["contact_invalid_email"], 1);
  assert.equal(plan.report.quarantine["contact_duplicate_in_workbook"], 1);
  assert.equal(plan.report.quarantine["review_pair_duplicate_in_workbook"], 1);
  assert.equal(plan.report.quarantine["review_pair_self"], 1);
  assert.equal(plan.report.quarantine["genre_term_unmapped"], 1);
  for (const entry of Object.values(plan.report.reconciliation)) {
    assert.equal(entry.match, true);
  }
  // Bio never lands anywhere in the plan except quarantine counts.
  assert.equal(
    JSON.stringify(plan.fieldClaims).includes("must not be imported"),
    false,
  );
  // Contact values exist only in contact-point payloads.
  assert.equal(
    JSON.stringify(plan.entities).includes("artist@example.test"),
    false,
  );
  assert.equal(plan.contactPoints.length, 3);
  assert.equal(plan.contactPoints[0]?.lawful_basis, null);
  assert.equal(plan.entities[0]?.contactability_score, 0);
});

test("documented contact basis flips contactability without exposing values", () => {
  const plan = syntheticPlan("public_business_contact");
  assert.equal(plan.contactPoints[0]?.lawful_basis, "public_business_contact");
  assert.equal(plan.entities[0]?.contactability_score, 0.7);
  assert.equal(plan.report.contactBasisRecorded, true);
});

test("sqlite proof is idempotent and public view does not leak", () => {
  const dir = mkdtempSync(join(tmpdir(), "talent-workbook-proof-"));
  try {
    const proof = runSqliteProof(join(dir, "proof.sqlite"), syntheticPlan());
    assert.equal(proof.idempotent, true);
    assert.deepEqual(proof.countsAfterFirstRun, proof.countsAfterSecondRun);
    assert.equal(proof.classification.entities, 3);
    assert.equal(proof.classification.artistEntities, 1);
    assert.equal(proof.classification.industryEntities, 2);
    assert.equal(proof.classification.hiddenEntities, 1);
    assert.equal(proof.classification.publicViewRows, 2);
    assert.equal(proof.contactPointsByChannel["email"], 2);
    assert.equal(proof.contactPointsByChannel["phone"], 1);
    assert.equal(proof.leakage.clean, true);
    assert.equal(proof.leakage.emailLikeValues, 0);
    assert.equal(proof.leakage.exactPrivateValueHits, 0);
    // No lawful basis recorded: routes exist privately, boolean stays false.
    assert.equal(proof.leakage.contactRouteExistsTrue, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("sqlite proof with contact basis reports route boolean only", () => {
  const dir = mkdtempSync(join(tmpdir(), "talent-workbook-proof-"));
  try {
    const proof = runSqliteProof(
      join(dir, "proof.sqlite"),
      syntheticPlan("public_business_contact"),
    );
    assert.equal(proof.leakage.clean, true);
    assert.equal(proof.leakage.contactRouteExistsTrue, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("public leakage scanner catches private columns and values", () => {
  const report = scanPublicRows(
    [...PUBLIC_VIEW_COLUMNS, "email"],
    [
      {
        public_id: "APX-1",
        canonical_name: "artist@example.test",
        contact_route_exists: true,
      },
    ],
    ["artist@example.test"],
  );
  assert.equal(report.clean, false);
  assert.deepEqual(report.privateColumns, ["email"]);
  assert.ok(report.emailLikeValues >= 1);
  assert.ok(report.exactPrivateValueHits >= 1);
});

test("preview target guard fails closed", () => {
  assert.throws(() => assertPreviewTarget({}), /not configured/);
  const base = {
    TALENT_INDEX_PREVIEW_SUPABASE_URL: "https://previewref123.supabase.co",
    TALENT_INDEX_PREVIEW_SUPABASE_SERVICE_ROLE_KEY: "synthetic-key",
    TALENT_INDEX_PREVIEW_PROJECT_REF: "previewref123",
    TALENT_INDEX_PREVIEW_CONFIRM: "non-production-preview",
  };
  assert.equal(assertPreviewTarget(base).projectRef, "previewref123");
  assert.throws(
    () =>
      assertPreviewTarget({
        ...base,
        TALENT_INDEX_PREVIEW_CONFIRM: "yes",
      }),
    /exactly/,
  );
  assert.throws(
    () =>
      assertPreviewTarget({
        ...base,
        TALENT_INDEX_PREVIEW_SUPABASE_URL:
          "https://nzkhlyqikntykqnlerkj.supabase.co",
        TALENT_INDEX_PREVIEW_PROJECT_REF: "nzkhlyqikntykqnlerkj",
      }),
    /production/,
  );
  assert.throws(
    () =>
      assertPreviewTarget({
        ...base,
        NEXT_PUBLIC_SUPABASE_URL: "https://previewref123.supabase.co",
      }),
    /app-configured/,
  );
  assert.throws(
    () =>
      assertPreviewTarget({
        ...base,
        TALENT_INDEX_PREVIEW_PROJECT_REF: "otherref456",
      }),
    /does not match/,
  );
});

test("preview writer upserts on deterministic conflict targets", async () => {
  const calls: { url: string; prefer: string }[] = [];
  const fakeFetch = (async (url: string, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    const headers = (init?.headers ?? {}) as Record<string, string>;
    calls.push({ url: String(url), prefer: headers["Prefer"] ?? "" });
    if (method === "GET" && String(url).includes("talent_import_batches?")) {
      return new Response(
        JSON.stringify([{ id: "batch-1", source_id: "source-1" }]),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    }
    if (method === "GET") {
      return new Response("[]", {
        status: 200,
        headers: { "content-range": "0-0/3" },
      });
    }
    const body = JSON.parse(String(init?.body)) as Record<string, unknown>[];
    const select = new URL(String(url)).searchParams.get("select");
    if (!select) return new Response(null, { status: 201 });
    const rows = body.map((row, index) => ({
      id: `id-${index}-${String(row["public_id"] ?? row["name"] ?? row["slug"] ?? "x")}`,
      public_id: row["public_id"],
      name: row["name"],
      slug: row["slug"],
      taxonomy: row["taxonomy"],
    }));
    // Sources need stable ids for batch lookup assertions.
    if (String(url).includes("talent_sources")) {
      rows.forEach((row) => {
        row.id = "source-1";
      });
    }
    return new Response(JSON.stringify(rows), {
      status: 201,
      headers: { "content-type": "application/json" },
    });
  }) as typeof fetch;

  const target = assertPreviewTarget({
    TALENT_INDEX_PREVIEW_SUPABASE_URL: "https://previewref123.supabase.co",
    TALENT_INDEX_PREVIEW_SUPABASE_SERVICE_ROLE_KEY: "synthetic-key",
    TALENT_INDEX_PREVIEW_PROJECT_REF: "previewref123",
    TALENT_INDEX_PREVIEW_CONFIRM: "non-production-preview",
  });
  const report = await applyPlanToPreviewSupabase(
    syntheticPlan(),
    target,
    fakeFetch,
  );
  assert.equal(report.attempted["talent_entities"], 3);
  assert.equal(report.attempted["talent_contact_points"], 3);
  assert.equal(report.countsAfter["talent_entities"], 3);
  const contactCall = calls.find((c) => c.url.includes("talent_contact_points"));
  assert.ok(contactCall?.url.includes("on_conflict=import_key"));
  assert.ok(contactCall?.prefer.includes("ignore-duplicates"));
  const entityCall = calls.find((c) => c.url.includes("talent_entities?"));
  assert.ok(entityCall?.url.includes("on_conflict=public_id"));
});
