"""Stage 5: type-specific add-ons (rider, hospitality, fees, rates, question sets) + Gate G6. Spec §Stage 5."""
from __future__ import annotations

from epk_lib import cfg, fmt_date, fmt_int

LEVEL = {"no": 0, "optional": 1, "yes": 2}
QLABEL = {
    "shows_12mo": "Shows in the last 12 months", "notable_venues": "Notable venues", "largest_crowd": "Largest crowd",
    "available_regions": "Available dates / regions", "willing_to_travel": "Willing to travel", "members": "Members",
    "travel_party": "Travel party", "genres_played": "Genres played", "residencies": "Residencies", "mix_links": "Mixes",
    "credits": "Credits", "daw_gear": "DAW and gear", "turnaround_days": "Turnaround", "stems_mixing": "Stems and mixing",
    "pro": "PRO", "publishing_admin": "Publishing admin", "cuts": "Cuts", "instruments": "Instruments",
    "remote_recording": "Remote recording", "notable_sessions": "Notable sessions",
}


def modules_for(types: list[str]) -> dict:
    T = cfg()["addons"]["types"]
    mods = {"rider": "no", "hospitality": "no", "fees": "no", "rates": "no"}
    qs = []
    for t in types:
        row = T.get(t)
        if not row:
            continue
        for m in mods:
            if LEVEL[row[m]] > LEVEL[mods[m]]:
                mods[m] = row[m]
        for q in row["questions"]:
            if q not in qs:
                qs.append(q)
    return {"modules": mods, "questions": qs}


def _filled(v) -> bool:
    if v is None:
        return False
    if isinstance(v, (list, dict, str)):
        return len(v) > 0
    if isinstance(v, (int, float)):
        return v > 0
    return bool(v)


def complete(module: str, addons: dict, types: list[str], platform_credits: list | None = None) -> tuple[bool, list[str]]:
    A = cfg()["addons"]
    if module == "rider":
        need = list(A["rider_required"]["default"]) + (A["rider_required"]["dj"] if "dj" in types else []) + (A["rider_required"]["band"] if "band" in types else [])
        r = addons.get("rider") or {}
        miss = [f"rider.{k}" for k in need if not _filled(r.get(k))]
        return not miss, miss
    if module == "hospitality":
        h = addons.get("hospitality") or {}
        return _filled(h.get("items")), ([] if _filled(h.get("items")) else ["hospitality.items"])
    if module == "fees":
        f = addons.get("fees") or {}
        ok = bool(f.get("local") and len(f["local"]) == 2 and f["local"][1] > 0 and f.get("travel_terms"))
        return ok, ([] if ok else ["fees.local", "fees.travel_terms"])
    if module == "rates":
        r = addons.get("rates") or {}
        ok = any(_filled(r.get(k)) for k in ("lease", "exclusive", "day", "split_note"))
        return ok, ([] if ok else ["rates.lease|exclusive|day|split_note"])
    # question set
    ans = dict((addons.get("answers") or {}).get(module) or {})
    if module == "Q-PROD" and not _filled(ans.get("credits")) and platform_credits:
        ans["credits"] = platform_credits  # credits found on platforms satisfy the question (source = platform)
    need = A["question_required"].get(module, [])
    miss = [f"{module}.{k}" for k in need if not _filled(ans.get(k))]
    return not miss, miss


