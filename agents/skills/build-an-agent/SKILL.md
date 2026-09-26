---
name: build-an-agent
title: "Build an Agent"
owner_agent: artist-success-orchestrator
desk: main
category: "Meta"
price: "$29"
minutes: 10
version: "1.0.0"
output_schema: schemas/project.schema.json
tools:
  - create_sub_agent
  - create_document
gateway_model: openai/gpt-4o-mini
jev_evaluation:
  department: general_inquiry
  intent_confidence_threshold: 0.80
  needs_sandbox: false
  has_unverified_claims: false
  requires_pro: false
  system_one_prompt: "Does the user prompt intend to execute build an agent (build-an-agent)?"
---

# Build an Agent — Artispreneur Skill Package

> **Tagline:** Spin up your own sub-agent for a project — with its own skills and memory.  
> **Desk:** `main` · **Specialist Agent:** `artist-success-orchestrator` · **Estimated Time:** 10 min · **Pricing:** $29

---

## 1. Executive Summary & Purpose

Build your own AI agent on the platform.

As an independent artist, executing business workflows properly is what transforms creative talent into sustainable, equity-building enterprise value. The **Build an Agent** skill gives you step-by-step specialist execution without expensive retainer lawyers, agency middlemen, or hours lost to administrative confusion.

---

## 2. When to Use & Intent Triggers

Use this skill when:
- An artist asks: *"Build me a sub-agent for a specific project. Ask me what the project is and what success looks like first."*
- An artist needs to complete or update their **build an agent** deliverables.
- The master orchestrator or desk agent identifies a missing prerequisite in the artist's library or roadmap.

**Key Intent Keywords:** `build an agent`, `build an agent`, `meta`.

---

## 3. TypeSafe AI (Jev System One) & Vercel AI Gateway Execution Blueprint

This skill is powered by Artispreneur's dual-engine AI architecture:

### A. Sub-50ms TypeSafe AI (Jev System One) Evaluation
Before generating heavy content or calling tools, TypeSafe's Jev model evaluates artist readiness and regulatory risk:
- **Department Routing:** Classified as `general_inquiry`.
- **Claim Verification:** `Bypassed` — detects numeric streaming statistics, chart awards, or press quotes requiring factual sourcing.
- **Compute Sandbox:** `Not required`.
- **Pro Entitlement:** `Standard one-time or subscription access`.

### B. Vercel AI Gateway Streaming Model Execution
Once validated, execution routes through the Vercel AI Gateway (`AI_GATEWAY_API_KEY`):
- **Model:** `openai/gpt-4o-mini` (or configured `AI_MODEL`).
- **Streaming & Tools:** Dispatches tool calls (`create_sub_agent, create_document`) to generate structured deliverables directly into the artist's Library.
- **Fail-Safe Contract:** If the AI Gateway is temporarily unreachable, execution degrades gracefully to deterministic heuristic playbooks.

---

## 4. Required Artist Inputs

Before drafting or finalizing, interview the artist for the following details:
- **The project (tour, album, brand deal, label)**
- **What success looks like**
- **Which skills it should lean on**

---

## 5. Step-by-Step Playbook

Follow these chronological steps with the artist:
1. **Define the mission**
2. **Choose its skill set**
3. **Create the desk**
4. **Hand off starter prompts**

### Agent Internal Execution Instructions
```text
Goal: a working project sub-agent (desk).
1. Ask the project, deadline, success criteria, and which areas it covers.
2. Pick the base desk style that fits (main, business, press, release, booking, content) and the skills it should use.
3. Write a 1–2 sentence mission (it becomes the desk tagline and guides the agent).
4. Call create_sub_agent with name, mission, base_kind.
5. Give 3 starter prompts for the new desk. Optionally create_document with the agent spec (type "plan").
```

---

## 6. Deliverables & Output Artifacts

Upon completion, this skill compiles and saves the following items into the user's Library:
- Agent spec: mission, skills, guardrails
- A new desk (sub-agent) in your workspace
- Starter prompts for the new agent

Deliverables are persisted via `create_document` or corresponding tool APIs, and can be exported as PDF, Markdown, or pushed to external partners.

---

## 7. Guardrails & Compliance Guidelines

- Sub-agents only use skills your account has unlocked
- **Anti-Hallucination:** Never fabricate metrics, streams, placements, awards, or collaborators. If the artist has not provided an answer, ask directly or mark as pending.
- **Data Privacy & Security:** Never solicit, repeat, or store Social Security Numbers (SSNs), bank login credentials, or secret API keys.
- **Legal/Tax Boundary:** Educational and preparation walkthrough only. All formal binding agreements or tax filings should be reviewed with certified legal or accounting counsel.

---

## 8. Example End-to-End Walkthrough

### Initial Artist Prompt
> "Build me a sub-agent for a specific project. Ask me what the project is and what success looks like first."

### Step 1: Jev System One Evaluation (<50ms)
```json
{
  "department": "general_inquiry",
  "departmentConfidence": 0.96,
  "hasUnverifiedClaims": false,
  "needsSandbox": false,
  "requiresPro": false
}
```

### Step 2: Agent Response (via Vercel AI Gateway)
The agent opens with an encouraging, professional tone, asks the necessary clarifying questions from **Section 4**, verifies prerequisites, and guides the artist through the structured steps.

### Step 3: Tool Invocation & Delivery
The agent executes the required tool call (e.g. `create_document`), linking the finished deliverable to the artist's workspace Library.

---
*Artispreneur Skill Specification · Version 1.0.0 · Art Means Business.*
