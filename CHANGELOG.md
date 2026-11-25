# Changelog

Daily product improvements. Each entry: what changed, why, and the PR.

## 2026-11-25 — Chat can no longer show raw tool syntax instead of an answer

**What changed**
- When a model writes a tool call as plain text instead of running it
  (`<tool_call>{...}</tool_call>`, `<|python_tag|>`, `to=functions.*`, or a
  bare JSON blob with tool-call keys), that syntax is now stripped from the
  live stream and from the saved reply. The artist sees only the answer.
- A reply that was nothing but leaked syntax counts as unanswered: the
  message is refunded and the honest "stopped without a final answer"
  notice is saved instead of a garbage turn.
- Code examples and ordinary JSON in replies are untouched.

**Why**
A production EIN run (QA ledger, Nov 20) answered with raw tool-call
syntax instead of the checklist, and the broken turn was saved to the
conversation. Free-pool models do this occasionally; now the leak never
reaches the artist and a fully leaked reply is refunded.

**PR:** https://github.com/diamitani/artispreneur.com/pull/218

## 2026-11-24 — Bios no longer copy sentence-initial capitals mid-sentence

**What changed**
- Source-bound artist bios lowercase the first word of a copied release
  description when the artist's own text uses that word in lowercase
  elsewhere. "Cedar Vale's Debut single is..." now reads "Cedar Vale's
  debut single is...". Words the artist always capitalizes (proper nouns
  like "Blue Hour session") keep their capital.

**Why**
The bio builder copies the artist's exact phrases to stay factual, but a
word that was only capitalized because it started the artist's sentence
read as a typo when the bio placed it mid-sentence.

**PR:** https://github.com/diamitani/artispreneur.com/pull/203

## 2026-11-23 — Errored chats keep the partial reply too

**What changed**
- When a chat stream dies with a terminal error AFTER text already streamed
  (provider failure, not the timeout watchdog), the partial reply is now
  saved to the conversation, best effort, instead of vanishing on reload.
  The message is still refunded as before.
- New `partialText()` on the stream-budget tracker; the error path reuses
  the same guarded persist as the watchdog.

**Why**
PR 188 fixed lost replies on platform timeouts, but a mid-stream provider
error had the same symptom: the artist saw text, then an error, and the
text was gone on reload. Now any partial answer survives either failure
mode.

**PR:** https://github.com/diamitani/artispreneur.com/pull/201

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
