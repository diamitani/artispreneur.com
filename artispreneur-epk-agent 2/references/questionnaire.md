# Intake questionnaire (artistepks.com form, chat or webhook)

Four steps in a fixed order, then review. Nothing outside these fields reaches the kit. The artist type
picked in step 1 decides which step-4 questions appear. Intake voice: *"Every artist deserves a business
that works as hard as they do."*

## Step 1: Identity and type

| Question | Key | Required | Why it matters (say this to the artist) |
|---|---|---|---|
| Artist / stage name | artist_name | yes | shown everywhere |
| Legal name · show it? | legal_name, show_legal_name | no | matches platforms, used in credits |
| Also known as | aliases (≤ 5) | no | finds all your releases |
| What kind of artist are you? (pick 1–2) | artist_type | yes | unlocks the right booking sections |
| Genres (1–3, main first) | genres | yes | the kicker and the lane |
| Home city | city | yes | bookers search by city |
| Pronouns | pronouns | no | the bio uses them |
| Booking email (we'll send a confirmation link) | contact_email | yes | bookers must reach a real inbox |
| Manager / agent / publicist / label | team | no | shown on the booking band |
| Artist statement (40–400 words, your own words) | artist_statement | yes | raw material for the bio |
| Three facts only you know | stated_facts | yes | makes the bio yours |
| Career highlights (what, where, date; press needs a link) | highlights | no | proof and the storyline |
| Who is this kit for? | views | yes | Booking, Media, Brand, General (default all) |

## Step 2: Links (https, artist pages)

Spotify · Apple Music · YouTube · SoundCloud · Instagram (connected account for numbers) · TikTok
(connected account) · Bandcamp, website, other. Optional: show counts under 1,000 (`show_small_counts`).

## Step 3: Files

Landscape press photo 2400×1350+ (hero) · portrait 1350×1800+ · logo (SVG or transparent PNG) · cover
art 1400²+ per release · stage plot · input list · live video link · press clippings (URL + quote ≤ 40 words).

## Step 4: Type-specific questions

| Set | For | Questions (* required) |
|---|---|---|
| Rider | solo performer, band, DJ (+ optional for producer, session) | performers on stage*, set lengths (15/30/45/60/90)*, setup time*, inputs (band)*, monitors (band)*, backline from venue, artist brings, DJ setup (DJ)*, power, sound engineer (own/venue) |
| Hospitality | solo performer, band, DJ | items*, guest list |
| Fees (private by default) | performers, session | local range*, out-of-market range, deposit %, travel and lodging*, show fees? |
| Rates (private by default) | producer, songwriter, session | beat lease, exclusive, session day rate, writing split note (never public), show rates? |
| Q-PERF | performers | shows in the last 12 months*, notable venues (≤ 5, city, date), largest crowd (number, event), available dates/regions, willing to travel (yes/no, radius) |
| Q-BAND | band | members (name, instrument, ≤ 10)*, travel party size |
| Q-DJ | DJ | genres played in sets*, residencies (venue, since), mix links |
| Q-PROD | producer | credits on others' releases (title, artist, role, date, link)*, DAW and gear, turnaround days, stems and mixing offered |
| Q-WRITE | songwriter | PRO (ASCAP, BMI, SESAC, other)*, publishing admin, cuts with other artists |
| Q-SESSION | session musician | instruments (≤ 5)*, remote recording, notable sessions |

Any module can be explicitly **skipped** (`addons.skipped`). Skipped modules are hidden, never filled.