def stage5(intake: dict, snap_credits: list[dict], ledger, submitted_at: str) -> dict:
    A = cfg()["addons"]
    types = intake.get("artist_type") or []
    addons = intake.get("addons") or {}
    skipped = set(addons.get("skipped") or [])
    m = modules_for(types)
    status, missing, shown = {}, [], {}
    for mod, level in list(m["modules"].items()) + [(q, "yes") for q in m["questions"]]:
        if level == "no":
            continue
        ok, miss = complete(mod, addons, types, snap_credits)
        if mod in skipped:
            status[mod] = "skipped"
        elif ok:
            status[mod] = "complete"
            shown[mod] = True
        elif level == "optional":
            status[mod] = "optional_empty"
        else:
            status[mod] = "missing"
            missing += miss
    # facts from answers (source = stated by artist)
    for q in m["questions"]:
        for k, v in ((addons.get("answers") or {}).get(q) or {}).items():
            if _filled(v):
                ledger.add(f"{q}.{k}", v, "artist", submitted_at)
    r = addons.get("rider") or {}
    if shown.get("rider"):
        ledger.add("rider.set_lengths", r.get("set_lengths"), "artist", submitted_at)
        ledger.add("rider.headcount", r.get("headcount"), "artist", submitted_at)

    # credits: platform credits + Q-PROD credits + Q-WRITE cuts (artist-stated unless a link resolved on a platform)
    credits = [dict(c, source=c.get("source", "platform")) for c in snap_credits]
    seen = {(c.get("title", "").lower(), (c.get("artist") or "").lower()) for c in credits}
    for q, key in (("Q-PROD", "credits"), ("Q-WRITE", "cuts")):
        if status.get(q) == "complete":
            for c in ((addons.get("answers") or {}).get(q) or {}).get(key) or []:
                k = (c.get("title", "").lower(), (c.get("artist") or "").lower())
                if k not in seen and c.get("title"):
                    seen.add(k)
                    credits.append({**c, "role": c.get("role") or ("writer" if q == "Q-WRITE" else "producer"),
                                    "source": "platform" if c.get("link_resolved") else "artist"})
    credits.sort(key=lambda c: (-(int((c.get("date") or "0000-00-00")[:10].replace("-", "") or 0)), (c.get("title") or "").lower()))

    # public lines (fixed formats)
    f = addons.get("fees") or {}
    show_fees = bool(f.get("show_fees")) and status.get("fees") == "complete"
    fee_lines = []
    if status.get("fees") == "complete":
        if show_fees:
            fee_lines.append(f"Local shows: ${fmt_int(f['local'][0])}–${fmt_int(f['local'][1])}")
            if f.get("travel") and f["travel"][1]:
                fee_lines.append(f"Out of market: ${fmt_int(f['travel'][0])}–${fmt_int(f['travel'][1])}")
            if f.get("deposit_pct") is not None:
                fee_lines.append(f"Deposit: {int(f['deposit_pct'])}%")
        else:
            fee_lines.append(A["fees_hidden_line"])
        if f.get("travel_terms"):
            fee_lines.append("Travel and lodging: " + {"buyer": "buyer covers", "included": "included", "negotiable": "negotiable"}.get(f["travel_terms"], f["travel_terms"]))
    rt = addons.get("rates") or {}
    show_rates = bool(rt.get("show_rates")) and status.get("rates") == "complete"
    rate_lines = []
    if show_rates:
        for k, lab in (("lease", "Beat lease"), ("exclusive", "Exclusive"), ("day", "Session day rate")):
            if rt.get(k):
                rate_lines.append(f"{lab}: ${fmt_int(rt[k])}")
    elif status.get("rates") == "complete":
        rate_lines.append("Rates available on request.")
    rider_rows = []
    if shown.get("rider"):
        if r.get("headcount"):
            rider_rows.append(("Performers on stage", str(r["headcount"])))
        if r.get("set_lengths"):
            rider_rows.append(("Set lengths", " / ".join(f"{x} min" for x in r["set_lengths"])))
        if r.get("setup_min"):
            rider_rows.append(("Changeover / setup", f"{r['setup_min']} min"))
        if r.get("inputs"):
            rider_rows.append(("Inputs", f"{len(r['inputs'])} channels"))
        for k, lab in (("monitors", "Monitors"), ("power", "Power"), ("engineer", "Sound engineer")):
            if r.get(k):
                rider_rows.append((lab, str(r[k])))
        if r.get("dj"):
            d = r["dj"]
            rider_rows.append(("DJ setup", ", ".join(str(d.get(k)) for k in ("players", "mixer", "booth_monitor") if d.get(k)) if isinstance(d, dict) else str(d)))
        if r.get("backline"):
            rider_rows.append(("Backline from venue", ", ".join(f"{b.get('quantity', 1)}× {b.get('item')}" if isinstance(b, dict) else str(b) for b in r["backline"])))
        if r.get("brings"):
            rider_rows.append(("Artist brings", ", ".join(map(str, r["brings"]))))
    h = addons.get("hospitality") or {}
    hosp = list(h.get("items") or []) if shown.get("hospitality") else []
    services = []
    ans = addons.get("answers") or {}
    if status.get("Q-PROD") == "complete":
        p = ans.get("Q-PROD") or {}
        if p.get("turnaround_days"):
            services.append(f"Turnaround: {p['turnaround_days']} days")
        if p.get("stems_mixing") is not None:
            services.append("Stems and mixing offered" if p["stems_mixing"] else "Stems and mixing not offered")
        if p.get("daw_gear"):
            services.append(f"DAW and gear: {p['daw_gear']}")
    if status.get("Q-WRITE") == "complete":
        w = ans.get("Q-WRITE") or {}
        services.append(f"PRO: {w['pro']}" + (f" · Publishing admin: {w['publishing_admin']}" if w.get("publishing_admin") else ""))
    if status.get("Q-SESSION") == "complete":
        s = ans.get("Q-SESSION") or {}
        services.append("Instruments: " + ", ".join(s.get("instruments") or []))
        if s.get("remote_recording") is not None:
            services.append("Remote recording available" if s["remote_recording"] else "In-person sessions only")
    live = {}
    if status.get("Q-PERF") == "complete":
        pq = ans.get("Q-PERF") or {}
        live = {"shows_12mo": pq.get("shows_12mo"), "notable_venues": pq.get("notable_venues") or [], "largest_crowd": pq.get("largest_crowd"),
                "available_regions": pq.get("available_regions"), "willing_to_travel": pq.get("willing_to_travel")}
    return {
        "types": types, "type_labels": [A["types"][t]["label"] for t in types if t in A["types"]],
        "modules": m["modules"], "question_sets": m["questions"], "status": status, "missing": missing,
        "rider_rows": rider_rows, "rider_files": {k: (intake.get("files") or {}).get(k) for k in ("stage_plot", "input_list")},
        "hospitality": hosp, "guests": h.get("guests") if hosp else None,
        "fee_lines": fee_lines, "show_fees": show_fees, "rate_lines": rate_lines, "show_rates": show_rates,
        "split_note_private": rt.get("split_note"),
        "credits": credits, "services": services, "live": live,
        "live_video_url": intake.get("live_video_url") if str(intake.get("live_video_url") or "").startswith("https://") else None,
        "gate": {"status": "fail" if missing else "pass", "missing": missing},
    }
