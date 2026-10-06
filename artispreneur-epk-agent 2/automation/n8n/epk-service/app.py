"""EPK service: the deterministic half of the n8n pipeline.

POST /analyze-audio  {items:[{track,url,wave?}]}        -> {sound_rows, wave}
POST /render         {state}                              -> {html}
POST /brief          {state}                              -> {markdown}
POST /merge-facts    {state, jobs}                        -> {state, previews}
POST /engagement     {state}                              -> {state}
POST /apply-analysis {state, analyst, audio}              -> {state}
POST /assemble       {state, writer}                      -> {state}
POST /summary        {state}                              -> {state, summary}
POST /audit          {state}                              -> {pass, verdict, findings}
POST /patch          {state, ops, planner_rerun}          -> {state, applied, rejected, rerun_from}
POST /package        {state}                              -> {files:[{name,mime,b64}], manifest}
POST /v1/build       {submission, template?, theme?}      -> {response, files:[{name,mime,b64}]}
                     Artispreneur EPK Agent v1 engine: deterministic flow -> One Must Act plan -> render -> Jev QA.
                     Needs the agent package on disk (env EPK_AGENT_SCRIPTS, default ../../../scripts);
                     build with Dockerfile.agent from the package root.
GET  /health

/package is the output contract: every run returns the HTML kit, one PDF per audience view,
the brief, and the discography CSV. It refuses (HTTP 500) if any required file is missing or empty.
Auth: send header X-EPK-Key equal to env EPK_SERVICE_KEY.
"""
import base64, csv, io, os, tempfile
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel
from render import render, LABELS
from brief import brief
import pipeline as P

app = FastAPI(title="EPK service")
KEY = os.environ.get("EPK_SERVICE_KEY", "")

def auth(k):
    if not KEY or k != KEY:
        raise HTTPException(401, "bad key")

class StateIn(BaseModel):
    state: dict

class AudioIn(BaseModel):
    items: list

@app.get("/health")
def health():
    return {"ok": True}

@app.post("/analyze-audio")
def analyze_audio(body: AudioIn, x_epk_key: str = Header("")):
    auth(x_epk_key)
    from analyze_audio import analyze
    try:
        return analyze(body.items[:40])
    except ValueError as e:
        raise HTTPException(400, str(e))

@app.post("/render")
def render_html(body: StateIn, x_epk_key: str = Header("")):
    auth(x_epk_key)
    return {"html": render(body.state)}

@app.post("/brief")
def brief_md(body: StateIn, x_epk_key: str = Header("")):
    auth(x_epk_key)
    return {"markdown": brief(body.state)}

class MergeIn(BaseModel):
    state: dict
    jobs: list

class AnalysisIn(BaseModel):
    state: dict
    analyst: dict = {}
    audio: dict = {}

class AssembleIn(BaseModel):
    state: dict
    writer: dict

class PatchIn(BaseModel):
    state: dict
    ops: list = []
    planner_rerun: str = "none"

@app.post("/merge-facts")
def merge_facts(body: MergeIn, x_epk_key: str = Header("")):
    auth(x_epk_key)
    return P.merge_facts(body.state, body.jobs)

@app.post("/engagement")
def engagement(body: StateIn, x_epk_key: str = Header("")):
    auth(x_epk_key)
    return {"state": P.engagement(body.state)}

@app.post("/apply-analysis")
def apply_analysis(body: AnalysisIn, x_epk_key: str = Header("")):
    auth(x_epk_key)
    return {"state": P.apply_analysis(body.state, body.analyst, body.audio)}

@app.post("/assemble")
def assemble(body: AssembleIn, x_epk_key: str = Header("")):
    auth(x_epk_key)
    try:
        return {"state": P.assemble(body.state, body.writer)}
    except KeyError as e:
        raise HTTPException(422, f"writer output missing field: {e}")

@app.post("/summary")
def summary(body: StateIn, x_epk_key: str = Header("")):
    auth(x_epk_key)
    return {"state": body.state, "summary": P.summary(body.state)}

@app.post("/audit")
def audit(body: StateIn, x_epk_key: str = Header("")):
    auth(x_epk_key)
    return P.audit(body.state)

@app.post("/patch")
def patch(body: PatchIn, x_epk_key: str = Header("")):
    auth(x_epk_key)
    return P.patch(body.state, body.ops, body.planner_rerun)

def catalog_csv(state):
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["artist_profile", "release", "format", "release_date", "track", "duration_sec", "apple_genre_tag"])
    for r in state["facts"]["catalog"]:
        w.writerow([r["profile"], r["release"], r["format"], r["date"], r["track"], r["sec"], r.get("genre", "")])
    return buf.getvalue()

