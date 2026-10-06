"""The brief (_brief.md): everything behind the kit, for the artist and the team. Deterministic from the state.
Sections: 1 Status & gates · 2 One Must Act plan · 3 Facts ledger · 4 Catalog · 5 Sound Summary™ · 6 Engagement Score ·
7 Copy (bios + fact ids) · 8 Add-ons (incl. private terms) · 9 Open items · 10 QA (Jev) · config versions."""
from __future__ import annotations

import json

from epk_lib import cfg, fmt_date


def _v(x):
    return json.dumps(x, ensure_ascii=False) if isinstance(x, (dict, list)) else str(x)


def brief(st: dict, plan: dict, ready: dict, jev: dict | None) -> str:
    it = st["intake"]
    L = [f"# {it['artist_name']} · EPK brief", "",
         f"_slug `{st['slug']}` · version {st['version']} · schema {st['schema_version']} · config {st['config_version']} · engagement {st['engagement']['config_version']} · writer {st['copy']['prompt_version']} ({st['copy']['model']}) · snapshot {st['snapshot_fetched_at']}_",
         "", "## 1. Status and gates", "", f"**Status:** {st['status']}" + (f" · **Jev verdict:** {jev['verdict']}" if jev else ""), "",
         "| Gate | Result | Detail |", "|---|---|---|"]
    det = st.get("gate_detail", {})
    notes = {
        "G1": ", ".join(det.get("G1", {}).get("missing", [])) or "required fields, streaming link, email",
        "G2": f"{len(st['facts'])} facts, all with source + time" if st["gates"]["G2"] == "pass" else _v(det.get("G2")),
        "G3": "; ".join(det.get("G3", {}).get("failures", [])[:3]) or "bio audit clean",
        "G4": det.get("G4", {}).get("reason") or f"{st['catalog']['counts']['releases_total']} releases; Sound Summary™ shown",
        "G5": f"printed {det.get('G5', {}).get('printed')} = recomputed {det.get('G5', {}).get('recomputed')}",
        "G6": ", ".join(det.get("G6", {}).get("missing", [])) or "modules complete or skipped",
        "G7": st.get("g7_note", ""),
    }
    for g in ("G1", "G2", "G3", "G4", "G5", "G6", "G7"):
        L.append(f"| {g} | {st['gates'][g]} | {notes[g]} |")
    L += ["", "## 2. One Must Act plan", "", f"- Decision: **{plan['decision']}** · W = {plan['one']['W']}",
          f"- 100: {plan['hundred']['number']}"]
    for v, r in ready["views"].items():
        L.append(f"- {cfg()['view_labels'][v]} view: {r['score']} / 100 · {r['tier']} · needs {r['audience_requirement']} → {'met' if r['audience_requirement_met'] else 'not yet'}")
    L += ["- Foundation:"] + [f"  - [{'x' if i['status'] == 'done' else ' '}] {i['item']} — {i['evidence']}" for i in plan["one"]["items"]]
    L += ["- Next actions (NPAO):"] + [f"  - [{a['npao']}] {a['action']}" for a in ready["next_actions"]]
    if plan["multipliers"]["rejected"]:
        L += ["- Rejected multipliers (kept out of the kit):"] + [f"  - {x['name']}: {x['reason']}" for x in plan["multipliers"]["rejected"]]
    L += ["", "## 3. Facts ledger", "", "| id | key | value | source | fetched |", "|---|---|---|---|---|"]
    for f in st["facts"]:
        v = _v(f["value"])
        L.append(f"| {f['id']} | {f['key']} | {v[:90] + ('…' if len(v) > 90 else '')} | {f['source']}{'' if f.get('confirmed', True) else ' (unconfirmed)'} | {str(f['fetched_at'])[:10]} |")
    c = st["catalog"]["counts"]
    L += ["", "## 4. Catalog", "", f"{c['releases_total']} releases ({c['albums']} albums, {c['eps']} EPs, {c['singles']} singles) · {c['recordings_total']} recordings · "
          f"{c['credits'] if 'credits' in c else len(st['catalog'].get('credits') or [])} credits · first {fmt_date(c['first_release_date'])} · latest {fmt_date(c['latest_release_date'])} · profiles: {', '.join(c['profiles'])}",
          "", "Full list: `_discography.csv`.", ""]
    s = st["sound"]
    L += ["## 5. Sound Summary™ (analysis)", ""]
    if s.get("shown"):
        L += [f"**{s['one_liner']}**", "", f"- Mood {s['bands']['mood']} ({s['bands']['minor_confident']} confident keys minor, {s['bands']['minor_share_pct']}%) · Tempo {s['bands']['tempo']} (median felt {s['bands']['median_felt_bpm']} BPM) · Texture {s['bands']['texture']} (median {s['bands']['median_brightness_hz']:,} Hz) · Length {s['bands']['length']} (median {s['bands']['median_length']})",
              f"- Lane: {', '.join(f'{k} ({n})' for k, n in s['lane_counts'].items())} · themes from titles: {', '.join(s['themes']) or 'none'}", f"- {s['method_note']}. Tempo > 130 BPM halved; key confidence < 0.60 left out of the mode count.", "",
              "| Preview | Key | Conf | Detected BPM | Felt BPM | Brightness Hz |", "|---|---|---|---|---|---|"]
        L += [f"| {p['title']} | {p['key']} | {p['key_conf']}{' low' if p['low_confidence'] else ''} | {p['bpm_detected']} | {p['bpm_felt']} | {p['brightness_hz']:,} |" for p in s["previews"]]
    else:
        L.append(s.get("hidden_reason") or "Hidden.")
    e = st["engagement"]
    L += ["", f"## 6. Engagement Score ({e['config_version']})", ""]
    if e["score"] is None:
        L.append(f"**Insufficient data.** {e.get('note', '')} Handles to connect: {', '.join(e['unlock'])}.")
    else:
        L += [f"**{e['score']} / 100 · {e['tier_label']}** — {e.get('sentence') or '(not printed)'} {e.get('strongest') or ''}", "",
              "| Platform | Audience | Posts used | Posts 30d | Rate % | E | C | K | G | S |", "|---|---|---|---|---|---|---|---|---|---|"]
        L += [f"| {p['name']} | {p['audience']:,} | {p['posts_used']} | {p['posts_30d']} | {p['rate_pct']} | {p['E']} | {p['C']} | {p['K']} | {p['G']} | {p['S']} |" for p in e["platforms"]]
        L.append("\nS = 0.5E + 0.2C + 0.2K + 0.1G (no G: (0.5E+0.2C+0.2K)/0.9); score = audience-weighted mean, half-up.")
    cp = st["copy"]
    L += ["", "## 7. Copy", "", f"Storyline: **{cp['storyline']['angle']}** (lead: {cp['storyline']['lead']}) · plan hash `{cp['plan_hash'][:12]}` · writer: {cp['model']}", "",
          f"**Tagline:** {cp['bio']['tagline']}  ", f"**One-line pitch:** {cp['bio']['one_line_pitch']}", ""]
    for ln in ("short", "standard", "long"):
        L += [f"**{ln.capitalize()}** ({len(cp['bio'].get(ln, '').split())} words)", ""]
        for e2 in (cp.get("slots") or {}).get(ln) or []:
            L.append(f"- {e2['slot']} {e2['text']}  _[{', '.join(e2['fact_ids'])}]_")
        L.append("")
    a = st["addons"]
    L += ["## 8. Add-ons", "", f"Types: {', '.join(a.get('type_labels') or [])} · modules: " + ", ".join(f"{k} {v}" for k, v in a["status"].items())]
    if a.get("rider_rows"):
        L += ["", "Technical rider:"] + [f"- {k}: {v}" for k, v in a["rider_rows"]]
    if a.get("fee_lines"):
        L += ["", "Booking terms (as printed): " + " · ".join(a["fee_lines"])]
    pv = st.get("private") or {}
    if pv.get("fees") or pv.get("rates") or pv.get("split_note"):
        L += ["", "**Private (brief only, never in the kit unless opted in):**"]
        if pv.get("fees"):
            L.append(f"- Fees: {_v(pv['fees'])}")
        if pv.get("rates"):
            L.append(f"- Rates: {_v({k: v for k, v in pv['rates'].items() if k != 'split_note'})}")
        if pv.get("split_note"):
            L.append(f"- Writing split terms: {pv['split_note']}")
    L += ["", "## 9. Open items", ""] + [f"- {'**[blocking]** ' if o.get('blocking') else ''}{o['message']}" for o in st["open_items"]] + [""]
    if jev:
        L += ["## 10. QA (Jev adjudication)", "", f"Verdict **{jev['verdict']}** — {jev['reason']} · judge: {jev['judge']}", "", jev["statement"], ""]
        for i in jev["adjudicated"]:
            L.append(f"- [{i['gate']}] {i['message']} (p {i['real_risk_p']}, sev {i['severity']}, owner {i['fix_owner']}{', likely false positive' if i['false_positive_p'] >= 0.5 else ''})")
    return "\n".join(L) + "\n"
