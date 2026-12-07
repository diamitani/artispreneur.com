"""
Builds the Artispreneur Agents & Skills Guide from the repo's own data.

Run from the repo root:  python3 scripts/build-agents-skills-guide.py

Reads (sources of truth):
  lib/products.ts, lib/skills/catalog.ts, lib/skills/packages-extended.ts,
  lib/skills/flagship.ts, lib/downloads/catalog.ts, lib/desks/config.ts,
  agents/label-team/*, AGENTS_INVENTORY.csv, artispreneur-epk-agent/

Writes:
  docs/agents-skills-guide/index.html     branded guide (open in a browser)
  docs/agents-skills-guide/inventory.csv  one row per agent / skill / tool
"""
import base64
import csv
import html
import io
import json
import os
import re
from collections import OrderedDict

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "docs", "agents-skills-guide")
AS_OF = "October 19, 2026"


def read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()


def esc(s):
    return html.escape(str(s), quote=True)


# ---------------------------------------------------------------- data

# Artist Shop skills: names, groups and blurbs from lib/products.ts
products = []
for m in re.finditer(
    r'\{ slug: "([^"]+)", name: "([^"]+)", group: "([^"]+)", department: "[^"]+", blurb: "([^"]+)", billingModel: "[^"]+", amountCents: (\d+)',
    read("lib/products.ts"),
):
    products.append(dict(slug=m[1], name=m[2], group=m[3], blurb=m[4], amount_cents=int(m[5])))

# Access and download price come from the code, never hard-coded copy.
SKILL_DOWNLOAD_CENTS = int(re.search(r"SKILL_DOWNLOAD_CENTS = (\d+)", read("lib/downloads/catalog.ts"))[1])


def money(cents):
    return f"${cents // 100}" if cents % 100 == 0 else f"${cents / 100:.2f}"


def access_label(p):
    return "Free for members" if p.get("amount_cents", 0) == 0 else f"{money(p['amount_cents'])} one-time"


DOWNLOAD_LABEL = f"{money(SKILL_DOWNLOAD_CENTS)} download"
_dl = read("lib/downloads/catalog.ts")
AGENT_PRICE = money(int(re.search(r"AGENT_DOWNLOAD_CENTS = (\d+)", _dl)[1]))
FLAGSHIP_PRICE = money(int(re.search(r"FLAGSHIP_AGENT_CENTS = (\d+)", _dl)[1]))
LIBRARY_PRICE = money(int(re.search(r"LIBRARY_CENTS = (\d+)", _dl)[1]))

# Craft details (team, tagline, minutes, deliverables) from the skill packages
pkg_src = read("lib/skills/catalog.ts") + read("lib/skills/packages-extended.ts")
packages = {}
for m in re.finditer(
    r'slug: "([^"]+)",\s*icon: "[^"]+",\s*desk: "([^"]+)",\s*tagline: "((?:[^"\\]|\\.)*)",\s*minutes: (\d+),\s*deliverables: \[(.*?)\],',
    pkg_src,
    re.S,
):
    packages[m[1]] = dict(
        desk=m[2],
        tagline=m[3].replace('\\"', '"'),
        minutes=int(m[4]),
        deliverables=[d.replace('\\"', '"') for d in re.findall(r'"((?:[^"\\]|\\.)*)"', m[5])],
    )

# Full one-sheet fields (inputs, steps, guardrails, tools, starter) per package
consts = dict(re.findall(r'^const ([A-Z_]+) = "([^"]+)";', pkg_src, re.M))
starts = [m for m in re.finditer(r'slug: "([^"]+)",\s*icon:', pkg_src)]
for i, m in enumerate(starts):
    block = pkg_src[m.start(): starts[i + 1].start() if i + 1 < len(starts) else len(pkg_src)]
    sheet = {}
    for field in ("inputs", "steps", "guardrails", "tools"):
        fm = re.search(field + r': \[(.*?)\],\n', block, re.S)
        items = []
        for s, ident in re.findall(r'"((?:[^"\\]|\\.)*)"|\b([A-Z][A-Z_]+)\b', fm[1] if fm else ""):
            items.append(s.replace('\\"', '"') if s else consts[ident])
        sheet[field] = items
    sm = re.search(r'starter: "((?:[^"\\]|\\.)*)"', block)
    sheet["starter"] = sm[1].replace('\\"', '"') if sm else ""
    packages[m[1]].update(sheet)

flagship = re.findall(r'^\s+"([a-z-]+)",', read("lib/skills/flagship.ts"), re.M)
for p in products:
    p.update(packages.get(p["slug"], {}))
    p["flagship"] = p["slug"] in flagship

# Desks (the 7 teams inside the app)
desk_src = read("lib/desks/config.ts")
desks = OrderedDict()
for m in re.finditer(r'\n  (\w+): \{\n    kind: "\w+",\n    name: "([^"]+)",\n    tagline: "([^"]+)",\n    accent: "([^"]+)"', desk_src):
    desks[m[1]] = dict(name=m[2], tagline=m[3], accent=m[4])

# Core artist team (downloadable agents) — plain-English blurbs from lib/downloads/catalog.ts
core = []
for m in re.finditer(r'\{ slug: "([^"]+)", name: "([^"]+)", blurb: "([^"]+)" \}', read("lib/downloads/catalog.ts")):
    core.append(dict(slug=m[1], name=m[2], blurb=m[3]))
inventory = {r["agent_id"]: r for r in csv.DictReader(io.StringIO(read("AGENTS_INVENTORY.csv" if os.path.exists(os.path.join(ROOT, "AGENTS_INVENTORY.csv")) else "agents/AGENTS_INVENTORY.csv")))}
for a in core:
    row = inventory.get(a["slug"], {})
    a["area"] = row.get("department_domain", "")
    a["skills"] = [s.strip() for s in row.get("connected_skills", "").split(",") if s.strip()]

# Inventory rows whose skill folders are not in this repo yet (roadmap)
roadmap = []
for r in inventory.values():
    if r["category"] in ("Autonomous Engine", "Sales Sub-Agent"):
        path = r["instruction_file"]
        # The inventory sometimes names a folder with a "-skill" suffix (pop-skill -> pop)
        alt = path.replace("-skill/", "/")
        if not os.path.exists(os.path.join(ROOT, path)) and not os.path.exists(os.path.join(ROOT, alt)):
            roadmap.append(r["name"])

# Label team
roster = json.loads(read("agents/label-team/roster.json"))
roster_by_id = {r["id"]: r for r in roster}
STARTER_LABEL = [
    "label-manager",
    "release-operations-manager",
    "marketing-manager",
    "social-content-creator",
    "business-affairs-manager",
    "rights-administrator",
    "royalty-accountant",
]
departments = OrderedDict()
for r in roster:
    departments.setdefault(r["department"], []).append(r)
postings_total = sum(r.get("postings", 0) for r in roster)

# EPK Agent Pro sub-agents, in pipeline order
EPK_PIPELINE = [
    ("intake-compiler", "Intake", "Organizes the artist's form, uploads and links into one fact sheet. Never guesses missing facts."),
    ("metadata-specialist", "Metadata", "Pulls official release and track details from streaming links."),
    ("music-analyst", "Sound", "Describes the music's sound, mood and genre from the audio."),
    ("social-analyst", "Social", "Reads follower and engagement numbers from approved accounts."),
    ("press-analyst", "Press", "Reads press links and pulls the outlet, date and short quotes."),
    ("bio-writer", "Bios", "Writes short and long bios using only supported facts."),
    ("discography-builder", "Discography", "Builds a clean, de-duplicated release list."),
    ("design-director", "Design", "Sets fonts, colors and layout from the chosen template."),
    ("epk-renderer", "Build", "Produces the finished web page and print-ready PDF."),
    ("quality-reviewer", "Quality check", "Checks every fact, link, image and layout before sign-off."),
    ("deployment-manager", "Publish", "Publishes the EPK online, only after the artist approves."),
]
for sid, _, _ in EPK_PIPELINE:
    assert os.path.exists(os.path.join(ROOT, f"artispreneur-epk-agent/subagents/{sid}.md")), sid
epk_skills = sorted(os.listdir(os.path.join(ROOT, "artispreneur-epk-agent/skills")))
epk_templates = sorted(
    f[:-5] for f in os.listdir(os.path.join(ROOT, "artispreneur-epk-agent/templates")) if f.endswith(".json")
)

