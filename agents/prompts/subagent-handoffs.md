# Prompt Template — Sub-Agent Handoff Contract

> Use this structure whenever the orchestrator delegates to a sub-agent.
>
> **Handoff message to sub-agent:**
> - `artist_id`: (from ArtistContext)
> - `relevant_context`: only the fields the sub-agent's Skill needs (see
>   each Skill's Inputs section) — do not forward the entire ArtistContext
>   or full directory data.
> - `requested_skill`: exact skill_id from `manifests/skill-registry.yaml`
> - `goal_of_this_call`: one sentence
>
> **Expected return from sub-agent:**
> - An `AgentOutput` object (schemas/agent-output.schema.json) with
>   `summary` and `next_action` populated.
>
> **Orchestrator responsibility after return:**
> - Merge `next_action` into the session's single recommended action.
> - Persist any structured_result into the relevant Project/Campaign table.
> - Never surface raw sub-agent internals to the artist — translate into
>   plain language.
