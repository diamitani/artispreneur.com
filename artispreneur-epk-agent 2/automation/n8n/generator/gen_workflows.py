"""Generates the five n8n workflow JSON files into ../workflows. Run: python3 gen_workflows.py"""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
import prompts as PR

OUT = os.path.join(os.path.dirname(__file__), "..", "workflows")
CORE_ID, EXTRACT_ID = "__SET_CORE_WORKFLOW__", "__SET_EXTRACTOR_WORKFLOW__"
SAVE_TS = "updated_at: new Date().toISOString()"

def ctx(name, field):  # reference to a node's first item
    return f"$('{name}').first().json.{field}"

def notify(w, prefix, url_expr, body_expr, pos):
    """IF (callback url set?) -> POST callback. Returns (entry, exit-less node)."""
    i = if_(w, f"{prefix}: has callback?", f"={{{{ {url_expr} }}}}", "string", "notEmpty", "", pos)
    c = callback(w, f"{prefix}: callback", url_expr, body_expr, (pos[0] + 260, pos[1]))
    w.link(i, c, 0)
    return i

def http(w, name, method, url, pos, creds=None, auth=None, qs=None, headers=None, body=None, **extra):
    p = {"method": method, "url": url, "options": {"timeout": 30000}}
    if auth:
        p.update(auth)
    if qs:
        p.update({"sendQuery": True, "queryParameters": {"parameters": [{"name": k, "value": v} for k, v in qs.items()]}})
    if headers:
        p.update({"sendHeaders": True, "headerParameters": {"parameters": [{"name": k, "value": v} for k, v in headers.items()]}})
    if body:
        p.update({"sendBody": True, "contentType": "json", "specifyBody": "json", "jsonBody": body})
    return w.node(name, "n8n-nodes-base.httpRequest", 4.2, p, pos, creds, onError="continueRegularOutput", **extra)

def llm_chain(w, name, system, example, text_expr, pos, model_name, parser_name):
    w.node(name, "@n8n/n8n-nodes-langchain.chainLlm", 1.5,
           {"promptType": "define", "text": text_expr, "hasOutputParser": True,
            "messages": {"messageValues": [{"type": "SystemMessagePromptTemplate", "messageType": "text", "message": system}]}}, pos,
           retryOnFail=True, maxTries=2, waitBetweenTries=4000)
    m = model(w, model_name, (pos[0] - 80, pos[1] + 220))
    p = parser(w, parser_name, example, (pos[0] + 120, pos[1] + 220))
    w.link(m, name, 0, "ai_languageModel")
    w.link(p, name, 0, "ai_outputParser")

