import assert from "node:assert/strict";
import { getSkills, getSkill, skillsForDesk, Skill } from "../lib/skills/catalog";
import { PRODUCTS, isMarketplaceSkillProduct } from "../lib/products";
import { canRunSkill } from "../lib/skills/access-rules";

console.log("=======================================================");
console.log("   ARTISPRENEUR SKILLS LOAD & CATALOG INTEGRITY TEST   ");
console.log("=======================================================");

const skills = getSkills();
console.log(`▶ Total skills loaded: ${skills.length}`);
assert.ok(skills.length >= 33, "At least the 33 launch Artist Shop skills must be loaded in the catalog");

// Test 1: Every marketplace skill in PRODUCTS has a matching package
const marketplaceProducts = PRODUCTS.filter(isMarketplaceSkillProduct);
console.log(`▶ Total marketplace products in products.ts: ${marketplaceProducts.length}`);
assert.equal(marketplaceProducts.length, skills.length, "Marketplace products count must equal loaded skills count");

for (const product of marketplaceProducts) {
  const skill = getSkill(product.slug);
  assert.ok(skill, `Skill package must exist for product slug: ${product.slug}`);
  assert.equal(skill.name, product.name, `Skill name must match product name for ${product.slug}`);
  assert.equal(skill.amountCents, product.amountCents, `Price cents must match for ${product.slug}`);
  assert.ok(skill.deliverables.length > 0, `Deliverables must not be empty for ${product.slug}`);
  assert.ok(skill.inputs.length > 0, `Inputs must not be empty for ${product.slug}`);
  assert.ok(skill.steps.length > 0, `Steps must not be empty for ${product.slug}`);
  assert.ok(skill.guardrails.length > 0, `Guardrails must not be empty for ${product.slug}`);
  assert.ok(skill.playbook.length > 50, `Playbook must have substantial instructions for ${product.slug}`);
  assert.ok(skill.starter.length > 10, `Starter prompt must be non-empty for ${product.slug}`);
}
console.log(`  ✅ [PASS] All ${marketplaceProducts.length} skills have complete packages, playbooks, and match products.ts`);

// Test 2: Desk coverage
const desks = ["main", "business", "press", "release", "booking", "content", "outreach"] as const;
for (const desk of desks) {
  const deskSkills = skillsForDesk(desk);
  console.log(`  ℹ️ Desk '${desk}': ${deskSkills.length} skills assigned`);
  if (desk !== "main") {
    assert.ok(deskSkills.length > 0, `Desk ${desk} must have at least one specialized skill`);
  }
}
console.log("  ✅ [PASS] All operational desks have assigned specialized skills");

// Test 3: Skill access rule verification across all entitlement states
for (const skill of skills) {
  // All-Access subscriber
  const subAccess = canRunSkill({
    tier: "all_access",
    purchasedSlugs: [],
    runsRemaining: 0,
    skillSlug: skill.slug,
  });
  assert.equal(subAccess, "subscription", `All-Access must unlock ${skill.slug}`);

  // Individual purchase
  const ownedAccess = canRunSkill({
    tier: "free",
    purchasedSlugs: [skill.slug],
    runsRemaining: 0,
    skillSlug: skill.slug,
  });
  assert.equal(ownedAccess, "owned", `Purchased skill ${skill.slug} must be owned`);

  // Naturally free skills return "free" for signed-in members; paid skills
  // (e.g. create-an-epk, $19.99 since 2026-12-01) fall to the preview quota.
  const memberAccess = canRunSkill({
    tier: "free",
    purchasedSlugs: [],
    runsRemaining: 1,
    skillSlug: skill.slug,
  });
  if (skill.amountCents === 0) {
    assert.equal(memberAccess, "free", `Free skill ${skill.slug} must be free for members`);
  } else {
    assert.equal(memberAccess, "preview", `Paid skill ${skill.slug} must use a preview for unpurchased members`);
  }
}

// Test preview and locked behavior on a paid product slug
const paidPreviewAccess = canRunSkill({
  tier: "free",
  purchasedSlugs: [],
  runsRemaining: 1,
  skillSlug: "directory-download", // paid product
});
assert.equal(paidPreviewAccess, "preview", "Unpurchased paid product with remaining quota must return preview");

const paidLockedAccess = canRunSkill({
  tier: "free",
  purchasedSlugs: [],
  runsRemaining: 0,
  skillSlug: "directory-download", // paid product
});
assert.equal(paidLockedAccess, "locked", "Unpurchased paid product with 0 remaining quota must return locked");

console.log(`  ✅ [PASS] Entitlement rules verified across all ${skills.length} skills (subscription, owned, free, preview, locked)`);

// Test: the EPK skill ends in the designed builder, never a plain Markdown document
const epkSkill = getSkill("create-an-epk");
assert.ok(epkSkill, "create-an-epk must exist");
assert.ok(epkSkill.tools.includes("build_complete_epk"), "EPK skill must be allowed to call build_complete_epk");
assert.ok(!epkSkill.tools.includes("create_document"), "EPK skill must not deliver via create_document");
assert.match(epkSkill.playbook, /Call build_complete_epk/);
assert.match(epkSkill.playbook, /Do NOT deliver the EPK with create_document/);
console.log("  ✅ [PASS] EPK skill delivers the designed EPK (web page + PDF)");

console.log("=======================================================");
console.log("   ALL SKILL INTEGRITY TESTS PASSED SUCCESSFULLY!      ");
console.log("=======================================================");


// Prompt budgets preserve routing and access while full playbooks load on demand.
import { buildSkillIndex } from "../lib/skills/prompt";
import { formatRagContext, MAX_CONTEXT_CHARS } from "../lib/rag/context";
const compactIndex = buildSkillIndex(null);
for (const skill of skills) {
  assert.ok(compactIndex.includes(`- ${skill.slug}: ${skill.name}`));
}
assert.ok(compactIndex.length < 4000, "Index must stay compact");
assert.ok(buildSkillIndex({"create-an-epk": "locked"}).includes("[locked,"));
const ragHits = Array.from({length: 6}, (_, i) => ({
  chunk: {id: `qa-${i}`, title: `QA source ${i}`, desk: null, skillId: null, sourceKind: "academy" as const, sourceUrl: `https://example.com/${i}`, lastUpdated: "2026-10-12", text: "Verified source text. ".repeat(100)},
  score: 1, method: "keyword" as const,
}));
const ragContext = formatRagContext(ragHits as Parameters<typeof formatRagContext>[0]);
assert.ok(ragContext.includes("[Source 1]"));
assert.ok(ragContext.includes("[Source 3]"));
assert.ok(!ragContext.includes("[Source 4]"));
assert.ok(ragContext.includes("Never invent dollar amounts"));
assert.equal(formatRagContext([]), "");
assert.equal(MAX_CONTEXT_CHARS, 4500);
console.log("Prompt budgets preserve slugs, entitlements and citations");
