import assert from "node:assert/strict";
import test from "node:test";
import {
  AgentToolError,
  buildIndexStats,
  executeTalentAgentTool,
  handleTalentAgentMcpMessage,
  parseClaimArgs,
  parseContactRouteArgs,
  parseCorrectionArgs,
  parseSearchArgs,
  scoreSimilarTalent,
  TALENT_AGENT_TOOLS,
  TALENT_AGENT_TOOL_NAMES,
  toAgentEntity,
  type TalentAgentDeps,
} from "../lib/talent-index/agent-tools";
import { findPrivateKeys } from "../lib/talent-index/privacy";
import { searchEntities } from "../lib/talent-index/search";
import type { PublicTalentEntity, TalentEntity } from "../lib/talent-index/types";

/**
 * Agent endpoint contract tests. All entities below are invented fixtures;
 * the "private" values are synthetic markers used only to prove they never
 * appear in agent payloads.
 */
const PRIVATE_EMAIL = "private-fixture@example.invalid";
const PRIVATE_PHONE = "+1 312 555 0199";

function fixtureEntity(partial: Partial<TalentEntity>): TalentEntity {
  return {
    id: "internal-uuid-fixture",
    publicId: "art_fixture0001",
    entityType: "person",
    canonicalName: "Fixture Artist One",
    aliases: [],
    status: "active",
    city: "Chicago",
    region: "IL",
    countryCode: "US",
    summary: "Invented test entity.",
    roles: ["artist"],
    genres: ["indie"],
    skills: ["live performance"],
    instruments: ["guitar"],
    languages: ["en"],
    organizationName: null,
    availability: null,
    verificationStatus: "unverified",
    confidence: 0.9,
    completenessScore: 0.8,
    contactabilityScore: 0.5,
    contactRouteExists: true,
    lastVerifiedAt: null,
    updatedAt: "2026-12-20T00:00:00.000Z",
    artistListingId: "listing-fixture",
    directoryListingId: null,
    venueId: null,
    ...partial,
  };
}

const ENTITIES: TalentEntity[] = [
  fixtureEntity({}),
  fixtureEntity({
    id: "internal-2",
    publicId: "art_fixture0002",
    canonicalName: "Fixture Artist Two",
    roles: ["artist", "songwriter"],
    completenessScore: 0.7,
  }),
  fixtureEntity({
    id: "internal-3",
    publicId: "art_fixture0003",
    canonicalName: "Fixture Producer Three",
    city: "Nashville",
    region: "TN",
    roles: ["producer"],
    genres: ["hip-hop"],
    contactRouteExists: false,
  }),
  fixtureEntity({
    id: "internal-4",
    publicId: "art_fixture0004",
    canonicalName: "Fixture Hidden Four",
    status: "hidden",
  }),
];

function publicOf(entity: TalentEntity): PublicTalentEntity {
  const { artistListingId: _a, directoryListingId: _d, venueId: _v, ...pub } = entity;
  return pub;
}

function fakeDeps() {
  const calls: { tool: string; args: unknown }[] = [];
  const deps: TalentAgentDeps = {
    search: async (query) => searchEntities(ENTITIES, query),
    getEntity: async (entityId) => {
      const found = ENTITIES.find((e) => e.publicId === entityId);
      return found ? publicOf(found) : null;
    },
    similar: async (target, limit) =>
      scoreSimilarTalent(target, ENTITIES.map(publicOf), limit),
    stats: async () =>
      buildIndexStats(
        {
          totalEntities: 3,
          byEntityType: { person: 3 },
          contactRouteExists: 2,
          verified: 1,
          claimed: 0,
          latestEntityUpdateAt: "2026-12-20T00:00:00.000Z",
        },
        "2026-12-20T01:00:00.000Z",
      ),
    queueContactRequest: async (_user, args) => {
      calls.push({ tool: "queueContactRequest", args });
      return {
        request_id: "req-fixture",
        status: "queued_not_sent",
        note: "Queued for review. Nothing has been sent.",
      };
    },
    submitClaim: async (_user, args) => {
      calls.push({ tool: "submitClaim", args });
      return {
        request_id: "claim-fixture",
        status: "pending",
        decision: "manual_review",
        note: "Pending review. Nothing has been published or sent.",
      };
    },
    submitCorrection: async (_user, args) => {
      calls.push({ tool: "submitCorrection", args });
      return {
        request_id: "correction-fixture",
        status: "pending",
        note: "Correction pending review. Nothing has been published or sent.",
      };
    },
  };
  return { deps, calls };
}

