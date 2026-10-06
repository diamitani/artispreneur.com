# Artispreneur lead scrapers

Builds the **target list**: music Facebook groups, plus Instagram and SoundCloud artists with their
emails and DM links, all merged into one spreadsheet (`output/artispreneur_target_list.xlsx`).

You don't need to write code. You copy and paste the commands below into a terminal.

## What you get

| Sheet | What's in it |
|---|---|
| **Facebook Groups** | name, URL, description, member count (when visible), category, state/city, privacy |
| **Artists (Master)** | one row per person, merged across platforms: email, Instagram DM link, SoundCloud link, location, followers, and *how you can reach them* |
| **Instagram** / **SoundCloud** | the raw rows per platform |
| **Group Leads** | group names seen in other groups' sidebars, to look up later |
| **Summary** | counts and breakdowns |

## One-time setup (5 minutes)

```bash
cd lead-scrapers
pip install -r requirements.txt
cp .env.example .env          # then open .env and paste your Firecrawl key after FIRECRAWL_API_KEY=
```

Get the key at https://firecrawl.dev (dashboard → API keys).

## Run it

Always start with `--dry-run`. It shows the plan and the cost and needs no key.

```bash
# 1. Facebook groups  (766 searches available)
python facebook_groups.py --dry-run
python facebook_groups.py --max-queries 100          # ~600 credits
python facebook_groups.py --resolve --resolve-limit 100   # turns sidebar names into real group URLs + member counts

# 2. Instagram artists  (1,885 searches available)
python instagram_artists.py --max-queries 100        # ~1,000 credits

# 3. SoundCloud artists
python soundcloud_artists.py --mode search --max-queries 100   # profiles with booking emails
python soundcloud_artists.py --mode people --max-queries 100   # ~100 credits, ~10 profiles per page, no emails

# 4. Build the spreadsheet (run any time; it uses whatever has been collected so far)
python build_spreadsheet.py
```

- **Safe to stop and re-run.** Every Firecrawl answer is cached in `cache/`, and results are de-duplicated,
  so re-running never double-charges you or double-counts a row.
- **Continue a big run** with `--offset`: `--max-queries 100 --offset 100` does the next 100.
- **Rebuild the demo draft** with no key or credits: `./rebuild_draft.sh`.
- **Run the tests:** `python -m unittest discover tests`.

## How it works (and why)

| Source | Method | Why |
|---|---|---|
| Facebook groups | Firecrawl **web search** for public group pages | Firecrawl refuses to scrape facebook.com, and logging in to scrape gets accounts banned. Search results still give name, URL and a description. |
| Instagram | Firecrawl **web search** for profile pages | Same reason. Search snippets carry the bio, follower count and any booking email. |
| SoundCloud | Web search **and** SoundCloud's own people-search pages | Public pages, no login. |

## Honest limits

- **Facebook member counts are patchy.** Search snippets only sometimes show "12K members". The `--resolve`
  step recovers counts for groups seen in sidebars. For counts on every group you'd need a paid tool
  (e.g. an Apify Facebook-group scraper) or to check manually. The URL, name and category are reliable.
- **Groups seen only through a post** have a URL but no name yet. They're marked `needs_name`.
  Looking a group up by its ID does not work with search (tested).
- **Instagram emails come from search snippets**, which cut bios short. Expect fewer emails than the profiles that
  actually have one in their bio. Queries that include "booking" and "email" find the most.
- **100,000 artists is reachable but not in one pass.** Each query returns at most ~50 profiles and many
  overlap. Run 100 queries, check the "+N new" counts, and extrapolate the credits before committing. To widen
  the net, add genres, roles and places in `taxonomy.py` and phrasing in `queries.py`.
- **The email and DM-link percentages are goals, not guarantees.** The 40–50k email target means roughly 40–50% of
  rows. That works if your queries keep leaning on "booking/email". Every Instagram row gets a DM link
  (`https://ig.me/m/<handle>`), so the 70k DM target is mostly a function of how many handles you collect.

## Before you message anyone (please read)

- **Email:** these are addresses people published for bookings. Using them for business outreach is normal, but
  you still need to follow the rules. In the US (CAN-SPAM) that means a real sender identity, a physical address
  and a working unsubscribe, honoured within 10 days. Canada (CASL), the UK and the EU are stricter and often
  need consent. The `location` column helps you start with US-only.
- **Instagram DMs:** automating DMs breaks Instagram's rules and gets accounts restricted. Send them by hand or at
  low volume from a real account.
- **Facebook groups:** join as yourself and read each group's rules. Dropping ads into groups gets you removed.
  A better move is to contact the **group admins** about sponsoring or partnering, which gets you the whole
  audience.
- Keep a **do-not-contact** list and apply it before every send.
- `output/` and `cache/` are git-ignored on purpose. They hold other people's contact details, so keep them out of GitHub.

## Files

```
facebook_groups.py     group finder            instagram_artists.py   IG profile finder
soundcloud_artists.py  SoundCloud finder       build_spreadsheet.py   makes the .xlsx
queries.py             what gets searched      taxonomy.py            genres, places, category rules
common.py              Firecrawl client, cache, CSV helpers
seed/                  Facebook groups found on 2026-10-04 (no personal data)
tests/                 parser tests using real responses
```
