/**
 * Rostr runtime invariant evals — deterministic, no model, no API key.
 *
 *   npm run evals:runtime
 *
 * These pin the architecture itself: the verification gate fails closed,
 * routing works with zero model calls, every intake question justifies
 * itself, and the security invariants hold. Fast enough for every commit;
 * exits non-zero on any failure so CI can gate on it.
 *
 * The live desk-agent evals (scripts/evals/run.ts, `npm run evals`) cover
 * behavior with a model. These cover the machine the behavior runs on.
 */
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { verifyCompletion } from "@/lib/rostr/verification";
import { routeDeterministic } from "@/lib/rostr/jev";
import { ROSTR_SKILLS } from "@/lib/rostr/skills";
import {
  INTAKE_LABELS,
  intakeDisciplineViolations,
  toIntakeDocument,
  emptyIntakeAnswers,
  type IntakeProfile,
} from "@/lib/intake";

const ROOT = process.cwd();
let pass = 0;
let fail = 0;

function check(id: string, label: string, ok: boolean, detail?: string) {
  console.log(`   ${ok ? "✓" : "✗"} ${label}${detail ? ` — ${detail}` : ""}`);
  if (ok) pass++;
  else {
    fail++;
    console.log(`   ^^ FAILED: ${id}`);
  }
}

console.log("\n▶ runtime invariants\n");

// -- 1. verification fails closed -------------------------------------------
{
  const r = verifyCompletion("Write a bio", ["Draft is non-empty"], []);
  check("verify-empty", "gate rejects empty evidence", r.complete === false);
  check(
    "verify-empty",
    "unverified criteria are listed",
    r.unverified.length === 1 && r.unverified[0] === "Draft is non-empty",
  );
}
{
  const r = verifyCompletion("Write a bio", ["Draft is non-empty"], [
    { criterion: "Draft is non-empty", state: "passed", kind: "source_readback" },
  ]);
  check(
    "verify-evidence",
    "passed check without evidenceId does not complete",
    r.complete === false,
  );
}

// -- 2. deterministic routing ------------------------------------------------
const queued = ROSTR_SKILLS.filter((s) => s.availability === "queued_only");
{
  const first = queued[0];
  if (!first) {
    check("jev-explicit", "at least one queued_only skill exists", false);
  } else {
    const s = routeDeterministic("anything at all", first.id);
    check(
      "jev-explicit",
      `explicit request routes without a model (${first.id})`,
      s?.id === first.id,
    );
    const goal = first.id.replace(/-/g, " ");
    const k = routeDeterministic(`please ${goal} for my band`);
    check(
      "jev-keyword",
      `keyword goal routes to the right skill (${first.id})`,
      k?.id === first.id,
      k ? `got ${k.id}` : "got null",
    );
  }
}
{
  const n = routeDeterministic("xyzzy plugh frobnicate");
  check("jev-ambiguous", "gibberish stays ambiguous (null, no crash)", n === null);
}

// -- 3. intake discipline ----------------------------------------------------
{
  const v = intakeDisciplineViolations();
  check(
    "intake-discipline",
    "every intake question has a downstream consumer",
    v.length === 0,
    v.length ? `dead questions: ${v.join(", ")}` : undefined,
  );
}
{
  const answers = emptyIntakeAnswers();
  answers.artistName = "Luna Ray";
  answers.genre = "neo-soul";
  answers.city = "Chicago";
  answers.careerStage = "emerging";
  answers.primaryGoal = "Release debut EP";
  const profile: IntakeProfile = {
    ...answers,
    completedAt: new Date().toISOString(),
    version: 1,
  };
  const doc = toIntakeDocument(profile);
  check("intake-document", "compiles to a versioned IntakeDocument", doc.version === 2);
  check(
    "intake-document",
    "every answer carries its usedBy mapping",
    doc.answers.length > 0 && doc.answers.every((a) => a.usedBy.length > 0),
  );
  check(
    "intake-document",
    "profile derives compounded attributes",
    doc.profile.artistName === "Luna Ray" && doc.profile.genre === "neo-soul",
  );
  check(
    "intake-document",
    "questions match the wizard labels",
    doc.answers.every((a) => a.question === INTAKE_LABELS[a.questionId]),
  );
}

// -- 4. security invariants (static) -----------------------------------------
{
  const src = readFileSync(join(ROOT, "lib/agent/sandbox.ts"), "utf8");
  const hasHostExec =
    src.includes("child_process") || /execFile\s*\(/.test(src);
  check(
    "no-host-exec",
    "model-written code can never execute on the host",
    !hasHostExec,
    hasHostExec ? "child_process/execFile present in lib/agent/sandbox.ts" : undefined,
  );
}
{
  const walk = (dir: string, out: string[] = []): string[] => {
    for (const f of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, f.name);
      if (f.isDirectory()) {
        if (f.name === "node_modules" || f.name === ".next") continue;
        walk(p, out);
      } else if (p.endsWith(".ts") || p.endsWith(".tsx")) out.push(p);
    }
    return out;
  };
  const banned = ['from "openai"', "from '@anthropic-ai", 'from "@anthropic-ai'];
  const hits: string[] = [];
  for (const d of ["lib", "agents"]) {
    const dir = join(ROOT, d);
    if (!existsSync(dir)) continue;
    for (const f of walk(dir)) {
      const src = readFileSync(f, "utf8");
      if (banned.some((b) => src.includes(b))) hits.push(f.replace(ROOT + "/", ""));
    }
  }
  check(
    "gateway-only",
    "no direct provider SDK imports (rent models, own runtime)",
    hits.length === 0,
    hits.length ? hits.slice(0, 5).join(", ") : undefined,
  );
}

// -- 5. one structure (static) ------------------------------------------------
{
  const agentsDir = join(ROOT, "agents");
  const slugs = readdirSync(agentsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .filter((n) => existsSync(join(agentsDir, n, "manifest.json")));
  let problems = 0;
  for (const s of slugs) {
    const base = join(agentsDir, s);
    if (!existsSync(join(base, "instructions.md"))) {
      console.log(`   ✗ agents/${s}: missing instructions.md`);
      problems++;
    }
    if (!existsSync(join(base, "skills"))) {
      console.log(`   ✗ agents/${s}: missing skills/`);
      problems++;
    }
  }
  check(
    "agent-shape",
    `every Rostr v2 agent folder follows the one structure (${slugs.length} agents)`,
    problems === 0 && slugs.length > 0,
  );
}

console.log(`\n${pass} passed, ${fail} failed\n`);
process.exit(fail > 0 ? 1 : 0);
