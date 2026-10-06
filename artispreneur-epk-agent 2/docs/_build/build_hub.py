#!/usr/bin/env python3
"""Build the branded docs hub: docs/index.html (standalone) from the POP docs, diagrams, QA report and fixture renders.

Usage:  python docs/_build/build_hub.py [--fragment out.html]
--fragment also writes a body-only version (no doctype/html/head/body) for publishing as a claude.ai Artifact.
Needs: python-markdown (pip install markdown).
"""
from __future__ import annotations

import base64
import html
import json
import re
import sys
from pathlib import Path

import markdown

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"


def b64(p: Path, mime: str) -> str:
    return f"data:{mime};base64," + base64.b64encode(p.read_bytes()).decode()


def md(path: Path) -> str:
    t = path.read_text(encoding="utf-8")
    t = re.sub(r"^!\[Artispreneur\]\([^)]*\)\s*\n", "", t)  # logo line: the hub has its own header
    return markdown.markdown(t, extensions=["tables", "fenced_code", "sane_lists"])


DOCS_LIST = [
    ("intent", "Intent brief", "00-intent-brief.md", "What was asked, read through PAL, and the result in one line."),
    ("jtbd", "Jobs to be done", "01-jtbd.md", "Who hires the kit, for what, and how we know it worked."),
    ("kpi", "KPIs and tracking", "02-kpi-tracking.md", "North star, KPI tree, reporting cadence and P&L owner."),
    ("master", "Project master doc", "03-project-master-doc.md", "All 14 sections: stack, deploy, testing, tools, next steps."),
    ("prd", "PRD", "04-prd.md", "Problem, solution, scope, success criteria, risks."),
    ("build", "Build guide", "05-build-guide.md", "PreD to D4 with checkboxes, commands and done-when tests."),
    ("handoff", "Execution handoff", "06-execution-handoff.md", "The copy-paste prompt for the coding agent, with guardrails."),
    ("qa", "QA report", "qa/qa-report.md", "Jev verdicts for the fixtures and the backend, stated as verified."),
]
DIAGRAMS = [
    ("01-system-architecture", "System architecture", "Callers, n8n, the service, the engine, the Writer and Supabase."),
    ("02-run-flow-gates", "Run flow and gates", "Six stages in computing order and what each gate does on failure."),
    ("03-one-must-act-jev-loop", "One Must Act + Jev loop", "Foundation first, multipliers second, judged every build."),
    ("04-sequence-intake-to-publish", "Intake to publish", "Who calls whom, from the form to the public kit link."),
    ("05-data-model", "Data model", "The epk.v1 state stored in epk_submissions."),
]