# =====================================================================================
# 00  CORE PIPELINE  (sub-workflow)
# =====================================================================================
def core():
    w = WF("core", "EPK 00 - Core pipeline (sub-workflow)")
    w.sticky("## EPK core pipeline\nCalled by Intake and Editor with `{submission_id, from_phase, state}`.\n\n`from_phase` is where to start: extract, analyze, write or render. Each phase saves a checkpoint, so a failed run resumes where it stopped.\n\n**Blue = deterministic** (HTTP to the EPK service, Code, Supabase).\n**Purple = agentic** (Analyst and Writer, plain LLM calls with a fixed JSON schema).\n\n**Every run ends with the same outputs:** the HTML kit, one PDF per audience view, the brief (.md) and the discography CSV. `Package outputs` fails the run if any is missing.", (-300, -60), 520, 300, 4)
    w.node("Start", "n8n-nodes-base.executeWorkflowTrigger", 1.1, {"inputSource": "passthrough"}, (0, 300))
    cfg(w, (220, 300))
    w.node("Route by phase", "n8n-nodes-base.switch", 3.2, {"rules": {"values": [
        {"conditions": {"options": {"caseSensitive": True, "leftValue": "", "typeValidation": "strict", "version": 2}, "conditions": [
            {"id": f"r{i}", "leftValue": "={{ $('Start').first().json.from_phase }}", "rightValue": ph, "operator": {"type": "string", "operation": "equals"}}], "combinator": "and"},
         "renameOutput": True, "outputKey": ph} for i, ph in enumerate(["extract", "analyze", "write", "render"])]}, "options": {"fallbackOutput": "none"}}, (440, 300))
    w.chain("Start", "Config", "Route by phase")

    # ---------- extract
    y = -300
    code(w, "Plan jobs", """const st = $('Start').first().json.state;
const links = ((st.input || {}).links || []).slice(0, 12);
if (!links.length) throw new Error('No links in state.input.links. Add at least one link with /epk-edit.');
const names = [st.artist.name, st.artist.alias].filter(Boolean);
return links.map(url => ({ json: { url, artist_names: names } }));""", (700, y))
    exec_wf(w, "Extract platform", EXTRACT_ID, (940, y), "each")
    svc(w, "Merge facts", "/merge-facts", "{ state: $('Start').first().json.state, jobs: $input.all().map(i => i.json) }", (1180, y))
    if_(w, "Has catalog?", "={{ $json.state.facts.catalog.length }}", "number", "gt", 0, (1420, y))
    if_(w, "Has previews?", "={{ $json.previews.length }}", "number", "gt", 0, (1660, y - 100))
    svc(w, "Analyze audio", "/analyze-audio", "{ items: $('Merge facts').first().json.previews }", (1900, y - 180), timeout=300000)
    code(w, "Pack extract", """const m = $('Merge facts').first().json;
let audio = {};
try { audio = $('Analyze audio').first().json || {}; } catch (e) { audio = {}; }
const st = m.state;
st.facts.audio = { sound_rows: audio.sound_rows || [], wave: audio.wave || [], wave_caption: audio.wave_caption || '30-second preview' };
return [{ json: { state: st } }];""", (2140, y))
    svc(w, "Engagement", "/engagement", "{ state: $json.state }", (2380, y))
    save(w, "Checkpoint: extract", ctx("Start", "submission_id"), "{ state: $json.state, phase: 'analyze', status: 'building', " + SAVE_TS + " }", (2620, y - 120))
    # no-catalog exit
    save(w, "Save: no catalog", ctx("Start", "submission_id"),
         "{ status: 'awaiting_input', phase: 'extract', questions: ['No releases could be read from the links. Send an Apple Music or Spotify artist link, or paste the catalog.'], " + SAVE_TS + " }", (1660, y + 140))
    code(w, "Return: awaiting input", """return [{ json: { submission_id: $('Start').first().json.submission_id, status: 'awaiting_input', phase: 'extract',
  questions: ['No releases could be read from the links. Send an Apple Music or Spotify artist link, or paste the catalog.'] } }];""", (1900, y + 140))
    w.chain("Plan jobs", "Extract platform", "Merge facts", "Has catalog?")
    w.link("Has catalog?", "Has previews?", 0)
    w.link("Has catalog?", "Save: no catalog", 1)
    w.chain("Save: no catalog", "Return: awaiting input")
    w.link("Has previews?", "Analyze audio", 0)
    w.link("Has previews?", "Pack extract", 1)
    w.chain("Analyze audio", "Pack extract")
    w.chain("Pack extract", "Engagement")
    w.link("Engagement", "Checkpoint: extract", 0)
    w.link("Route by phase", "Plan jobs", 0)

    # ---------- analyze
    y = 300
    svc(w, "Summary (analyst)", "/summary", "{ state: $json.state }", (700, y))
    llm_chain(w, "Analyst", PR.ANALYST_SYSTEM, PR.ANALYST_EXAMPLE, "={{ JSON.stringify($json.summary) }}", (940, y), "Analyst model", "Analyst schema")
    svc(w, "Apply analysis", "/apply-analysis", "{ state: $('Summary (analyst)').first().json.state, analyst: $json.output, audio: ($('Summary (analyst)').first().json.state.facts || {}).audio || {} }", (1220, y))
    save(w, "Checkpoint: analyze", ctx("Start", "submission_id"), "{ state: $json.state, phase: 'write', status: 'building', " + SAVE_TS + " }", (1460, y + 140))
    w.chain("Summary (analyst)", "Analyst", "Apply analysis")
    w.link("Apply analysis", "Checkpoint: analyze", 0)
    w.link("Route by phase", "Summary (analyst)", 1)
    w.link("Engagement", "Summary (analyst)", 0)

    # ---------- write (with audit retry loop)
    y = 700
    svc(w, "Writer input", "/summary", "{ state: $json.state }", (700, y))
    llm_chain(w, "Writer", PR.WRITER_SYSTEM, PR.WRITER_EXAMPLE, "={{ JSON.stringify($json.summary) }}", (940, y), "Writer model", "Writer schema")
    svc(w, "Assemble", "/assemble", "{ state: $('Writer input').first().json.state, writer: $json.output }", (1220, y))
    code(w, "Audit input", "return [{ json: { state: $json.state } }];", (1460, 500))
    svc(w, "Audit", "/audit", "{ state: $json.state }", (1700, 500))
    code(w, "Audit gate", """const st = $('Audit input').first().json.state;
const a = $json;
const attempts = (((st._writer || {}).attempts) || 0) + 1;
const startedAtRender = $('Start').first().json.from_phase === 'render';
const retry = !a.pass && attempts < 3 && !startedAtRender;
const blocked = !a.pass && !retry;
st.qa = { verdict: a.verdict, findings: (a.findings || []).map(f => f.severity + ': ' + f.detail), attempts };
if (retry) st._writer = { attempts, findings: a.findings }; else delete st._writer;
return [{ json: { state: st, retry, blocked, audit: a } }];""", (1940, 500))
    if_(w, "Retry writer?", "={{ $json.retry }}", "boolean", "true", None, (2180, 500))
    if_(w, "Blocked?", "={{ $json.blocked }}", "boolean", "true", None, (2420, 560))
    save(w, "Save: blocked", ctx("Start", "submission_id"), "{ state: $json.state, status: 'needs_review', phase: 'write', questions: $json.audit.findings.map(f => f.detail), " + SAVE_TS + " }", (2660, 700))
    code(w, "Return: blocked", """const g = $('Audit gate').first().json;
return [{ json: { submission_id: $('Start').first().json.submission_id, status: 'needs_review', phase: 'write', qa: g.state.qa, questions: g.audit.findings.map(f => f.detail) } }];""", (2900, 700))
    save(w, "Checkpoint: write", ctx("Start", "submission_id"), "{ state: $json.state, phase: 'render', status: 'building', " + SAVE_TS + " }", (2660, 380))
    w.chain("Writer input", "Writer", "Assemble", "Audit input", "Audit", "Audit gate", "Retry writer?")
    w.link("Retry writer?", "Writer input", 0)
    w.link("Retry writer?", "Blocked?", 1)
    w.link("Blocked?", "Save: blocked", 0)
    w.chain("Save: blocked", "Return: blocked")
    w.link("Blocked?", "Checkpoint: write", 1)
    w.link("Route by phase", "Writer input", 2)
    w.link("Apply analysis", "Writer input", 0)
    w.link("Route by phase", "Audit input", 3)

    # ---------- render / package (the fixed output contract)
    y = 500
    svc(w, "Package outputs", "/package", "{ state: $('Audit gate').first().json.state }", (2660, y + 60), timeout=300000)
    code(w, "Contract check", """const r = $input.first().json;
const required = (r.manifest || {}).required || {};
const files = r.files || [];
const have = {}; files.forEach(f => { have[f.name] = (f.b64 || '').length; });
const missing = Object.entries(required).filter(([k, n]) => !have[n] || have[n] < 600).map(([k]) => k);
const views = ((r.manifest || {}).views || []);
if (!required.html || !required.brief) missing.push('manifest');
if (!views.includes('general')) missing.push('view_general');
if (missing.length) throw new Error('Output contract failed. Missing or empty: ' + missing.join(', '));
return [{ json: r }];""", (2900, y + 60))
    code(w, "Files to binary", """const r = $input.first().json;
const st = $('Audit gate').first().json.state;
const base = st.slug + '/v' + ((st.version || 0) + 1);
const out = [];
for (const f of r.files) {
  const data = await this.helpers.prepareBinaryData(Buffer.from(f.b64, 'base64'), f.name, f.mime);
  out.push({ json: { name: f.name, mime: f.mime, bytes: Buffer.from(f.b64, 'base64').length, path: base + '/' + f.name }, binary: { data } });
}
return out;""", (3140, y + 60))
    w.node("Upload artifact", "n8n-nodes-base.httpRequest", 4.2, {"method": "POST", "url": "={{ $('Config').first().json.supabase_url }}/storage/v1/object/{{ $('Config').first().json.bucket }}/{{ $json.path }}",
           "authentication": "predefinedCredentialType", "nodeCredentialType": "supabaseApi", "sendHeaders": True,
           "headerParameters": {"parameters": [{"name": "x-upsert", "value": "true"}, {"name": "Content-Type", "value": "={{ $json.mime }}"}]},
           "sendBody": True, "contentType": "binaryData", "inputDataFieldName": "data", "options": {"timeout": 120000}}, (3380, y + 60), SUPA_CRED, retryOnFail=True, maxTries=3, waitBetweenTries=3000)
    code(w, "Collect artifacts", """const st = $('Audit gate').first().json.state;
const base = $('Config').first().json.supabase_url + '/storage/v1/object/public/' + $('Config').first().json.bucket + '/';
const files = $('Files to binary').all().map(i => i.json);
const art = { html: null, brief: null, csv: null, pdf: {} };
for (const f of files) {
  const rec = { name: f.name, url: base + f.path, bytes: f.bytes };
  if (f.name.endsWith('_epk.html')) art.html = rec;
  else if (f.name.endsWith('_brief.md')) art.brief = rec;
  else if (f.name.endsWith('_discography.csv')) art.csv = rec;
  else if (f.name.endsWith('.pdf')) art.pdf[f.name.replace(/^.*_epk_/, '').replace('.pdf', '')] = rec;
}
const version = (st.version || 0) + 1;
st.version = version;
st.phase_done = ['extract', 'analyze', 'write', 'render'];
return [{ json: { submission_id: $('Start').first().json.submission_id, status: 'ready_for_review', phase: 'done', version, artifacts: art, qa: st.qa, state: st } }];""", (3620, y + 60))
    save(w, "Save final", ctx("Start", "submission_id"), "{ state: $json.state, status: 'ready_for_review', phase: 'done', version: $json.version, artifacts: $json.artifacts, questions: null, " + SAVE_TS + " }", (3860, y + 60))
    code(w, "Return: ready", """const c = $('Collect artifacts').first().json;
return [{ json: { submission_id: c.submission_id, status: c.status, phase: c.phase, version: c.version, artifacts: c.artifacts, qa: c.qa } }];""", (4100, y + 60))
    w.link("Blocked?", "Package outputs", 1)
    w.chain("Package outputs", "Contract check", "Files to binary", "Upload artifact", "Collect artifacts", "Save final", "Return: ready")
    return w