const USER = { id: "user-fixture", email: "signed-in@example.invalid" };

function assertNoLeakage(payload: unknown) {
  assert.deepEqual(findPrivateKeys(payload), []);
  const serialized = JSON.stringify(payload);
  assert.equal(serialized.includes(PRIVATE_EMAIL), false);
  assert.equal(serialized.includes(PRIVATE_PHONE), false);
  assert.equal(serialized.includes("internal-uuid-fixture"), false);
  assert.equal(serialized.includes("listing-fixture"), false);
  assert.equal(/"email"|"phone"|contact_email|contact_phone/.test(serialized), false);
}

async function assertAgentError(
  promise: Promise<unknown>,
  status: number,
  code?: string,
) {
  await assert.rejects(promise, (error: unknown) => {
    assert.ok(error instanceof AgentToolError);
    assert.equal(error.status, status);
    if (code) assert.equal(error.code, code);
    return true;
  });
}

test("tool list is exactly the seven planned tools with strict schemas", () => {
  assert.deepEqual(
    TALENT_AGENT_TOOLS.map((tool) => tool.name),
    [...TALENT_AGENT_TOOL_NAMES],
  );
  for (const tool of TALENT_AGENT_TOOLS) {
    assert.equal(tool.inputSchema.additionalProperties, false, tool.name);
    assert.equal(tool.annotations.destructiveHint, false, tool.name);
  }
});

test("search arg parsing maps aliases and rejects private/unsupported filters", () => {
  const query = parseSearchArgs({
    q: "fixture",
    category: "radio",
    state: "IL",
    country: "us",
    contact_route_only: true,
    verified_only: false,
    limit: 10,
  });
  assert.equal(query.role, "radio");
  assert.equal(query.region, "IL");
  assert.equal(query.countryCode, "US");
  assert.equal(query.contactRouteOnly, true);
  assert.equal(parseSearchArgs({ category: "venue" }).entityType, "venue");
  assert.throws(() => parseSearchArgs({ email: PRIVATE_EMAIL }), AgentToolError);
  assert.throws(() => parseSearchArgs({ phone: PRIVATE_PHONE }), AgentToolError);
  assert.throws(() => parseSearchArgs({ platform: "instagram" }), /not available yet/);
  assert.throws(() => parseSearchArgs({ limit: 500 }), AgentToolError);
  assert.throws(() => parseSearchArgs({ entity_type: "superstar" }), AgentToolError);
  assert.throws(() => parseSearchArgs({ sort: "random" }), AgentToolError);
});

test("search_talent filters and returns public projections only", async () => {
  const { deps } = fakeDeps();
  const chicago = await executeTalentAgentTool(
    "search_talent",
    { city: "Chicago", role: "artist" },
    null,
    deps,
  );
  assert.equal(chicago.total, 2);
  const results = chicago.results as Record<string, unknown>[];
  assert.ok(results.every((r) => r.city === "Chicago"));
  assert.ok(results.every((r) => typeof r.contact_route_exists === "boolean"));
  assert.ok(results.every((r) => typeof r.entity_id === "string"));
  assertNoLeakage(chicago);

  const routable = await executeTalentAgentTool(
    "search_talent",
    { contact_route_only: true },
    null,
    deps,
  );
  assert.ok(
    (routable.results as Record<string, unknown>[]).every(
      (r) => r.contact_route_exists === true,
    ),
  );
  assertNoLeakage(routable);
});

test("get_talent_entity returns one public entity and 404s cleanly", async () => {
  const { deps } = fakeDeps();
  const found = await executeTalentAgentTool(
    "get_talent_entity",
    { entity_id: "art_fixture0001" },
    null,
    deps,
  );
  const entity = found.entity as Record<string, unknown>;
  assert.equal(entity.name, "Fixture Artist One");
  assert.equal(entity.contact_route_exists, true);
  assert.equal("id" in entity, false);
  assertNoLeakage(found);
  await assertAgentError(
    executeTalentAgentTool("get_talent_entity", { entity_id: "art_missing" }, null, deps),
    404,
    "entity_not_found",
  );
  await assertAgentError(
    executeTalentAgentTool("get_talent_entity", { entity_id: "" }, null, deps),
    422,
  );
});

