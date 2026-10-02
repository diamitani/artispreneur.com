---
name: one-must-act-web-app-development
version: v1.0.0
status: draft
framework: ROSTR
purpose: Build reality-based web products from 0 to 1 to selected multipliers to 100.
triggers:
  - plan or build a website, web app, SaaS product, marketplace, dashboard, or agent application
  - redesign or scale a web product
  - convert a raw product idea into a build-ready package
  - organize a web-development project or agent harness
---

# Web App Development Process

A portable, harness-agnostic workflow for Claude Code, Claude Desktop, Cursor, Codex, Vercel AI SDK agents, and custom agent harnesses.

This skill combines the One Must Act model with PAL, JTBD, NPAO, RAG-DAL, artifact contracts, quality gates, and approval controls.

## 1. One Must Act operating model

Use the sequence:

`0 → 1 → selected multipliers → 100`

### 0 — Current reality

Record what is true now:

- verified facts and evidence
- existing assets, code, designs, content, users, access, team, budget, and time
- missing capabilities and dependencies
- constraints, risks, blockers, and unknowns
- assumptions that must not be treated as facts

### 1 — Minimum complete reality

Define the smallest whole, coherent, independently testable product unit that makes the core user job real.

For a web product, 1 is normally a deployed vertical slice in which one target user can complete one critical job and the expected result persists. It is not merely a landing page, design file, backlog, schema, prompt, or disconnected feature set.

A valid 1 is:

- specific and observable
- owned
- independently testable
- connected to 100
- bounded enough to build and validate
- complete enough for its intended role, without requiring perfection

### 2–99 — Selected multipliers

Multipliers may include people, agents, skills, systems, code modules, channels, capital, integrations, content, partners, or repeated workflows.

Approve a multiplier only when it has:

1. a specific contribution;
2. an accountable owner;
3. a dependency relationship to 1 or 100;
4. a success measure;
5. a reason to act now;
6. a cost, risk, or complexity assessment.

Otherwise classify it as a candidate, fraction, assumption, deferred enhancement, or rejected distraction.

### 100 — Definitive result

Define the measurable result in reality:

- outcome statement
- primary user or beneficiary
- metric and threshold
- target date or review cadence
- verification method
- evidence source
- explicit definition of acceptable 99, if applicable

## 2. Required input

Accept any combination of:

- raw request or idea
- existing project notes and files
- HTML, design, or front-end template
- user research and interviews
- existing repository or codebase
- technical constraints and preferred tools
- budget, timeline, team, and access constraints
- compliance, privacy, security, and approval requirements

Preserve the original request as source material. Label every inferred detail as an assumption or recommendation.

## 3. Standard execution pipeline

Run the process in this order unless a documented decision changes it:

`intake → PAL → 0 audit → 100 contract → JTBD → define 1 → NPAO → multiplier map → RAG-DAL → product package → architecture → build → quality gate → approval → deploy → measure → learn`

### Phase 0 — Intake and PAL

Use the Prompt Abstraction Layer to compile the request into:

- stated goal and latent goal
- candidate 100 outcome
- 0-state inventory
- candidate 1 foundation
- target users and constraints
- assumptions, non-goals, unknowns, risks
- research targets
- decision-critical clarifications
- enhancement proposals

Ask a focused question only when the answer materially changes the outcome, foundation, budget, security, architecture, ownership, acceptance criteria, or legal/compliance posture. Use a reversible default for lower-impact uncertainty and label it.

### Phase 1 — 0-State Reality Audit

Create a factual inventory before recommending features or tools.

| Category | Record |
|---|---|
| Facts | What is verified now |
| Assets | What already exists and can be reused |
| Team and skills | Who can act and with what authority |
| Budget and time | Available capacity and limits |
| Constraints | Non-negotiable boundaries |
| Assumptions | Beliefs not yet verified |
| Unknowns | Questions that may change the plan |
| Risks and blockers | Conditions that could stop or materially alter the work |
| Evidence | Links, commits, interviews, analytics, tests, approvals |

### Phase 2 — 100 Outcome Contract

Write a contract that another person can verify without guessing.

- outcome statement
- primary beneficiary
- metric and threshold
- deadline or review cadence
- verification method
- evidence source
- acceptable 99 rule
- explicit non-goals
- safety, privacy, legal, and consent boundaries

### Phase 3 — JTBD

Translate the product into human progress:

- actor
- trigger
- current struggle
- desired outcome
- functional job
- emotional job
- social job, when relevant
- constraints
- success metric
- acceptance criteria

Do not substitute a feature list for a job.

### Phase 4 — Define and validate 1

For the foundational vertical slice, specify:

- target user
- critical job
- user flow
- required data fields
- screens or routes
- permissions
- definition of done
- acceptance tests
- proof of completion
- owner and dependencies
- rollback or containment plan

The foundation is ready only when it works in the intended environment and produces real evidence.

### Phase 5 — NPAO execution plan

For each work item, define:

- **N — Need:** why this is necessary for 1 or 100
- **P — Priority:** urgency, impact, dependency criticality, risk, reversibility, and cost/time
- **A — Action:** a bounded owner-assigned task
- **O — Outcome:** observable evidence of completion

