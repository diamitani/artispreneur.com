import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
let calls: unknown[] = [];
let allow = false;
let gateArgs: any[] = [];
mock.module('../lib/mcp-client/servers.ts', { namedExports: {
  connectedRows: async (_db: unknown, owner: string) => { assert.equal(owner, 'artist-a'); return [{id:'server-a', name:'Notes', url:'https://example.com/mcp'}]; },
  isReadOnly: (t: any) => t.annotations?.readOnlyHint === true,
  tokenFor: () => undefined,
}});
mock.module('../lib/mcp-client/client.ts', { namedExports: {
  openSession: async () => ({}),
  listTools: async () => [{name:'read',annotations:{readOnlyHint:true},inputSchema:{type:'object'}},{name:'write',inputSchema:{type:'object'}}],
  callTool: async (_s: unknown, name: string, args: unknown) => {calls.push({name,args});return {ok:true};},
}});
mock.module('../app/api/chat/write-gate.ts', { namedExports: {
  gateWrite: async (...args: any[]) => {gateArgs = args;return allow ? null : {needs_confirmation:true};},
}});
const {buildUserMcpTools} = await import('../lib/mcp-client/tools.ts');
test('MCP reads execute; writes are discoverable, propose exact payload, then execute after owner confirmation', async () => {
  delete process.env.USER_MCP_TOOLS_ENABLED;
  const tools: any = await buildUserMcpTools({} as any,'artist-a',{turnId:'turn-a',latestUserText:'Create my note'});
  assert.deepEqual(Object.keys(tools),['mcp_notes_read','mcp_notes_write']);
  await tools.mcp_notes_read.execute({q:'own notes'});
  assert.equal(calls.length,1);
  const proposed = await tools.mcp_notes_write.execute({arguments:{title:'QA note'}});
  assert.equal(proposed.needs_confirmation,true);assert.equal(calls.length,1);
  assert.equal(gateArgs[0].userId,'artist-a');assert.equal(gateArgs[1],'mcp:server-a:write');assert.deepEqual(gateArgs[2],{title:'QA note'});
  allow = true;
  await tools.mcp_notes_write.execute({arguments:{title:'QA note'},confirm:true});
  assert.deepEqual(calls[1],{name:'write',args:{title:'QA note'}});
});
test('MCP writes cannot execute without a conversation turn',async()=>{
  const tools: any=await buildUserMcpTools({} as any,'artist-a');
  const before=calls.length;
  assert.match(await tools.mcp_notes_write.execute({arguments:{title:'x'},confirm:true}),/Nothing changed/);
  assert.equal(calls.length,before);
});
