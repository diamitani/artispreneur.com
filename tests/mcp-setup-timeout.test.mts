import { test, mock } from 'node:test';
import assert from 'node:assert/strict';

// Two connected servers: "Slow" never answers, "Notes" answers right away.
mock.module('../lib/mcp-client/servers.ts', { namedExports: {
  connectedRows: async () => [
    { id: 'server-slow', name: 'Slow', url: 'https://slow.example.com/mcp' },
    { id: 'server-a', name: 'Notes', url: 'https://example.com/mcp' },
  ],
  isReadOnly: () => true,
  tokenFor: () => undefined,
}});
mock.module('../lib/mcp-client/client.ts', { namedExports: {
  openSession: async (url: string) => (url.includes('slow') ? new Promise(() => {}) : {}),
  listTools: async () => [{ name: 'read', inputSchema: { type: 'object' } }],
  callTool: async () => ({ ok: true }),
}});
mock.module('../app/api/chat/write-gate.ts', { namedExports: { gateWrite: async () => null } });

const { buildUserMcpTools } = await import('../lib/mcp-client/tools.ts');

test('a connected server that never answers does not hold up the chat reply', async () => {
  delete process.env.USER_MCP_TOOLS_ENABLED;
  const started = Date.now();
  const tools = await buildUserMcpTools({} as any, 'artist-a', undefined, 50);
  const elapsed = Date.now() - started;
  assert.deepEqual(Object.keys(tools), ['mcp_notes_read'], 'the healthy server still contributes its tools');
  assert.ok(elapsed < 1000, `setup finished in ${elapsed}ms instead of waiting on the dead server`);
});
