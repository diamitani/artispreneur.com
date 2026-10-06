"""Facts ledger + Gate G2. A fact = a value taken from intake or a platform read (or computed from those),
with a source and a timestamp. Ids are assigned in a fixed order, so the same input gives the same ids."""
from __future__ import annotations

from epk_lib import fmt_date, fmt_int


class Ledger:
    def __init__(self):
        self.facts: list[dict] = []
        self._by_key: dict[str, str] = {}

    def add(self, key: str, value, source: str, fetched_at: str | None, source_url: str = "", confirmed: bool = True) -> str:
        if key in self._by_key:
            return self._by_key[key]
        fid = f"f_{len(self.facts) + 1:03d}"
        self.facts.append({"id": fid, "key": key, "value": value, "source": source, "source_url": source_url or "",
                           "fetched_at": fetched_at, "confirmed": confirmed})
        self._by_key[key] = fid
        return fid

    def id(self, key: str) -> str | None:
        return self._by_key.get(key)

    def get(self, key: str):
        fid = self._by_key.get(key)
        return next((f["value"] for f in self.facts if f["id"] == fid), None) if fid else None

    def by_id(self, fid: str) -> dict | None:
        return next((f for f in self.facts if f["id"] == fid), None)

    def ids(self, *keys) -> list[str]:
        return [self._by_key[k] for k in keys if k in self._by_key]


def renderings(fact: dict) -> set[str]:
    """Every way a fact's value may legally appear in copy (for the 'numbers must match' audit)."""
    v = fact["value"]
    out = set()
    vals = v if isinstance(v, list) else [v]
    for x in vals:
        if isinstance(x, dict):
            for y in x.values():
                out |= renderings({"value": y})
            continue
        s = str(x)
        out.add(s.lower())
        if isinstance(x, (int, float)) and not isinstance(x, bool):
            out.add(fmt_int(x).lower()) if float(x).is_integer() else None
        if len(s) >= 10 and s[4] == "-" and s[7] == "-":
            out.add(fmt_date(s).lower())
            out.add(s[:4])
    return out


def g2(ledger: Ledger, conflicts: list[dict]) -> dict:
    bad = [f["id"] for f in ledger.facts if not f.get("source") or not f.get("fetched_at")]
    return {"status": "fail" if bad else "pass", "facts_without_source_or_time": bad, "conflicts": conflicts}
