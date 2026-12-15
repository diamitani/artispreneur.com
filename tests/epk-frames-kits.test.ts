import test from "node:test";
import assert from "node:assert/strict";
import { DENSITIES, DESIGN_FAMILIES, FAMILY_OPTIONS, normalizeCreativeBrief, selectArtDirection, selectDensity } from "../lib/epk/creative/direction";
import { executeEpkKitPipeline } from "../lib/epk/epk-kit";
import { balancedColumns, normalizeEpkInputs } from "../lib/epk/epk-builder-engine";
import { KIT_TYPES, detectKitType, framesFor, getKitType, kitCreativeBrief } from "../lib/epk/kit-types";
import { buildEpkDeck, buildPresentonRequest, generateEpkDeck, presentonConfigFromEnv } from "../lib/epk/presenton";
import { judgeTaste, type TasteGeometry } from "../lib/epk/creative/taste-audit";
import { FULL_ARTIST } from "./epk/fixtures";

const full = normalizeEpkInputs(FULL_ARTIST);
const sparse = normalizeEpkInputs({ artistName: "Avery", genreMain: "Folk", emailAddress: "avery@example.com", artistType: ["Songwriter"] });

test("every frame has a picker entry and the new moods map to the new frames", () => {
  assert.deepEqual(FAMILY_OPTIONS.map((f) => f.id).sort(), [...DESIGN_FAMILIES].sort());
  assert.equal(selectArtDirection({ ...full, creativeBrief: { mood: "minimal" } }).family, "swiss-grid");
  assert.equal(selectArtDirection({ ...full, creativeBrief: { mood: "modern" } }).family, "bento-studio");
  assert.equal(selectArtDirection({ ...full, creativeBrief: { mood: "nocturnal" } }).family, "neon-club");
  assert.equal(normalizeCreativeBrief({ density: "huge" })?.density, "auto");
});

test("spacing follows how much the artist supplied, and an explicit choice wins", () => {
  assert.equal(selectDensity(sparse).density, "airy");
  assert.equal(selectDensity(full).source, "content");
  for (const d of DENSITIES) assert.deepEqual(selectDensity(sparse, d), { density: d, source: "artist" });
  const dir = selectArtDirection({ ...sparse, creativeBrief: { density: "compact" } });
  assert.equal(dir.density, "compact");
  assert.equal(dir.densitySource, "artist");
});

test("new frames render their own hero structure and the density marker, with facts unchanged", async () => {
  const marks: Record<string, string> = { "swiss-grid": "swiss-hero", "bento-studio": "bento__tile bento__name", "neon-club": "class=\"neon-tint" };
  for (const [family, mark] of Object.entries(marks)) {
    const pkg = await executeEpkKitPipeline({ ...full, creativeBrief: { family: family as typeof DESIGN_FAMILIES[number], density: "airy" } }, "kit");
    assert.ok(pkg.htmlOutput.includes(mark), family);
    assert.ok(pkg.htmlOutput.includes('data-epk-density="airy"'), family);
    assert.ok(pkg.htmlOutput.includes("mailto:"));
  }
  const bare = await executeEpkKitPipeline({ ...sparse, creativeBrief: { family: "bento-studio" } }, "general");
  assert.doesNotMatch(bare.htmlOutput, /class="hero__img"|class="card__img"/);
});

test("grids never leave a lone item on the last row", () => {
  assert.equal(balancedColumns(1, 4), 1);
  assert.equal(balancedColumns(3, 4), 3);
  assert.equal(balancedColumns(4, 4), 4);
  assert.equal(balancedColumns(5, 4), 3);
  assert.equal(balancedColumns(6, 4), 3);
  for (let n = 2; n <= 12; n++) {
    const cols = balancedColumns(n, 4);
    assert.ok(cols >= 1 && cols <= 4);
    assert.ok(n % cols === 0 || n % cols >= 2 || cols === 1, `${n} items in ${cols} columns`);
  }
});

