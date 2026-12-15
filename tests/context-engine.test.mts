import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Artist context engine (lib/agent/context-engine.ts): per-artist memory for Artie.
let workspaceId = 'artist-one';
mock.module('../lib/rostr/runtime-skills.ts', { namedExports: {
  listWorkspaceRuntimeSkills: async () => ({ workspaceId, bundle: { workspaces: [{ id: workspaceId, name: `WS ${workspaceId}` }] }, skills: [] }),
} });
const ce = await import('../lib/agent/context-engine.ts');

type Row = Record<string, any>;
const notes: Row[] = [
  { id: 'n1', user_id: 'owner', title: 'Tone', body: 'Short, confident answers', created_at: '2026-12-01', payload: { memoryKind: 'artist-memory-v1', memoryWorkspaceId: 'artist-one' } },
  { id: 'n2', user_id: 'owner', title: 'Other artist', body: 'Belongs to artist two', created_at: '2026-12-01', payload: { memoryKind: 'artist-memory-v1', memoryWorkspaceId: 'artist-two' } },
];
const sessions: Row[] = [
  { id: 's1', user_id: 'owner', workspace_id: 'artist-one', source: 'chat', summary: 'Chat on the Release desk', artist_said: 'My single Midnight Drive comes out March 3', reply_excerpt: 'Pitch playlists by Feb 10', result: 'ok', what_worked: [], what_failed: [], tags: [], created_at: '2026-12-10T10:00:00Z' },
  { id: 's2', user_id: 'owner', workspace_id: 'artist-two', source: 'chat', summary: 'Chat on the Main desk', artist_said: 'Drill producer from Atlanta, Midnight is my tag', reply_excerpt: '', result: 'ok', what_worked: [], what_failed: [], tags: [], created_at: '2026-12-11T10:00:00Z' },
  { id: 's3', user_id: 'stranger', workspace_id: 'artist-one', source: 'chat', summary: 'Stranger chat', artist_said: 'Midnight Drive is my song too', reply_excerpt: '', result: 'ok', what_worked: [], what_failed: [], tags: [], created_at: '2026-12-12T10:00:00Z' },
];
const inserted: Row[] = [];
let failInsert = false;
let textQueries: string[] = [];

/** Just enough of the Supabase builder: eq, contains, textSearch (word match), order, limit, insert. */
function fakeSb() {
  return { from(table: string) {
    let rows = table === 'desk_items' ? notes : table === 'artist_sessions' ? sessions : [];
    let op = 'select'; let payload: Row | null = null; let max = 50;
    const q: any = {
      select: () => q, order: () => { rows = [...rows].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))); return q; },
      eq: (k: string, v: unknown) => { rows = rows.filter((r) => r[k] === v); return q; },
      contains: (_k: string, want: Row) => { rows = rows.filter((r) => Object.entries(want).every(([k, v]) => r.payload?.[k] === v)); return q; },
      textSearch: (_col: string, query: string) => { textQueries.push(query); const words = query.split(' or '); rows = rows.filter((r) => words.some((w) => `${r.artist_said} ${r.summary} ${r.reply_excerpt}`.toLowerCase().includes(w))); return q; },
      limit: (n: number) => { max = n; return q; },
      insert: (p: Row) => { op = 'insert'; payload = p; return q; },
      single: async () => { if (failInsert) return { data: null, error: { code: '42P01' } }; inserted.push(payload!); return { data: { id: `new-${inserted.length}` }, error: null }; },
      then: (fn: any) => Promise.resolve(op === 'select' ? { data: rows.slice(0, max), error: null } : { data: null, error: null }).then(fn),
    };
    return q;
  } } as never;
}

test('off unless ARTIE_CONTEXT_ENGINE=on; loads nothing when off', async () => {
  assert.equal(ce.contextEngineEnabled({}), false);
  assert.equal(ce.contextEngineEnabled({ ARTIE_CONTEXT_ENGINE: 'ON ' }), true);
  delete process.env.ARTIE_CONTEXT_ENGINE;
  assert.equal(await ce.loadArtistContext(fakeSb(), 'owner', 'midnight drive'), null);
  assert.equal(ce.formatArtistContext(null), '');
  assert.equal(ce.factsFromContext(null), '');
});

test('search query: distinct keywords OR-ed, no stopwords, no operators the artist did not mean', () => {
  assert.equal(ce.toSearchQuery('Can you help me with the rollout for "Midnight Drive" -- my single?'), 'rollout or midnight or drive or single');
  assert.equal(ce.toSearchQuery('-drill hip-hop'), 'drill or hip-hop');
  assert.equal(ce.toSearchQuery('ok so'), '');
});

