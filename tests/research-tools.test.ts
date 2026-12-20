import test from 'node:test';
import assert from 'node:assert/strict';
import { unzipSync, strFromU8 } from 'fflate';
import { relevantSearchResults, readableHtml, sourceZip, validateSourceFiles, validateVector } from '../lib/agent/source-artifacts';
import { parseBraveResponse, parseDuckDuckGoHtml, parseExaResponse, parseTavilyResponse, parseWikipediaResponse, searchWeb, unwrapDuckDuckGoLink, type SearchFetcher } from '../lib/agent/web-search';
import { readFileSync } from 'node:fs';

test('source ZIP contains the exact files and rejects traversal, duplicates and oversized payloads', () => {
  const files = [{ path: 'index.html', content: '<!doctype html><title>Original site</title>' }, { path: 'css/site.css', content: 'body {color: black}' }];
  const archive = unzipSync(sourceZip(files));
  assert.equal(strFromU8(archive['index.html']), files[0].content);
  for (const path of ['../x', '/x', 'a/../../x', './x', 'a//x']) assert.throws(() => validateSourceFiles([{ path, content: 'x' }]));
  assert.throws(() => validateSourceFiles([files[0], files[0]]));
  assert.throws(() => validateSourceFiles([{ path: 'x', content: 'x'.repeat(50001) }]));
});
test('static SVG rejects scripts, embedded HTML, active links and remote resources', () => {
  validateVector('<svg xmlns="http://www.w3.org/2000/svg"><circle cx="10" cy="10" r="8"/></svg>');
  for (const value of ['<script>alert(1)</script>', '<foreignObject/>', '<path onclick="x"/>', '<image href="https://example.com/x"/>', '<path style="fill:url(https://example.com)"/>', '<use xlink:href="#x"/>', '<!ENTITY x SYSTEM "x">']) assert.throws(() => validateVector(`<svg>${value}</svg>`));
});
test('public source parser strips scripts and returns only HTTPS result links', () => {
  assert.equal(readableHtml('<style>x</style><p>Read &amp; cite</p><script>bad()</script>'), 'Read & cite');
  const brave = parseBraveResponse({ web: { results: [
    { title: 'Result &amp; fact', url: 'https://example.com/a', description: 'Source <strong>text</strong>' },
    { title: 'Bad', url: 'javascript:alert(1)', description: 'x' },
    { title: 'Plain http', url: 'http://example.com/b', description: 'x' },
  ] } });
  assert.deepEqual(brave, [{ title: 'Result & fact', url: 'https://example.com/a', excerpt: 'Source text' }]);
});

// --- web_search provider chain (offline: a fake fetcher stands in for the network) ---
const DDG_HTML = `<div class="result"><h2 class="result__title"><a rel="nofollow" class="result__a" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fwww.bmi.com%2Fjoin%3Fa%3D1%26b%3D2&amp;rut=abc">BMI &amp; songwriter <b>registration</b></a></h2>
<a class="result__snippet" href="//duckduckgo.com/l/?uddg=x">Register your songs with <b>BMI</b> to collect royalties.</a></div>
<div class="result"><a rel="nofollow" class="result__a" href="//duckduckgo.com/y.js?ad_provider=bing&amp;u=1">Sponsored ad</a></div>
<div class="result"><a class="result__a" href="https://www.ascap.com/help">ASCAP songwriter registration help</a><a class="result__snippet">Join ASCAP as a songwriter.</a></div>`;
const reply = (status: number, body: unknown) => ({ status, body: Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)) });
function fakeFetcher(routes: Record<string, (url: string, headers: Record<string, string>) => { status: number; body: Buffer }>) {
  const calls: { host: string; headers: Record<string, string>; method?: string; body?: string }[] = [];
  const fetcher: SearchFetcher = async (url, options) => {
    const host = new URL(url).hostname;
    calls.push({ host, headers: options.headers ?? {}, method: options.method, body: options.body });
    assert.ok(options.allowedHost?.(host), `${host} must be allow-listed for its own call`);
    const route = routes[host];
    if (!route) throw new Error(`unexpected host ${host}`);
    return route(url, options.headers ?? {});
  };
  return { fetcher, calls };
}

