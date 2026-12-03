/**
 * Paid Project & BYOK (Bring Your Own Key) Verification Test Suite
 * 
 * Author: Patrick Diamitani · Diamitani Industries, Inc.
 * Framework: Artispreneur · One Must Act · ROSTR Agent OS
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { encryptKey, decryptKey } from "../lib/ai/key-crypto";
import { AI_PLANS, isAiPlan } from "../lib/ai/plans";
import { truthGuard } from "../lib/rostr/truth-guard";
import { generatePopPackage } from "../lib/rostr/pop";
import { actionCompressor } from "../lib/rostr/compressor";

// Setup environment for testing
process.env.BYOK_ENCRYPTION_KEY = "f".repeat(64); // 256-bit hex test key
process.env.ARTISPRENEUR_BYOK_ENABLED = "true";
process.env.ARTISPRENEUR_AI_PLANS_ENABLED = "true";

test("1. BYOK Encryption: AES-256-GCM correctly encrypts and decrypts provider keys", () => {
  const secretKey = "sk-proj-test1234567890abcdef1234567890";
  const userId = "usr_apex_diamitani_001";
  const provider = "openai";

  const encrypted = encryptKey(secretKey, userId, provider);
  assert.ok(encrypted.includes("."), "Ciphertext must be dot-delimited IV.Tag.Data");
  assert.equal(encrypted.includes(secretKey), false, "Ciphertext must never expose plaintext key");

  const decrypted = decryptKey(encrypted, userId, provider);
  assert.equal(decrypted, secretKey, "Decrypted key must match original secret key");
});

test("2. BYOK Security: Tampered ciphertext or wrong user throws authentication error", () => {
  const secretKey = "sk-google-ai-test-key-999";
  const userA = "usr_alice";
  const userB = "usr_bob";
  const provider = "google";

  const encrypted = encryptKey(secretKey, userA, provider);

  // Wrong user
  assert.throws(() => decryptKey(encrypted, userB, provider));

  // Wrong provider
  assert.throws(() => decryptKey(encrypted, userA, "openai"));

  // Tampered payload
  const parts = encrypted.split(".");
  parts[1] = Buffer.from("tampered_auth_tag").toString("base64");
  assert.throws(() => decryptKey(parts.join("."), userA, provider));
});

test("3. Paid AI Plans: Enforces daily token caps and tier pricing invariants", () => {
  assert.equal(isAiPlan("ai-regular"), true);
  assert.equal(isAiPlan("ai-unlimited"), true);
  assert.equal(isAiPlan("free-tier"), false);

  const regular = AI_PLANS["ai-regular"];
  assert.equal(regular.amountCents, 1999, "$19.99 / month");
  assert.equal(regular.dailyTokens, 500000, "500,000 daily tokens allowance");

  const unlimited = AI_PLANS["ai-unlimited"];
  assert.equal(unlimited.amountCents, 19900, "$199.00 / month");
  assert.equal(unlimited.dailyTokens, 5000000, "5,000,000 daily tokens allowance");
});

test("4. Paid Project Deliverable: POP generates 11-artifact package for a paid enterprise tour", () => {
  const paidProject = generatePopPackage({
    projectName: "Apex World Tour 2027",
    rawAsk: "Multi-city global tour production and budgeting for Tier-1 artist Luna Ray",
    owner: "Patrick Diamitani",
    primaryGoal: "100% verified route with zero venue date collisions",
    targetAudience: "Tour promoters and venue bookers",
    knownConstraints: ["Budget approved by the artist"],
    timelineWeeks: 12,
    techStack: {
      production: ["Next.js", "Vercel AI SDK", "Supabase", "Diagrid Catalyst"],
    },
  });

  assert.equal(paidProject.wholenessScore, 1.0, "Foundation must be Whole (W = 1.00)");
  assert.ok(paidProject.artifacts.projectMasterDoc.includes("P&L Owner: Patrick Diamitani"));
  assert.ok(paidProject.artifacts.kpiTrackingFramework.includes("P&L Accountability"));
  assert.ok(paidProject.artifacts.architectureDiagram.includes("mermaid"));
  assert.ok(paidProject.artifacts.buildGuide.includes("PreD: Foundation Wholeness"));
});

test("4b. POP never fills unsupplied facts and scores only what was supplied", () => {
  const thin = generatePopPackage({ projectName: "Spring single", rawAsk: "Release my single" });
  assert.ok(thin.wholenessScore < 1, "an empty brief is not a whole foundation");
  const all = Object.values(thin.artifacts).join("\n");
  assert.ok(all.includes("[CONFIRM: owner]"));
  assert.ok(all.includes("[CONFIRM: timeline]"));
  assert.ok(all.includes("**Production:** [CONFIRM: tools]"), "no invented tech stack");
  assert.ok(!all.includes("Lead Owner:** Patrick"), "the owner is never someone else's name");
  assert.ok(all.includes("**Manager:** [CONFIRM: manager]"));
});

test("5. Calibrated Truth Guard on Paid Booking Actions: Flags unverified operational data", () => {
  // Creative bio brainstorm: should be clean
  const creativeProse = "Luna Ray redefines futuristic neo-soul with interstellar guitar hooks and analog synths.";
  const creativeResult = truthGuard.inspect(creativeProse, { isCreativeMode: true });
  assert.equal(creativeResult.severity, "creative_unrestricted");
  assert.equal(creativeResult.isOperationalData, false);

  // Paid booking proposal with unverified emails and venue address: should require verification
  const bookingDraft = "Please send the formal contract to promoter@redrocksamphitheater.com for confirmed date Oct 14 at 18300 W Alameda Pkwy, Morrison, CO.";
  const operationalResult = truthGuard.inspect(bookingDraft);
  assert.equal(operationalResult.isOperationalData, true);
  assert.equal(operationalResult.severity, "operational_requires_verification");
  assert.ok(operationalResult.detectedCategories.includes("email"));
  assert.ok(operationalResult.detectedCategories.includes("venue_address"));
  assert.ok(operationalResult.userFacingNotice?.includes("Notice"));
});

test("6. Middle-Out Action Compression: Accelerates paid multi-step workflows", async () => {
  const nodes = [
    {
      id: "verify_plan",
      name: "Verify Paid AI Plan Status",
      dependencies: [],
      estimatedDurationMs: 50,
      execute: async () => ({ plan: "ai-unlimited", cap: 5000000 }),
    },
    {
      id: "fetch_venue_directory",
      name: "Query Live Venue Directory",
      dependencies: ["verify_plan"],
      estimatedDurationMs: 150,
      execute: async () => ({ venues: ["Red Rocks", "The Greek Theatre"] }),
    },
    {
      id: "fetch_catalog_splits",
      name: "Calculate Publishing Royalty Splits",
      dependencies: ["verify_plan"],
      estimatedDurationMs: 120,
      execute: async () => ({ splitTotal: 100.00 }),
    },
    {
      id: "assemble_paid_deliverables",
      name: "Synthesize Production Agreement",
      dependencies: ["fetch_venue_directory", "fetch_catalog_splits"],
      estimatedDurationMs: 80,
      execute: async (ctx: Record<string, unknown>) => ({
        contractComplete: true,
        venuesCount: (ctx.venues as string[]).length,
      }),
    },
  ];

  const plan = actionCompressor.analyzeAndCompress(nodes, {});
  assert.ok(plan.compressionRatio > 1.0, `Compression ratio must be > 1.0x (got ${plan.compressionRatio}x)`);

  const exec = await actionCompressor.executeCompressedWorkflow(nodes);
  assert.equal(exec.handedOffToDurable, false);
  assert.equal(exec.context.contractComplete, true);
  assert.equal(exec.context.venuesCount, 2);
});
