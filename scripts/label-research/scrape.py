"""
Label-research scraper. Reads candidates.tsv (category<TAB>url), fetches each page,
extracts clean text (HTML via trafilatura, PDF via pypdf), and writes:
  pages/NNN.md     parsed text per source (git-ignored: third-party content)
  results.json     status, title, description, word count per URL

Setup:  pip install requests trafilatura beautifulsoup4 lxml pypdf
Run:    python3 scripts/label-research/scrape.py
The curated output lives in agents/references/label-operations/.
Set SSL_CA_BUNDLE if your network needs a custom CA bundle.
"""
import csv, json, os, re, sys, io, hashlib
from concurrent.futures import ThreadPoolExecutor
import requests, trafilatura
from bs4 import BeautifulSoup
from pypdf import PdfReader

S = os.path.dirname(os.path.abspath(__file__))
os.makedirs(f"{S}/pages", exist_ok=True)
CA = os.environ.get("SSL_CA_BUNDLE") or True
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36"
rows = [l.rstrip("\n").split("\t") for l in open(f"{S}/candidates.tsv") if l.strip()]
seen, items = set(), []
for cat, url in rows:
    u = url.strip()
    if u in seen: continue
    seen.add(u); items.append((cat, u))

def work(i_item):
    i, (cat, url) = i_item
    rec = {"id": i, "category": cat, "url": url, "status": "", "title": "", "description": "", "words": 0, "file": ""}
    try:
        r = requests.get(url, headers={"User-Agent": UA, "Accept": "text/html,application/pdf,*/*"}, timeout=30, verify=CA, allow_redirects=True)
        rec["status"] = str(r.status_code)
        rec["final_url"] = r.url
        if r.status_code != 200:
            return rec
        ctype = r.headers.get("content-type", "").lower()
        if "pdf" in ctype or url.lower().endswith(".pdf"):
            reader = PdfReader(io.BytesIO(r.content))
            text = "\n\n".join((p.extract_text() or "") for p in reader.pages[:40])
            meta = reader.metadata
            rec["title"] = (getattr(meta, "title", None) or url.rsplit("/", 1)[-1]).strip()
            rec["description"] = re.sub(r"\s+", " ", text[:300]).strip()
        else:
            html = r.text
            soup = BeautifulSoup(html, "lxml")
            t = soup.find("title")
            og = soup.find("meta", property="og:title")
            rec["title"] = ((og and og.get("content")) or (t and t.get_text()) or "").strip()
            d = soup.find("meta", attrs={"name": "description"}) or soup.find("meta", property="og:description")
            rec["description"] = (d.get("content") if d else "").strip()
            text = trafilatura.extract(html, output_format="markdown", include_links=False, include_tables=True, favor_recall=True) or ""
            if not rec["description"]:
                rec["description"] = re.sub(r"\s+", " ", text[:300]).strip()
        rec["title"] = re.sub(r"\s+", " ", rec["title"])[:200]
        rec["description"] = re.sub(r"\s+", " ", rec["description"])[:400]
        rec["words"] = len(text.split())
        if rec["words"] >= 150:
            fn = f"pages/{i:03d}.md"
            with open(f"{S}/{fn}", "w") as f:
                f.write(f"---\nurl: {url}\ntitle: {rec['title']}\ncategory: {cat}\n---\n\n{text}\n")
            rec["file"] = fn
        else:
            rec["status"] = "thin"
    except Exception as e:
        rec["status"] = "error:" + type(e).__name__
    return rec

with ThreadPoolExecutor(10) as ex:
    out = list(ex.map(work, enumerate(items, 1)))
json.dump(out, open(f"{S}/results.json", "w"), indent=1)
ok = [r for r in out if r["file"]]
print("total", len(out), "ok", len(ok))
from collections import Counter
print(Counter(r["status"] for r in out if not r["file"]))
