import test from "node:test";
import assert from "node:assert/strict";
import { createArtieDeepAgent, ARTIE_DEEP_AGENT } from "../agents/langchain/deepagents";
import { SUB_AGENTS, type SubAgentDefinition } from "../agents/langchain/subagents";
import { routeIntentToSubAgent } from "../agents/langchain/orchestrator";
import { routeDeterministic } from "../lib/rostr/jev";
import { wholeness, outcome, stage } from "../lib/one-must-act";

test("Jev & Orchestrator accurately route artist intents to the correct subagents", () => {
  const cases: Array<{ prompt: string; expectedId: string; department: string }> = [
    { prompt: "I need an electronic press kit and one sheet for my upcoming tour", expectedId: "epk-builder", department: "Press & Media" },
    { prompt: "Pitch my new song to music blogs and press outlets", expectedId: "pr-manager", department: "Promotion & PR" },
    { prompt: "Find real venues and book a live show in Chicago", expectedId: "booking-manager", department: "Booking & Touring" },
    { prompt: "Help me distribute my single to Spotify and Apple Music with correct ISRC", expectedId: "distribution-manager", department: "Release & Distribution" },
    { prompt: "We need a collaboration split sheet agreement for our producers", expectedId: "contracts-agent", department: "Business & Legal" },
    { prompt: "How do I register an LLC and get a $0 EIN for my music business?", expectedId: "legal-business-setup-agent", department: "Business & Legal" },
    { prompt: "Help me model my streaming royalties and album release budget", expectedId: "finance-manager", department: "Finance & Accounting" },
    { prompt: "Help me craft my artist visual identity and brand story pillars", expectedId: "brand-strategist", department: "Brand & Creative" },
  ];

  for (const c of cases) {
    const specialist = routeIntentToSubAgent(c.prompt);
    assert.equal(specialist.id, c.expectedId, `Intent '${c.prompt}' should route to ${c.expectedId}`);
    assert.equal(specialist.department, c.department);
    assert.ok(specialist.systemPrompt.length > 20);
    assert.ok(specialist.mission.length > 10);
  }
});

test("Deep Agent enforces 'One Must Act' governance (W=1.0, definite next win, desk, deadline)", async () => {
  const agent = await createArtieDeepAgent();
  const res = await agent.invoke({
    messages: [{ role: "user", content: "Build an EPK bio and focus track summary for my single" }],
    artistContext: {
      stageName: "Patrick Diamitani",
      genre: "Afro-Fusion / Pop",
      careerStage: "emerging",
    },
  });

  // Verify response envelope
  assert.ok(res.messages.length >= 2);
  const assistantMsg = res.messages[res.messages.length - 1];
  assert.equal(assistantMsg.role, "assistant");
  assert.ok(assistantMsg.content.length > 10);

  // Verify One Must Act contract
  assert.ok(res.oneMustAct, "oneMustAct structure must be present");
  assert.equal(res.oneMustAct.wholeness, 1.0, "Wholeness W must equal 1.0 when foundation is complete");
  assert.ok(res.oneMustAct.outcome > 0, "Outcome O must be > 0");
  assert.ok(["1", "2-99", "100"].includes(res.oneMustAct.stage), "Stage must be valid once whole");

  // Verify Definite Next Action ("One next win, always")
  const nextAction = res.oneMustAct.nextAction;
  assert.ok(nextAction.action.length > 5, "Next action must be explicit");
  assert.ok(nextAction.desk.length > 0, "Next action must have an assigned desk");
  assert.ok(typeof nextAction.deadlineDays === "number" && nextAction.deadlineDays > 0, "Next action must have a positive deadline in days");
});

test("All subagents are fully registered and conform to the durable harness protocol", () => {
  const registeredIds = Object.keys(SUB_AGENTS);
  assert.ok(registeredIds.length >= 11, "Must have at least 11 registered specialist subagents");

  for (const id of registeredIds) {
    const sub = SUB_AGENTS[id];
    assert.ok(sub, `Subagent ${id} must exist in SUB_AGENTS registry`);
    assert.ok(sub.id === id);
    assert.ok(sub.name.length > 0);
    assert.ok(sub.department.length > 0);
    assert.ok(Array.isArray(sub.inScope) && sub.inScope.length > 0);
    assert.ok(Array.isArray(sub.outOfScope) && sub.outOfScope.length > 0);
    assert.ok(sub.systemPrompt.includes("You are"));
  }
});