def pdfs(html_text, keys):
    from playwright.sync_api import sync_playwright
    out = {}
    with tempfile.TemporaryDirectory() as tmp:
        path = os.path.join(tmp, "epk.html")
        open(path, "w").write(html_text)
        with sync_playwright() as p:
            b = p.chromium.launch()
            pg = b.new_page()
            for k in keys:
                pg.goto(f"file://{path}#{k}")
                pg.reload()
                pg.wait_for_timeout(500)
                out[k] = pg.pdf(format="Letter", print_background=True, prefer_css_page_size=True)
            b.close()
    return out

@app.post("/package")
def package(body: StateIn, x_epk_key: str = Header("")):
    auth(x_epk_key)
    st = body.state
    slug = st.get("slug", "epk")
    if "qa" not in st:
        res = P.audit(st)
        st["qa"] = {"verdict": res["verdict"], "findings": [f"{f['severity']}: {f['detail']}" for f in res["findings"]]}
    html_text = render(st)
    keys = list(st["copy"]["views"].keys())
    if not {"general"} <= set(keys):
        raise HTTPException(500, "output contract failed: state.copy.views must include general")
    files = [(f"{slug}_epk.html", "text/html", html_text.encode()),
             (f"{slug}_brief.md", "text/markdown", brief(st).encode()),
             (f"{slug}_discography.csv", "text/csv", catalog_csv(st).encode())]
    for k, data in pdfs(html_text, keys).items():
        files.append((f"{slug}_epk_{k}.pdf", "application/pdf", data))
    required = {"html": f"{slug}_epk.html", "brief": f"{slug}_brief.md", **{f"pdf_{k}": f"{slug}_epk_{k}.pdf" for k in keys}}
    have = {n: len(d) for n, _, d in files}
    brief_text = dict((n, d) for n, _, d in files)[f"{slug}_brief.md"].decode()
    for sec in ("## 1.", "## 2.", "## 3.", "## 4.", "## 5.", "## 6.", "## 7."):
        if sec not in brief_text:
            raise HTTPException(500, f"output contract failed: brief missing section {sec}")
    if len(html_text) < 5000:
        raise HTTPException(500, "output contract failed: html too small")
    missing = [r for r, n in required.items() if have.get(n, 0) < 500]
    if missing:
        raise HTTPException(500, f"output contract failed, missing or empty: {missing}")
    return {"manifest": {"required": required, "bytes": have, "views": keys},
            "files": [{"name": n, "mime": m, "b64": base64.b64encode(d).decode()} for n, m, d in files]}


# ---------------------------------------------------------------- Artispreneur EPK Agent v1 engine
class BuildIn(BaseModel):
    submission: dict
    template: str | None = None
    theme: str | None = None


@app.post("/v1/build")
def v1_build(body: BuildIn, x_epk_key: str = Header("")):
    """Run the agent's deterministic build. Media must be https URLs or data URIs (no local paths over the API)."""
    auth(x_epk_key)
    import json, mimetypes, subprocess, sys
    from pathlib import Path
    scripts = Path(os.environ.get("EPK_AGENT_SCRIPTS", Path(__file__).resolve().parents[3] / "scripts"))
    sub = dict(body.submission)
    sub["kind"] = "submission"
    for f in sub.get("files") or []:
        if f.get("path"):
            raise HTTPException(400, "files must use https url or data URI, not path")
    with tempfile.TemporaryDirectory() as tmp:
        src = Path(tmp) / "submission.json"
        src.write_text(json.dumps(sub))
        out = Path(tmp) / "out"
        argv = [sys.executable, str(scripts / "build.py"), str(src), "--out", str(out)]
        if body.template:
            argv += ["--template", body.template]
        if body.theme:
            argv += ["--theme", body.theme]
        # separate process: the agent's modules (render.py, ...) must not collide with this service's modules
        proc = subprocess.run(argv, cwd=str(scripts), capture_output=True, text=True, timeout=300)
        code = proc.returncode
        if code not in (0, 1, 2, 3):
            raise HTTPException(500, "agent build failed: " + proc.stderr[-800:])
        files = []
        for p in sorted(out.glob("*")):
            if p.is_file():
                files.append({"name": p.name, "mime": mimetypes.guess_type(p.name)[0] or "text/plain",
                              "b64": base64.b64encode(p.read_bytes()).decode()})
        resp = next((f for f in files if f["name"].endswith("_response.yaml")), None)
        return {"exit_code": code, "response_yaml": base64.b64decode(resp["b64"]).decode() if resp else None, "files": files}
