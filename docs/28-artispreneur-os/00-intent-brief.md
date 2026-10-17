# A · Intent Brief

## PAL readout

| Field | Value |
| --- | --- |
| **Primary intent** | Turn Artispreneur from "an app with AI features" into a **platform**: provisioned workspaces, registered agents, IP skills, and an auditable workflow trail. Then sell it through every channel (B2C, B2B, developers) and position it for an OpenAI acquisition within 3 years. |
| **Domain** | Music business software / vertical agent platform |
| **Subject** | Workspace provisioning, agent and skill registry, workflow ledger, multi-surface distribution (web, API, MCP, ChatGPT App, Agents SDK) |
| **Constraints** | Founder is a self-taught builder working through AI agents. The game plan's rule still holds: don't multiply a fraction, so the core loop must be whole first. Never ship invented claims (ART-27). Keep the stack (Next.js 14, Supabase, Vercel AI Gateway, Stripe). Stay model-agnostic, since Grok won the event and OpenAI is the target buyer. |
| **Desired output** | A complete plan an agent or engineer can execute without asking questions, plus a credible acquisition thesis. |

## In three sentences

The Grok bot competition proved the EPK agent works and that people want to build on it: an OpenAI office lead, a NielsenIQ data scientist, an investor, and two organic Bing sign-ups. The gap isn't more features; it's that the platform has no single, clean structure. Agents are declared in five places that disagree, skills are mostly prompt text, and there's no per-workspace record of what ran. Artispreneur OS fixes that with four building blocks and ships the same skills to five surfaces, so any customer type (artist, label, agency, developer, ChatGPT user) gets a correctly provisioned workspace with a clear document trail.

## The 5 envisioning questions (POP answered them from context; persona `patrick` skips what PAL can infer)

> ⚠️ **Confirm or correct these.** POP inferred them from your message, the repo, and the game plan. Anything marked **(assumed)** is a guess you should check.

1. **Outcome: what's true when this is done that isn't true today?**
   - A new customer picks a type (Artist, Label, Agency, Developer) and gets a working workspace in under 60 seconds: right agents seated, right skills installed, a starter workflow queued, and a provisioning receipt in the ledger.
   - Every skill is an **IP function**: typed inputs and outputs, a deterministic core, tests, a price, and a version. Reviewers can see what it does without reading a prompt.
   - Every run leaves a trail: who asked, which agent and skill version, what was produced, what was verified, what it cost. The trail is exportable per workspace.
   - The same skill runs identically on the web, the API, MCP, a ChatGPT App, and the OpenAI Agents SDK.
   - **(assumed)** OpenAI-side people know the product by name by mid-2027.

2. **Working model: walk it through, start to finish.**
   A label manager signs up and picks **Label**. Provisioning seats Artie (orchestrator) plus five label roles from the existing roster (Label Head, A&R & Artist Development, Release Campaign Manager, Business Affairs & Contracts, Royalty & Finance), and installs the label skill pack. It invites 3 seats and queues "Roster import". They paste 5 artist links. The Roster Import workflow runs `catalog-import → distribution-readiness → epk-build (per artist) → weekly-win-plan`. Each step writes a ledger entry with a receipt. The manager approves the EPKs (an approval gate), exports the document trail as a PDF for the artists, and the run cost shows in the workspace usage meter. The same `epk-build` skill is also called from ChatGPT by an independent artist who never visits the site.

3. **Tools: what does this need, and what does each do?**
   | Tool | Job |
   | --- | --- |
   | Next.js 14 app (existing) | UI for workspaces, registry browser, ledger viewer |
   | Supabase (existing) | Workspaces, members, registry tables, ledger, RLS |
   | ROSTR runtime `lib/rostr` (existing) | Compiles manifests, runs workers, writes verification receipts |
   | Vercel AI Gateway (existing) + BYOK (existing) | Model routing: OpenAI, xAI Grok, Anthropic, Groq starter |
   | Public MCP server `/mcp` (existing) | Skills as MCP tools for Claude, Cursor, and any MCP client |
   | OpenAI Apps SDK | Ships Artispreneur as a ChatGPT App (the directory has accepted submissions since Dec 2025) |
   | OpenAI Agents SDK | Lets developers call our skills as function tools |
   | Stripe + Stripe Connect (existing) | Subscriptions, seats, metered skills, developer revenue share |
   | PostHog, Sentry, Langfuse (existing) | Funnel, errors, traces and evals |

4. **Current knowledge: what do we already have?**
   12 agents (`agents/agents/`), 51 skills (`lib/rostr/skill-registry.json`), the ROSTR run engine with manifests, NPAO and verification receipts (`lib/rostr/`), run and usage tables (migrations 017, 018, 023), desks and teams (009b, 022), a public MCP server (`lib/mcp/`), a ChatGPT/GPT connection (`app/api/gpt/`), the EPK engine with 148 tests (`lib/epk/`), the Grok pilot route (`app/api/agent-grok`), BYOK (025), Stripe Connect (019), and the game plan, PRD, JTBD and NPAO docs.

5. **Knowledge gaps: what don't we know yet?**
   - Which single customer type pays first at volume: artist, label, or developer? (Bet: labels, at $99/seat. The game plan says the same.)
   - Whether ChatGPT App distribution converts to paid accounts. (Test it; don't assume.)
   - What a NielsenIQ-style data buyer would pay for aggregate, opt-in artist-graph signals, and what consent model makes that clean.
   - Exactly what OpenAI corp dev looks for in a vertical tuck-in. (Researched in `08-openai-acquisition-thesis.md`; still needs a real conversation.)
   - Whether the OpenAI office contact can be an advisor at all. Employees usually can't advise a company their employer might buy. Treat them as a relationship, not a collaborator.

## Setup menu (POP golden rule 2: conditional artifacts are asked, not forced)

| Artifact | Status |
| --- | --- |
| E · PRD | Included as section 14 of the Master Doc (persona default: only on request, but the Master Doc requires it) |
| F · ELT / investor deck | **Not produced.** Say "make the deck" and it'll be built from the Master Doc and thesis |
| G · Asana export | **Not produced.** The Asana connector failed to connect this session. Say "export to Asana" for a CSV |
| H · Sub-skill | **Proposed, not built:** a `skill-contract-lint` skill that checks every new skill against the Skill Contract v1 (see Master Doc §10). Waiting for your yes |
