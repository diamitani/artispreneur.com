import test from "node:test";
import assert from "node:assert/strict";
import { EPK_SIGNUP_HREF, intakeReturnHrefs } from "../lib/auth/epk-signup-intent";
import { loginHrefFor, safeNext } from "../lib/auth/safe-next";

const origin = "https://www.artispreneur.com";

test("EPK signup and sign-in both return to intake before the builder", () => {
  const signup = new URL(EPK_SIGNUP_HREF, origin);
  assert.equal(signup.pathname, "/signup");
  const next = safeNext(signup.searchParams.get("next"));
  const intake = new URL(next, origin);
  assert.equal(intake.pathname, "/intake");
  const returns = intakeReturnHrefs(intake.searchParams.get("continue"));
  assert.equal(returns.workspace, "/app/epk");
  assert.equal(new URL(loginHrefFor(returns.intake), origin).searchParams.get("next"), next);
});

test("ordinary intake and unrecognized destinations still lead to the workspace", () => {
  for (const intent of [undefined, null, "", "/app/epk", "//offsite.test", ["epk", "other"]]) {
    assert.deepEqual(intakeReturnHrefs(intent), { intake: "/intake", workspace: "/app/home", epk: false });
  }
});
