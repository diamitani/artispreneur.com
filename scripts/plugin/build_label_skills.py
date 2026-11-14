"""Converts the 42 Label Team agents (agents/label-team/<id>/) into portable skills.

Usage (from the repo root):
    python3 scripts/plugin/build_label_skills.py          write plugins/artispreneur/skills/label-*
    python3 scripts/plugin/build_label_skills.py --check  exit 1 if the committed files are stale


One skill per role (slug label-<id>) so the skill list stays scannable, with every
playbook inside it as references/NN-<slug>.md (progressive disclosure). A router
skill (label-team) explains the roster and points to the right role.
Run through build.py; deterministic, no network.
"""
import json, os, re

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
BASE = f"{REPO}/agents/label-team"
SITE = "https://www.artispreneur.com"
VERSION = "2.0.0"

# Which professional-advice note each role carries.
NOTE_KIND = {
    "business-affairs-manager": "legal", "rights-administrator": "legal",
    "content-protection-specialist": "legal", "sync-licensing-manager": "legal",
    "brand-partnerships-manager": "legal", "artist-label-acquisitions": "legal",
    "publicist": "legal", "creator-viral-marketer": "legal",
    "royalty-accountant": "finance", "deal-valuation-analyst": "finance",
    "label-finance-manager": "tax",
}
NOTES = {
    "legal": "General information to help you prepare, not legal advice. For anything binding or disputed, have an entertainment attorney review it.",
    "tax": "General information and planning help, not tax, accounting, or legal advice. Rules change, so confirm with a CPA or tax professional.",
    "finance": "General information and planning help, not financial or accounting advice. Every figure is an estimate built from the numbers you provide.",
}
ALWAYS = [
    "Label every estimate as an ESTIMATE and show the formula or assumption behind it.",
    "Never ask for passwords, Social Security numbers, bank logins, or card numbers. The label owner enters those on official sites themselves.",
    "Draft first. Never claim anything was filed, registered, sent, posted, uploaded, signed, or paid. The label owner takes every outside action.",
]


def slug_for(agent_id):
    return agent_id if agent_id.startswith("label-") else f"label-{agent_id}"


def _section(text, head):
    m = re.search(rf"^## {re.escape(head)}\n(.*?)(?=^## |\Z)", text, re.M | re.S)
    return m.group(1).strip() if m else ""


def _bullets(block):
    return [l[2:].strip() for l in block.splitlines() if l.startswith("- ")]


def _imperative(line):
    """Turn the first-person guardrails into instructions."""
    rules = [
        (r"^I never sign anything, spend money, or commit the label to a deal\. I draft, recommend and prepare; the label owner approves\.",
         "Never sign anything, spend money, or commit the label to a deal. Draft, recommend, and prepare; the label owner approves."),
        (r"^I don't invent numbers\. If I don't have real data \(streams, budgets, dates\), I ask for it or label my figure as an assumption\.",
         "Do not invent numbers. If real data (streams, budgets, dates) is missing, ask for it or label the figure as an assumption."),
        (r"^I never ", "Never "), (r"^I don't ", "Do not "), (r"^I only ", "Only "),
        (r"^I am not a lawyer and don't give legal advice\. I draft and flag;", "This role is not a lawyer and gives no legal advice. Draft and flag;"),
        (r"^I'm not a CPA\.", "This role is not a CPA."),
    ]
    for pat, rep in rules:
        new = re.sub(pat, rep, line)
        if new != line:
            line = new
            break
    return line.replace(" I only use it", " Use it only").replace("my figure", "the figure")


def _deagent(x):
    if isinstance(x, str):
        return re.sub(r"\bagents\b", "roles", re.sub(r"\bagent\b", "role", x))
    if isinstance(x, list):
        return [_deagent(i) for i in x]
    if isinstance(x, dict):
        return {k: _deagent(v) for k, v in x.items()}
    return x


