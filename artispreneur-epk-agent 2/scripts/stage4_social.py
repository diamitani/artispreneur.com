"""Stage 4: social link tiles + Engagement Score v1 + Gate G5. Spec §Stage 4. Pure functions."""
from __future__ import annotations

import datetime as dt

from epk_lib import cfg, fmt_int, round_half_up

AUD_WORD = {"youtube": "subscribers", "spotify": "monthly listeners", "apple": "listeners", "soundcloud": "followers",
            "instagram": "followers", "tiktok": "followers"}
LISTEN = {"spotify", "apple", "youtube", "soundcloud", "bandcamp"}


def _d(s):
    return dt.date.fromisoformat(str(s)[:10])


def tiles(links: list[dict], snap: dict, show_small: bool) -> list[dict]:
    E = cfg()["engagement"]
    order = E["tile_order"]
    social = snap.get("social") or {}
    out = []
    for l in links:
        p = l["platform"]
        aud = (social.get(p) or {}).get("audience")
        if p == "spotify":
            aud = (snap.get("spotify") or {}).get("monthly_listeners") or (snap.get("spotify") or {}).get("followers") or aud
        stat = f"{fmt_int(aud)} {AUD_WORD.get(p, 'followers')}" if aud and (aud >= E["min_public_count"] or show_small) else ("Listen" if p in LISTEN else "Follow")
        out.append({**l, "stat": stat})
    rank = lambda t: (order.index(t["platform"]) if t["platform"] in order else len(order), t["label"].lower() if t["platform"] not in order else "", t["handle"].lower())  # noqa: E731
    return sorted(out, key=rank)


def platform_score(name: str, d: dict, ref: dt.date) -> dict | None:
    E = cfg()["engagement"]
    aud = d.get("audience") or 0
    posts = sorted([p for p in d.get("posts") or [] if p.get("date") and 0 <= (ref - _d(p["date"])).days <= E["has_data"]["window_days"]],
                   key=lambda p: p["date"], reverse=True)[: E["has_data"]["max_posts"]]
    if aud <= 0 or len(posts) < E["has_data"]["min_posts"] or name in E["not_scored"]:
        return None
    inter_keys = E["interactions"].get(name, ["likes", "comments"])
    avg_inter = sum(sum(p.get(k) or 0 for k in inter_keys) for p in posts) / len(posts)
    den_kind = E["denominator"].get(name, "audience")
    if den_kind == "audience":
        den = aud
    else:
        vals = [p.get(den_kind) for p in posts if p.get(den_kind)]
        den = (sum(vals) / len(vals)) if vals else 0
    if not den:
        return None
    rate = avg_inter / den
    Ecap, Ccap, Kcap = E["caps"]["E_rate"], E["caps"]["C_ratio"], E["caps"]["K_posts_30d"]
    e = min(rate / Ecap, 1) * 100
    c_ratio = (sum(p.get("comments") or 0 for p in posts) / len(posts)) / aud
    c = min(c_ratio / Ccap, 1) * 100
    posts30 = sum(1 for p in posts if (ref - _d(p["date"])).days <= 30)
    k = min(posts30 / Kcap, 1) * 100
    g = None
    if d.get("audience_30d_ago"):
        growth = (aud - d["audience_30d_ago"]) / d["audience_30d_ago"] * 100
        g = max(0, min(100, E["growth"]["base"] + E["growth"]["per_pct"] * growth))
    w = E["weights"]
    s = (w["E"] * e + w["C"] * c + w["K"] * k + w["G"] * g) if g is not None else (w["E"] * e + w["C"] * c + w["K"] * k) / 0.9
    return {"name": name, "audience": aud, "posts_used": len(posts), "posts_30d": posts30, "rate_pct": round_half_up(rate * 100, 1),
            "E": round_half_up(e, 1), "C": round_half_up(c, 1), "K": round_half_up(k, 1), "G": None if g is None else round_half_up(g, 1),
            "S": round_half_up(s, 1), "_s": s}


def engagement(snap: dict, artist: str, ledger, fetched_at: str) -> dict:
    E = cfg()["engagement"]
    ref = _d(snap.get("fetched_at") or fetched_at)
    plats = []
    for name in sorted((snap.get("social") or {}).keys()):
        r = platform_score(name, snap["social"][name], ref)
        if r:
            plats.append(r)
    connectable = ["youtube", "tiktok", "instagram", "soundcloud"]
    res = {"config_version": E["config_version"], "platforms": [{k: v for k, v in p.items() if k != "_s"} for p in plats],
           "score": None, "tier": E["insufficient"]["tier"], "tier_label": E["insufficient"]["label"], "sentence": None, "strongest": None,
           "unlock": [p for p in connectable if p not in {x["name"] for x in plats}]}
    if len(plats) < 2:
        res["note"] = f"{len(plats)} platform{'s' if len(plats) != 1 else ''} with data (needs 2). Connect {', '.join(res['unlock'])} to unlock the score."
        return res
    total = sum(p["audience"] for p in plats)
    score = int(round_half_up(sum(p["audience"] / total * p["_s"] for p in plats)))
    top = max(plats, key=lambda p: (p["_s"], p["name"]))
    label = {"youtube": "YouTube", "tiktok": "TikTok", "instagram": "Instagram", "soundcloud": "SoundCloud"}
    tier = next(t for t in E["tiers"] if score >= t["min"])
    sent = None
    if tier["sentence"]:
        sent = (tier["sentence"].replace("{artist}", artist).replace("{top_er}", f"{top['rate_pct']}")
                .replace("{top_platform}", label.get(top["name"], top["name"].title())).replace("{posts_30d}", str(top["posts_30d"]))
                .replace("{n_platforms}", str(len(plats))))
    res.update(score=score, tier=tier["tier"], tier_label=tier["label"], sentence=sent,
               strongest=E["strongest_line"].replace("{platform}", label.get(top["name"], top["name"].title())))
    ledger.add("engagement_score", score, "computed", fetched_at, E["config_version"])
    ledger.add("engagement_tier", tier["label"], "computed", fetched_at, E["config_version"])
    for p in plats:
        ledger.add(f"audience_{p['name']}", p["audience"], p["name"], snap["social"][p["name"]].get("fetched_at") or fetched_at)
    return res


def g5(eng: dict, snap: dict, artist: str, fetched_at: str) -> dict:
    """Recompute from the snapshot with a throwaway ledger and compare."""
    from facts import Ledger
    again = engagement(snap, artist, Ledger(), fetched_at)
    same = again["score"] == eng["score"]
    return {"status": "pass" if same else "fail", "printed": eng["score"], "recomputed": again["score"],
            "rule": "2+ platforms with data" + ("" if eng["score"] is not None else " not met: prints 'Insufficient data'")}
