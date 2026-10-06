#!/usr/bin/env python3
"""Discography CSV from an epk.v1 state: every release (newest first, ties title A-Z) + credits on others' releases.
Formula-injection safe: cells starting with = + - @ tab or CR are prefixed with '.

Usage:  python scripts/discography_csv.py state.json out.csv
"""
from __future__ import annotations

import csv
import sys
from pathlib import Path

from epk_lib import load, mmss

COLS = ["title", "format", "date", "tracks", "duration", "label", "genre_tags", "artist", "role", "spotify", "apple", "youtube", "source"]


def safe(v) -> str:
    s = "" if v is None else ("; ".join(map(str, v)) if isinstance(v, list) else str(v))
    return "'" + s if s[:1] in ("=", "+", "-", "@", "\t", "\r") else s


def write(st: dict, out: Path) -> int:
    rows = []
    for r in st["catalog"]["releases"]:
        l = r.get("links") or {}
        rows.append({"title": r["title"], "format": r["format"], "date": r["date"], "tracks": r.get("tracks"),
                     "duration": mmss(r["duration_s"]) if r.get("duration_s") else "", "label": r.get("label"),
                     "genre_tags": r.get("genre_tags"), "artist": st["intake"]["artist_name"], "role": "artist",
                     "spotify": l.get("spotify"), "apple": l.get("apple"), "youtube": l.get("youtube"), "source": r.get("source")})
    for c in st["catalog"].get("credits") or []:
        rows.append({"title": c.get("title"), "format": "credit", "date": c.get("date"), "artist": c.get("artist"),
                     "role": c.get("role"), "source": c.get("source")})
    with out.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(COLS)
        for r in rows:
            w.writerow([safe(r.get(c)) for c in COLS])
    return len(rows)


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    print(write(load(sys.argv[1]), Path(sys.argv[2])), "rows")