test("projection strips private fields even if present on the input object", () => {
  const poisoned = {
    ...publicOf(ENTITIES[0]),
    email: PRIVATE_EMAIL,
    phone: PRIVATE_PHONE,
    contact_email: PRIVATE_EMAIL,
  } as unknown as PublicTalentEntity;
  assertNoLeakage(toAgentEntity(poisoned));
});

test("find_similar_talent ranks by shared public signals with reasons", async () => {
  const { deps } = fakeDeps();
  const result = await executeTalentAgentTool(
    "find_similar_talent",
    { entity_id: "art_fixture0001", limit: 5 },
    null,
    deps,
  );
  const similar = result.similar as {
    entity: Record<string, unknown>;
    similarity_score: number;
    reasons: string[];
  }[];
  assert.ok(similar.length >= 1);
  assert.equal(similar[0].entity.entity_id, "art_fixture0002");
  assert.ok(similar[0].reasons.some((r) => r.startsWith("shared_role:")));
  assert.ok(similar.every((s) => s.entity.entity_id !== "art_fixture0001"));
  assert.ok(similar.every((s) => s.entity.entity_id !== "art_fixture0004"));
  assertNoLeakage(result);
});

test("get_index_stats is aggregate only with claim discipline", async () => {
  const { deps } = fakeDeps();
  const result = await executeTalentAgentTool("get_index_stats", {}, null, deps);
  const stats = result.stats as Record<string, unknown>;
  assert.equal(stats.total_entities, 3);
  assert.match(String(stats.note), /deterministic/);
  assert.match(String(stats.note), /do not claim verified unique/);
  assertNoLeakage(result);
  await assertAgentError(
    executeTalentAgentTool("get_index_stats", { include_contacts: true }, null, deps),
    422,
  );
});

test("auth-required tools fail with 401 before touching dependencies", async () => {
  const { deps, calls } = fakeDeps();
  for (const [tool, args] of [
    ["find_contact_route", { entity_id: "art_fixture0001" }],
    ["claim_talent_entity", { entity_id: "art_fixture0001", evidence: [] }],
    [
      "submit_correction",
      { entity_id: "art_fixture0001", field: "city", value: "Chicago" },
    ],
  ] as const) {
    await assertAgentError(
      executeTalentAgentTool(tool, args, null, deps),
      401,
      "authentication_required",
    );
  }
  assert.deepEqual(calls, []);
});

test("find_contact_route reveals existence only, queues with purpose+message", async () => {
  const { deps, calls } = fakeDeps();
  const check = await executeTalentAgentTool(
    "find_contact_route",
    { entity_id: "art_fixture0001" },
    USER,
    deps,
  );
  assert.equal(check.contact_route_exists, true);
  assert.equal(check.status, "route_available");
  assertNoLeakage(check);
  assert.deepEqual(calls, []);

  const noRoute = await executeTalentAgentTool(
    "find_contact_route",
    { entity_id: "art_fixture0003" },
    USER,
    deps,
  );
  assert.equal(noRoute.contact_route_exists, false);
  assert.equal(noRoute.status, "no_route");

  const queued = await executeTalentAgentTool(
    "find_contact_route",
    {
      entity_id: "art_fixture0001",
      purpose: "Booking inquiry",
      message: "We would like to discuss a paid live booking next month.",
    },
    USER,
    deps,
  );
  assert.equal(queued.status, "queued_not_sent");
  assert.equal(calls.length, 1);
  assertNoLeakage(queued);

  await assertAgentError(
    executeTalentAgentTool(
      "find_contact_route",
      { entity_id: "art_fixture0001", purpose: "Booking" },
      USER,
      deps,
    ),
    422,
  );
  assert.throws(
    () =>
      parseContactRouteArgs({
        entity_id: "art_fixture0001",
        purpose: "Booking inquiry",
        message: "too short",
      }),
    AgentToolError,
  );
});

test("claim validation rejects unknown evidence and queues valid claims", async () => {
  const { deps, calls } = fakeDeps();
  assert.throws(
    () => parseClaimArgs({ entity_id: "art_fixture0001", evidence: ["vibes"] }),
    AgentToolError,
  );
  const parsed = parseClaimArgs({
    entity_id: "art_fixture0001",
    evidence: ["social_profile", "social_profile"],
  });
  assert.deepEqual(parsed.evidence, ["social_profile"]);

  const result = await executeTalentAgentTool(
    "claim_talent_entity",
    { entity_id: "art_fixture0001", evidence: ["social_profile"] },
    USER,
    deps,
  );
  assert.equal(result.status, "pending");
  assert.equal(calls.length, 1);
  assertNoLeakage(result);
});

