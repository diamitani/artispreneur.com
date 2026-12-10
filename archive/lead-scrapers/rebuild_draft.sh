#!/usr/bin/env bash
# Rebuild the draft spreadsheet from the saved sample responses (no Firecrawl key or credits needed).
set -e
cd "$(dirname "$0")"
rm -f output/*.csv output/*.xlsx
python facebook_groups.py --from-json seed/facebook_search_results_2026-10-04.json
[ -f output/samples/instagram_2026-10-04.json ] && python instagram_artists.py --from-json output/samples/instagram_2026-10-04.json
[ -f output/samples/soundcloud_2026-10-04.json ] && python soundcloud_artists.py --from-json output/samples/soundcloud_2026-10-04.json
python - <<'PY'
import sys; sys.path.insert(0, "tests")
from test_resolver import FakeFC          # real responses captured 2026-10-04
import facebook_groups as fb
from common import OUTPUT_DIR, CsvStore
g = CsvStore(OUTPUT_DIR / "facebook_groups.csv", fb.FIELDS, "group_key")
l = CsvStore(OUTPUT_DIR / "facebook_group_leads.csv", fb.LEAD_FIELDS, "lead_key")
fb.resolve_leads(FakeFC(), g, l, 50)
PY
python build_spreadsheet.py