test("press kit type comes from the artist's goal and only fills what they left open", () => {
  const cases: [string | undefined, string][] = [
    ["build my epk", "general"], ["festival application", "festival"], ["DJ residency pitch", "dj"],
    ["sync licensing for TV", "sync"], ["pitch my new single", "release"], ["brand sponsor deck", "brand"],
    ["quick one-sheet", "one-sheet"], ["email venues for booking", "booking"], [undefined, "general"],
  ];
  for (const [goal, id] of cases) assert.equal(detectKitType(goal).kit.id, id, String(goal));
  for (const kit of KIT_TYPES) {
    assert.ok(kit.frames.length && kit.frames.every((f) => DESIGN_FAMILIES.includes(f)), kit.id);
    assert.equal(kit.deck[0], "cover");
    assert.equal(kit.deck.at(-1), "contact");
    assert.equal(framesFor(kit)[0].id, kit.frames[0]);
  }
  const booking = getKitType("booking")!;
  assert.deepEqual(kitCreativeBrief(booking), { family: "signal-poster", density: "compact" });
  assert.equal(kitCreativeBrief(booking, { family: "swiss-grid", density: "auto" }).family, "swiss-grid");
  assert.equal(kitCreativeBrief(booking, { family: "swiss-grid", density: "auto" }).density, "compact");
});