CSS = """
/* Layout: one reading column with a sticky section index on wide screens; brand tokens from the Artispreneur guide. */
:root{
  --red:#C0272D; --gold:#F5C100; --white:#FFFFFF; --ink:#1A1A1A; --gray:#4A4A4A; --parch:#F9F6EF; --tint:#FFF8D6;
  --display:'Playfair Display',Georgia,'Times New Roman',serif; --body:'Inter',Arial,Helvetica,sans-serif; --mono:'JetBrains Mono',ui-monospace,Menlo,monospace;
  color-scheme:light;
}
*{box-sizing:border-box}
body{margin:0;background:var(--white);color:var(--ink);font:16px/1.6 var(--body);padding-inline:16px}
a{color:var(--red)}
a:focus-visible,summary:focus-visible{outline:2px solid var(--red);outline-offset:2px}
.wrap{max-width:1120px;margin:0 auto}
header.top{display:flex;align-items:center;gap:16px;padding-block:20px;border-bottom:1px solid var(--gold);flex-wrap:wrap}
header.top img{width:56px;height:56px}
.brand{font-family:var(--display);font-weight:700;font-size:20px}
.tag{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--gray)}
.hero{padding-block:40px 24px;display:grid;grid-template-columns:3fr 2fr;gap:32px;align-items:center}
.hero h1{font-family:var(--display);font-size:clamp(34px,5vw,52px);line-height:1.08;margin:8px 0 12px;text-wrap:balance}
.hero h1 em{font-style:normal;color:var(--red)}
.hero p{font-size:18px;max-width:58ch;margin:0}
.kicker{font-size:12px;letter-spacing:.08em;text-transform:uppercase;font-weight:700;color:var(--red)}
.status{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;padding-block:8px 32px}
.st{border-top:2px solid var(--gold);padding-top:10px;min-width:0}
.st b{display:block;font-family:var(--display);font-size:24px;font-variant-numeric:tabular-nums}
.st>span{font-size:13px;color:var(--gray)}
.pill{font-family:var(--body);display:inline-block;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;border-radius:999px;padding:2px 8px;margin-left:6px;vertical-align:middle}
.pass{background:var(--ink);color:var(--white)} .warn{background:var(--tint);color:var(--ink);border:1px solid var(--gold)} .stop{background:var(--red);color:var(--white)}
.layout{display:grid;grid-template-columns:220px 1fr;gap:40px;padding-block:16px 64px}
nav.toc{position:sticky;top:env(safe-area-inset-top,0px);align-self:start;padding-top:8px}
nav.toc a{display:block;color:var(--ink);text-decoration:none;font-size:14px;padding:5px 0;border-bottom:1px solid var(--parch)}
nav.toc a:hover{color:var(--red)}
nav.toc .label{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--gray);margin:16px 0 4px}
main{min-width:0}
section.block{padding-block:8px 32px;border-bottom:1px solid var(--parch)}
h2.sec{font-family:var(--display);font-size:30px;margin:24px 0 6px;text-wrap:balance}
.lede{color:var(--gray);margin:0 0 18px;max-width:65ch}
.panel{background:var(--parch);border:1px solid var(--gold);border-radius:8px;padding:20px;min-width:0}
.cmd{background:var(--ink);color:var(--white);font-family:var(--mono);font-size:13px;border-radius:8px;padding:14px 16px;overflow-x:auto;white-space:pre}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:20px}
.kit{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}
.kit figure{margin:0;min-width:0}
.kit img{border:1px solid var(--gold);border-radius:6px;display:block;width:100%}
figcaption{font-size:13px;color:var(--gray);margin-top:6px}
.diagram{margin:0 0 28px}
.diagram .frame{border:1px solid var(--gold);border-radius:8px;padding:12px;overflow-x:auto;background:var(--white)}
.diagram img{max-width:none;height:auto;display:block}
.diagram h3{font-family:var(--display);font-size:20px;margin:0 0 2px}
details.doc{border:1px solid var(--gold);border-radius:8px;margin:0 0 12px;background:var(--white)}
details.doc>summary{cursor:pointer;padding:14px 18px;list-style:none;display:flex;justify-content:space-between;gap:12px;align-items:baseline}
details.doc>summary::-webkit-details-marker{display:none}
details.doc>summary b{font-family:var(--display);font-size:19px}
details.doc>summary span{color:var(--gray);font-size:14px}
details.doc[open]>summary{border-bottom:1px solid var(--gold);background:var(--parch)}
.docbody{padding:4px 18px 18px;min-width:0}
.docbody h1{font-family:var(--display);font-size:26px;text-wrap:balance}
.docbody h2{font-family:var(--display);font-size:21px;margin-top:26px}
.docbody h3{font-size:16px}
.docbody table{border-collapse:collapse;font-size:14px;width:100%;margin:10px 0}
.docbody .tw{overflow-x:auto}
.docbody th{text-align:left;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--gray);border-bottom:2px solid var(--gold);padding:6px 8px}
.docbody td{border-bottom:1px solid var(--parch);padding:6px 8px;vertical-align:top}
.docbody code{font-family:var(--mono);font-size:13px;background:var(--parch);padding:1px 4px;border-radius:4px}
.docbody pre{background:var(--ink);color:var(--white);padding:14px;border-radius:8px;overflow-x:auto}
.docbody pre code{background:none;color:inherit}
.docbody blockquote{margin:0;border-left:2px solid var(--gold);background:var(--tint);padding:8px 14px}
.docbody img{display:none}
footer.bottom{border-top:1px solid var(--gold);padding-block:20px 32px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;font-size:13px;color:var(--gray)}
@media (max-width:860px){.hero,.grid2,.layout{grid-template-columns:1fr}.status,.kit{grid-template-columns:1fr 1fr}nav.toc{position:static}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
"""