def load():
    roster = json.load(open(f"{BASE}/roster.json"))
    out = []
    for r in roster:
        i = r["id"]
        d = f"{BASE}/{i}"
        soul = open(f"{d}/SOUL.md").read()
        skills_md = open(f"{d}/SKILLS.md").read()
        tools_md = open(f"{d}/TOOLS.md").read()
        refs_md = open(f"{d}/REFERENCES.md").read()
        aj = json.load(open(f"{d}/agent.json"))
        head, _, tail = skills_md.partition("## Try me")
        plays = []
        for n, title, b in re.findall(r"^## (\d+)\. (.+?)\n(.*?)(?=^## |\Z)", head, re.M | re.S):
            what = re.search(r"\*\*What it is:\*\*\s*(.+)", b).group(1).strip()
            steps = re.findall(r"^\d+\.\s+(.+)$", b.split("**How I do it:**")[1].split("**Deliverable:**")[0], re.M)
            deliver = re.search(r"\*\*Deliverable:\*\*\s*(.+)", b).group(1).strip()
            plays.append(dict(n=int(n), title=title.strip(), what=what, steps=steps, deliverable=deliver))
        try_me = re.findall(r'^- "(.+)"$', tail, re.M)
        out.append(dict(
            id=i, slug=slug_for(i), name=aj["name"], department=aj["department"], reports_to=aj["reports_to"],
            tagline=r["tagline"], mission=aj["mission"], postings=r["postings"],
            who=_section(soul, "Who I am"),
            think=_bullets(_section(soul, "How I think")), owns=_bullets(_section(soul, "What I own")),
            kpis=_bullets(_section(soul, "How I measure success")),
            voice=_section(soul, "Voice and working style"),
            guard=[_imperative(g) for g in _bullets(_section(soul, "Guardrails"))],
            handoffs=aj["handoffs"], plays=plays, try_me=try_me,
            inputs=_bullets(_section(tools_md, "Inputs I need from you")),
            outputs=_bullets(_section(tools_md, "Outputs I produce")),
            starter_stack=_section(tools_md, "Starter stack (zero-budget version)"),
            tools_md=tools_md, refs_md=refs_md,
        ))
    raw = {"tools_md", "refs_md"}
    return [{k: (v if k in raw else _deagent(v)) for k, v in a.items()} for a in out]


def pslug(title):
    return re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")


def cap(s, n):
    return s if len(s) <= n else s[: n - 1].rsplit(" ", 1)[0] + "…"


def description(a):
    titles = "; ".join((p["title"][0].lower() + p["title"][1:]) if p["title"][1:2].islower() else p["title"] for p in a["plays"])
    short = sorted(a["try_me"], key=len)[:2]
    triggers = " or ".join(f"\"{t.rstrip('.')}\"" for t in short)
    d = (f"Acts as the {a['name']} for a record label or an artist running their own label. {a['mission']} "
         f"Covers: {titles}. Use when the user asks for this role's work, for example {triggers}.")
    return cap(d, 1024)


def ref_name(a, p):
    return f"{p['n']:02d}-{pslug(p['title'])}.md"


def render_role(a, valid_slugs):
    desc = description(a)
    assert len(desc) <= 1024
    fm = ["---", f"name: {a['slug']}", f"description: {json.dumps(desc)}", "metadata:", "  author: Artispreneur",
          f"  version: \"{VERSION}\"", "  desk: Label Team", f"  group: {json.dumps(a['department'])}",
          f"  display_name: {json.dumps(a['name'])}", f"  website: {SITE}", "---", ""]
    tag = a["tagline"]
    rep = "the label owner" if a["reports_to"] == "owner" else f"`{slug_for(a['reports_to'])}`"
    b = [f"# {a['name']}", "", f"> {tag}",
         f"> *Label Team · {a['department']} · {len(a['plays'])} playbooks · reports to {rep}*", ""]
    b += ["## When to use", "", "- The user runs a label, or is an artist running their own, and needs this job done:"]
    b += [f"  - {o}" for o in a["owns"]]
    b += ["- The user pastes a request like the examples under **Start with**.", ""]
    b += ["## Ask first", "",
          "Read the label or artist profile first (`artist-profile.md`, or what is pasted in chat) and only ask for what is missing. Ask in one short batch. Needed from the user:", ""]
    b += [f"- {i}" for i in a["inputs"]] + [""]
    b += ["## How to think", "", "\n".join(f"- {t}" for t in a["think"]), "", f"Voice and working style (the role speaking): {a['voice']}", ""]
    b += ["## Workflow", "",
          "1. Match the request to one playbook below. If it spans several, run them in order and say so.",
          "2. Open that playbook's reference file and follow its steps. Do the work in the conversation; do not just restate the steps.",
          "3. Produce the named deliverable. Mark any missing fact `[CONFIRM]` instead of guessing.",
          "4. Run the quality checks, then end with one next action, an owner, and a date.", "",
          "### Playbooks", "", "| # | Playbook | What it is | Deliverable |", "|---|---|---|---|"]
    for p in a["plays"]:
        b.append(f"| {p['n']} | [{p['title']}](references/{ref_name(a, p)}) | {p['what']} | {p['deliverable']} |")
    b += ["", "Software this role uses (with free starter options) is in [references/tools.md](references/tools.md). "
          "The real job postings this role was built from are in [references/sources.md](references/sources.md).", ""]
    b += ["## Deliverables", "", "\n".join(f"- {o}" for o in a["outputs"]), "",
          "Save each deliverable as a Markdown file if file tools are available; otherwise present it in the conversation.", ""]
    b += ["## Quality checks (run before handing over)", "",
          "- [ ] Every step of the chosen playbook was done, and the named deliverable exists.",
          "- [ ] Every number comes from what the user supplied or is labeled an ESTIMATE with its formula.",
          "- [ ] Missing facts are marked `[CONFIRM]`; nothing is invented.",
          "- [ ] Anything involving money, signatures, or legal exposure is flagged for the label owner and, where needed, a professional.",
          "- [ ] The answer ends with one next action, an owner, and a date.", ""]
    guard = a["guard"] + ALWAYS
    b += ["## Guardrails", "", "\n".join(f"- {g}" for g in guard), ""]
    b += ["## Success measures", "", "\n".join(f"- {k}" for k in a["kpis"]), ""]
    hand = []
    for h in a["handoffs"]:
        t = slug_for(h["to"])
        assert t in valid_slugs, (a["id"], "bad handoff", h["to"])
        hand.append(f"- `{t}`: {h['when']}")
    b += ["## Hand-offs", "", "\n".join(hand), "- `label-team`: the full roster, if the work belongs to a role not listed here", ""]
    b += ["## Start with", ""] + [f"> {t}\n" for t in a["try_me"]]
    foot = ["---"]
    kind = NOTE_KIND.get(a["id"])
    if kind:
        foot += [NOTES[kind], ""]
    foot.append(f"*Artispreneur Label Team · Art Means Business · {SITE}*")
    return "\n".join(fm + b + foot) + "\n"