# Builder toolkit (internal skills for building Artispreneur itself)
BUILDER = [
    ("artispreneur-brand", "Brand Rulebook", "Keeps every asset on-brand: colors, fonts, logo use and voice."),
    ("epk-builder", "EPK Builder (dev)", "Builds booking-ready press kits: web page, PDF, bios and discography."),
    ("master-music-catalogue", "Master Catalogue", "Organizes a music catalog: audio, song codes, and splits that must total 100%."),
    ("one-must-act", "One Must Act", "Pat's goal method (0 → 1 → 2–99 → 100). Turns any goal into a brief, plan and specs."),
    ("pop", "POP Project Planner", "Turns “I have a project” into a complete planning package."),
    ("rostr", "ROSTR Runtime", "The blueprint for running Artispreneur's agents in the cloud."),
    ("typesafe-ai", "TypeSafe AI (Jev)", "Small AI “judges” that score and classify things for the app."),
    ("web-app-development", "Web App Method", "Step-by-step method to plan, build, test and grow web apps."),
]
for sid, _, _ in BUILDER:
    assert os.path.exists(os.path.join(ROOT, f".agents/skills/{sid}/SKILL.md")), sid

TOOLS = [
    ("create_document", "Document maker", "Writes finished EPKs, plans and split sheets into the artist's Library."),
    ("directory_search", "Directory search", "Finds venues, press, radio and curators in the industry directory."),
    ("split_sheet_calculator", "Split calculator", "Checks that song ownership splits add up to exactly 100%."),
    ("catalog_lookup", "Catalog lookup", "Looks up the artist's songs and their official codes."),
    ("delegate_sub_agent", "Hand-off", "Lets Artie pass a task to the right specialist."),
    ("composio_integration", "App connector", "Connects to outside apps. Public posts need the artist's OK first."),
    ("firecrawl_scrape", "Web reader", "Reads public pages such as streaming profiles and press links."),
    ("selenium_browser", "Browser autopilot", "Pre-fills government web forms such as the free IRS EIN filing. The artist reviews and submits; it never handles SSNs."),
    ("canva_design", "Canva design", "Creates visual assets like covers and one-sheets in Canva."),
    ("supabase_storage", "File vault", "Stores the artist's files securely in their Vault."),
]
for tid, _, _ in TOOLS:
    assert os.path.exists(os.path.join(ROOT, f"agents/tools/{tid.replace('_', '-')}.md")), tid

library_only = sorted(
    {d for d in os.listdir(os.path.join(ROOT, "agents/skills")) if d != "README.md"} - {p["slug"] for p in products}
)

dir_total = re.search(r'DIRECTORY_TOTAL_LABEL = "([^"]+)"', read("lib/directory-stats.ts"))[1]

GROUP_ORDER = [
    ("Career", "Know where you're going"),
    ("Studio", "Look and sound like a pro"),
    ("Legal entity", "Make it a real business"),
    ("Contracts", "Get the paperwork right"),
    ("Finance", "Run the money"),
    ("Publishing & PRO", "Collect every royalty"),
    ("Release & DSP", "Put the music out"),
    ("Catalogue", "Organize your songs"),
    ("Content & marketing", "Grow the audience"),
    ("Merch", "Sell to your fans"),
    ("Outreach", "Reach the gatekeepers"),
    ("Meta", "Build your own"),
]
groups = OrderedDict((g, []) for g, _ in GROUP_ORDER)
for p in products:
    groups[p["group"]].append(p)
assert sum(len(v) for v in groups.values()) == len(products)

skill_name = {p["slug"]: p["name"] for p in products}
desk_counts = {k: sum(1 for p in products if p.get("desk") == k) for k in desks}

N_SKILLS = len(products)
N_CORE = len(core)
N_LABEL = len(roster)
N_AGENTS = N_CORE + N_LABEL + 1  # + EPK Agent Pro

# Logo as data URI (downscaled)
img = Image.open(os.path.join(ROOT, "public/artispreneur-logo.png")).convert("RGBA")
img.thumbnail((240, 240))
buf = io.BytesIO()
img.save(buf, "PNG", optimize=True)
LOGO = "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()

# ---------------------------------------------------------------- html parts


def skill_chip(slug):
    return f'<li>{esc(skill_name.get(slug, slug.replace("-", " ").title()))}</li>'


core_cards = []
for a in core:
    is_artie = a["slug"] == "artist-success-orchestrator"
    chips = "".join(skill_chip(s) for s in a["skills"])
    core_cards.append(
        f"""<article class="agent{' agent--lead' if is_artie else ''}" data-search="{esc((a['name'] + ' ' + a['blurb'] + ' ' + ' '.join(a['skills'])).lower())}">
  <p class="eyebrow">{'Your manager' if is_artie else esc(a['area'])}</p>
  <h3>{esc(a['name'])}</h3>
  <p>{esc(a['blurb'])}</p>
  {f'<ul class="chips">{chips}</ul>' if chips else ''}
</article>"""
    )

desk_rows = []
for k, d in desks.items():
    desk_rows.append(
        f"""<div class="desk"><span class="swatch" style="--sw:{esc(d['accent'])}"></span>
  <div><h4>{esc(d['name'])}</h4><p>{esc(d['tagline'])}</p></div>
  <span class="count">{desk_counts.get(k, 0)}<small>skills</small></span></div>"""
    )

pipeline = "".join(
    f'<li><span class="step">{i}</span><h4>{esc(label)}</h4><p>{esc(desc)}</p></li>'
    for i, (_, label, desc) in enumerate(EPK_PIPELINE, 1)
)

group_blocks = []
for g, sub in GROUP_ORDER:
    rows = []
    for p in groups[g]:
        desk = desks.get(p.get("desk", ""), {}).get("name", "")
        star = '<span class="pill">Start here</span>' if p["flagship"] else ""
        deliv = p.get("deliverables", [])[:3]
        deliv_html = "".join(f"<li>{esc(d)}</li>" for d in deliv)
        rows.append(
            f"""<li class="track" data-search="{esc((p['name'] + ' ' + p['blurb'] + ' ' + p.get('tagline', '') + ' ' + g).lower())}">
  <details>
    <summary><span class="t-name">{esc(p['name'])} {star}</span><span class="t-line">{esc(p.get('tagline') or p['blurb'])}</span><span class="t-time">{p.get('minutes', '')}<small>min</small></span></summary>
    <div class="t-body"><p class="t-meta">Handled by the <strong>{esc(desk)}</strong></p><p class="t-label">You get</p><ul>{deliv_html}</ul><a class="sheet-link" href="#skill-{esc(p['slug'])}">Open the one-sheet →</a></div>
  </details>
</li>"""
        )
    group_blocks.append(
        f"""<section class="side" data-group>
  <header><h3>{esc('Build your own' if g == 'Meta' else g)}</h3><p>{esc(sub)}</p><span class="n">{len(groups[g])}</span></header>
  <ol class="tracklist">{''.join(rows)}</ol>
</section>"""
    )

dept_blocks = []
for dept, members in departments.items():
    items = []
    for r in members:
        boss = roster_by_id.get(r["reports_to"], {}).get("name", "Label owner")
        starter = '<span class="pill">Turn on first</span>' if r["id"] in STARTER_LABEL else ""
        items.append(
            f"""<li class="crew" data-search="{esc((r['name'] + ' ' + r['tagline'] + ' ' + dept).lower())}">
  <div class="crew-head"><h4>{esc(r['name'])}</h4>{starter}</div>
  <p>{esc(r['tagline'])}</p>
  <p class="reports">Reports to {esc(boss)}</p>
</li>"""
        )
    dept_blocks.append(
        f"""<section class="dept" data-group><header><h3>{esc(dept)}</h3><span class="n">{len(members)}</span></header><ul class="crewlist">{''.join(items)}</ul></section>"""
    )

TOOL_LABELS = {
    "create_document": "Document maker",
    "search_directory": "Industry directory",
    "create_video": "Video maker",
    "get_epk_variant_spec": "EPK layout picker",
    "validate_epk": "Claim checker",
    "create_sub_agent": "Agent builder",
    "build_complete_epk": "EPK designer",
    "manage_contacts": "Contacts",
    "find_app_actions": "Connected apps",
    "run_app_action": "Connected apps",
    "manage_submissions": "Submission tracker",
    "plan_royalty_registration": "Royalty registration planner",
    "ingest_catalog_audio": "Catalog uploader",
    "export_master_catalogue": "Catalog export",
}

