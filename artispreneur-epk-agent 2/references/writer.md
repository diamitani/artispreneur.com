# The Writer (Stage 2): the only step where a model writes words

Code builds the **slot plan**: storyline, beats, slots S1–S6 for each length, the fact ids allowed in each
slot, and word targets. The Writer fills the slots. The audit (G3) rejects anything that breaks the rules.
Any model can be the Writer, including the agent reading this file.

## Loop

```
python scripts/writer.py submission.json --prompt > prompt.md     # exact prompt with the facts and rules
#   → answer it (you are the Writer) or give it to any model; save the JSON reply
python scripts/writer.py submission.json --save reply.json --model <model id>
#   pass → cached as cache/writer/<plan_hash>.json   fail → cache/writer/rejected/<plan_hash>_N.json + failure list
python scripts/writer.py submission.json --prompt --failures out/<slug>_qa.json   # retry with the exact failures (max 3)
python scripts/build.py submission.json --out out/                 # zero new model calls: cache hit by plan_hash
```

Or `--call` with `EPK_WRITER_ENDPOINT` / `EPK_WRITER_MODEL` / `EPK_WRITER_API_KEY` (any OpenAI-compatible
chat endpoint, temperature 0, JSON mode). It skips the call when the cache already holds the plan hash.
For portability you can also embed the reply in the submission as `writer_output`.

## Reply schema

```json
{
  "plan_hash": "<from the prompt>", "model": "<model id>", "prompt_version": "writer_v1",
  "bio": {
    "short":    [{"slot": "S1", "text": "…", "fact_ids": ["f_001", "f_002"]}],
    "standard": [{"slot": "S1", "text": "…", "fact_ids": ["…"]}],
    "long":     [{"slot": "S1", "text": "…", "fact_ids": ["…"]}]
  },
  "tagline":        {"text": "≤ 15 words", "fact_ids": ["…"]},
  "one_line_pitch": {"text": "≤ 25 words", "fact_ids": ["…"]},
  "cards": {"<release title>": {"text": "one sentence", "fact_ids": ["…"]}}
}
```

## Audit (Gate G3)

| Check | Rule |
|---|---|
| plan hash | reply is for the current plan (stale replies are rejected) |
| citations | every entry has ≥ 1 fact id; ids exist; no unconfirmed fact |
| numbers | every number in the text appears in a cited fact's value or its formatted form ("Mar 30, 2024", "1,500") |
| quotes | text in quotation marks is part of a cited fact (a title or the artist's stated words) |
| dates | no ISO dates, no full month names (write "Mar 30, 2024") |
| banned | config `bio.banned` (best, legendary, rising star, journey, passionate, unique, amazing, talented, world-class, groundbreaking, revolutionary, game-changing, next big thing, delve, tapestry, iconic, sensation, viral, superstar, incredible); no "!"; no emoji |
| lengths | short 45–55, standard 135–165, long 270–330 words; tagline ≤ 15; pitch ≤ 25 |

## Writing rules (put in every prompt)

- Third person. Past tense for history, present tense for the sound. Expert-mentor voice: confident, specific, plain.
- Paraphrase the artist statement and stated facts into third person and cite their ids. Add no claims.
- Phrase the Sound Summary™ as measured ("measures as", "reads as"), never as the artist's claim.
- Follow the storyline angle and the beats in order: Origin → Tension → Proof → Mission.
- Leave out anything that isn't a fact. Don't hedge ("reportedly", "possibly").

## Worked example

`examples/nova-reyes-fixture/writer_reply.json` passed the audit on its first try (52 / 160 / 273 words).
`test_agent.py` proves that an invented number, a banned word, an uncited sentence, a fake quote, a
full month name and a stale plan hash each fail.