def render_playbook(a, p):
    steps = "\n".join(f"{i}. {s}" for i, s in enumerate(p["steps"], 1))
    return (f"# {a['name']} · Playbook {p['n']}: {p['title']}\n\n{p['what']}\n\n## Steps\n\n{steps}\n\n"
            f"## Deliverable\n\n{p['deliverable']}\n\n## Before you finish\n\n"
            "- Use only facts the user supplied; mark gaps `[CONFIRM]`.\n- Label estimates and show the formula.\n"
            "- End with one next action, an owner, and a date.\n- Hand off per the Hand-offs list in `../SKILL.md` when the work belongs to another role.\n")


def render_tools(a):
    body = a["tools_md"].split("\n", 1)[1].strip()
    return f"# {a['name']} · Tools\n\n{body}\n"


def render_sources(a):
    body = a["refs_md"].split("\n", 1)[1].strip()
    return f"# {a['name']} · Sources\n\n{body}\n"


def render_router(agents, valid_slugs):
    depts = {}
    for a in agents:
        depts.setdefault(a["department"], []).append(a)
    starters = ["label-manager", "release-operations-manager", "marketing-manager", "social-content-creator",
                "business-affairs-manager", "rights-administrator", "royalty-accountant"]
    by = {a["id"]: a for a in agents}
    total = sum(len(a["plays"]) for a in agents)
    desc = (f"Explain the Artispreneur Label Team, {len(agents)} record-label staff roles (label manager, A&R, marketing, publicist, royalty accountant, "
            "business affairs, and more) as skills, and route the user to the right role. Use when someone wants to run their own label, "
            "asks 'what does a record label do', 'who should handle X', or needs a job done that belongs to a label department.")
    fm = ["---", "name: label-team", f"description: {json.dumps(desc)}", "metadata:", "  author: Artispreneur",
          f"  version: \"{VERSION}\"", "  desk: Label Team", "  group: \"Label Team\"", "  display_name: \"Label Team\"",
          f"  website: {SITE}", "---", ""]
    b = ["# Label Team", "",
         f"> A full record-label staff as skills: {len(agents)} roles, {total} playbooks.",
         f"> *Label Team · {len(depts)} departments*", "",
         "Each role is one real music-industry job, built from the responsibilities in real job postings at labels, distributors, and music companies. "
         "Anyone can run their own label by switching on the roles for the jobs they cannot staff yet. Every role is draft-first: it prepares work for the label owner and never signs, spends, files, sends, or pays.", "",
         "## When to use", "", "- The user wants to start or run a label, or an artist wants label-level support.",
         "- The user asks who should handle a task, or what a label role does.",
         "- A request spans departments (a release needs distribution, marketing, and rights).", "",
         "## Ask first", "",
         "Read the label or artist profile first (`artist-profile.md`, or what is pasted in chat) and only ask for what is missing, in one short batch:", "",
         "- What is the next thing to finish: a release, a campaign, a deal, royalties, or a budget?",
         "- How big is the operation today (solo, small team), how many artists and releases, and what is the budget and deadline?",
         "- Which jobs does the owner already cover, so those roles can stay off?", "",
         "## Workflow", "",
         "1. Ask one question if unclear: what is the next thing to finish (a release, a campaign, a deal, royalties, a budget)?",
         "2. Pick the single best role from the roster below and run that role's skill. If the work spans roles, start with `label-manager` to set the plan, then hand off.",
         "3. When a role names a hand-off, say which role takes it and exactly what is being handed over.",
         "4. Solo label owners: start with the seven roles under **Starting solo**. Add the rest as the roster, releases, and revenue grow.", "",
         "## Starting solo", ""]
    for s in starters:
        a = by[s]
        b.append(f"- `{a['slug']}`: {a['name']}. {a['mission']}")
    b += ["", "## Full roster", ""]
    for dep, items in depts.items():
        b += [f"### {dep}", "", "| Skill | Role | What it does | Playbooks |", "|---|---|---|---|"]
        for a in items:
            b.append(f"| `{a['slug']}` | {a['name']} | {a['mission']} | {len(a['plays'])} |")
        b.append("")
    b += ["## Quality checks", "",
          "- [ ] The chosen role matches the job; spans are split across roles instead of forced into one.",
          "- [ ] The user knows which role handles each step and what the label owner must approve.", "",
          "## Guardrails", "",
          "- Never sign anything, spend money, or commit the label to a deal. Roles draft, recommend, and prepare; the label owner approves.",
          "- Legal, tax, and accounting questions are flagged to `label-business-affairs-manager` or `label-finance-manager` with a note to confirm with a licensed professional.",
          ] + [f"- {g}" for g in ALWAYS] + ["",
          "## Hand-offs", "", "- `label-manager`: set the plan, calendar, and budget across roles",
          "- `get-started`: the artist-side toolkit (48 skills) when the user is an artist, not a label owner", "",
          "## Start with", "", "> I'm starting my own label. Which roles do I switch on first, and what should each one do this month?", "",
          "---", NOTES["legal"], "", f"*Artispreneur Label Team · Art Means Business · {SITE}*"]
    return "\n".join(fm + b) + "\n"