# One branded one-sheet per Artist Shop skill, in Shop order (the Skill Book)
book = [p for g, _ in GROUP_ORDER for p in groups[g]]
sheets, options = [], []
for i, p in enumerate(book, 1):
    desk = desks.get(p.get("desk", ""), {})
    tools = list(OrderedDict.fromkeys(TOOL_LABELS.get(t, t) for t in p.get("tools", [])))
    li = lambda xs: "".join(f"<li>{esc(x)}</li>" for x in xs)
    group_label = "Build your own" if p["group"] == "Meta" else p["group"]
    sheets.append(
        f"""<article class="sheet" id="skill-{esc(p['slug'])}" data-idx="{i - 1}"{'' if i == 1 else ' hidden'} aria-label="{esc(p['name'])} one-sheet">
  <header class="sheet-top">
    <div class="sheet-id">
      <p class="eyebrow">{esc(group_label)} · Skill {i} of {len(book)}</p>
      <h3>{esc(p['name'])}</h3>
      <p class="sheet-tag">{esc(p.get('tagline') or p['blurb'])}</p>
      {'<span class="pill">Start here</span>' if p['flagship'] else ''}
    </div>
    <dl class="sheet-facts">
      <div><dt>Time with you</dt><dd>{p.get('minutes', '')} min</dd></div>
      <div><dt>Handled by</dt><dd><span class="swatch" style="--sw:{esc(desk.get('accent', '#999'))}"></span>{esc(desk.get('name', ''))}</dd></div>
      <div><dt>Access</dt><dd>{esc(access_label(p))}</dd></div>
      <div><dt>Take it with you</dt><dd>{esc(DOWNLOAD_LABEL)}</dd></div>
    </dl>
  </header>
  <div class="sheet-grid">
    <section><h4>What you get</h4><ul class="ticks">{li(p.get('deliverables', []))}</ul></section>
    <section><h4>What we'll ask you</h4><ul>{li(p.get('inputs', []))}</ul></section>
    <section class="sheet-steps"><h4>How it works</h4><ol>{li(p.get('steps', []))}</ol></section>
    <section><h4>Guardrails</h4><ul>{li(p.get('guardrails', []))}</ul>{f'<h4 class="gap">Tools it uses</h4><ul class="chips">{li(tools)}</ul>' if tools else ''}</section>
  </div>
  <div class="starter"><p class="eyebrow">Say this to start</p><p class="starter-text">“{esc(p.get('starter', ''))}”</p><button type="button" class="copy" data-copy="{esc(p.get('starter', ''))}">Copy prompt</button></div>
  <footer class="sheet-foot"><span class="mini-logo" aria-hidden="true"></span><span>Artispreneur · Art Means Business.</span><code>agents/skills/{esc(p['slug'])}</code></footer>
</article>"""
    )
options_by_group = OrderedDict()
for i, p in enumerate(book):
    options_by_group.setdefault("Build your own" if p["group"] == "Meta" else p["group"], []).append(
        f'<option value="{i}">{esc(p["name"])}</option>'
    )
skill_options = "".join(f'<optgroup label="{esc(g)}">{"".join(o)}</optgroup>' for g, o in options_by_group.items())

builder_rows = "".join(f"<li><h4>{esc(n)}</h4><p>{esc(d)}</p></li>" for _, n, d in BUILDER)
tool_rows = "".join(f"<li><h4>{esc(n)}</h4><p>{esc(d)}</p></li>" for _, n, d in TOOLS)
roadmap_list = ", ".join(esc(r) for r in sorted(roadmap))
library_only_list = ", ".join(esc(s.replace("-", " ")) for s in library_only)
epk_skill_list = ", ".join(esc(s.replace("-", " ")) for s in epk_skills)
epk_template_list = ", ".join(esc(t.replace("-", " ")) for t in epk_templates)

# ---------------------------------------------------------------- page