# =====================================================================================
# 03  PLATFORM EXTRACTOR  (sub-workflow, called once per link)
# =====================================================================================
def extractor():
    w = WF("extractor", "EPK 03 - Platform extractor (sub-workflow)")
    w.sticky("## Platform extractor\nInput: `{url, artist_names}`. Output: `{platform, url, ok, data}` or `{skipped}` or `{error}`.\n\nAll deterministic: API calls and Code. No model. A platform that blocks reading (X, LinkedIn, Instagram, Facebook) is skipped and becomes an open item, never a guess.\n\nSpotify followers and popularity can be missing in the API; the kit then says insufficient data instead of printing 0.", (-300, -60), 520, 240, 4)
    w.node("Start", "n8n-nodes-base.executeWorkflowTrigger", 1.1, {"inputSource": "passthrough"}, (0, 300))
    cfg(w, (220, 300))
    code(w, "Parse link", r"""const url = String($json.url || '').trim();
const names = $json.artist_names || [];
let u; try { u = new URL(url); } catch (e) { return [{ json: { platform: 'other', url, names, bad: true } }]; }
const h = u.hostname.replace(/^www\./, '').replace(/^m\./, '');
const blocked = ['x.com', 'twitter.com', 'linkedin.com', 'instagram.com', 'facebook.com'];
let platform = 'other', id = '', handle = '';
if (h === 'music.apple.com' || h === 'itunes.apple.com') { platform = 'apple'; const m = u.pathname.match(/\/(?:id)?(\d{5,})/); id = m ? m[1] : ''; }
else if (h === 'open.spotify.com') { platform = 'spotify'; const m = u.pathname.match(/\/artist\/([A-Za-z0-9]+)/); id = m ? m[1] : ''; }
else if (h === 'youtube.com' || h === 'youtu.be') { platform = 'youtube'; const c = u.pathname.match(/\/channel\/(UC[\w-]+)/); const at = u.pathname.match(/\/(@[^\/]+)/); id = c ? c[1] : ''; handle = at ? at[1] : ''; }
else if (blocked.some(b => h === b || h.endsWith('.' + b))) { platform = 'blocked'; }
if ((platform === 'apple' || platform === 'spotify') && !id) platform = 'other';
if (platform === 'youtube' && !id && !handle) platform = 'other';
return [{ json: { platform, url, id, handle, host: h, names } }];""", (440, 300))
    w.node("Route platform", "n8n-nodes-base.switch", 3.2, {"rules": {"values": [
        {"conditions": {"options": {"caseSensitive": True, "leftValue": "", "typeValidation": "strict", "version": 2}, "conditions": [
            {"id": f"p{i}", "leftValue": "={{ $json.platform }}", "rightValue": ph, "operator": {"type": "string", "operation": "equals"}}], "combinator": "and"},
         "renameOutput": True, "outputKey": ph} for i, ph in enumerate(["apple", "spotify", "youtube", "blocked", "other"])]}, "options": {}}, (660, 300))
    w.chain("Start", "Config", "Parse link", "Route platform")

    # apple
    http(w, "Apple lookup", "GET", "=https://itunes.apple.com/lookup?id={{ $json.id }}&entity=song&limit=200&country=us", (900, 0))
    code(w, "Normalize apple", r"""const p = $('Parse link').first().json;
const r = $json;
if (r.error || !r.results || !r.results.length) return [{ json: { platform: 'apple', url: p.url, ok: false, error: (r.error && r.error.message) || 'no results from Apple lookup' } }];
const artist = r.results.find(x => x.wrapperType === 'artist') || {};
const songs = r.results.filter(x => x.wrapperType === 'track');
const profile = artist.artistName || (songs[0] || {}).artistName || 'Unknown';
const rows = songs.map(s => ({ release: (s.collectionName || s.trackName).replace(/\s+-\s+(Single|EP)$/i, ''), format: /\s-\sSingle$/i.test(s.collectionName || '') || !s.collectionName ? 'Single' : 'Album',
  date: s.releaseDate, track: s.trackName, sec: Math.round((s.trackTimeMillis || 0) / 1000), genre: s.primaryGenreName || '', preview: s.previewUrl || '' })).filter(x => x.date);
const tags = [...new Set(songs.map(s => s.primaryGenreName).filter(Boolean))];
return [{ json: { platform: 'apple', url: p.url, ok: rows.length > 0, error: rows.length ? undefined : 'no tracks found', data: { profile, rows, genre_tags: tags } } }];""", (1140, 0))
    w.chain("Apple lookup", "Normalize apple")
    w.link("Route platform", "Apple lookup", 0)

    # spotify
    sp = {"authentication": "genericCredentialType", "genericAuthType": "oAuth2Api"}
    spc = {"oAuth2Api": {"id": "", "name": "Spotify OAuth2"}}
    http(w, "Spotify artist", "GET", "=https://api.spotify.com/v1/artists/{{ $json.id }}", (900, 160), spc, sp)
    http(w, "Spotify albums", "GET", "=https://api.spotify.com/v1/artists/{{ $('Parse link').first().json.id }}/albums", (1140, 160), spc, sp, qs={"include_groups": "album,single", "limit": "50", "market": "US"})
    code(w, "Normalize spotify", r"""const p = $('Parse link').first().json;
const a = $('Spotify artist').first().json;
const al = $json;
if (a.error || !a.name) return [{ json: { platform: 'spotify', url: p.url, ok: false, error: (a.error && (a.error.message || a.error)) || 'artist not returned' } }];
const releases = ((al.items) || []).map(x => ({ title: x.name, date: x.release_date, type: x.album_type }));
const num = v => (typeof v === 'number' ? v : null);
return [{ json: { platform: 'spotify', url: p.url, ok: true, data: { profile: a.name, followers: num((a.followers || {}).total), popularity: num(a.popularity), releases } } }];""", (1380, 160))
    w.chain("Spotify artist", "Spotify albums", "Normalize spotify")
    w.link("Route platform", "Spotify artist", 1)

    # youtube
    yq = {"authentication": "genericCredentialType", "genericAuthType": "httpQueryAuth"}
    yc = {"httpQueryAuth": {"id": "", "name": "YouTube API Key"}}
    http(w, "YouTube channel", "GET", "={{ 'https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&' + ($json.id ? 'id=' + $json.id : 'forHandle=' + encodeURIComponent($json.handle)) }}", (900, 320), yc, yq)
    http(w, "YouTube uploads", "GET", "https://www.googleapis.com/youtube/v3/playlistItems", (1140, 320), yc, yq,
         qs={"part": "contentDetails", "maxResults": "50", "playlistId": "={{ (($json.items || [])[0] || { contentDetails: { relatedPlaylists: {} } }).contentDetails.relatedPlaylists.uploads || '' }}"})
    http(w, "YouTube videos", "GET", "https://www.googleapis.com/youtube/v3/videos", (1380, 320), yc, yq,
         qs={"part": "snippet,statistics", "id": "={{ ($json.items || []).map(i => i.contentDetails.videoId).join(',') }}"})
    code(w, "Normalize youtube", r"""const p = $('Parse link').first().json;
const ch = ($('YouTube channel').first().json.items || [])[0];
if (!ch) return [{ json: { platform: 'youtube', url: p.url, ok: false, error: 'channel not found or API key missing' } }];
const vids = $json.items || [];
const n = v => (v === undefined || v === null || v === '' ? null : Number(v));
const sum = k => { let t = 0, seen = 0; vids.forEach(v => { const x = n((v.statistics || {})[k]); if (x !== null) { t += x; seen++; } }); return seen ? t : null; };
const names = (p.names || []).map(s => s.toLowerCase());
const credits = [];
vids.forEach(v => {
  const m = (v.snippet.description || '').match(/produced by[:\s]+([^\n.]+)/i);
  if (m && names.some(nm => m[1].toLowerCase().includes(nm))) credits.push({ label: 'Production credit', value: v.snippet.title + ' (produced by ' + m[1].trim() + ')' });
});
const last = vids.map(v => v.snippet.publishedAt).sort().pop() || null;
const subs = (ch.statistics || {}).hiddenSubscriberCount ? null : n((ch.statistics || {}).subscriberCount);
return [{ json: { platform: 'youtube', url: p.url, ok: true, data: { title: ch.snippet.title, subs, videos: n((ch.statistics || {}).videoCount),
  views: sum('viewCount'), likes: sum('likeCount'), comments: sum('commentCount'), last_upload: last,
  items: vids.slice(0, 50).map(v => ({ title: v.snippet.title, published: v.snippet.publishedAt, views: n((v.statistics || {}).viewCount) })), credits } } }];""", (1620, 320))
    w.chain("YouTube channel", "YouTube uploads", "YouTube videos", "Normalize youtube")
    w.link("Route platform", "YouTube channel", 2)

    # blocked / other
    code(w, "Skip blocked", """const p = $json;
return [{ json: { platform: p.host, url: p.url, skipped: 'this platform blocks automated reads' } }];""", (900, 480))
    w.link("Route platform", "Skip blocked", 3)
    http(w, "Scrape page", "POST", "https://api.firecrawl.dev/v2/scrape", (900, 640), {"httpBearerAuth": {"id": "", "name": "Firecrawl"}},
         {"authentication": "genericCredentialType", "genericAuthType": "httpBearerAuth"}, body="={{ JSON.stringify({ url: $json.url, formats: ['markdown'], onlyMainContent: true }) }}")
    code(w, "Normalize other", r"""const p = $('Parse link').first().json;
const md = ((($json.data) || {}).markdown) || '';
if ($json.error || !md) return [{ json: { platform: p.host || 'other', url: p.url, ok: false, error: ($json.error && ($json.error.message || $json.error)) || 'page returned no text' } }];
const m = md.match(/([\d][\d.,]*\s?[KkMm]?)\s*(followers|subscribers|monthly listeners|fans)/i);
const toNum = s => { const t = s.replace(/[,\s]/g, ''); const k = /k$/i.test(t) ? 1e3 : /m$/i.test(t) ? 1e6 : 1; const v = parseFloat(t); return isNaN(v) ? null : Math.round(v * k); };
return [{ json: { platform: p.host || 'other', url: p.url, ok: true, data: { followers: m ? toNum(m[1]) : null, snippet: md.slice(0, 1500) } } }];""", (1140, 640))
    w.chain("Scrape page", "Normalize other")
    w.link("Route platform", "Scrape page", 4)
    return w

