import test from "node:test";
import assert from "node:assert/strict";
import {
  FOLDER_COLORS,
  FOLDER_COLOR_KEYS,
  FOLDER_NAME_MAX,
  SUGGESTED_FOLDERS,
  countByFolder,
  folderColorHex,
  isFolderArea,
  isFolderColor,
  matchesFolder,
  normalizeFolderName,
  parseFolderFilter,
} from "../lib/folders/shared";
import { IA_SECTIONS } from "../lib/ia";
import { CreateContractSchema, UpdateContractSchema } from "../lib/vault/schemas";
import { readFileSync } from "node:fs";

const ID_A = "3f2c9c1e-1111-4222-8333-444444444444";
const ID_B = "9a8b7c6d-1111-4222-8333-555555555555";

test("folder names are cleaned and capped, never invented", () => {
  assert.equal(normalizeFolderName("  Business  "), "Business");
  assert.equal(normalizeFolderName("Touring\n\t& booking"), "Touring & booking");
  assert.equal(normalizeFolderName("a​b"), "a b");
  assert.equal(normalizeFolderName("x".repeat(200)).length, FOLDER_NAME_MAX);
  assert.equal(normalizeFolderName("   "), "");
  assert.equal(normalizeFolderName(undefined), "");
  assert.equal(normalizeFolderName(42), "");
});

test("areas and colors are checked against the allowed lists", () => {
  assert.ok(isFolderArea("contracts") && isFolderArea("files"));
  assert.ok(!isFolderArea("vault") && !isFolderArea(null));
  assert.ok(isFolderColor("plum") && !isFolderColor("pink") && !isFolderColor(3));
  assert.equal(folderColorHex("nope"), FOLDER_COLORS.slate);
  assert.equal(folderColorHex(undefined), FOLDER_COLORS.slate);
  assert.equal(folderColorHex("red"), "#c0272d");
});

test("every section color matches the database check constraint (migration 053)", () => {
  const sql = readFileSync(new URL("../supabase/migrations/053_artist_folders.sql", import.meta.url), "utf8");
  const listed = /check \(color in \(([^)]*)\)\)/.exec(sql)?.[1] ?? "";
  const inSql = Array.from(listed.matchAll(/'([a-z]+)'/g), (m) => m[1]).sort();
  assert.deepEqual(inSql, [...FOLDER_COLOR_KEYS].sort());
  assert.match(sql, /area in \('contracts', 'files'\)/);
  // Additive only: the migration may add tables, columns and indexes, never drop or rewrite.
  assert.ok(!/\bdrop\s+(table|column)|\balter\s+column|\btruncate\b|\bdelete\s+from\b/i.test(sql));
  // Server-only access model, same as contracts and files.
  assert.match(sql, /enable row level security/);
  assert.match(sql, /revoke all on public\.artist_folders from anon, authenticated/);
  // Each table is touched only if it exists, so the migration runs on any database
  // (a missing 043 or 044 once made the first version fail with 42P01).
  assert.match(sql, /to_regclass\(format\('public\.%I', t\)\) is null/);
  assert.match(sql, /array\['artist_contracts', 'chat_attachments', 'agent_files'\]/);
  assert.match(sql, /add column if not exists folder_id uuid references public\.artist_folders \(id\) on delete set null/);
  // No bare ALTER of a table another migration creates, outside the guarded block.
  const outsideBlock = sql.slice(0, sql.indexOf("do $$"));
  assert.ok(!/alter table public\.(artist_contracts|chat_attachments|agent_files)\b/i.test(outsideBlock));
});

test("suggested sections are only ideas: valid names, valid colors, no duplicates", () => {
  for (const area of ["contracts", "files"] as const) {
    const list = SUGGESTED_FOLDERS[area];
    assert.ok(list.length >= 3);
    assert.equal(new Set(list.map((s) => s.name.toLowerCase())).size, list.length);
    for (const s of list) {
      assert.equal(normalizeFolderName(s.name), s.name);
      assert.ok(isFolderColor(s.color));
    }
  }
  // The two examples Patrick named.
  assert.ok(SUGGESTED_FOLDERS.contracts.some((s) => s.name === "Business"));
  assert.ok(SUGGESTED_FOLDERS.contracts.some((s) => s.name === "Music"));
});

test("the section filter reads the URL safely", () => {
  assert.deepEqual(parseFolderFilter(undefined), { kind: "all" });
  assert.deepEqual(parseFolderFilter(""), { kind: "all" });
  assert.deepEqual(parseFolderFilter("unfiled"), { kind: "unfiled" });
  assert.deepEqual(parseFolderFilter(ID_A.toUpperCase()), { kind: "folder", id: ID_A });
  assert.deepEqual(parseFolderFilter("'; drop table artist_folders; --"), { kind: "all" });
  assert.deepEqual(parseFolderFilter("../../etc"), { kind: "all" });
});

test("filtering and counting by section", () => {
  const items = [
    { folderId: ID_A },
    { folderId: ID_A },
    { folderId: ID_B },
    { folderId: null },
    {},
    { folderId: "deleted-section" },
  ];
  assert.ok(matchesFolder(ID_A, { kind: "all" }));
  assert.ok(matchesFolder(null, { kind: "unfiled" }) && !matchesFolder(ID_A, { kind: "unfiled" }));
  assert.ok(matchesFolder(ID_A, { kind: "folder", id: ID_A }) && !matchesFolder(ID_B, { kind: "folder", id: ID_A }));
  const { byFolder, unfiled } = countByFolder(items, [ID_A, ID_B]);
  assert.deepEqual(byFolder, { [ID_A]: 2, [ID_B]: 1 });
  // Items pointing at a section that no longer exists show as unfiled, never vanish.
  assert.equal(unfiled, 3);
  assert.equal(countByFolder([], [ID_A]).unfiled, 0);
});

test("contract create and update accept an optional section id and reject junk", () => {
  const base = {
    templateId: "split-sheet",
    you: {},
    counterparty: {},
    terms: {},
  };
  assert.ok(CreateContractSchema.safeParse({ ...base, folderId: ID_A }).success);
  assert.ok(CreateContractSchema.safeParse({ ...base, folderId: null }).success);
  assert.ok(CreateContractSchema.safeParse(base).success);
  assert.ok(!CreateContractSchema.safeParse({ ...base, folderId: "not-a-uuid" }).success);

  assert.ok(UpdateContractSchema.safeParse({ folderId: ID_A }).success);
  assert.ok(UpdateContractSchema.safeParse({ folderId: null }).success, "null takes it out of its section");
  assert.ok(!UpdateContractSchema.safeParse({}).success, "nothing to update is still refused");
  assert.ok(!UpdateContractSchema.safeParse({ folderId: "x" }).success);
});

test("the navigation has a Contracts door and no Vault door, and every link goes somewhere real", () => {
  const contracts = IA_SECTIONS.find((s) => s.id === "contracts")!;
  assert.equal(contracts.href, "/app/contracts");
  assert.deepEqual(
    contracts.links.map((l) => l.href),
    ["/app/contracts", "/app/contracts/all", "/app/contracts/new", "/app/contracts/review", "/app/contracts/identity"],
  );
  for (const l of contracts.links) {
    const dir = l.href.replace(/^\//, "");
    const candidates = [`../app/(app)/${dir}/page.tsx`];
    assert.ok(candidates.some((c) => { try { readFileSync(new URL(c, import.meta.url)); return true; } catch { return false; } }), `${l.href} needs a page`);
  }
  assert.ok(!IA_SECTIONS.some((s) => s.label === "Vault"));
});