PAGE = f"""<title>Artispreneur Agents &amp; Skills</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,600;0,700;0,800;1,600&display=swap">
<style>
/* Layout: a label "roster book". Cover, liner notes, then the roster and the
   shop laid out like album tracklists. Brand tokens from lib/brand.ts. */
:root {{
  --red: #C0272D;
  --gold: #F5C100;
  --gold-text: #9A5B00;
  --ink: #1A1A1A;
  --muted: #5A5249;
  --paper: #FFFFFF;
  --parchment: #F9F6EF;
  --tint: #FFF8D6;
  --line: #E7DFCF;
  --cover: #1A1A1A;
  --cover-fg: #F9F6EF;
  --display: "Playfair Display", Georgia, "Times New Roman", serif;
  --body: Inter, Arial, "Helvetica Neue", system-ui, sans-serif;
  --wrap: 1120px;
  --logo: url("{LOGO}");
}}
@media (prefers-color-scheme: dark) {{
  :root:not([data-theme="light"]) {{
    --red: #EF5A5F; --gold: #F5C100; --gold-text: #F5C100; --ink: #F3EEE3; --muted: #B9AF9F;
    --paper: #15130F; --parchment: #1E1B16; --tint: #2A2414; --line: #36302A;
    --cover: #0E0C0A; --cover-fg: #F9F6EF; color-scheme: dark;
  }}
}}
:root[data-theme="dark"] {{
  --red: #EF5A5F; --gold: #F5C100; --gold-text: #F5C100; --ink: #F3EEE3; --muted: #B9AF9F;
  --paper: #15130F; --parchment: #1E1B16; --tint: #2A2414; --line: #36302A;
  --cover: #0E0C0A; --cover-fg: #F9F6EF; color-scheme: dark;
}}
* {{ box-sizing: border-box; }}
body {{ background: var(--paper); color: var(--ink); font: 400 16px/1.6 var(--body); }}
h1, h2, h3, h4 {{ font-family: var(--display); line-height: 1.15; margin: 0; text-wrap: balance; }}
p {{ margin: 0; }}
.wrap {{ max-width: var(--wrap); margin: 0 auto; padding-left: max(16px, env(safe-area-inset-left, 0px)); padding-right: max(16px, env(safe-area-inset-right, 0px)); }}
.eyebrow {{ font: 600 12px/1.4 var(--body); letter-spacing: .12em; text-transform: uppercase; color: var(--gold-text); }}
.pill {{ display: inline-block; font: 600 11px/1 var(--body); letter-spacing: .06em; text-transform: uppercase; padding: 5px 8px; border-radius: 999px; background: var(--gold); color: #1A1A1A; vertical-align: middle; white-space: nowrap; }}
a {{ color: var(--red); }}
:focus-visible {{ outline: 3px solid var(--gold); outline-offset: 2px; }}

/* Cover */
.cover {{ background: var(--cover); color: var(--cover-fg); }}
.cover .wrap {{ padding-block: 56px 48px; display: grid; grid-template-columns: minmax(0, 1fr) 220px; gap: 40px; align-items: center; }}
.cover h1 {{ font-size: clamp(40px, 7vw, 80px); font-weight: 800; letter-spacing: -.01em; }}
.cover h1 em {{ font-style: italic; color: var(--gold); font-weight: 600; }}
.cover .lede {{ margin-top: 18px; max-width: 58ch; font-size: 18px; color: #D9D1C2; }}
.cover .tag {{ margin-top: 24px; font: italic 600 22px/1.2 var(--display); color: #FF6B70; }}
.cover img {{ width: 220px; height: 220px; }}
.stats {{ border-top: 1px solid #3A342C; }}
.stats .wrap {{ display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0; padding-block: 0; }}
.stat {{ padding: 22px 16px 26px 0; border-right: 1px solid #3A342C; }}
.stat:last-child {{ border-right: 0; }}
.stat b {{ display: block; font: 700 40px/1 var(--display); color: var(--gold); font-variant-numeric: tabular-nums; }}
.stat span {{ display: block; margin-top: 8px; font-size: 14px; color: #D9D1C2; }}

/* Contents */
.toc {{ background: var(--parchment); border-bottom: 1px solid var(--line); }}
.toc .wrap {{ padding-block: 14px; display: flex; flex-wrap: wrap; gap: 6px 22px; font-size: 14px; font-weight: 600; }}
.toc a {{ color: var(--ink); text-decoration: none; border-bottom: 2px solid transparent; }}
.toc a:hover {{ border-color: var(--red); }}

/* Sections */
.chapter {{ padding-block: 72px 24px; }}
.chapter > .wrap > header {{ display: grid; gap: 12px; margin-bottom: 32px; max-width: 70ch; }}
.chapter h2 {{ font-size: clamp(30px, 4.4vw, 46px); font-weight: 700; }}
.chapter h2::after {{ content: ""; display: block; width: 64px; height: 4px; background: var(--gold); margin-top: 16px; }}
.chapter header p {{ font-size: 18px; color: var(--muted); }}

/* Background */
.notes {{ display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 40px; }}
.notes .body {{ display: grid; gap: 16px; max-width: 64ch; font-size: 17px; }}
.notes blockquote {{ margin: 0; padding: 24px 26px; background: var(--tint); border-left: 4px solid var(--gold); font: italic 600 22px/1.35 var(--display); }}
.notes blockquote cite {{ display: block; margin-top: 12px; font: 500 13px/1.4 var(--body); font-style: normal; color: var(--muted); }}
.values {{ margin-top: 40px; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }}
.values div {{ padding: 20px 18px 22px 0; display: grid; gap: 6px; align-content: start; }}
.values div + div {{ padding-left: 18px; border-left: 1px solid var(--line); }}
.values h4 {{ font-size: 20px; color: var(--red); }}
.values p {{ font-size: 14px; color: var(--muted); }}
.values .q {{ font-size: 13px; font-weight: 600; color: var(--ink); }}

/* How it works */
.flow {{ display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0; align-items: stretch; }}
.flow > div {{ position: relative; padding: 22px 20px 22px 0; display: grid; gap: 6px; align-content: start; }}
.flow > div + div {{ padding-left: 28px; }}
.flow > div + div::before {{ content: "→"; position: absolute; left: 0; top: 18px; font: 700 22px/1 var(--display); color: var(--red); }}
.flow h4 {{ font-size: 21px; }}
.flow p {{ font-size: 14px; color: var(--muted); }}
.glossary {{ margin-top: 28px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }}
.glossary div {{ background: var(--parchment); padding: 18px 20px; display: grid; gap: 6px; }}
.glossary dt {{ font: 700 18px/1.2 var(--display); }}
.glossary dd {{ margin: 0; font-size: 15px; color: var(--muted); }}

/* Agents */
.agents {{ display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }}
.agent {{ border: 1px solid var(--line); padding: 20px; display: grid; gap: 10px; align-content: start; background: var(--paper); }}
.agent h3 {{ font-size: 22px; }}
.agent p {{ font-size: 15px; color: var(--muted); }}
.agent--lead {{ grid-column: 1 / -1; background: var(--cover); color: var(--cover-fg); border-color: var(--cover); grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: 32px; }}
.agent--lead .eyebrow, .agent--lead h3, .agent--lead p {{ grid-column: 1; }}
.agent--lead h3 {{ font-size: 30px; color: var(--gold); }}
.agent--lead p {{ color: #D9D1C2; font-size: 17px; }}
.agent--lead .chips {{ grid-column: 2; grid-row: 1 / span 3; align-self: center; }}
.agent--lead .chips li {{ border-color: #4A4238; color: var(--cover-fg); }}
.chips {{ list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }}
.chips li {{ font-size: 12px; font-weight: 500; padding: 4px 9px; border: 1px solid var(--line); border-radius: 999px; }}

.desks {{ margin-top: 40px; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 32px; }}
.desks-title {{ margin-top: 48px; font-size: 26px; }}
.desk {{ display: grid; grid-template-columns: 14px minmax(0, 1fr) auto; gap: 14px; align-items: start; padding: 16px 0; border-bottom: 1px solid var(--line); }}
.desk h4 {{ font-size: 19px; }}
.desk p {{ font-size: 14px; color: var(--muted); }}
.swatch {{ width: 14px; height: 14px; margin-top: 5px; border-radius: 3px; background: var(--sw); box-shadow: inset 0 0 0 1px rgba(127,127,127,.5); }}
.count {{ font: 700 24px/1 var(--display); color: var(--red); text-align: right; font-variant-numeric: tabular-nums; }}
.count small {{ display: block; font: 500 11px/1.4 var(--body); color: var(--muted); letter-spacing: .06em; text-transform: uppercase; }}

/* EPK Pro */
.flag {{ background: var(--tint); border: 1px solid var(--line); padding: 32px; display: grid; gap: 24px; }}
.flag-head {{ display: flex; flex-wrap: wrap; justify-content: space-between; gap: 16px; align-items: end; }}
.flag-head h3 {{ font-size: 30px; }}
.flag-head p {{ max-width: 60ch; color: var(--muted); margin-top: 8px; }}
.price {{ font: 800 44px/1 var(--display); color: var(--red); }}
.price small {{ display: block; font: 500 13px/1.4 var(--body); color: var(--muted); text-align: right; }}
.pipeline {{ list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px; }}
.pipeline li {{ background: var(--paper); padding: 16px; display: grid; gap: 6px; align-content: start; border: 1px solid var(--line); }}
.step {{ font: 700 13px/1 var(--body); color: var(--gold-text); font-variant-numeric: tabular-nums; }}
.pipeline h4 {{ font-size: 18px; }}
.pipeline p {{ font-size: 14px; color: var(--muted); }}
.flag-foot {{ font-size: 14px; color: var(--muted); }}

/* Finder */
.finder {{ position: sticky; top: env(safe-area-inset-top, 0px); z-index: 5; background: var(--paper); border-bottom: 1px solid var(--line); padding-block: 12px; margin-bottom: 24px; display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }}
.finder input {{ flex: 1 1 260px; min-width: 0; font: 400 16px var(--body); padding: 11px 14px; border: 1px solid var(--line); background: var(--parchment); color: var(--ink); border-radius: 6px; }}
.finder output {{ font-size: 14px; color: var(--muted); font-variant-numeric: tabular-nums; }}

/* Shop tracklists */
.sides {{ display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 40px 48px; }}
.side header {{ display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; gap: 4px 12px; padding-bottom: 10px; border-bottom: 2px solid var(--ink); }}
.side h3 {{ font-size: 24px; }}
.side header p {{ grid-column: 1; font-size: 14px; color: var(--muted); }}
.n {{ grid-column: 2; grid-row: 1 / span 2; font: 700 28px/1 var(--display); color: var(--gold-text); font-variant-numeric: tabular-nums; }}
.tracklist {{ list-style: none; margin: 0; padding: 0; }}
.track {{ border-bottom: 1px solid var(--line); }}
.track summary {{ list-style: none; cursor: pointer; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 16px; padding: 12px 0; }}
.track summary::-webkit-details-marker {{ display: none; }}
.track summary:hover .t-name {{ color: var(--red); }}
.t-name {{ font-weight: 600; font-size: 16px; }}
.t-line {{ grid-column: 1; font-size: 14px; color: var(--muted); }}
.t-time {{ grid-column: 2; grid-row: 1 / span 2; align-self: center; font: 600 18px/1 var(--display); font-variant-numeric: tabular-nums; text-align: right; }}
.t-time small {{ font: 500 11px var(--body); color: var(--muted); margin-left: 2px; }}
.t-body {{ padding: 0 0 16px; font-size: 14px; display: grid; gap: 6px; }}
.t-body ul {{ margin: 0; padding-left: 18px; color: var(--muted); }}
.t-label {{ font-weight: 600; font-size: 12px; letter-spacing: .08em; text-transform: uppercase; color: var(--gold-text); }}
.t-meta {{ color: var(--muted); }}

/* Label team */
.solo {{ background: var(--parchment); padding: 22px 24px; margin-bottom: 32px; display: grid; gap: 8px; }}
.solo h3 {{ font-size: 22px; }}
.solo p {{ color: var(--muted); max-width: 70ch; }}
.depts {{ display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 40px 48px; }}
.dept header {{ display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; gap: 12px; padding-bottom: 10px; border-bottom: 2px solid var(--ink); }}
.dept h3 {{ font-size: 22px; }}
.crewlist {{ list-style: none; margin: 0; padding: 0; }}
.crew {{ padding: 12px 0; border-bottom: 1px solid var(--line); display: grid; gap: 4px; }}
.crew-head {{ display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }}
.crew h4 {{ font: 600 16px/1.3 var(--body); }}
.crew p {{ font-size: 14px; color: var(--muted); }}
.crew .reports {{ font-size: 12px; letter-spacing: .02em; color: var(--gold-text); font-weight: 600; }}

/* Toolkit */
.kit {{ display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 40px 48px; }}
.kit h3 {{ font-size: 24px; padding-bottom: 10px; border-bottom: 2px solid var(--ink); }}
.kit ul {{ list-style: none; margin: 0; padding: 0; }}
.kit li {{ padding: 12px 0; border-bottom: 1px solid var(--line); display: grid; grid-template-columns: 170px minmax(0, 1fr); gap: 12px; }}
.kit li h4 {{ font: 600 15px/1.4 var(--body); }}
.kit li p {{ font-size: 14px; color: var(--muted); }}
.aside {{ margin-top: 32px; display: grid; gap: 10px; font-size: 15px; color: var(--muted); max-width: 80ch; }}
.aside strong {{ color: var(--ink); }}

/* Pricing */
.plans {{ display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }}
.plan {{ border: 1px solid var(--line); padding: 24px; display: grid; gap: 10px; align-content: start; }}
.plan--main {{ border: 2px solid var(--red); }}
.plan h3 {{ font-size: 22px; }}
.plan .amt {{ font: 800 40px/1 var(--display); color: var(--red); font-variant-numeric: tabular-nums; }}
.plan .amt small {{ font: 500 14px var(--body); color: var(--muted); }}
.plan p {{ font-size: 15px; color: var(--muted); }}
.downloads {{ margin-top: 32px; overflow-x: auto; }}
.downloads table {{ width: 100%; border-collapse: collapse; font-size: 15px; min-width: 520px; }}
.downloads th, .downloads td {{ text-align: left; padding: 12px 12px 12px 0; border-bottom: 1px solid var(--line); vertical-align: top; }}
.downloads th {{ font-size: 12px; letter-spacing: .08em; text-transform: uppercase; color: var(--gold-text); }}
.downloads td.p {{ font: 700 20px/1.2 var(--display); color: var(--red); font-variant-numeric: tabular-nums; white-space: nowrap; }}

footer.end {{ margin-top: 72px; background: var(--cover); color: #D9D1C2; }}
footer.end .wrap {{ padding-block: 40px; display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 24px; align-items: center; font-size: 14px; }}
footer.end img {{ width: 72px; height: 72px; }}
footer.end b {{ font: italic 600 22px/1.2 var(--display); color: var(--gold); display: block; margin-bottom: 4px; }}
footer.end code {{ font-size: 12px; color: #B9AF9F; }}

/* How it's built */
.anatomy {{ display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 40px 48px; }}
.anat h3, .sub {{ font-size: 26px; }}
.sub {{ margin-top: 56px; margin-bottom: 16px; }}
.anat-lede {{ margin: 10px 0 16px; color: var(--muted); max-width: 64ch; }}
.parts {{ margin: 0; border-top: 2px solid var(--ink); }}
.parts div {{ display: grid; grid-template-columns: 170px minmax(0, 1fr); gap: 12px; padding: 11px 0; border-bottom: 1px solid var(--line); }}
.parts dt {{ font-weight: 600; font-size: 15px; }}
.parts dd {{ margin: 0; font-size: 14px; color: var(--muted); }}
.run {{ list-style: none; margin: 0; padding: 0; counter-reset: run; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }}
.run li {{ counter-increment: run; background: var(--parchment); padding: 16px 18px 18px; font-size: 14px; color: var(--muted); display: grid; gap: 6px; align-content: start; }}
.run li::before {{ content: counter(run); font: 700 26px/1 var(--display); color: var(--red); font-variant-numeric: tabular-nums; }}
.run b {{ color: var(--ink); font-size: 15px; }}
.tree {{ overflow-x: auto; background: var(--cover); color: #E9E2D3; border-left: 4px solid var(--gold); }}
.tree pre {{ margin: 0; padding: 20px 22px; font: 13px/1.7 ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace; }}

/* Skill Book */
.book {{ display: grid; gap: 16px; }}
.book:focus {{ outline: none; }}
.book-bar {{ display: flex; flex-wrap: wrap; gap: 10px; align-items: center; }}
.book-bar select {{ flex: 1 1 240px; min-width: 0; font: 500 15px var(--body); padding: 10px 12px; border: 1px solid var(--line); border-radius: 6px; background: var(--parchment); color: var(--ink); }}
.book-bar output {{ font-size: 14px; color: var(--muted); font-variant-numeric: tabular-nums; min-width: 4.5em; text-align: center; }}
.nav {{ font: 700 20px/1 var(--display); width: 44px; height: 44px; border-radius: 50%; border: 1px solid var(--line); background: var(--paper); color: var(--ink); cursor: pointer; }}
.nav:hover {{ background: var(--red); color: #fff; border-color: var(--red); }}
.sr {{ position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }}
.sheet {{ border: 1px solid var(--line); background: var(--paper); box-shadow: 0 18px 40px -28px rgba(26,26,26,.45); display: grid; }}
.sheet-top {{ background: var(--cover); color: var(--cover-fg); border-top: 6px solid var(--red); padding: 28px 28px 24px; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 24px; align-items: start; }}
.sheet-id {{ display: grid; gap: 10px; justify-items: start; }}
.sheet-top .eyebrow {{ color: var(--gold); }}
.sheet-top h3 {{ font-size: clamp(30px, 4.5vw, 46px); font-weight: 800; }}
.sheet-tag {{ font: italic 600 19px/1.35 var(--display); color: #E9E2D3; max-width: 46ch; }}
.sheet-facts {{ margin: 0; display: grid; gap: 10px; min-width: 190px; border-left: 1px solid #3A342C; padding-left: 20px; }}
.sheet-facts dt {{ font-size: 11px; letter-spacing: .1em; text-transform: uppercase; color: #B9AF9F; }}
.sheet-facts dd {{ margin: 2px 0 0; font-weight: 600; font-size: 15px; display: flex; align-items: center; gap: 8px; }}
.sheet-facts .swatch {{ margin-top: 0; }}
.sheet-grid {{ display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0; }}
.sheet-grid section {{ padding: 22px 28px; border-bottom: 1px solid var(--line); min-width: 0; }}
.sheet-grid section:nth-child(odd) {{ border-right: 1px solid var(--line); }}
.sheet-grid h4 {{ font-size: 19px; color: var(--red); margin-bottom: 10px; }}
.sheet-grid h4.gap {{ margin-top: 18px; }}
.sheet-grid ul, .sheet-grid ol {{ margin: 0; padding-left: 20px; display: grid; gap: 6px; font-size: 15px; }}
.sheet-grid ol li::marker {{ font-weight: 700; color: var(--gold-text); }}
.sheet-grid .chips {{ padding-left: 0; display: flex; }}
.ticks {{ list-style: none; padding-left: 0 !important; }}
.ticks li {{ padding-left: 24px; position: relative; }}
.ticks li::before {{ content: "✓"; position: absolute; left: 0; font-weight: 700; color: var(--red); }}
.starter {{ background: var(--tint); padding: 20px 28px; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 6px 20px; align-items: center; }}
.starter .eyebrow {{ grid-column: 1 / -1; }}
.starter-text {{ font: italic 600 17px/1.45 var(--display); }}
.copy {{ font: 600 14px var(--body); padding: 10px 16px; border-radius: 6px; border: 0; background: var(--red); color: #fff; cursor: pointer; white-space: nowrap; }}
.sheet-foot {{ display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 12px 28px; font-size: 13px; color: var(--muted); }}
.mini-logo {{ width: 28px; height: 28px; background: var(--logo) center / contain no-repeat; }}
.sheet-foot code {{ margin-left: auto; font-size: 12px; }}
.sheet-link {{ font-weight: 600; font-size: 14px; }}

[data-hide], [hidden] {{ display: none !important; }}

@media (max-width: 900px) {{
  .cover .wrap {{ grid-template-columns: minmax(0, 1fr); }}
  .cover img {{ width: 120px; height: 120px; grid-row: 1; }}
  .stats .wrap {{ grid-template-columns: repeat(2, minmax(0, 1fr)); }}
  .stat {{ border-right: 0; border-bottom: 1px solid #3A342C; }}
  .notes, .sides, .depts, .kit, .desks {{ grid-template-columns: minmax(0, 1fr); }}
  .values {{ grid-template-columns: minmax(0, 1fr); }}
  .values div + div {{ padding-left: 0; border-left: 0; border-top: 1px solid var(--line); }}
  .flow {{ grid-template-columns: minmax(0, 1fr); }}
  .flow > div + div {{ padding-left: 0; padding-top: 34px; }}
  .flow > div + div::before {{ content: "↓"; top: 8px; }}
  .glossary, .plans {{ grid-template-columns: minmax(0, 1fr); }}
  .agents {{ grid-template-columns: repeat(2, minmax(0, 1fr)); }}
  .agent--lead {{ grid-template-columns: minmax(0, 1fr); }}
  .agent--lead .chips {{ grid-column: 1; grid-row: auto; }}
  .kit li {{ grid-template-columns: minmax(0, 1fr); gap: 2px; }}
  .anatomy {{ grid-template-columns: minmax(0, 1fr); }}
  .run {{ grid-template-columns: repeat(2, minmax(0, 1fr)); }}
  .sheet-top {{ grid-template-columns: minmax(0, 1fr); }}
  .sheet-facts {{ border-left: 0; padding-left: 0; border-top: 1px solid #3A342C; padding-top: 14px; grid-template-columns: repeat(2, minmax(0, 1fr)); }}
  .sheet-grid {{ grid-template-columns: minmax(0, 1fr); }}
  .sheet-grid section:nth-child(odd) {{ border-right: 0; }}
}}
@media (max-width: 560px) {{
  .parts div {{ grid-template-columns: minmax(0, 1fr); gap: 2px; }}
  .run {{ grid-template-columns: minmax(0, 1fr); }}
  .sheet-top, .sheet-grid section, .starter, .sheet-foot {{ padding-left: 18px; padding-right: 18px; }}
  .starter {{ grid-template-columns: minmax(0, 1fr); }}
  .copy {{ justify-self: start; }}
}}
@media (max-width: 560px) {{
  .agents {{ grid-template-columns: minmax(0, 1fr); }}
  .flag {{ padding: 20px; }}
  .chapter {{ padding-block: 52px 16px; }}
}}
@media (prefers-reduced-motion: reduce) {{ * {{ scroll-behavior: auto !important; }} }}
</style>

<div class="cover">
  <div class="wrap">
    <div>
      <p class="eyebrow">Artispreneur · Agents &amp; Skills Guide · {AS_OF}</p>
      <h1>A full label staff, <em>on call</em> for every independent artist.</h1>
      <p class="lede">This guide lists every AI agent and skill that exists in Artispreneur today, in plain English. Agents are the team members. Skills are the jobs they know how to finish. Everything here is pulled straight from the product's own files.</p>
      <p class="tag">Art Means Business.</p>
    </div>
    <img src="{LOGO}" alt="Artispreneur laurel logo">
  </div>
  <div class="stats">
    <div class="wrap">
      <div class="stat"><b>{N_AGENTS}</b><span>AI agents in total</span></div>
      <div class="stat"><b>{N_CORE}</b><span>Artist Team agents, led by Artie</span></div>
      <div class="stat"><b>{N_LABEL}</b><span>Label Team agents, one per real label job</span></div>
      <div class="stat"><b>{N_SKILLS}</b><span>Skills in the Artist Shop</span></div>
      <div class="stat"><b>{esc(dir_total)}</b><span>Industry contacts in the directory</span></div>
    </div>
  </div>
</div>

<nav class="toc" aria-label="Contents"><div class="wrap">
  <a href="#background">Background</a><a href="#how">How it works</a><a href="#built">How it's built</a><a href="#team">Artist Team</a><a href="#epk">EPK Agent Pro</a><a href="#shop">Artist Shop skills</a><a href="#book">Skill Book</a><a href="#label">Label Team</a><a href="#toolkit">Behind the scenes</a><a href="#pricing">Pricing</a>
</div></nav>

<section class="chapter" id="background"><div class="wrap">
  <header><p class="eyebrow">Background</p><h2>Why Artispreneur exists</h2></header>
  <div class="notes">
    <div class="body">
      <p>An independent artist has to do the work of an entire record label: form a business, register songs so royalties arrive, plan releases, write bios, build a press kit, pitch venues and playlists, post every day and keep the money straight. Most artists don't have a team, and most of that work never gets done.</p>
      <p>Artispreneur is the <strong>Agent of Record</strong> for independent artists, labels and managers. You log in, meet your agent, and run your career like an on-demand label, from first release to full catalog.</p>
      <p>The Label Team was built from <strong>{postings_total} real job postings</strong> at labels and music companies such as Warner, Universal, Sony, The Orchard and AWAL. Each posting's responsibilities became that agent's skills, so the team covers the jobs real labels actually hire for.</p>
      <p>Every agent follows the same rules: never invent facts or numbers, show where each claim came from, and ask before posting, sending or publishing anything.</p>
    </div>
    <blockquote>“A business that works as hard as you do.”<cite>Artispreneur's promise to artists</cite></blockquote>
  </div>
  <div class="values">
    <div><h4>Quality</h4><p>Outputs worth putting your name on.</p><p class="q">Is it quality work?</p></div>
    <div><h4>Professionalism</h4><p>Delivered and presented like a real label.</p><p class="q">Does it look professional?</p></div>
    <div><h4>Accessible</h4><p>The industry, brought closer. No jargon without an explanation.</p><p class="q">Can any artist use it?</p></div>
    <div><h4>Effective</h4><p>Built to produce results, not noise.</p><p class="q">Does it produce a result?</p></div>
    <div><h4>Fun</h4><p>It is already hard out here.</p><p class="q">Is it enjoyable to use?</p></div>
  </div>
</div></section>

<section class="chapter" id="how"><div class="wrap">
  <header><p class="eyebrow">How it works</p><h2>One manager, many specialists</h2><p>Artists talk to one agent. That agent brings in the right specialist, runs the right skill, and saves the finished work where the artist can find it.</p></header>
  <div class="flow">
    <div><h4>You</h4><p>Ask in plain words: “Help me release my single in six weeks.”</p></div>
    <div><h4>Artie</h4><p>Your AI manager. Knows your story, breaks the goal into steps and picks one next win.</p></div>
    <div><h4>A team</h4><p>Press, Release, Business, Booking, Content or Outreach takes the task.</p></div>
    <div><h4>A skill</h4><p>A step-by-step playbook that finishes the job the right way.</p></div>
    <div><h4>Your Vault</h4><p>The finished EPK, plan or contract is saved and ready to use.</p></div>
  </div>
  <dl class="glossary">
    <div><dt>Agent</dt><dd>An AI team member with one job title, like Booking Manager. It knows what it owns and who to hand work to.</dd></div>
    <div><dt>Skill</dt><dd>A packaged job with a clear result, like “Register with a PRO.” It asks the right questions and delivers a finished document.</dd></div>
    <div><dt>Tool</dt><dd>Something an agent uses to act, like the industry directory search or the split calculator.</dd></div>
  </dl>
</div></section>

<section class="chapter" id="built"><div class="wrap">
  <header><p class="eyebrow">Structure</p><h2>How it's built</h2><p>Every skill and every agent follows the same blueprint. That's why they work together, and why any of them can be downloaded and used in another AI tool.</p></header>
  <div class="anatomy">
    <div class="anat">
      <h3>Anatomy of a skill</h3>
      <p class="anat-lede">A skill is one finished job, written down so an AI does it the same careful way every time. Each one has eight parts. You'll see all eight on its one-sheet in the Skill Book.</p>
      <dl class="parts">
        <div><dt>Tagline</dt><dd>The promise, in one line.</dd></div>
        <div><dt>What we'll ask you</dt><dd>The facts it needs from you. It reads your Vault first and only asks for what's missing.</dd></div>
        <div><dt>How it works</dt><dd>The steps, in order.</dd></div>
        <div><dt>What you get</dt><dd>The finished deliverables.</dd></div>
        <div><dt>Guardrails</dt><dd>Rules it can't break, like never inventing stats or credits.</dd></div>
        <div><dt>Tools</dt><dd>What it uses to act: documents, the directory, the claim checker.</dd></div>
        <div><dt>Playbook</dt><dd>The private, detailed instructions the agent follows.</dd></div>
        <div><dt>Starter prompt</dt><dd>The sentence that kicks it off in chat.</dd></div>
      </dl>
    </div>
    <div class="anat">
      <h3>Anatomy of an agent</h3>
      <p class="anat-lede">An agent is a team member with one job title. It's described in a handful of plain files, so a person can read exactly what it does.</p>
      <dl class="parts">
        <div><dt>Soul</dt><dd>Who it is: its mission, how it thinks and what it will never do.</dd></div>
        <div><dt>Skills</dt><dd>The jobs it owns, each as a step-by-step playbook.</dd></div>
        <div><dt>Tools</dt><dd>The software it uses, with free starter options.</dd></div>
        <div><dt>Hand-offs</dt><dd>Who it passes work to, and when.</dd></div>
        <div><dt>References</dt><dd>The real job postings and reading it was built from.</dd></div>
        <div><dt>Manifest</dt><dd>The same agent as data, so apps like n8n or LangChain can run it.</dd></div>
      </dl>
    </div>
  </div>

  <h3 class="sub">What happens when you run a skill</h3>
  <ol class="run">
    <li><b>You ask.</b> Pick a skill in the Shop, or just say what you need. Artie matches it to a skill.</li>
    <li><b>Access check.</b> Members can run every skill. Otherwise it checks for a purchase or a free preview.</li>
    <li><b>The right team takes it.</b> Press, Release, Business and the rest each specialize in their own skills.</li>
    <li><b>The playbook loads.</b> The agent loads that skill's instructions only when needed, which keeps it focused.</li>
    <li><b>It asks what's missing.</b> It already knows your profile, so you're never asked the same thing twice.</li>
    <li><b>It does the work.</b> It follows the steps and uses tools like the directory or the split calculator.</li>
    <li><b>It checks the facts.</b> Any claim without a source gets removed. It never invents numbers.</li>
    <li><b>You get the result.</b> The deliverable is saved to your Library and Vault. Nothing is posted or sent without your OK.</li>
  </ol>

  <h3 class="sub">Where everything lives</h3>
  <p class="anat-lede">For anyone building on Artispreneur, these are the folders behind this guide.</p>
  <div class="tree"><pre>artispreneur.com/
├─ lib/products.ts              Artist Shop list: names, groups, prices
├─ lib/skills/                  Each skill's full package (steps, guardrails, playbook)
├─ lib/desks/config.ts          The {len(desks)} teams inside the app
├─ lib/downloads/catalog.ts     What's for sale as a download
├─ agents/
│  ├─ agents/                   The {N_CORE} Artist Team agents (Artie + specialists)
│  ├─ skills/&lt;skill&gt;/           SKILL.md + manifest.json for every skill
│  ├─ label-team/&lt;agent&gt;/       SOUL, SKILLS, TOOLS, REFERENCES, agent.json
│  ├─ tools/                    The {len(TOOLS)} agent tools
│  ├─ manifests/                Agent and skill registries, routing and safety rules
│  └─ adapters/                 Setups for Claude, ChatGPT, AWS and ROSTR
├─ artispreneur-epk-agent/      EPK Agent Pro: {len(EPK_PIPELINE)} sub-agents, {len(epk_skills)} skills, templates
└─ .agents/skills/              The {len(BUILDER)} builder skills</pre></div>
</div></section>

<section class="chapter" id="team"><div class="wrap">
  <header><p class="eyebrow">The Artist Team · {N_CORE} agents</p><h2>Your management team</h2><p>Artie runs point and hands work to {N_CORE - 1} specialists. Each one can also be downloaded and used inside Claude, ChatGPT or other AI tools.</p></header>
  <div class="agents">{''.join(core_cards)}</div>
  <h3 class="desks-title">The {len(desks)} teams inside the app</h3>
  <div class="desks">{''.join(desk_rows)}</div>
</div></section>

<section class="chapter" id="epk"><div class="wrap">
  <header><p class="eyebrow">Flagship agent</p><h2>EPK Agent Pro</h2><p>Our most complete agent, and the Grok Bot competition winner. It turns an artist's links and uploads into a booking-ready electronic press kit, using {len(EPK_PIPELINE)} sub-agents that each do one step.</p></header>
  <div class="flag">
    <div class="flag-head"><div><h3>From links to a finished press kit</h3><p>Every claim is checked against a source. Anything that can't be backed up is left out, not guessed.</p></div><div class="price">{FLAGSHIP_PRICE}<small>one-time download</small></div></div>
    <ol class="pipeline">{pipeline}</ol>
    <p class="flag-foot"><strong>{len(epk_skills)} skills inside:</strong> {epk_skill_list}. <strong>{len(epk_templates)} templates:</strong> {epk_template_list}.</p>
  </div>
</div></section>

<section class="chapter" id="shop"><div class="wrap">
  <header><p class="eyebrow">The Artist Shop · {N_SKILLS} skills</p><h2>Every job the agents can finish</h2><p>Each skill is a finished job, listed with the hands-on time it takes. Skills marked <span class="pill">Start here</span> are the {len(flagship)} recommended first steps. Tap any skill to see what you get.</p></header>
  <div class="finder" role="search">
    <label for="find" class="eyebrow">Find</label>
    <input id="find" type="search" placeholder="Try “royalties”, “EPK” or “booking”" autocomplete="off">
    <output id="found" for="find" aria-live="polite"></output>
  </div>
  <div class="sides" id="shop-list">{''.join(group_blocks)}</div>
</div></section>

<section class="chapter" id="book"><div class="wrap">
  <header><p class="eyebrow">The Skill Book · {len(book)} one-sheets</p><h2>One branded page per skill</h2><p>Flip through every skill like a deck. Each one-sheet shows what it does, what it needs from you, how it works and the exact prompt that starts it. Use the arrows, your arrow keys or the list.</p></header>
  <div class="book" id="book-viewer" tabindex="-1">
    <div class="book-bar">
      <button type="button" class="nav" id="prev" aria-label="Previous skill">←</button>
      <label for="pick" class="sr">Choose a skill</label>
      <select id="pick">{skill_options}</select>
      <output id="pos" for="pick">1 / {len(book)}</output>
      <button type="button" class="nav" id="next" aria-label="Next skill">→</button>
    </div>
    {''.join(sheets)}
  </div>
</div></section>

<section class="chapter" id="label"><div class="wrap">
  <header><p class="eyebrow">The Label Team · {N_LABEL} agents · {len(departments)} departments</p><h2>Run your own record label</h2><p>A full label staff as AI agents, from the Label Manager down to the Street Team Rep. Switch on the agents for the jobs you can't staff yet. The search box above filters this list too.</p></header>
  <div class="solo"><h3>Starting solo? Turn these seven on first.</h3><p>Label Manager, Release Operations Manager, Marketing Manager, Social Content Creator, Business Affairs &amp; Contracts Manager, Rights &amp; Catalog Administrator and Royalty Accountant cover the core of releasing music as a label. Add the rest as the roster grows.</p></div>
  <div class="depts" id="label-list">{''.join(dept_blocks)}</div>
</div></section>

<section class="chapter" id="toolkit"><div class="wrap">
  <header><p class="eyebrow">Behind the scenes</p><h2>The builder's toolkit</h2><p>These skills and tools aren't sold to artists. They're what the agents use to act, and what the Artispreneur team uses to build and grow the product.</p></header>
  <div class="kit">
    <div><h3>Agent tools · {len(TOOLS)}</h3><ul>{tool_rows}</ul></div>
    <div><h3>Builder skills · {len(BUILDER)}</h3><ul>{builder_rows}</ul></div>
  </div>
  <div class="aside">
    <p><strong>Works anywhere.</strong> Agents ship with ready-made setups for Claude Projects, ChatGPT Custom GPTs, AWS AgentCore and the ROSTR runtime.</p>
    <p><strong>Agent-only playbooks.</strong> {len(library_only)} more skills live in the agent library but not in the Shop: {library_only_list}.</p>
    <p><strong>On the roadmap.</strong> The agent inventory also lists {len(roadmap)} engines that aren't in the codebase yet: {roadmap_list}.</p>
  </div>
</div></section>

<section class="chapter" id="pricing"><div class="wrap">
  <header><p class="eyebrow">Pricing &amp; access</p><h2>Free to run. Yours to keep.</h2><p>Skills run free for signed-in members. Taking an agent or skill into your own AI tools is a one-time download.</p></header>
  <div class="plans">
    <div class="plan"><h3>Free</h3><div class="amt">$0</div><p>Artist profile, business registration wizard, the industry directory and Academy previews.</p></div>
    <div class="plan plan--main"><h3>All-Access</h3><div class="amt">$9.99<small> / month</small></div><p>All 7 team agents, every Artist Shop skill, directory CSV export and the full Academy. Cancel anytime.</p></div>
    <div class="plan"><h3>Label</h3><div class="amt">$99<small> / artist seat / month</small></div><p>For labels, managers and producers: roster dashboard, team seats and combined royalty reports.</p></div>
  </div>
  <div class="downloads"><table>
    <thead><tr><th>Download</th><th>What's inside</th><th>Price</th></tr></thead>
    <tbody>
      <tr><td>Complete library</td><td>Every agent, including EPK Agent Pro, and all {N_SKILLS} skills</td><td class="p">{LIBRARY_PRICE}</td></tr>
      <tr><td>EPK Agent Pro</td><td>The flagship press kit agent with {len(EPK_PIPELINE)} sub-agents</td><td class="p">{FLAGSHIP_PRICE}</td></tr>
      <tr><td>Any Artist Team agent</td><td>One of the {N_CORE} agents above</td><td class="p">{AGENT_PRICE}</td></tr>
      <tr><td>Any single skill</td><td>One Artist Shop skill as a plug-in</td><td class="p">$9</td></tr>
      <tr><td>Directory download</td><td>Full CSV of verified industry contacts</td><td class="p">$19.99</td></tr>
    </tbody>
  </table></div>
</div></section>

<footer class="end"><div class="wrap">
  <img src="{LOGO}" alt="">
  <div><b>Art Means Business.</b>Artispreneur Agents &amp; Skills Guide, as of {AS_OF}. Generated from the codebase by <code>scripts/build-agents-skills-guide.py</code>. Sources: <code>lib/products.ts</code>, <code>lib/skills/</code>, <code>lib/downloads/catalog.ts</code>, <code>agents/</code>, <code>artispreneur-epk-agent/</code>.</div>
</div></footer>

<script>
(() => {{
  const input = document.getElementById("find");
  const out = document.getElementById("found");
  const items = [...document.querySelectorAll("[data-search]")];
  const groups = [...document.querySelectorAll("[data-group]")];
  const total = items.length;
  const run = () => {{
    const q = input.value.trim().toLowerCase();
    let shown = 0;
    for (const el of items) {{
      const hit = !q || el.dataset.search.includes(q);
      el.toggleAttribute("data-hide", !hit);
      if (hit) shown++;
    }}
    for (const g of groups) {{
      g.toggleAttribute("data-hide", !!q && !g.querySelector("[data-search]:not([data-hide])"));
    }}
    out.textContent = q ? `${{shown}} of ${{total}} match` : `${{total}} agents and skills`;
  }};
  input.addEventListener("input", run);
  run();

  // Skill Book: one one-sheet visible at a time
  const viewer = document.getElementById("book-viewer");
  const sheets = [...viewer.querySelectorAll(".sheet")];
  const pick = document.getElementById("pick");
  const pos = document.getElementById("pos");
  let cur = 0;
  const show = (i, scroll) => {{
    cur = (i + sheets.length) % sheets.length;
    sheets.forEach((s, n) => (s.hidden = n !== cur));
    pick.value = String(cur);
    pos.textContent = `${{cur + 1}} / ${{sheets.length}}`;
    if (scroll) viewer.scrollIntoView({{ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }});
  }};
  document.getElementById("prev").addEventListener("click", () => show(cur - 1));
  document.getElementById("next").addEventListener("click", () => show(cur + 1));
  pick.addEventListener("change", () => show(Number(pick.value)));
  viewer.addEventListener("keydown", (e) => {{
    if (e.target === pick) return;
    if (e.key === "ArrowLeft") show(cur - 1);
    if (e.key === "ArrowRight") show(cur + 1);
  }});
  const openFromHash = (hash) => {{
    const i = sheets.findIndex((s) => "#" + s.id === hash);
    if (i >= 0) {{ show(i, true); return true; }}
    return false;
  }};
  document.addEventListener("click", (e) => {{
    const a = e.target.closest('a[href^="#skill-"]');
    if (a && openFromHash(a.getAttribute("href"))) {{ e.preventDefault(); viewer.focus({{ preventScroll: true }}); }}
  }});
  window.addEventListener("hashchange", () => openFromHash(location.hash));
  openFromHash(location.hash);

  // Copy starter prompts
  viewer.addEventListener("click", async (e) => {{
    const btn = e.target.closest(".copy");
    if (!btn) return;
    const text = btn.dataset.copy;
    try {{
      await navigator.clipboard.writeText(text);
      btn.textContent = "Copied";
    }} catch {{
      const p = btn.parentElement.querySelector(".starter-text");
      const r = document.createRange(); r.selectNodeContents(p);
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
      btn.textContent = "Selected, press copy";
    }}
    setTimeout(() => (btn.textContent = "Copy prompt"), 1800);
  }});
}})();
</script>
"""

