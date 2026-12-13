import assert from "node:assert/strict";
import test, { mock } from "node:test";
import React from "react";

let signedIn = false;
mock.module("../lib/supabase/server.ts", {
  namedExports: { getRequestUser: async () => signedIn ? { id: "fixture-artist" } : null },
});
mock.module("../app/(app)/learn/[slug]/LearnClient.tsx", {
  namedExports: { LearnClient: () => null },
});
// The Node test runner uses classic JSX for this direct page import.
Object.assign(globalThis, { React });
const { default: page } = await import("../app/(app)/learn/[slug]/page.tsx");
const render = (slug: string) => page({ params: { slug } });
const written = "how-to-make-an-epk";
const video = "how-to-brand-yourself-as-an-artist";

test("anonymous learners still go to sign in", async () => {
  await assert.rejects(render(written), { digest: /^NEXT_REDIRECT;replace;\/login\?next=%2Flearn%2Fhow-to-make-an-epk;/ });
});

test("signed-in written and video learners get the correct overview link state", async () => {
  signedIn = true;
  assert.deepEqual((await render(written)).props, { slug: written, hasOverview: false });
  assert.deepEqual((await render(video)).props, { slug: video, hasOverview: true });
  await assert.rejects(render("not-an-academy-course"), { digest: /^NEXT_REDIRECT;replace;\/academy;/ });
});
