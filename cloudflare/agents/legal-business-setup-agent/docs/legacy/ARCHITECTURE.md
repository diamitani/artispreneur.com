> **Legacy document (pre-Cloudflare).** Describes the old Fastify/Vercel runtime. Kept for history. Where it conflicts with `../../covenant.md` or `cloudflare/README.md`, those win.

# Architecture — Legal & Entity Setup Agent

```mermaid
flowchart TD
    Artist[("👤 Artist / Platform Desk")] --> Intake["📥 Legal & Entity Setup Agent Intake API"]
    Intake --> Orchestrator["⚙️ Orchestrator (legal-business-setup-agent)"]
    Orchestrator --> SafetyGate["🛡️ Scope & Safety Gate"]

    subgraph Specialists["Specialist Sub-Agents"]
        Sub0["Entity Formation Navigator"]
        Sub1["IRS EIN Guidance Specialist"]
        Sub2["PRO Affiliation Counselor"]
        Sub3["Royalty Registration Safeguard"]
        Sub4["Business Banking Advisor"]
    end

    SafetyGate --> Specialists
    Specialists --> Synthesizer["📊 Output Synthesizer"]
    Synthesizer --> Review["🔍 Quality Review Gate"]
    Review --> Deliverables[("📁 Verified Deliverables")]
    Deliverables --> NextWin["🎯 Single Next Win"]
```

## Bounded Execution Workflow
1. **Intake Validation:** Request is authenticated and validated against `schemas/legal-business-setup-agent-intake.schema.json`.
2. **Safety & Permission Check:** Scopes confirmed; no unvetted external mutations or secret exposure allowed.
3. **Subagent Delegation:** Parallel specialist subagents execute isolated tasks.
4. **Deliverable Assembly:** Specialists write versioned markdown and structured JSON outputs with checksums.
5. **Quality Gate:** Verifies zero hallucinations, completeness against checklist, and legal disclaimers.
6. **Single Next Win:** Computes exactly one priority next action with deadline.