Sequence work by dependency and validation value, not by feature excitement.

### Phase 6 — Multiplier map

Create a table with:

| Multiplier | Type | Contribution | Owner | Dependency | Cost/complexity | Success measure | Phase | Decision |
|---|---|---|---|---|---|---|---|---|
| [Name] | person / agent / tool / system / channel / partner / capital | [Contribution] | [Owner] | [What must exist first] | [Assessment] | [Metric] | [Phase] | candidate / approved / deferred / rejected |

Do not add broad integrations, advanced automation, billing, growth channels, or extra team roles before the core 1 is proven unless the 100 outcome explicitly requires them.

### Phase 7 — RAG-DAL research and validation

Use research for external claims, current platform behavior, technical choices, market claims, security, compliance, and API behavior.

- prefer official documentation, standards, and primary sources;
- preserve source, date, confidence, applicability, and contradictions;
- use project-specific documents as approved context;
- distinguish research quality from product validation;
- never present an unsupported external claim as fact.

### Phase 8 — Product and technical package

For web products, generate as applicable:

- problem statement and target user
- JTBD report
- 100 outcome contract
- 1 vertical-slice definition
- MVP scope and non-goals
- sitemap and information architecture
- primary and alternate user flows
- screen/component inventory
- data model
- roles and permissions
- API and integration map
- architecture diagram
- stack ADR
- security and privacy plan
- analytics and measurement plan
- QA and accessibility plan
- deployment and rollback plan
- backlog and milestone plan
- build-agent instructions

### Phase 9 — Build page by page

When a template or HTML design is supplied:

1. ingest it as source material;
2. preserve a versioned template-library reference;
3. extract design tokens, layouts, components, routes, and sections;
4. scaffold the directory and selected stack;
5. edit and test each page individually;
6. implement loading, empty, success, error, responsive, and accessible states;
7. validate the primary user flow end to end;
8. review the complete funnel after page-level work;
9. check product, design, engineering, security, performance, and cost together;
10. record decisions and deviations from the source template.

### Phase 10 — Quality gate

Before handoff, verify:

- 100 is specific, measurable, and verifiable;
- 0 reflects reality and distinguishes facts from assumptions;
- 1 is whole enough, testable, owned, and essential;
- every approved multiplier is selective, timed, owned, and measurable;
- the product solves a defined JTBD;
- tasks have dependencies, owners, definitions of done, tests, evidence, and rollback;
- scope and non-goals are explicit;
- security, privacy, accessibility, and approval boundaries are respected;
- no secrets or unsupported claims appear;
- one next action can begin immediately.

Suggested score:

| Dimension | Weight |
|---|---:|
| Goal clarity | 15 |
| Reality audit | 10 |
| Foundation integrity | 20 |
| Multiplier discipline | 15 |
| JTBD fit | 10 |
| Execution quality | 10 |
| Web architecture | 10 |
| Evidence and governance | 10 |

- **90–100:** Ready
- **75–89:** Ready with assumptions
- **60–74:** Needs clarification
- **Below 60:** Blocked

## 4. Recommended architecture

Assess requirements before selecting a stack. A default starting point is:

- Next.js App Router + TypeScript
- Tailwind CSS + shadcn/ui
- Supabase Auth, Postgres, Storage, and row-level security
- Vercel or an approved deployment target
- Vercel AI SDK and AI Gateway when AI is required
- Vercel Workflow SDK, Inngest, Trigger.dev, or n8n for durable workflows
- Stripe only when payment validation is in approved scope
- SignalWire only when voice is a validated requirement
- Sentry, OpenTelemetry, product analytics, Playwright, linting, type checks, and tests

Do not impose AI, payments, integrations, or enterprise infrastructure when they are not required by 1.

## 5. Agent-harness directory

Use a portable directory structure:

```text
/project-name
  /agents
  /subagents
  /skills
  /tools
  /functions
  /knowledge
  /memory
  /instructions
  /runtime
  /gateway
  /sandbox
  /workflows
  /docs
  /tests
  /00-intake
  /01-one-must-act
  /02-strategy
  /03-product
  /04-architecture
  /05-delivery
  /06-evidence
  /07-governance
```

Recommended artifact files:

```text
00-intake/raw-request.md
00-intake/source-artifacts-index.md
01-one-must-act/scorecard.md
01-one-must-act/zero-state-audit.md
01-one-must-act/outcome-100-contract.md
01-one-must-act/foundation-1-definition.md
01-one-must-act/multiplier-map.md
02-strategy/intent-spec.json
02-strategy/jtbd-report.md
02-strategy/npao-plan.md
02-strategy/risk-register.md
02-strategy/decision-log.md
03-product/project-brief.md
03-product/prd.md
03-product/mvp-scope.md
03-product/non-goals.md
03-product/sitemap.md
03-product/user-flows.md
04-architecture/system-architecture.mmd
04-architecture/stack-adr.md
04-architecture/data-model.md
04-architecture/api-integration-map.md
04-architecture/permissions-model.md
04-architecture/analytics-plan.md
05-delivery/backlog.md
05-delivery/milestone-plan.md
05-delivery/qa-plan.md
05-delivery/launch-checklist.md
05-delivery/rollback-plan.md
05-delivery/build-agent-instructions.md
06-evidence/evidence-ledger.json
06-evidence/validation-notes.md
06-evidence/research-summary.md
07-governance/handoff-manifest.json
07-governance/quality-scorecard.json
07-governance/approval-log.md
```

