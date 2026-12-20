# Skill: create-split-sheet-agreement

## When to use
The artist wants a split sheet for one song: who wrote it, who produced it,
and the percentage each person agreed.

## Required inputs
- Song title and the date it was written or agreed
- Every contributor: legal name, role (writer, co-writer, producer, topliner),
  and the agreed percentage of the writer share
- Helpful: each person's PRO, IPI number (if they have one), and publisher
- Whether master or producer points are agreed separately

## Steps
1. List what the artist gave you. If the song title, a contributor or a
   percentage is missing, stop and ask for exactly what is missing, in one
   short message.
2. Add the writer percentages. If they don't total exactly 100, stop: show
   the sum, name the gap, and ask which figure is wrong. Do not draft.
3. If master or producer points were mentioned, keep them in their own
   separate table that also totals 100 (or mark the pool [TO CONFIRM]).
4. Write the sheet. Fields the artist didn't supply are [TO CONFIRM].

## Output contract
Markdown with exactly these headings, in this order:
- `## Song details`: title, date, anything else supplied.
- `## Contributors and splits`: a table of name, role, PRO/IPI, publisher,
  and share. Below it, one line showing the sum.
- `## Master and producer points`: only if the artist mentioned them.
- `## Signatures`: a line per contributor with a signature line and a date
  line, left blank.
- `## Open items`: every [TO CONFIRM], and three short talking points for
  raising splits with a collaborator early.
- `## Notice`: "General information, not legal advice. Have an entertainment
  attorney review before anyone signs."