def build(check=False):
    out_root = os.path.join(REPO, "plugins", "artispreneur", "skills")
    agents = load()
    valid = {a["slug"] for a in agents} | {"label-team"}
    files = {}
    for a in agents:
        d = os.path.join(out_root, a["slug"])
        files[os.path.join(d, "SKILL.md")] = render_role(a, valid)
        for p in a["plays"]:
            files[os.path.join(d, "references", ref_name(a, p))] = render_playbook(a, p)
        files[os.path.join(d, "references", "tools.md")] = render_tools(a)
        files[os.path.join(d, "references", "sources.md")] = render_sources(a)
    files[os.path.join(out_root, "label-team", "SKILL.md")] = render_router(agents, valid)
    stale = []
    for path, text in files.items():
        if check:
            if not os.path.exists(path) or open(path).read() != text:
                stale.append(os.path.relpath(path, REPO))
        else:
            os.makedirs(os.path.dirname(path), exist_ok=True)
            open(path, "w").write(text)
    if check:
        # a label-* skill folder with no source agent is also stale
        known = {os.path.join(out_root, a["slug"]) for a in agents} | {os.path.join(out_root, "label-team")}
        for name in sorted(os.listdir(out_root)):
            full = os.path.join(out_root, name)
            if name.startswith("label-") and os.path.isdir(full) and full not in known:
                stale.append(os.path.relpath(full, REPO) + " (no source agent)")
        if stale:
            print("STALE label skills:\n  " + "\n  ".join(stale[:20]))
            print("Run: python3 scripts/plugin/build_label_skills.py")
            raise SystemExit(1)
        print(f"label skills fresh: {len(agents)} roles, {sum(len(a['plays']) for a in agents)} playbooks")
    else:
        print(f"wrote {len(agents)} label roles + router, {sum(len(a['plays']) for a in agents)} playbooks")


if __name__ == "__main__":
    import sys
    build(check="--check" in sys.argv)
