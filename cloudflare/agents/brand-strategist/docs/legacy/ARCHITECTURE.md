> **Legacy document (pre-Cloudflare).** Describes the old Fastify/Vercel runtime. Kept for history. Where it conflicts with `../../covenant.md` or `cloudflare/README.md`, those win.

# Architecture — Brand Strategist

```mermaid
flowchart TD
    Artist[("👤 Artist / Platform Desk")] --> Intake["📥 Brand Strategist Intake API"]
    Intake --> Orchestrator["⚙️ Orchestrator (brand-strategist)"]
    Orchestrator --> SafetyGate["🛡️ Scope & Safety Gate"]

    subgraph Specialists["Specialist Sub-Agents"]
        Sub0["Brand Positioning Architect"]
        Sub1["Narrative & Story Arc Director"]
        Sub2["Visual Identity & Palette Director"]
        Sub3["Merchandise & Apparel Strategist"]
        Sub4["Anti-Slop Design Auditor"]
    end

    SafetyGate --> Specialists
    Specialists --> Synthesizer["📊 Output Synthesizer"]
    Synthesizer --> Review["🔍 Quality Review Gate"]
    Review --> Deliverables[("📁 Verified Deliverables")]
    Deliverables --> NextWin["🎯 Single Next Win"]
```

## Bounded Execution Workflow
1. **Intake Validation:** Request is authenticated and validated against `schemas/brand-strategist-intake.schema.json`.
2. **Safety & Permission Check:** Scopes confirmed; no unvetted external mutations or secret exposure allowed.
3. **Subagent Delegation:** Parallel specialist subagents execute isolated tasks.
4. **Deliverable Assembly:** Specialists write versioned markdown and structured JSON outputs with checksums.
5. **Quality Gate:** Verifies zero hallucinations, completeness against checklist, and legal disclaimers.
6. **Single Next Win:** Computes exactly one priority next action with deadline.