test("deck outline uses only supplied facts and drops empty slides", () => {
  const deck = buildEpkDeck(sparse, getKitType("festival")!);
  assert.deepEqual(deck.map((s) => s.kind), ["cover", "contact"]);
  const rich = buildEpkDeck(full, getKitType("general")!);
  const text = JSON.stringify(rich);
  assert.ok(text.includes(full.artistName));
  assert.ok(text.includes(full.emailAddress!));
  assert.ok(rich.every((s) => s.kind === "cover" || s.bullets.length > 0));
  assert.doesNotMatch(text, /undefined|null|\[object/);
});

test("Presenton config is server-only, https (or localhost) and never guessed", () => {
  assert.equal(presentonConfigFromEnv({}), null);
  assert.equal(presentonConfigFromEnv({ PRESENTON_URL: "http://presenton.example.com", PRESENTON_API_KEY: "k" }), null);
  assert.equal(presentonConfigFromEnv({ PRESENTON_URL: "https://u:p@presenton.example.com", PRESENTON_API_KEY: "k" }), null);
  assert.deepEqual(presentonConfigFromEnv({ PRESENTON_URL: "http://localhost:5001/", PRESENTON_API_KEY: "k" }), { url: "http://localhost:5001", apiKey: "k", template: undefined, layout: undefined });
});

test("Presenton requests: self-hosted v1, cloud v3, and facts-locked from-json", () => {
  const kit = getKitType("brand")!;
  const deck = buildEpkDeck(full, kit);
  const v1 = buildPresentonRequest(deck, kit, { url: "http://localhost:5001", apiKey: "k", template: "general" }, "pdf");
  assert.equal(v1.url, "http://localhost:5001/api/v1/ppt/presentation/generate");
  const b1 = JSON.parse(v1.init.body as string);
  assert.equal(b1.template, "general");
  assert.equal(b1.export_as, "pdf");
  assert.match(b1.content, /Use only the facts below/);
  assert.equal(v1.factsLocked, false);
  const v3 = buildPresentonRequest(deck, kit, { url: "https://api.presenton.ai", apiKey: "k", template: "std-1" }, "pptx");
  assert.equal(v3.url, "https://api.presenton.ai/api/v3/presentation/generate");
  assert.equal(JSON.parse(v3.init.body as string).standard_template, "std-1");
  const locked = buildPresentonRequest(deck, kit, { url: "https://api.presenton.ai", apiKey: "k", template: "std-1", layout: "bullets" }, "pptx");
  assert.equal(locked.url, "https://api.presenton.ai/api/v3/presentation/from-json");
  assert.equal(locked.factsLocked, true);
  assert.equal(JSON.parse(locked.init.body as string).slides.length, deck.length);
});

test("deck generation: not configured, needs input, failure and private review result", async () => {
  assert.equal((await generateEpkDeck(full, "general", { config: null })).status, "not_configured");
  assert.equal((await generateEpkDeck(sparse, "festival", { config: null })).status, "needs_input");
  const cfg = { url: "http://localhost:5001", apiKey: "secret-key" };
  const down = await generateEpkDeck(full, "general", { config: cfg, fetchImpl: (async () => new Response("no", { status: 500 })) as typeof fetch });
  assert.equal(down.status, "failed");
  assert.doesNotMatch(JSON.stringify(down), /secret-key/);
  let sent: RequestInit | undefined;
  const ok = await generateEpkDeck(full, "general", { config: cfg, fetchImpl: (async (_u: string, init: RequestInit) => {
    sent = init;
    return Response.json({ presentation_id: "p1", path: "/app_data/exports/deck.pptx", edit_path: "/presentation?id=p1" });
  }) as unknown as typeof fetch });
  assert.equal(ok.status, "review_required");
  if (ok.status === "review_required") {
    assert.equal(ok.fileUrl, "http://localhost:5001/app_data/exports/deck.pptx");
    assert.equal(ok.published, false);
  }
  assert.equal((sent?.headers as Record<string, string>).Authorization, "Bearer secret-key");
});

test("taste judge fails what a designer would reject and passes a clean page", () => {
  const clean: TasteGeometry = { width: 1440, scrollWidth: 1440, contentLeft: 180, contentRight: 180, edgeTexts: [], largestGap: 120, gapAt: 0, photosShown: 4, lowContrast: [], smallTargets: [], orphanRows: [], brokenWords: [] };
  assert.deepEqual(judgeTaste(clean, { photosSupplied: 4 }), []);
  const ids = (g: Partial<TasteGeometry>, photos = 4) => judgeTaste({ ...clean, ...g }, { photosSupplied: photos }).map((f) => `${f.id}:${f.level}`);
  assert.deepEqual(ids({ scrollWidth: 1500 }), ["overflow:fail"]);
  assert.deepEqual(ids({ contentLeft: 32, contentRight: 208 }), ["off-centre:fail"]);
  assert.deepEqual(ids({ contentLeft: 180, contentRight: 204 }), ["off-centre:warn"]);
  assert.deepEqual(ids({ largestGap: 700 }), ["blank-gap:fail"]);
  assert.deepEqual(ids({ photosShown: 2 }), ["few-pictures:fail"]);
  assert.deepEqual(ids({ photosShown: 0 }, 0), []);
  assert.deepEqual(ids({ brokenWords: ["2017"] }), ["broken-word:fail"]);
  assert.deepEqual(ids({ orphanRows: ["tiles 70% filled"] }), ["orphan-row:warn"]);
  assert.deepEqual(ids({ width: 390, scrollWidth: 390, contentLeft: 20, contentRight: 20, edgeTexts: ["Name"], smallTargets: ["x"] }), ["edge-text:fail", "tap-target:fail"]);
  assert.deepEqual(ids({ lowContrast: [{ text: "kicker", ratio: 2.1, required: 4.5 }] }), ["low-contrast:fail"]);
});

test("copy lint flags machine-written press copy and passes plain facts", async () => {
  const { lintCopy } = await import("../lib/epk/creative/copy-tells");
  assert.deepEqual(lintCopy("Nova Reyes is a Chicago producer. Her 2023 single \"Into the Night\" came out on Dec 25."), []);
  const ids = lintCopy("A sonic tapestry that takes listeners on a journey. She burst onto the scene [CONFIRM year]! Wow! — yes — no — maybe").map((t) => t.id);
  for (const id of ["slop-word", "stock-phrase", "residue", "em-dash", "exclaim"]) assert.ok(ids.includes(id as never), id);
  for (const fixture of [full, sparse]) {
    const pkg = await executeEpkKitPipeline(fixture, "kit");
    assert.deepEqual(lintCopy(Object.values(pkg.bios).filter((v) => typeof v === "string").join("\n")).filter((t) => t.level === "fail"), []);
  }
});
