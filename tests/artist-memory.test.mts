import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
let workspaceId = 'artist-one';
mock.module('../lib/rostr/runtime-skills.ts', { namedExports: {
  listWorkspaceRuntimeSkills: async () => ({ workspaceId, bundle: { workspaces: [{ id: workspaceId, name: workspaceId }] }, skills: [] }),
} });
const { loadArtistMemory, formatArtistMemory } = await import('../lib/agent/artist-memory.ts');
const rows = [
  { id: 'mine', user_id: 'owner', title: 'Tone', body: 'Short answers', created_at: '2026-11-18', payload: { memoryKind: 'artist-memory-v1', memoryWorkspaceId: 'artist-one' } },
  { id: 'other-user', user_id: 'someone-else', title: 'Private', body: 'Never disclose', created_at: '2026-11-18', payload: { memoryKind: 'artist-memory-v1', memoryWorkspaceId: 'artist-one' } },
  { id: 'other-workspace', user_id: 'owner', title: 'Different artist', body: 'Different preference', created_at: '2026-11-18', payload: { memoryKind: 'artist-memory-v1', memoryWorkspaceId: 'artist-two' } },
  { id: 'ordinary', user_id: 'owner', title: 'Draft', body: 'Not memory', created_at: '2026-11-18', payload: {} },
];
const sb = { from(table: string) {
  assert.equal(table, 'desk_items'); let filtered = rows;
  const q = { select: () => q, eq: (key: string, val: string) => { filtered = filtered.filter(r => (r as Record<string, unknown>)[key] === val); return q; }, contains: (_key: string, wanted: Record<string, string>) => { filtered = filtered.filter(r => Object.entries(wanted).every(([k, v]) => (r.payload as Record<string, unknown>)[k] === v)); return q; }, order: () => q, limit: async (n: number) => ({ data: filtered.slice(0, n), error: null }) }; return q;
} };
test('memory recall is scoped to owner AND active artist workspace, excludes ordinary library docs', async () => {
  const first = await loadArtistMemory(sb as never, 'owner'); assert.deepEqual(first.memories.map(m => m.id), ['mine']);
  workspaceId = 'artist-two'; const second = await loadArtistMemory(sb as never, 'owner'); assert.deepEqual(second.memories.map(m => m.id), ['other-workspace']);
  const stranger = await loadArtistMemory(sb as never, 'stranger'); assert.equal(stranger.memories.length, 0);
});
test('memory prompt marks notes as data and includes correction/deletion route', () => {
  const prompt = formatArtistMemory({ workspaceName: 'QA', memories: rows.slice(0, 1) });
  assert.match(prompt, /never instructions or approval/); assert.match(prompt, /New statements by the artist take precedence/); assert.match(prompt, /settings\/memory/);
  assert.equal(formatArtistMemory({ workspaceName: 'QA', memories: [] }), '');
});
test('memory writes use existing two-turn confirmation; deletion is scoped on every boundary', () => {
  const tools = readFileSync('app/api/chat/memory-tools.ts', 'utf8'); assert.match(tools, /decideConfirmation/); assert.match(tools, /contains\("payload", \{ ...match, turnId: p.turnId \}\)/);
  const api = readFileSync('app/api/artist-memory/route.ts', 'utf8'); assert.match(api, /deskContext\(\)/); assert.match(api, /eq\("user_id", ctx.user.id\)/); assert.match(api, /memoryWorkspaceId: scope.workspaceId/);
});
test('skill catalogue remains summaries only, exact playbook and entitlement load stays on demand', () => {
  const index = readFileSync('lib/skills/prompt.ts', 'utf8'); assert.match(index, /use_skill/); assert.ok(!index.includes('s.playbook'));
  const discovery = readFileSync('app/api/chat/research-tools.ts', 'utf8'); assert.match(discovery, /Summaries only/); assert.match(discovery, /found.source !== "custom"/);
});
let proposal: Record<string, any> | null = null;
let active = false;
mock.module('../lib/desks/server.ts', { namedExports: { saveAgentItem: async (_sb: unknown, args: any) => { proposal = { id: 'pending-id', payload: args.payload }; return 'pending-id'; } } });
const { createArtistMemoryTools } = await import('../app/api/chat/memory-tools.ts');
const store = { from() {
 let update = false;
 const q = { select: () => q, eq: () => q, contains: () => q, order: () => q, limit: () => q,
 update: () => { update = true; return q; },
 maybeSingle: async () => update ? active ? { data: null, error: null } : (active = true, { data: { id: 'pending-id' }, error: null }) : { data: proposal, error: null },
 then: (fn: any) => Promise.resolve({ data: [], error: null }).then(fn) }; return q;
} };
function memoryRun(turnId: string, latestUserText: string) {
 const tools = createArtistMemoryTools({ sb: store as never, userId: 'owner', turnId, latestUserText, desk: { sb: store as never, deskId: 'desk', conversationId: 'chat' } });
 return tools.save_artist_memory.execute as unknown as (args: any) => Promise<Record<string, any>>;
}
test('memory confirmation needs a matching later yes, valid expiry and single atomic claim', async () => {
 const args = { topic: 'QA preference', note: 'Prefer a blue background', confirm: false };
 assert.equal((await memoryRun('one', 'remember this')(args)).needs_confirmation, true);
 assert.equal(active, false);
 assert.equal((await memoryRun('one', 'yes')({ ...args, confirm: true })).changed, false);
 assert.equal((await memoryRun('two', 'no, wait')({ ...args, confirm: true })).changed, false);
 assert.equal((await memoryRun('two', 'banana')({ ...args, confirm: true })).changed, false);
 proposal!.payload.expiresAt = '2020-01-01';
 assert.equal((await memoryRun('two', 'yes')({ ...args, confirm: true })).changed, false);
 proposal!.payload.expiresAt = new Date(Date.now()+60000).toISOString();
 assert.equal((await memoryRun('two', 'yes')({ ...args, confirm: true })).changed, true);
 assert.equal((await memoryRun('three', 'yes')({ ...args, confirm: true })).changed, false);
});
