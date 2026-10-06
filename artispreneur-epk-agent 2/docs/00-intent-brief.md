![Artispreneur](../assets/brand/artispreneur_logo_96.png)

# Intent Brief · Artispreneur EPK Agent
**Art Means Business.** · POP artifact A · v1.0 · Oct 2, 2026 · Owner: Patrick Diamitani

## What was asked
Build the **official Artispreneur backend agent** for electronic press kits. It is one downloadable,
LLM-agnostic skill that merges EPK Agent, EPK Generator, PressKitPro, EPK Builder v3 and the n8n EPK
automation. It runs on One Must Act (plan before every build) and Jev QA (judge every build), follows the
*Section Build Spec v1.0* exactly, and ships with full POP documentation in Artispreneur branding.

## PAL reading

| | |
|---|---|
| Primary intent | One deterministic engine that turns an artist intake + platform snapshot into a branded, four-view press kit |
| Latent goal | Make artistepks.com and the Booking/Brand Managers sellable: a kit a booker trusts in 60 seconds, produced the same way every time, at near-zero marginal cost |
| Domain | Music industry · GTM · AI agent systems |
| Constraints | LLM-agnostic; deterministic (same input → same files); the model only writes words in slots; Artispreneur brand; fees private by default; approval before publishing |
| Desired output | Skill package (agent + references + scripts + config + themes + examples + automation) + POP docs + diagrams + ELT deck |
| Non-goals (v1) | Building the Next.js app itself (it's planned in the Build Guide), payments, non-USD fees, auto-publishing |

## Answers to the five envisioning questions (from the conversation and files)

1. **Outcome.** Any caller (artistepks.com form, Booking Manager, Brand Manager, n8n webhook, a chat) gets the same complete, true kit, or a precise list of what's missing.
2. **Working model.** Intake form → n8n extractor snapshot (Apple, Spotify, YouTube, previews) → service `POST /v1/build` → flow + gates → Writer → render 4 views + PDFs → Jev QA → Supabase → callback.
3. **Tools.** Any LLM (the Writer), Python engine, Playwright/Chromium (PDF), librosa (audio), n8n, Supabase, Vercel, Next.js 15 (web app).
4. **What exists.** Four EPK skills, the v2 template, the Pat Dia test run (brief, QA audit, PDFs), the n8n bundle (30 service tests, 29 Code-node tests), One Must Act, Jev Backend QA, POP, the brand guide, the Section Build Spec.
5. **Gaps.** Live import of the n8n workflows, a live Supabase project, a confirmed engagement config (spec sign-off questions), the Sound Summary™ trademark check, and real Pat Dia inputs (statement, facts, confirmed email).

## Result in one line
Delivered: the engine passes 14/14 self-tests and reproduces the spec's Pat Dia Sound Summary™
exactly. The fictional fixture reaches **ready / PASS** on all 7 gates. The Pat Dia case stops honestly
at G1 + G6 and renders as a preview.
