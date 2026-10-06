# Data contract

Two shapes. **Submission** = what arrives (artist intake + platform snapshot). **State** (`epk.v1`) = what
the engine writes. It is stored in `epk_submissions.state`, one object per kit version; every stage writes
only its own keys. Examples: `examples/pat-dia/submission.json`, `examples/nova-reyes-fixture/submission.json`.

## Submission

```jsonc
{
  "kind": "submission", "schema_version": "epk.v1",
  "submission_id": "uuid", "slug": "pat-dia_b4254871",        // slug optional: {artist-slug}_{id8}
  "version": 2, "submitted_at": "2026-10-01T00:00:00Z", "year": 2026,
  "allow_draft": false,          // true = render a watermarked preview even when a gate stops the run
  "theme": "artispreneur",       // official default; alternates change look only
  "intake": {
    "artist_name": "Pat Dia", "legal_name": "Patrick Diamitani", "show_legal_name": true,
    "aliases": ["Patrick Diamitani"], "pronouns": "he/him",
    "artist_type": ["producer", "songwriter"], "genres": ["Hip-Hop", "Downtempo", "Alternative"], "city": "Chicago, IL",
    "contact_email": "…", "email_confirmed": false,
    "team": [{"name": "", "role": "Manager | Agent | Publicist | Label", "email": ""}], "label": null,
    "artist_statement": "40-400 words, the artist's own words",
    "stated_facts": ["5-40 words", "…", "…"],
    "highlights": [{"what": "", "where": "", "date": "YYYY-MM-DD", "source_url": null}],
    "views": ["booking", "media", "brand", "general"],
    "links": {"spotify": "https://open.spotify.com/artist/…" /* or {url, handle} or a list */, "apple": "", "youtube": "",
              "soundcloud": "", "instagram": "", "tiktok": "", "other": [{"url": "", "label": ""}]},
    "files": {"photo_landscape": {"path|url": "", "alt": ""}, "photo_portrait": null, "logo": null,
              "cover_art": [{"path|url": "", "release": "Title", "alt": ""}], "stage_plot": null, "input_list": null},
    "live_video_url": "https://…",
    "press": [{"url": "https://…", "quote": "≤ 40 exact words", "outlet": "", "date": "YYYY-MM-DD"}],
    "show_small_counts": false, "whats_next": null,
    "addons": {
      "rider": {"headcount": 1, "set_lengths": [30, 60], "setup_min": 15, "inputs": [], "monitors": "", "backline": [],
                "brings": [], "dj": {"players": "", "mixer": "", "booth_monitor": ""}, "power": "", "engineer": "own | venue"},
      "hospitality": {"items": [], "guests": 0},
      "fees": {"local": [0, 0], "travel": [0, 0], "deposit_pct": 50, "travel_terms": "buyer | included | negotiable", "show_fees": false},
      "rates": {"lease": null, "exclusive": null, "day": null, "split_note": null, "show_rates": false},
      "answers": {"Q-PERF": {}, "Q-BAND": {}, "Q-DJ": {}, "Q-PROD": {}, "Q-WRITE": {}, "Q-SESSION": {}},
      "skipped": ["rates"]
    }
  },
  "snapshot": {                                   // platform reads; never edited by hand
    "fetched_at": "ISO-8601",
    "catalog_rows": [{"source": "apple|spotify", "profile": "", "release": "", "format": "Album|Single|EP", "date": "YYYY-MM-DD",
                      "track": "", "track_number": 1, "sec": 0, "genre": "", "label": null, "label_confirmed": false,
                      "links": {"spotify": "", "apple": "", "youtube": ""}, "cover_url": ""}],
    "previews": [{"title": "", "key": "A minor", "mode": "minor", "key_conf": 0.0, "bpm_detected": 0, "brightness_hz": 0, "rms": 0}],
    "spotify": {"followers": null, "monthly_listeners": null, "top_tracks": ["…"], "fetched_at": ""},
    "social": {"youtube|tiktok|instagram|soundcloud": {"audience": 0, "audience_30d_ago": null, "fetched_at": "",
               "posts": [{"date": "YYYY-MM-DD", "likes": 0, "comments": 0, "shares": 0, "reposts": 0, "views": 0, "plays": 0}]}},
    "credits": [{"title": "", "artist": "", "role": "producer|writer|feature", "date": "", "link": "", "source": "youtube", "fetched_at": ""}],
    "link_checks": {"https://…": 200},
    "conflicts": [{"code": "", "message": "", "blocking": false}],
    "sources": [{"fact": "", "url": "", "date": ""}]
  },
  "writer_output": { /* optional: a cached Writer reply for this plan_hash (see writer.md) */ }
}
```

## State (`epk.v1`), written by `flow.py` and completed by `build.py`

| Key | Content |
|---|---|
| `schema_version`, `config_version`, `slug`, `submission_id`, `version` | identity of this kit version |
| `status` | `needs_input` · `needs_review` · `building` · `ready` · `failed` |
| `intake` | normalized intake (types canonical, links cleaned) |
| `links` | tiles in fixed order with `stat` line |
| `files` | validated files (`src`, `width`, `height`, `alt`) |
| `facts[]` | the ledger: `{id, key, value, source, source_url, fetched_at, confirmed}` |
| `catalog` | `releases[]` (title, format, date, tracks, duration_s, label, genre_tags, links, cover), `counts`, `credits[]`, `popular[]` |
| `sound` | `previews[]` (corrected), `bands`, `one_liner`, `themes`, `lane_counts`, `method_note`, `shown` |
| `engagement` | `config_version`, `platforms[]` (audience, posts_used, posts_30d, rate_pct, E, C, K, G, S), `score`, `tier`, `tier_label`, `sentence`, `strongest`, `unlock[]` |
| `addons` | types, modules, status per module, rider_rows, fee_lines, rate_lines, live, services, credits |
| `private` | fees, rates, split_note (never rendered) |
| `copy` | `prompt_version`, `model`, `plan_hash`, `storyline`, `beats`, `bio{short, standard, long, one_line_pitch, tagline}`, `slots` (per length: `[{slot, text, fact_ids}]`), `cards` |
| `plan` | the bio slot plan (lengths, slots, fact ids, plan_hash) |
| `stats[]` | `{value, label, fact_id}` (max 4) |
| `open_items[]` | `{code, message, blocking, field?}` |
| `gates` | `{G1..G7: pass | fail | pass_sound_hidden | not_run}` + `gate_detail` |
| `artifacts` | `{html, pdf{booking, media, brand, general}, brief, csv}` |

## Machine response (`_response.yaml`)

`event` (ready / needs_input / needs_review / failed) · `status` · `preview_only` · `gates` · `verdict` ·
`readiness` per view · `foundation_W` · `engagement` · `sound_summary` · `next_actions` (max 3, NPAO) ·
`blocking` · `qa{blockers, warnings, not_checked}` · `artifacts` · `approval_needed`.