test("correction validation blocks private fields and embedded contact values", async () => {
  const { deps, calls } = fakeDeps();
  assert.throws(
    () =>
      parseCorrectionArgs({
        entity_id: "art_fixture0001",
        field: "contact_email",
        value: PRIVATE_EMAIL,
      }),
    AgentToolError,
  );
  assert.throws(
    () =>
      parseCorrectionArgs({
        entity_id: "art_fixture0001",
        field: "summary",
        value: `Reach me at ${PRIVATE_EMAIL}`,
      }),
    /must not contain email/,
  );
  assert.throws(
    () =>
      parseCorrectionArgs({
        entity_id: "art_fixture0001",
        field: "summary",
        value: `Call ${PRIVATE_PHONE} for booking`,
      }),
    AgentToolError,
  );
  const result = await executeTalentAgentTool(
    "submit_correction",
    { entity_id: "art_fixture0001", field: "city", value: "Evanston" },
    USER,
    deps,
  );
  assert.equal(result.status, "pending");
  assert.equal(result.field, "city");
  assert.equal(calls.length, 1);
  assertNoLeakage(result);
});

test("unknown tools are rejected", async () => {
  const { deps } = fakeDeps();
  await assertAgentError(
    executeTalentAgentTool("export_all_contacts", {}, USER, deps),
    404,
    "unknown_tool",
  );
});

test("MCP dispatch: initialize, tools/list, tools/call, auth error, notifications", async () => {
  const { deps } = fakeDeps();
  const versions = ["2025-03-26", "2025-06-18"];
  const execute = (name: string, args: unknown) =>
    executeTalentAgentTool(name, args, null, deps);

  const init = await handleTalentAgentMcpMessage(
    {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-06-18" },
    },
    { protocolVersions: versions, execute },
  );
  const initResult = init?.result as Record<string, unknown>;
  assert.equal(initResult.protocolVersion, "2025-06-18");
  assert.match(String(initResult.instructions), /never returned/);

  const list = await handleTalentAgentMcpMessage(
    { jsonrpc: "2.0", id: 2, method: "tools/list" },
    { protocolVersions: versions, execute },
  );
  const tools = (list?.result as { tools: { name: string }[] }).tools;
  assert.deepEqual(
    tools.map((t) => t.name),
    [...TALENT_AGENT_TOOL_NAMES],
  );

  const call = await handleTalentAgentMcpMessage(
    {
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "search_talent", arguments: { city: "Chicago" } },
    },
    { protocolVersions: versions, execute },
  );
  const callResult = call?.result as Record<string, unknown>;
  assert.equal(callResult.isError, false);
  assertNoLeakage(callResult.structuredContent);

  const authCall = await handleTalentAgentMcpMessage(
    {
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: {
        name: "find_contact_route",
        arguments: { entity_id: "art_fixture0001" },
      },
    },
    { protocolVersions: versions, execute },
  );
  const authResult = authCall?.result as {
    isError: boolean;
    _meta: Record<string, { status: number; code: string }>;
  };
  assert.equal(authResult.isError, true);
  assert.equal(authResult._meta["talent-index/error"].status, 401);

  const notification = await handleTalentAgentMcpMessage(
    { jsonrpc: "2.0", method: "notifications/initialized" },
    { protocolVersions: versions, execute },
  );
  assert.equal(notification, null);

  const unavailable = await handleTalentAgentMcpMessage(
    {
      jsonrpc: "2.0",
      id: 6,
      method: "tools/call",
      params: { name: "get_index_stats", arguments: {} },
    },
    {
      protocolVersions: versions,
      execute: async () => {
        throw Object.assign(new Error("Music Talent Index is not connected yet."), {
          status: 503,
        });
      },
    },
  );
  const unavailableResult = unavailable?.result as {
    isError: boolean;
    _meta: Record<string, { status: number; code: string }>;
  };
  assert.equal(unavailableResult.isError, true);
  assert.equal(unavailableResult._meta["talent-index/error"].status, 503);
  assert.equal(
    unavailableResult._meta["talent-index/error"].code,
    "talent_index_unavailable",
  );

  const unknown = await handleTalentAgentMcpMessage(
    { jsonrpc: "2.0", id: 5, method: "resources/list" },
    { protocolVersions: versions, execute },
  );
  assert.equal((unknown?.error as { code: number }).code, -32601);
});