# =====================================================================================
# 01  INTAKE
# =====================================================================================
def intake():
    w = WF("intake", "EPK 01 - Intake (webhook to first build)")
    w.sticky("## Intake\n`POST /webhook/epk-intake` with header `X-EPK-Key` (credential: EPK Webhook Key).\n\nBody: `{artist:{name,alias,city}, email, links:[], audiences:[], notes, bio_basis, photo_url, callback_url}`.\n\n1. **Validate** (Code, deterministic): shapes, https-only links, private-host block, slug, ids.\n2. Create the submission row, answer **202** right away.\n3. **Intake Planner** (agent): is this enough, is the identity consistent, what angle. It may search the web twice.\n4. **Plan guard** (Code): the agent can ask a question, but code decides what is allowed to continue.\n5. Run the core pipeline. It ends with HTML, PDFs and the brief every time.\n6. Callback to `callback_url` with the result.", (-300, -80), 560, 320, 4)
    webhook(w, "Webhook: epk-intake", "epk-intake", (0, 300))
    cfg(w, (220, 300))
    code(w, "Validate", r"""const b = $('Webhook: epk-intake').first().json.body || {};
const errors = [];
const s = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const a = b.artist || {};
const name = s(a.name || b.artist_name || b.name, 120);
const alias = s(a.alias || b.alias, 120);
const city = s(a.city || b.city, 80);
if (!name) errors.push('artist.name is required');
const email = s(b.email || (b.contact || {}).email, 200);
if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) errors.push('email is not valid');
const priv = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[?::1)|\.(local|internal|localhost)$/i;
const okUrl = (x, label) => { try { const u = new URL(x); if (u.protocol !== 'https:') { errors.push(label + ' must be https: ' + x.slice(0, 60)); return false; } if (priv.test(u.hostname)) { errors.push(label + ' points to a private host'); return false; } return true; } catch (e) { errors.push(label + ' is not a URL: ' + String(x).slice(0, 60)); return false; } };
const links = [...new Set((Array.isArray(b.links) ? b.links : []).map(x => s(x, 500)).filter(Boolean))].slice(0, 12);
links.forEach(l => okUrl(l, 'link'));
const cb = s(b.callback_url, 500);
if (cb) okUrl(cb, 'callback_url');
const photo = s(b.photo_url, 500);
if (photo) okUrl(photo, 'photo_url');
const map = { booking: 'booking', media: 'media', press: 'media', brand: 'brand', 'partnership/brand': 'brand', partnership: 'brand', general: 'general' };
let aud = (Array.isArray(b.audiences) ? b.audiences : []).map(x => map[String(x).toLowerCase()]).filter(Boolean);
aud = [...new Set(aud)];
if (!aud.length) aud = ['general', 'booking', 'media', 'brand'];
if (!aud.includes('general')) aud.unshift('general');
const slug = (alias || name).toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').slice(0, 60);
if (!slug) errors.push('could not make a slug from the name');
const uuid = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
const id = /^[0-9a-f-]{36}$/i.test(String(b.submission_id || '')) ? b.submission_id : uuid();
const state = { submission_id: id, slug, version: 0, year: new Date().getFullYear(), artist: { name, ...(alias ? { alias } : {}), ...(city ? { city } : {}) },
  contact: { email: email || '' }, audiences: aud, categories: aud,
  input: { links, notes: s(b.notes, 2000), bio_basis: s(b.bio_basis, 2000), photo_url: photo, city, email_confirmed: !!(b.email_confirmed && email) },
  open_items: [], history: [] };
return [{ json: { ok: errors.length === 0, errors, submission_id: id, slug, callback_url: cb, state,
  row: { id, slug, status: 'planning', phase: 'intake', version: 0, state, callback_url: cb || null } } }];""", (440, 300))
    if_(w, "Valid?", "={{ $json.ok }}", "boolean", "true", None, (660, 300))
    respond(w, "Respond 400", 400, "{ error: 'invalid submission', details: $json.errors }", (900, 460))
    sb(w, "Find existing", "GET", "epk_submissions?slug=eq.{{ $json.slug }}&select=id,status,slug", (900, 220), always=True)
    if_(w, "Slug taken?", "={{ $json.id }}", "string", "exists", None, (1120, 220))
    respond(w, "Respond 409", 409, "{ error: 'a kit for this artist already exists', submission_id: $json.id, status: $json.status, hint: 'send changes to /webhook/epk-edit' }", (1360, 100))
    sb(w, "Create submission", "POST", "epk_submissions", (1360, 320), "$('Validate').first().json.row", prefer="return=minimal")
    respond(w, "Respond 202", 202, "{ accepted: true, submission_id: $('Validate').first().json.submission_id, slug: $('Validate').first().json.slug, status: 'planning' }", (1580, 320))
    w.chain("Webhook: epk-intake", "Config", "Validate", "Valid?")
    w.link("Valid?", "Find existing", 0)
    w.link("Valid?", "Respond 400", 1)
    w.chain("Find existing", "Slug taken?")
    w.link("Slug taken?", "Respond 409", 0)
    w.link("Slug taken?", "Create submission", 1)
    w.chain("Create submission", "Respond 202")

    # planner agent
    w.node("Intake Planner", "@n8n/n8n-nodes-langchain.agent", 1.7,
           {"agent": "toolsAgent", "promptType": "define", "text": "={{ JSON.stringify({ artist: $('Validate').first().json.state.artist, links: $('Validate').first().json.state.input.links, audiences: $('Validate').first().json.state.audiences, notes: $('Validate').first().json.state.input.notes, bio_basis_given: !!$('Validate').first().json.state.input.bio_basis }) }}",
            "hasOutputParser": True, "options": {"systemMessage": PR.INTAKE_SYSTEM, "maxIterations": 4}}, (1820, 320), retryOnFail=True, maxTries=2)
    model(w, "Planner model", (1740, 560))
    parser(w, "Planner schema", PR.INTAKE_EXAMPLE, (1960, 560))
    w.node("identity_search", "@n8n/n8n-nodes-langchain.toolHttpRequest", 1.1,
           {"toolDescription": "Search the web to check that links and a name belong to one artist. Input: a short search query such as the artist name plus a platform. Returns up to 5 results with title, url and snippet.",
            "method": "POST", "url": "https://api.firecrawl.dev/v2/search", "authentication": "genericCredentialType", "genericAuthType": "httpBearerAuth",
            "sendBody": True, "specifyBody": "json", "jsonBody": "{ \"query\": \"{query}\", \"limit\": 5 }",
            "placeholderDefinitions": {"values": [{"name": "query", "description": "web search query", "type": "string"}]}}, (1840, 560), {"httpBearerAuth": {"id": "", "name": "Firecrawl"}})
    w.link("Planner model", "Intake Planner", 0, "ai_languageModel")
    w.link("Planner schema", "Intake Planner", 0, "ai_outputParser")
    w.link("identity_search", "Intake Planner", 0, "ai_tool")
    w.link("Respond 202", "Intake Planner")

    code(w, "Plan guard", r"""const v = $('Validate').first().json;
const out = $json.output || {};
const st = v.state;
const allowed = ['general', 'booking', 'media', 'brand'];
let aud = (out.audiences || []).filter(a => allowed.includes(a));
if (!aud.length) aud = st.audiences;
if (!aud.includes('general')) aud.unshift('general');
st.audiences = aud; st.categories = aud;
st.input.planner = { identity_confidence: out.identity_confidence || 'low', angle: String(out.angle || '').slice(0, 300), flags: (out.flags || []).slice(0, 8).map(x => String(x).slice(0, 200)) };
(out.flags || []).slice(0, 5).forEach(f => st.open_items.push('**Intake flag:** ' + String(f).slice(0, 200)));
const noLinks = st.input.links.length === 0;
const needs = noLinks || out.identity_confidence === 'low' || !!out.needs_clarification;
const q = noLinks ? 'No links were provided. Send at least one Apple Music, Spotify or YouTube artist link.' : (String(out.question || '').slice(0, 300) || 'The links do not clearly match the artist name. Confirm which profiles are yours.');
st.history = [{ at: new Date().toISOString(), event: 'intake', needs_clarification: needs }];
return [{ json: { needs, question: q, state: st } }];""", (2100, 320))
    w.chain("Intake Planner", "Plan guard")
    if_(w, "Needs input?", "={{ $json.needs }}", "boolean", "true", None, (2340, 320))
    w.chain("Plan guard", "Needs input?")
    save(w, "Save: awaiting input", ctx("Validate", "submission_id"), "{ state: $json.state, status: 'awaiting_input', phase: 'intake', questions: [$json.question], " + SAVE_TS + " }", (2580, 200))
    n1 = notify(w, "Question", ctx("Validate", "callback_url"), "{ event: 'needs_input', submission_id: $('Validate').first().json.submission_id, questions: [$('Plan guard').first().json.question] }", (2820, 200))
    w.chain("Save: awaiting input", n1)
    w.link("Needs input?", "Save: awaiting input", 0)
    save(w, "Save: planned", ctx("Validate", "submission_id"), "{ state: $json.state, status: 'building', phase: 'extract', questions: null, " + SAVE_TS + " }", (2580, 440))
    code(w, "Core input", "const v = $('Validate').first().json; const st = $('Plan guard').first().json.state; return [{ json: { submission_id: v.submission_id, from_phase: 'extract', state: st } }];", (2820, 440))
    exec_wf(w, "Run core pipeline", CORE_ID, (3060, 440))
    n2 = notify(w, "Result", ctx("Validate", "callback_url"),
                "{ event: $json.status === 'ready_for_review' ? 'ready' : ($json.status === 'awaiting_input' ? 'needs_input' : 'needs_review'), submission_id: $json.submission_id, status: $json.status, version: $json.version, artifacts: $json.artifacts, qa: $json.qa, questions: $json.questions }", (3300, 440))
    w.link("Needs input?", "Save: planned", 1)
    w.chain("Save: planned", "Core input", "Run core pipeline", n2)
    return w