def build(fragment: bool) -> str:
    logo = b64(ROOT / "assets" / "brand" / "artispreneur_logo_96.png", "image/png")
    nova_q = json.loads(next((ROOT / "examples" / "nova-reyes-fixture" / "output").glob("*_qa.json")).read_text())
    pat_q = json.loads(next((ROOT / "examples" / "pat-dia" / "output").glob("*_qa.json")).read_text())
    shots = []
    for label, p in (("Fixture · General", "examples/nova-reyes-fixture/output/inspect/pdf-general-1.png"),
                     ("Fixture · Booking (rider, terms)", "examples/nova-reyes-fixture/output/inspect/pdf-booking-4.png"),
                     ("Fixture · Brand (audience score)", "examples/nova-reyes-fixture/output/inspect/pdf-brand-3.png"),
                     ("Pat Dia · preview (stops at G1 + G6)", "examples/pat-dia/output/inspect/pdf-general-1.png")):
        f = ROOT / p
        if f.exists():
            shots.append(f'<figure><img src="{b64(f, "image/png")}" alt="{html.escape(label)} page rendered by the agent"><figcaption>{html.escape(label)}</figcaption></figure>')
    diagrams = "".join(
        f'<div class="diagram" id="d-{k}"><h3>{html.escape(t)}</h3><p class="lede">{html.escape(d)}</p><div class="frame">'
        f'<img src="{b64(DOCS / "diagrams" / (k + ".svg"), "image/svg+xml")}" alt="{html.escape(t)} diagram"></div></div>' for k, t, d in DIAGRAMS)
    docs = ""
    for k, t, f, d in DOCS_LIST:
        body = md(DOCS / f).replace("<table>", '<div class="tw"><table>').replace("</table>", "</table></div>")
        docs += f'<details class="doc" id="doc-{k}"{" open" if k == "intent" else ""}><summary><b>{html.escape(t)}</b><span>{html.escape(d)}</span></summary><div class="docbody">{body}</div></details>'
    g = lambda q: " ".join(v for v in q["gates"].values())  # noqa: E731
    toc = ('<div class="label">Start</div><a href="#overview">Overview</a><a href="#quickstart">Quick start</a><a href="#kit">The kit</a>'
           '<div class="label">Diagrams</div>' + "".join(f'<a href="#d-{k}">{html.escape(t)}</a>' for k, t, _ in DIAGRAMS)
           + '<div class="label">POP documents</div>' + "".join(f'<a href="#doc-{k}">{html.escape(t)}</a>' for k, t, _, _ in DOCS_LIST))
    content = f"""<title>Artispreneur EPK Agent</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Playfair+Display:wght@600;700&family=JetBrains+Mono&display=swap">
<style>{CSS}</style>
<div class="wrap">
<header class="top"><img src="{logo}" alt="Artispreneur logo"><div><div class="brand">Artispreneur</div><div class="tag">Art Means Business.</div></div></header>
<section class="hero" id="overview"><div><p class="kicker">Official backend agent · spec v1.0</p>
<h1>The EPK Agent turns an artist's intake into a kit a booker <em>trusts</em>.</h1>
<p>Code decides every fact, number, order and layout. A model writes words only inside fixed slots, and every sentence cites a fact. Same intake, same kit, every time, in four audience views.</p></div>
<div class="panel"><p class="kicker">Every run</p><p style="margin:6px 0 0">Snapshot → stages 1–5 with gates G1–G6 → One Must Act plan → Writer → render 4 views and 4 PDFs → G7 and Jev QA verdict → ready, or a precise list of what's missing.</p></div></section>
<div class="status">
<div class="st"><b>14 / 14</b><span>engine self-tests, including the spec's Pat Dia check</span></div>
<div class="st"><b>ready<span class="pill pass">{nova_q['verdict']}</span></b><span>fictional fixture, all 7 gates pass</span></div>
<div class="st"><b>needs input<span class="pill stop">G1 · G6</span></b><span>Pat Dia: confirm email, statement, 2 facts, Q-WRITE / rates</span></div>
<div class="st"><b>WARN<span class="pill warn">backend</span></b><span>5 hard-coded model ids in n8n (Build Guide D2.4)</span></div>
</div>
<div class="layout"><nav class="toc" aria-label="Sections">{toc}</nav><main>
<section class="block" id="quickstart"><h2 class="sec">Quick start</h2><p class="lede">Run the whole pipeline on a submission. Python 3.10+; Playwright for PDFs.</p>
<div class="cmd">python scripts/test_agent.py
python scripts/build.py examples/nova-reyes-fixture/submission.json --out out/nova --inspect
python scripts/writer.py my-artist.json --prompt     # the only model step; any LLM
python scripts/writer.py my-artist.json --save reply.json
python scripts/build.py my-artist.json --out out/my-artist</div>
<div class="grid2" style="margin-top:20px"><div class="panel"><p class="kicker">Seven files per run</p><p style="margin:6px 0 0">One HTML with Booking, Media, Brand and General views · four Letter PDFs (max 4 pages each) · the brief · the discography CSV. Plus state, plan, QA and response files.</p></div>
<div class="panel"><p class="kicker">Never</p><p style="margin:6px 0 0">A number from a model · invented quotes or shows · fees without opt-in · publishing without the artist's approval · guessing a conflict.</p></div></div></section>
<section class="block" id="kit"><h2 class="sec">The kit</h2><p class="lede">First pages as rendered by the agent in the official Artispreneur theme. The artwork in the fixture is a placeholder.</p><div class="kit">{''.join(shots)}</div></section>
<section class="block"><h2 class="sec">Diagrams</h2><p class="lede">Mermaid sources live in docs/diagrams next to these renders.</p>{diagrams}</section>
<section class="block"><h2 class="sec">POP documents</h2><p class="lede">The full project package. Open any document to read it.</p>{docs}</section>
</main></div>
<footer class="bottom"><span>Artispreneur EPK Agent v1.0.0 · One Must Act · Jev QA · ROSTR</span><span>Built with Artispreneur · Art Means Business.</span></footer>
</div>"""
    if fragment:
        return content
    head, rest = content.split("<style>", 1)
    return ('<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n'
            + head + "<style>" + rest.split("</style>", 1)[0] + "</style></head><body>" + rest.split("</style>", 1)[1] + "</body></html>")


if __name__ == "__main__":
    (DOCS / "index.html").write_text(build(False), encoding="utf-8")
    if "--fragment" in sys.argv:
        Path(sys.argv[sys.argv.index("--fragment") + 1]).write_text(build(True), encoding="utf-8")
    print("wrote", DOCS / "index.html")
