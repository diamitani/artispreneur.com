import test from 'node:test';
import assert from 'node:assert/strict';
import { unzipSync, strFromU8 } from 'fflate';
import { parseSearchRss, relevantSearchResults, readableHtml, sourceZip, validateSourceFiles, validateVector } from '../lib/agent/source-artifacts';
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
  const results = parseSearchRss('<rss><item><title>Result &amp; fact</title><link>https://example.com/a</link><description>Source text</description></item><item><title>Bad</title><link>javascript:alert(1)</link></item></rss>');
  assert.deepEqual(results, [{ title: 'Result & fact', url: 'https://example.com/a', excerpt: 'Source text' }]);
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