# =====================================================================================
# 02  EDITOR
# =====================================================================================
def editor():
    w = WF("editor", "EPK 02 - Editor (webhook to resume and edit)")
    w.sticky("## Editor\n`POST /webhook/epk-edit` with `{submission_id | slug, instruction, callback_url}`.\n\nPicks up the saved state and does one of three things:\n- **resume** (instruction is resume, retry or continue): code finds the first unfinished phase and re-enters the core there. No model.\n- **intake answer** (kit never got past intake): code adds the answer to the notes and starts the build.\n- **plan** (everything else): the **Edit Planner** agent turns the instruction into JSON-patch operations; code validates them against a whitelist, works out the earliest phase to re-run, and re-enters the core there.\n\nFacts (catalog, counts, followers) cannot be edited by instruction; they come from the platforms. A run that is already in progress returns 409.", (-300, -100), 600, 360, 4)
    webhook(w, "Webhook: epk-edit", "epk-edit", (0, 300))
    cfg(w, (220, 300))
    code(w, "Validate", r"""const b = $('Webhook: epk-edit').first().json.body || {};
const errors = [];
const sid = String(b.submission_id || '').trim();
const slug = String(b.slug || '').trim().toLowerCase();
if (!/^[0-9a-f-]{36}$/i.test(sid) && !/^[a-z0-9-]{1,60}$/.test(slug)) errors.push('send submission_id (uuid) or slug');
const instruction = String(b.instruction || '').trim().slice(0, 2000);
if (!instruction) errors.push('instruction is required');
let cb = String(b.callback_url || '').trim();
if (cb) { try { const u = new URL(cb); if (u.protocol !== 'https:' || /^(localhost|127\.|10\.|192\.168\.|169\.254\.)/.test(u.hostname) || /\.(local|internal)$/.test(u.hostname)) { errors.push('callback_url must be a public https URL'); cb = ''; } } catch (e) { errors.push('callback_url is not a URL'); cb = ''; } }
const filter = /^[0-9a-f-]{36}$/i.test(sid) ? 'id=eq.' + sid : 'slug=eq.' + slug;
return [{ json: { ok: errors.length === 0, errors, filter, instruction, callback_url: cb } }];""", (440, 300))
    if_(w, "Valid?", "={{ $json.ok }}", "boolean", "true", None, (660, 300))
    respond(w, "Respond 400", 400, "{ error: 'invalid request', details: $json.errors }", (900, 460))
    sb(w, "Load submission", "GET", "epk_submissions?{{ $json.filter }}&select=*", (900, 220), always=True)
    if_(w, "Found?", "={{ $json.id }}", "string", "exists", None, (1120, 220))
    respond(w, "Respond 404", 404, "{ error: 'submission not found' }", (1360, 400))
    code(w, "Classify", r"""const row = $json;
const v = $('Validate').first().json;
const st = row.state || {};
const age = Date.now() - new Date(row.updated_at || 0).getTime();
const running = ['building', 'editing', 'planning'].includes(row.status) && age < 15 * 60 * 1000;
const PH = ['extract', 'analyze', 'write', 'render'];
const done = st.phase_done || [];
const nextPhase = PH.find(p => !done.includes(p)) || 'render';
const resume = /^\s*(resume|retry|continue|rerun|re-run|rebuild|try again)\b/i.test(v.instruction);
const mode = !st.facts ? 'intake_answer' : (resume ? 'resume' : 'plan');
return [{ json: { busy: running, mode, next_phase: nextPhase, row, submission_id: row.id, prior_status: row.status, version: row.version, callback_url: v.callback_url || row.callback_url || '', instruction: v.instruction } }];""", (1360, 220))
    if_(w, "Busy?", "={{ $json.busy }}", "boolean", "true", None, (1580, 220))
    respond(w, "Respond 409", 409, "{ error: 'a build or edit is already running for this kit', submission_id: $json.submission_id, hint: 'retry in a few minutes; a stalled run is treated as failed after 15 minutes' }", (1820, 100))
    sb(w, "Acquire lock", "PATCH", "epk_submissions?id=eq.{{ $json.submission_id }}&version=eq.{{ $json.version }}&status=eq.{{ $json.prior_status }}&select=id",
       (1820, 320), "{ status: 'editing', " + SAVE_TS + " }", always=True)
    if_(w, "Lock ok?", "={{ $json.id }}", "string", "exists", None, (2040, 320))
    respond(w, "Respond 409 (lock)", 409, "{ error: 'someone else just started a change; try again' }", (2280, 460))
    respond(w, "Respond 202", 202, "{ accepted: true, submission_id: $('Classify').first().json.submission_id, mode: $('Classify').first().json.mode }", (2280, 300))
    w.chain("Webhook: epk-edit", "Config", "Validate", "Valid?")
    w.link("Valid?", "Load submission", 0)
    w.link("Valid?", "Respond 400", 1)
    w.chain("Load submission", "Found?")
    w.link("Found?", "Classify", 0)
    w.link("Found?", "Respond 404", 1)
    w.chain("Classify", "Busy?")
    w.link("Busy?", "Respond 409", 0)
    w.link("Busy?", "Acquire lock", 1)
    w.chain("Acquire lock", "Lock ok?")
    w.link("Lock ok?", "Respond 202", 0)
    w.link("Lock ok?", "Respond 409 (lock)", 1)

    w.node("Mode", "n8n-nodes-base.switch", 3.2, {"rules": {"values": [
        {"conditions": {"options": {"caseSensitive": True, "leftValue": "", "typeValidation": "strict", "version": 2}, "conditions": [
            {"id": f"m{i}", "leftValue": "={{ $('Classify').first().json.mode }}", "rightValue": m, "operator": {"type": "string", "operation": "equals"}}], "combinator": "and"},
         "renameOutput": True, "outputKey": m} for i, m in enumerate(["resume", "intake_answer", "plan"])]}, "options": {}}, (2520, 300))
    w.link("Respond 202", "Mode")

    # resume (deterministic)
    code(w, "Resume input", "const c = $('Classify').first().json; return [{ json: { submission_id: c.submission_id, from_phase: c.next_phase, state: c.row.state } }];", (2780, 100))
    # intake answer (deterministic)
    code(w, "Apply answer", r"""const c = $('Classify').first().json;
const st = c.row.state;
st.input = st.input || {};
st.input.notes = ((st.input.notes || '') + '\n' + c.instruction).trim().slice(0, 2000);
const urls = (c.instruction.match(/https:\/\/[^\s)>"']+/g) || []);
st.input.links = [...new Set([...(st.input.links || []), ...urls])].slice(0, 12);
st.history = [...(st.history || []), { at: new Date().toISOString(), event: 'intake_answer', instruction: c.instruction.slice(0, 300) }].slice(-20);
return [{ json: { submission_id: c.submission_id, from_phase: 'extract', state: st } }];""", (2780, 260))
    # plan (agentic + deterministic validation)
    svc(w, "Summary (planner)", "/summary", "{ state: $('Classify').first().json.row.state }", (2780, 460))
    w.node("Edit Planner", "@n8n/n8n-nodes-langchain.agent", 1.7,
           {"agent": "toolsAgent", "promptType": "define", "text": "={{ JSON.stringify({ instruction: $('Classify').first().json.instruction, kit: $json.summary }) }}",
            "hasOutputParser": True, "options": {"systemMessage": PR.EDIT_SYSTEM, "maxIterations": 4}}, (3020, 460), retryOnFail=True, maxTries=2)
    model(w, "Edit model", (2940, 700))
    parser(w, "Edit schema", PR.EDIT_EXAMPLE, (3160, 700))
    w.node("read_state_section", "@n8n/n8n-nodes-langchain.toolHttpRequest", 1.1,
           {"toolDescription": "Read one section of the current kit so you can see the exact existing wording before editing it. Input: section name, one of copy, storyline, featured, credits, open_items, analysis.",
            "method": "GET", "url": "={{ $('Config').first().json.supabase_url }}/rest/v1/epk_submissions?id=eq.{{ $('Classify').first().json.submission_id }}&select=s:state->{section}",
            "authentication": "predefinedCredentialType", "nodeCredentialType": "supabaseApi",
            "placeholderDefinitions": {"values": [{"name": "section", "description": "one of copy, storyline, featured, credits, open_items, analysis", "type": "string"}]}}, (3080, 700), SUPA_CRED)
    w.link("Edit model", "Edit Planner", 0, "ai_languageModel")
    w.link("Edit schema", "Edit Planner", 0, "ai_outputParser")
    w.link("read_state_section", "Edit Planner", 0, "ai_tool")
    svc(w, "Apply patch", "/patch", "{ state: $('Classify').first().json.row.state, ops: ($json.output.needs_clarification ? [] : ($json.output.ops || [])), planner_rerun: $json.output.rerun_from || 'none' }", (3300, 460))
    code(w, "Decide", r"""const c = $('Classify').first().json;
const plan = $('Edit Planner').first().json.output || {};
const p = $json;
const nothing = !p.applied.length && p.rerun_from === 'none';
const ask = !!plan.needs_clarification || nothing;
let q = String(plan.question || '').slice(0, 300);
if (!q && nothing) q = 'I could not turn that into a change. Say which part to change (for example the short bio, the media tagline, the contact email) and what it should say.';
if (p.rejected.length) q = (q ? q + ' ' : '') + 'Not changed: ' + p.rejected.map(r => r.path + ' (' + r.reason + ')').join(', ') + '.';
const st = p.state;
st.history = [...(st.history || []), { at: new Date().toISOString(), event: 'edit', instruction: c.instruction.slice(0, 300), intent: plan.intent || '', applied: p.applied.map(a => a.path), rejected: p.rejected.map(r => r.path), rerun_from: p.rerun_from }].slice(-20);
return [{ json: { ask, question: q, submission_id: c.submission_id, from_phase: p.rerun_from === 'none' ? 'render' : p.rerun_from, state: ask ? c.row.state : st, risk: plan.risk || 'low', summary: plan.summary || '' } }];""", (3540, 460))
    if_(w, "Ask?", "={{ $json.ask }}", "boolean", "true", None, (3780, 460))
    save(w, "Save: awaiting input", "$('Classify').first().json.submission_id", "{ status: 'awaiting_input', questions: [$json.question], " + SAVE_TS + " }", (4020, 340))
    n1 = notify(w, "Question", "$('Classify').first().json.callback_url", "{ event: 'needs_input', submission_id: $('Classify').first().json.submission_id, questions: [$('Decide').first().json.question] }", (4260, 340))
    w.chain("Save: awaiting input", n1)
    save(w, "Save: edited", "$('Classify').first().json.submission_id", "{ state: $json.state, phase: $json.from_phase, status: 'editing', questions: null, " + SAVE_TS + " }", (4020, 580))
    code(w, "Plan input", "const d = $('Decide').first().json; return [{ json: { submission_id: d.submission_id, from_phase: d.from_phase, state: d.state } }];", (4260, 580))
    w.link("Mode", "Resume input", 0)
    w.link("Mode", "Apply answer", 1)
    w.link("Mode", "Summary (planner)", 2)
    w.chain("Summary (planner)", "Edit Planner", "Apply patch", "Decide", "Ask?")
    w.link("Ask?", "Save: awaiting input", 0)
    w.link("Ask?", "Save: edited", 1)
    w.chain("Save: edited", "Plan input")

    exec_wf(w, "Run core pipeline", CORE_ID, (4520, 260))
    n2 = notify(w, "Result", "$('Classify').first().json.callback_url",
                "{ event: $json.status === 'ready_for_review' ? 'ready' : ($json.status === 'awaiting_input' ? 'needs_input' : 'needs_review'), submission_id: $json.submission_id, status: $json.status, version: $json.version, artifacts: $json.artifacts, qa: $json.qa, questions: $json.questions }", (4760, 260))
    w.link("Resume input", "Run core pipeline")
    w.link("Apply answer", "Run core pipeline")
    w.link("Plan input", "Run core pipeline")
    w.chain("Run core pipeline", n2)
    return w

