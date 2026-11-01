> **Legacy document (pre-Cloudflare).** Describes the old Fastify/Vercel runtime. Kept for history. Where it conflicts with `../../covenant.md` or `cloudflare/README.md`, those win.

# Architecture — Content Producer

```mermaid
flowchart TD
    Artist[("👤 Artist / Platform Desk")] --> Intake["📥 Content Producer Intake API"]
    Intake --> Orchestrator["⚙️ Orchestrator (content-producer)"]
    Orchestrator --> SafetyGate["🛡️ Scope & Safety Gate"]

    subgraph Specialists["Specialist Sub-Agents"]
        Sub0["Short-Form Hook Engineer"]
        Sub1["Release Content Scheduler"]
        Sub2["Video Treatment Director"]
        Sub3["Lyrics & Transcription Specialist"]
        Sub4["Social Platform Copy Optimizer"]
    end

    SafetyGate --> Specialists
    Specialists --> Synthesizer["📊 Output Synthesizer"]
    Synthesizer --> Review["🔍 Quality Review Gate"]
    Review --> Deliverables[("📁 Verified Deliverables")]
    Deliverables --> NextWin["🎯 Single Next Win"]
```

## Bounded Execution Workflow
1. **Intake Validation:** Request is authenticated and validated against `schemas/content-producer-intake.schema.json`.
2. **Safety & Permission Check:** Scopes confirmed; no unvetted external mutations or secret exposure allowed.
3. **Subagent Delegation:** Parallel specialist subagents execute isolated tasks.
4. **Deliverable Assembly:** Specialists write versioned markdown and structured JSON outputs with checksums.
5. **Quality Gate:** Verifies zero hallucinations, completeness against checklist, and legal disclaimers.
6. **Single Next Win:** Computes exactly one priority next action with deadline.