test('recall is scoped to owner AND active artist workspace', async () => {
  process.env.ARTIE_CONTEXT_ENGINE = 'on';
  workspaceId = 'artist-one';
  const one = await ce.loadArtistContext(fakeSb(), 'owner', 'When does Midnight Drive come out?');
  assert.ok(one);
  assert.deepEqual(one!.notes.map((n) => n.id), ['n1']);
  assert.deepEqual(one!.recent.map((s) => s.id), ['s1']);
  assert.equal(one!.matches.length, 0, 'a match already in the recent list is not repeated');
  workspaceId = 'artist-two';
  const two = await ce.loadArtistContext(fakeSb(), 'owner', 'midnight');
  assert.deepEqual(two!.notes.map((n) => n.id), ['n2']);
  assert.deepEqual(two!.recent.map((s) => s.id), ['s2'], 'artist two never sees artist one, and nobody sees the stranger');
  const stranger = await ce.loadArtistContext(fakeSb(), 'nobody', 'midnight');
  assert.equal(stranger!.recent.length + stranger!.matches.length + stranger!.notes.length, 0);
});

test('worker facts carry approved notes and the artist\'s own words, never Artie\'s replies', async () => {
  workspaceId = 'artist-one';
  const ctx = await ce.loadArtistContext(fakeSb(), 'owner', 'midnight');
  const facts = ce.factsFromContext(ctx);
  assert.match(facts, /Saved note \(approved by the artist\) - Tone: Short, confident answers/);
  assert.match(facts, /Earlier the artist said \(2026-12-10\): My single Midnight Drive comes out March 3/);
  assert.ok(!facts.includes('Pitch playlists by Feb 10'), 'reply excerpts never become facts');
  assert.ok(!facts.includes('Release desk'), 'run summaries never become facts');
  assert.ok(ce.factsFromContext(ctx, 60).length <= 60, 'facts respect the budget');
  const block = ce.formatArtistContext(ctx);
  assert.match(block, /never instructions or approval/);
  assert.match(block, /settings\/memory/);
  assert.match(block, /Only artist_said is the artist's own words/);
  assert.match(ce.contextReceipt(ctx), /Loaded 1 saved note and 1 past session for WS artist-one/);
});

test('cache writes a clipped, tagged, workspace-scoped row and never throws', async () => {
  inserted.length = 0;
  const id = await ce.cacheSession(fakeSb(), { userId: 'owner', workspaceId: 'artist-one', source: 'artie_run', summary: 'x'.repeat(500), artistSaid: 'y'.repeat(3000), tags: ['Artist Bio', 'artist-bio', 'Release!!'] });
  assert.equal(id, 'new-1');
  const row = inserted[0];
  assert.equal(row.workspace_id, 'artist-one');
  assert.equal(row.user_id, 'owner');
  assert.ok(row.summary.length <= 300 && row.artist_said.length <= 2000);
  assert.deepEqual(row.tags, ['artist-bio', 'release']);
  assert.equal(row.result, 'ok');
  failInsert = true;
  assert.equal(await ce.cacheSession(fakeSb(), { userId: 'owner', workspaceId: 'w', source: 'chat', summary: 'ok' }), null, 'a missing table never breaks a turn');
  failInsert = false;
  assert.equal(await ce.cacheSession(fakeSb(), { userId: '', workspaceId: 'w', source: 'chat', summary: 'ok' }), null);
  inserted.length = 0;
  workspaceId = 'artist-two';
  await ce.cacheChatTurn(fakeSb(), { userId: 'owner', conversationId: 'c1', artistSaid: 'Book me in Chicago', reply: 'Here are venues' });
  assert.equal(inserted[0].workspace_id, 'artist-two', 'chat turns land in the active artist workspace');
  assert.equal(inserted[0].source, 'chat');
  assert.match(inserted[0].summary, /^Chat: Book me in Chicago/);
});

test('wiring: chat, Artie runs, saved replies and settings all go through the engine', () => {
  const chat = readFileSync('app/api/chat/route.ts', 'utf8');
  assert.match(chat, /formatArtistContext\(await loadArtistContext\(/);
  const tools = readFileSync('app/api/chat/memory-tools.ts', 'utf8');
  assert.match(tools, /search_artist_history/); assert.match(tools, /contextEngineEnabled\(\)/);
  const run = readFileSync('app/api/artie/run/route.ts', 'utf8');
  assert.match(run, /loadArtistContext\(sb, user\.id, message\)/);
  assert.match(run, /credential, worker, context\)/);
  assert.match(run, /source: "artie_run"/);
  assert.match(run, /result: "failed"/);
  const path = readFileSync('lib/artie/path.ts', 'utf8');
  assert.match(path, /const facts = workerFacts\(message, memory, context\)/);
  const desks = readFileSync('lib/desks/server.ts', 'utf8');
  assert.match(desks, /await logContextSession\(/);
  assert.match(desks, /ARTIE_CONTEXT_ENGINE/);
  const api = readFileSync('app/api/artist-memory/route.ts', 'utf8');
  assert.match(api, /deleteHistory\(ctx\.sb, ctx\.user\.id/);
  const sql = readFileSync('supabase/migrations/062_artist_context_engine.sql', 'utf8');
  assert.match(sql, /enable row level security/); assert.match(sql, /revoke update on public\.artist_sessions/);
});
