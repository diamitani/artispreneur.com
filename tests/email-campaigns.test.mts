// Nudge emails: test addresses are skipped, real ones are not.
import { test, mock } from "node:test";
import assert from "node:assert/strict";

mock.module("../lib/email/service.ts", { namedExports: { sendEmail: async () => ({ ok: false }) } });
const { selectCampaignCandidates } = await import("../lib/email/campaigns.ts");

test("reserved test domains are never emailed", async () => {
  const fiveDaysAgo = new Date(Date.now() - 5 * 86_400_000).toISOString(); // inside the "never chatted" window
  const emails = ["a@example.com", "b@acme.test", "c@localhost", "real@artist.co", "d@testing.com"];
  const profiles = emails.map((email, i) => ({ user_id: `u${i}`, email, created_at: fiveDaysAgo }));
  const sb = {
    from: (table: string) => {
      const q: Record<string, unknown> = {
        then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: table === "profiles" ? profiles : [], error: null }).then(ok),
      };
      for (const m of ["select", "limit", "eq", "gte", "lte", "lt", "gt", "in", "is", "not", "order", "neq"]) q[m] = () => q;
      return q;
    },
  };
  const got = new Set((await selectCampaignCandidates(sb as never)).map((c) => c.email));
  assert.deepEqual([...got].sort(), ["d@testing.com", "real@artist.co"]);
});
