# Changelog

Daily product improvements. Each entry: what changed, why, and the PR.

## 2026-11-22 — Lyric Video tells the truth on the free plan, skill offers use real names

**What changed**
- Lyric Video playbook: when `create_video` is not available (free route),
  the agent saves a timed lyric-line storyboard document and says plainly
  that video rendering is not available on the free plan. It never claims a
  video was previewed, rendered or saved when it was not, and next steps
  point to the app UI, not internal tool names.
- Skill cross-offers now use display names ("the Lyric Video skill") instead
  of internal slugs ("create-lyric-video") in three playbooks.
- Regression tests: lyric-video honesty rules plus a guard that no playbook
  offers a next skill by its slug.

**Why**
A production run promised video work the free path cannot do (the free tool
set has no create_video) and pointed the artist at an internal function
instead of the app. Artists now get an honest storyboard and a real next
step.

**PR:** https://github.com/diamitani/artispreneur.com/pull/189

## 2026-11-21 — Chat runs can no longer eat a message on a timeout

**What changed**
- New 280s stream watchdog: if a run dies mid-stream or free-model retries
  stretch too long, the stream is aborted while there is still time to save
  any partial reply, or to refund the message when nothing was answered.
- EPK bios now use the right article: "an Austin singer", not "a Austin".

**Why**
Two real runs (Brand Logo, Music Licensing) hit the 300s platform hard kill
after free-model retries (3 attempts x 120s = 360s worst case): the reply was
lost and the artist's daily free message was still counted. The plan caps
functions at 300s, so the watchdog aborts at 280s, leaving time to save a
partial reply or refund the message before the kill. Artists now either keep
the reply they got or get the message back.

**PR:** https://github.com/diamitani/artispreneur.com/pull/188
