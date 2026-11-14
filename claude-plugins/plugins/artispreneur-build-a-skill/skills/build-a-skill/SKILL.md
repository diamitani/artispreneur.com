---
name: build-a-skill
description: "Build a Skill for independent musicians and artist managers. Turn your workflow into a tool you can reuse, share, or sell. Use when an artist asks for help with Build a Skill (Meta). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Build a Skill

Turn your workflow into a tool you can reuse, share, or sell.

Artispreneur skill `build-a-skill` · Meta · Home Base · about 20 minutes with the artist.

## What the artist gets

- A complete SKILL.md (name, description, playbook)
- Inputs, steps, and guardrails
- Packaging notes for Claude and other AI harnesses

## Ask first

- The workflow you repeat (step by step)
- What a great result looks like
- Mistakes to avoid

## Steps

1. Interview you on the workflow
2. Structure it into a playbook
3. Add guardrails
4. Deliver a SKILL.md

## Guardrails

- Keeps your private data out of the published tool

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: a portable SKILL.md.
1. Ask the workflow step by step, inputs, output, quality bar, and failure modes.
2. Write a SKILL.md: YAML frontmatter (name: lowercase-hyphenated, description: when to use it in one sentence), then Goal, Ask first, Steps, Deliverable, Never.
3. Strip personal data/secrets.
4. Explain packaging: a folder with SKILL.md works in Claude Code (skills/<name>/SKILL.md) and similar harnesses.
5. Call create_document with the SKILL.md (type "doc").

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> Help me turn one of my workflows into a reusable AI tool. Ask me what the workflow is and what a great result looks like first.