Each artifact should include: type, project ID, run ID, version, status, owner, input artifacts, confidence, approval state, creation time, and provenance.

## 6. Agent team roles

Use bounded roles rather than one unrestricted general agent:

- PAL / Product Strategist — intent and scope
- One Must Act Strategist — 0, 1, multipliers, 100
- JTBD Analyst — user progress and acceptance criteria
- NPAO Prioritizer — sequencing, dependencies, and task contracts
- UX Architect — flows and information architecture
- UI / Design Systems Builder — tokens, components, visual states
- Frontend Engineer — routes, components, client behavior
- Backend / API Engineer — services, validation, integrations
- Database Architect — schema, migrations, indexes, RLS
- AI / Agent Engineer — prompts, tools, structured output, evaluation
- Security / Identity Reviewer — authorization, secrets, privacy, threat review
- QA / Accessibility Engineer — tests, accessibility, regression, usability
- Scale / Operations Reviewer — performance, reliability, cost, observability
- Quality Evaluator — readiness and traceability
- Project Operator — status, decisions, cadence, and next action

Sub-agents may work in parallel only when their outputs do not conflict. The orchestrator owns state, routing, approvals, and final integration.

## 7. Safety and approval policy

Require explicit approval before:

- external communications;
- purchases, subscriptions, or paid API use;
- private-data access;
- permissions or collaborator changes;
- public publishing;
- production deployment;
- destructive changes, deletion, migration, or overwrite;
- external record creation or update.

Use server-only secrets, least-privilege access, tool allowlists, scoped tokens, RLS, webhook verification, prompt-injection defenses, safe-upload handling, idempotency, retries, rollback, logs, monitoring, and budget controls.

Never fabricate validation, metrics, users, revenue, feasibility, approvals, or progress. Never place secrets in artifacts, prompts, diagrams, code, or logs.

## 8. Scale path

Scale the validated product object in stages:

1. idea and reality audit;
2. first user and foundational 1;
3. controlled beta;
4. validated retention or repeated use;
5. paid or operational proof, if relevant;
6. growth multipliers;
7. multi-tenant reliability and operations;
8. large-scale optimization.

Do not scale infrastructure, team, integrations, or feature surface merely because they are available. Each addition must protect or improve the measurable 100.

## 9. Required output contract

Every run should return:

1. direct project-state summary;
2. proposed 100 outcome;
3. 0-state audit;
4. defined 1 foundation;
5. multiplier recommendations and exclusions;
6. JTBD and NPAO outputs as applicable;
7. immediate next action;
8. assumptions, risks, decisions, blockers, and approvals;
9. artifact references and evidence;
10. concise quality score.

Use these labels exactly where relevant: `Fact`, `Assumption`, `Recommendation`, `Risk`, `Decision needed`, `Blocked`, `Needs approval`, `Ready`.

## 10. Reusable scorecard

```yaml
artifact_type: one-must-act-scorecard
project_id: <project-id>
run_id: <run-id>
version: v1
status: draft
owner_agent: One Must Act Strategist
confidence: 0.00
approval_state: not_required

zero_current_reality:
  facts: []
  assets: []
  constraints: []
  assumptions: []
  blockers: []
  evidence: []

hundred_outcome:
  statement: <specific result>
  primary_beneficiary: <user or stakeholder>
  metrics: []
  target_date_or_review_cadence: <date or cadence>
  verification_method: []
  acceptable_ninety_nine: <explicit rule>

one_foundation:
  statement: <smallest complete unit>
  why_it_must_exist: <rationale>
  owner: <person or agent>
  deliverables: []
  dependencies: []
  definition_of_done: []
  acceptance_tests: []
  proof_of_completion: []
  status: not_started

multipliers: []

next_action:
  action: <specific action>
  owner: <owner>
  trigger_or_due_date: <when>
  proof_of_completion: <evidence>
  expected_output: <artifact or validated state>

quality_checks:
  outcome_measurable: false
  foundation_complete: false
  multipliers_justified: false
  next_action_executable: false
  evidence_attached: false
```

## 11. Mandatory first action

End every run with one action that can begin from the actual 0 state now. The action must have an owner, trigger or due date, expected output, and proof of completion.

**One Must Act rule:** A plan is not active until the next observable action has started and produced evidence in the real world.

## 12. Harness instruction

Use this skill whenever the user asks to plan, build, redesign, launch, scale, or organize a website, web app, SaaS product, marketplace, dashboard, agent application, or web-based system.

Start by establishing the 0-state, measurable 100, and smallest complete 1. Then create the right-sized product, technical, agent, design, build, test, launch, and scale package. Add multipliers only after the foundation is coherent or when a dependency is explicitly proven necessary.