# ---------------------------------------------------------------- csv

rows = []
for a in core:
    rows.append(["Agent", "Artist Team", a["name"], a["slug"], a["area"], a["blurb"], f"{AGENT_PRICE} download", f"agents/agents/{a['slug']}"])
rows.append(["Agent", "Flagship", "EPK Agent Pro", "epk-agent-pro", "Press & Media", "Full EPK agent system with 11 sub-agents, 11 skills and 5 templates.", f"{FLAGSHIP_PRICE} download", "artispreneur-epk-agent"])
for sid, label, desc in EPK_PIPELINE:
    rows.append(["Sub-agent", "EPK Agent Pro", label, sid, "Press & Media", desc, "Included in EPK Agent Pro", f"artispreneur-epk-agent/subagents/{sid}.md"])
for r in roster:
    rows.append(["Agent", "Label Team", r["name"], r["id"], r["department"], r["tagline"], "Free in repo", f"agents/label-team/{r['id']}"])
for k, d in desks.items():
    rows.append(["Team (desk)", "App", d["name"], k, "", d["tagline"], "All-Access", "lib/desks/config.ts"])
for g, _ in GROUP_ORDER:
    for p in groups[g]:
        rows.append([
            "Skill", "Artist Shop" + (" (Start here)" if p["flagship"] else ""), p["name"], p["slug"], g,
            p.get("tagline") or p["blurb"], f"{access_label(p)} · {DOWNLOAD_LABEL}", f"agents/skills/{p['slug']}",
        ])
for s in library_only:
    rows.append(["Skill", "Agent library only", s.replace("-", " ").title(), s, "", "Agent playbook, not sold in the Shop.", "Internal", f"agents/skills/{s}"])
for sid, n, d in BUILDER:
    rows.append(["Skill", "Builder toolkit", n, sid, "", d, "Internal", f".agents/skills/{sid}"])
for tid, n, d in TOOLS:
    rows.append(["Tool", "Agent tools", n, tid, "", d, "Internal", f"agents/tools/{tid.replace('_', '-')}.md"])

os.makedirs(OUT_DIR, exist_ok=True)
with open(os.path.join(OUT_DIR, "index.html"), "w", encoding="utf-8") as f:
    f.write(PAGE)
with open(os.path.join(OUT_DIR, "inventory.csv"), "w", encoding="utf-8", newline="") as f:
    w = csv.writer(f)
    w.writerow(["type", "collection", "name", "id", "area", "what_it_does", "access", "source"])
    w.writerows(rows)

print(f"agents={N_AGENTS} core={N_CORE} label={N_LABEL} skills={N_SKILLS} desks={len(desks)} "
      f"roadmap={len(roadmap)} library_only={len(library_only)} csv_rows={len(rows)}")