# =====================================================================================
# 04  ERROR HANDLER
# =====================================================================================
def errors():
    w = WF("errors", "EPK 04 - Error handler")
    w.sticky("## Error handler\nSet this as the **Error workflow** in the settings of workflows 00 to 03. It only alerts. It does not change submission state: a run stuck in `building` or `editing` for more than 15 minutes counts as failed, and `/epk-edit` with `resume` continues from the last checkpoint.", (-80, 20), 460, 160, 4)
    w.node("Error Trigger", "n8n-nodes-base.errorTrigger", 1, {}, (0, 300))
    cfg(w, (220, 300))
    if_(w, "Alert set?", "={{ $json.alert_webhook }}", "string", "notEmpty", "", (440, 300))
    http(w, "Send alert", "POST", "={{ $('Config').first().json.alert_webhook }}", (680, 300),
         body="={{ JSON.stringify({ text: 'EPK workflow failed: ' + $('Error Trigger').first().json.workflow.name + ' | node: ' + (($('Error Trigger').first().json.execution || {}).lastNodeExecuted || 'unknown') + ' | ' + String((($('Error Trigger').first().json.execution || {}).error || {}).message || '').slice(0, 300) + ' | execution ' + (($('Error Trigger').first().json.execution || {}).id || '') }) }}")
    w.chain("Error Trigger", "Config", "Alert set?")
    w.link("Alert set?", "Send alert", 0)
    return w

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for fn, f in [("00-epk-core-pipeline", core), ("01-epk-intake", intake), ("02-epk-editor", editor), ("03-epk-platform-extractor", extractor), ("04-epk-error-handler", errors)]:
        d = f().dump()
        json.dump(d, open(os.path.join(OUT, fn + ".json"), "w"), indent=2)
        print(fn, len(d["nodes"]), "nodes")
