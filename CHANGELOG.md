# Changelog

Daily product improvements. Each entry: what changed, why, and the PR.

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