test('DuckDuckGo parser unwraps redirect links, decodes text, and drops ads', () => {
  assert.equal(unwrapDuckDuckGoLink('//duckduckgo.com/l/?uddg=https%3A%2F%2Fexample.org%2Fx%3Fa%3D1&rut=z'), 'https://example.org/x?a=1');
  assert.equal(unwrapDuckDuckGoLink('//duckduckgo.com/y.js?ad=1'), null);
  const hits = parseDuckDuckGoHtml(DDG_HTML);
  assert.deepEqual(hits, [
    { title: 'BMI & songwriter registration', url: 'https://www.bmi.com/join?a=1&b=2', excerpt: 'Register your songs with BMI to collect royalties.' },
    { title: 'ASCAP songwriter registration help', url: 'https://www.ascap.com/help', excerpt: 'Join ASCAP as a songwriter.' },
  ]);
});

test('Tavily and Wikipedia parsers return only titled HTTPS results', () => {
  assert.deepEqual(parseTavilyResponse({ results: [{ title: 'T', url: 'https://t.example/a', content: 'body' }, { title: '', url: 'https://t.example/b', content: 'no title' }] }), [{ title: 'T', url: 'https://t.example/a', excerpt: 'body' }]);
  assert.deepEqual(parseWikipediaResponse({ query: { search: [{ title: 'Broadcast Music, Inc.', snippet: '<span class="searchmatch">BMI</span> is a PRO' }] } }),
    [{ title: 'Broadcast Music, Inc.', url: 'https://en.wikipedia.org/wiki/Broadcast_Music%2C_Inc.', excerpt: 'BMI is a PRO' }]);
  assert.deepEqual(parseBraveResponse({}), []);
  assert.deepEqual(parseTavilyResponse(null), []);
});

