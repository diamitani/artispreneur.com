import assert from "node:assert/strict";
import test from "node:test";
import { epkSkillPreviewEnabled } from "../../lib/artie/epk-preview";

const local = "http://127.0.0.1:54321";
const hosted = "https://isolatedteam.supabase.co";
const preview = {
  NODE_ENV: "production", VERCEL_ENV: "preview", VERCEL_GIT_COMMIT_REF: "integration/artie-team-preview",
  ARTIE_EPK_SKILL_PREVIEW: "true", ARTIE_EPK_ISOLATED_SUPABASE_URL: hosted, NEXT_PUBLIC_SUPABASE_URL: hosted,
} as const;

test("premium preview is default off and cannot run on production or an unverified branch/database", () => {
  assert.equal(epkSkillPreviewEnabled({}), false);
  assert.equal(epkSkillPreviewEnabled(preview), true);
  for (const change of [
    { VERCEL_ENV: "production" }, { VERCEL_GIT_COMMIT_REF: "main" }, { ARTIE_EPK_SKILL_PREVIEW: "false" },
    { SUPABASE_URL: "https://unverified.supabase.co" }, { NEXT_PUBLIC_SUPABASE_URL: "https://unverified.supabase.co" },
    { ARTIE_EPK_ISOLATED_SUPABASE_URL: "" }, { VERCEL_ENV: undefined },
  ]) assert.equal(epkSkillPreviewEnabled({ ...preview, ...change }), false);
  const fixture = { ARTIE_EPK_SKILL_PREVIEW: "true", ARTIE_EPK_ISOLATED_SUPABASE_URL: local, NEXT_PUBLIC_SUPABASE_URL: local };
  assert.equal(epkSkillPreviewEnabled(fixture), true);
  assert.equal(epkSkillPreviewEnabled({ ...fixture, NODE_ENV: "production" }), false);
  assert.equal(epkSkillPreviewEnabled({ ...fixture, ARTIE_EPK_ISOLATED_SUPABASE_URL: hosted, NEXT_PUBLIC_SUPABASE_URL: hosted }), false);
});