test('web_search with no keys uses DuckDuckGo and sends an honest user agent', async () => {
  const { fetcher, calls } = fakeFetcher({ 'html.duckduckgo.com': () => reply(200, DDG_HTML) });
  const out = await searchWeb('BMI songwriter registration', { fetcher, env: {} });
  assert.ok(out.ok && out.provider === 'duckduckgo');
  assert.equal(out.ok && out.results.length, 2);
  assert.deepEqual(out.tried, [{ provider: 'duckduckgo', outcome: 'results' }]);
  assert.match(calls[0].headers['User-Agent'], /^ArtispreneurBot\//);
});

test('Exa parser uses highlights as the excerpt and returns only titled HTTPS results', () => {
  assert.deepEqual(parseExaResponse({ results: [
    { title: 'BMI &amp; registration', url: 'https://www.bmi.com/join', highlights: ['Register <b>songs</b>', 'collect royalties'] },
    { title: 'Plain http', url: 'http://example.com/b', highlights: ['x'] },
    { title: '', url: 'https://example.com/c', highlights: ['no title'] },
    { title: 'Summary fallback', url: 'https://example.com/d', summary: 'A summary' },
  ] }), [
    { title: 'BMI & registration', url: 'https://www.bmi.com/join', excerpt: 'Register songs collect royalties' },
    { title: 'Summary fallback', url: 'https://example.com/d', excerpt: 'A summary' },
  ]);
  assert.deepEqual(parseExaResponse(null), []);
  assert.deepEqual(parseExaResponse({}), []);
  // Malformed rows (non-string fields) are dropped, never thrown on.
  assert.deepEqual(parseExaResponse({ results: [{ title: 42, url: 'https://example.com/e', highlights: ['x'] }, { title: 'Ok', url: 'https://example.com/f', summary: 7 }] }),
    [{ title: 'Ok', url: 'https://example.com/f', excerpt: '' }]);
});

test('web_search tries Exa first when EXA_AI_API_KEY is set, sends x-api-key, and never leaks it', async () => {
  const { fetcher, calls } = fakeFetcher({
    'api.exa.ai': () => reply(200, { results: [{ title: 'Exa hit', url: 'https://example.com/exa', highlights: ['relevant excerpt'] }] }),
    'api.search.brave.com': () => reply(200, { web: { results: [{ title: 'Brave hit', url: 'https://example.com/brave', description: 'excerpt' }] } }),
  });
  const out = await searchWeb('BMI songwriter registration', { fetcher, env: { EXA_AI_API_KEY: 'exa-secret-key', BRAVE_SEARCH_API_KEY: 'sk-secret-brave' } });
  assert.ok(out.ok && out.provider === 'exa' && out.provider_label === 'Exa');
  assert.deepEqual(out.ok && out.results, [{ title: 'Exa hit', url: 'https://example.com/exa', excerpt: 'relevant excerpt' }]);
  assert.deepEqual(calls.map(c => c.host), ['api.exa.ai'], 'Exa answered, so Brave is never called');
  assert.equal(calls[0].method, 'POST');
  assert.equal(calls[0].headers['x-api-key'], 'exa-secret-key');
  assert.match(calls[0].headers['User-Agent'], /^ArtispreneurBot\//);
  assert.deepEqual(JSON.parse(calls[0].body ?? '{}'), { query: 'BMI songwriter registration', numResults: 8, contents: { highlights: true } });
  assert.ok(!JSON.stringify(out).includes('exa-secret-key'));
});

test('web_search accepts EXA_API_KEY as an alias and falls through a blocked Exa to the next engine', async () => {
  const { fetcher, calls } = fakeFetcher({
    'api.exa.ai': () => reply(401, 'bad key'),
    'html.duckduckgo.com': () => reply(200, DDG_HTML),
  });
  const out = await searchWeb('BMI songwriter registration', { fetcher, env: { EXA_API_KEY: 'alias-key' } });
  assert.ok(out.ok && out.provider === 'duckduckgo');
  assert.deepEqual(out.tried.map(t => `${t.provider}:${t.outcome}`), ['exa:blocked', 'duckduckgo:results']);
  assert.equal(calls[0].headers['x-api-key'], 'alias-key');
});

test('web_search prefers a configured Brave key, and never leaks it into the result', async () => {
  const { fetcher, calls } = fakeFetcher({ 'api.search.brave.com': () => reply(200, { web: { results: [{ title: 'Brave hit', url: 'https://example.com/brave', description: 'excerpt' }] } }) });
  const out = await searchWeb('anything at all', { fetcher, env: { BRAVE_SEARCH_API_KEY: 'sk-secret-brave' } });
  assert.ok(out.ok && out.provider === 'brave');
  assert.equal(calls[0].headers['X-Subscription-Token'], 'sk-secret-brave');
  assert.ok(!JSON.stringify(out).includes('sk-secret-brave'));
});

test('web_search falls through a blocked engine instead of failing, and reports what it tried', async () => {
  const { fetcher } = fakeFetcher({
    'api.search.brave.com': () => reply(429, 'rate limited'),
    'api.tavily.com': () => reply(401, 'bad key'),
    'html.duckduckgo.com': () => reply(202, '<html>challenge</html>'),
    'en.wikipedia.org': () => reply(200, { query: { search: [{ title: 'Broadcast Music, Inc.', snippet: 'BMI songwriter registration is a PRO' }] } }),
  });
  const out = await searchWeb('BMI songwriter registration', { fetcher, env: { BRAVE_SEARCH_API_KEY: 'a', TAVILY_API_KEY: 'b' } });
  assert.ok(out.ok && out.provider === 'wikipedia');
  assert.deepEqual(out.tried.map(t => `${t.provider}:${t.outcome}`), ['brave:blocked', 'tavily:blocked', 'duckduckgo:blocked', 'wikipedia:results']);
});

test('web_search treats a 200 page with no result list as a bot check, not as zero results', async () => {
  const { fetcher } = fakeFetcher({ 'html.duckduckgo.com': () => reply(200, '<html>unusual traffic</html>'), 'en.wikipedia.org': () => { throw new Error('offline'); } });
  const out = await searchWeb('BMI songwriter registration', { fetcher, env: {} });
  assert.equal(out.ok, false);
  assert.deepEqual(out.tried, [{ provider: 'duckduckgo', outcome: 'blocked' }, { provider: 'wikipedia', outcome: 'error' }]);
});

test('web_search is honest when engines answer but nothing is relevant: empty state, no invented results', async () => {
  const body = { query: { search: [{ title: 'Body mass index', snippet: 'weight and height' }] } };
  const { fetcher } = fakeFetcher({ 'html.duckduckgo.com': () => reply(200, '<div>No results.</div>'), 'en.wikipedia.org': () => reply(200, body) });
  const out = await searchWeb('BMI songwriter registration', { fetcher, env: {} });
  assert.ok(out.ok && out.provider === null && out.results.length === 0);
  assert.deepEqual(out.tried.map(t => t.outcome), ['empty', 'empty']);
});

test('web_search stops starting new engines once its time budget is spent', async () => {
  let clock = 0;
  const { fetcher, calls } = fakeFetcher({ 'html.duckduckgo.com': () => { clock += 20_000; return reply(202, ''); }, 'en.wikipedia.org': () => reply(200, {}) });
  const out = await searchWeb('BMI songwriter registration', { fetcher, env: {}, now: () => clock });
  assert.equal(out.ok, false);
  assert.deepEqual(calls.map(c => c.host), ['html.duckduckgo.com']);
});

test('the chat web_search tool uses the provider chain, not a single scraped engine', () => {
  const tools = readFileSync('app/api/chat/research-tools.ts', 'utf8');
  assert.ok(tools.includes('searchWeb(query, { fetcher: safeRemoteFetch })'));
  assert.ok(!tools.includes('bing.com'));
});
test('artifact route scopes owner and forces inert download; tools are available on free and paid chat paths', () => {
  const route = readFileSync('app/api/artifacts/[id]/route.ts', 'utf8');
  assert.ok(route.includes('.eq("user_id", user.id)'));
  assert.ok(route.includes('"Content-Type": "application/octet-stream"'));
  assert.ok(route.includes("sandbox; default-src 'none'"));
  const chat = readFileSync('app/api/chat/route.ts', 'utf8');
  assert.equal((chat.match(/\.\.\.createResearchTools\(/g) ?? []).length, 2);
  const tools = readFileSync('app/api/chat/research-tools.ts', 'utf8');
  assert.ok(tools.includes('loadReadyAttachments(ctx.sb, ctx.userId'));
  assert.ok(tools.includes('safeRemoteFetch'));
  assert.ok(!tools.includes('paidModel'));
});
test('console reuses the authenticated budgeted chat, never its own paid gateway', () => {
  const consoleRoute = readFileSync('app/api/rostr/chat/route.ts', 'utf8');
  assert.ok(consoleRoute.includes('await runChat(req)'));
  assert.ok(!consoleRoute.includes('paidModel'));
  assert.ok(!consoleRoute.includes('getMasterRostrTools'));
});

test('search excludes clearly unrelated excerpts', () => {
  const medical = { title: "BMI Calculator", url: "https://example.com", excerpt: "Body mass index and weight" };
  const music = { title: "BMI songwriter registration", url: "https://example.org", excerpt: "Membership for music writers" };
  assert.deepEqual(relevantSearchResults("BMI songwriter official registration", [medical, music]), [music]);
  assert.deepEqual(relevantSearchResults("Artispreneur", [medical]), []);
});

test('deterministic planners are retained but canned sandbox success is not exposed', () => {
  const tools = readFileSync('app/api/chat/research-tools.ts', 'utf8');
  assert.ok(tools.includes('execute_sandbox: _stub, ...planningTools'));
  assert.ok(tools.includes('...planningTools'));
  assert.ok(tools.includes('found.source !== "custom"'));
});
