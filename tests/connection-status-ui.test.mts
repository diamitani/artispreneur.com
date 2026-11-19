import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
Object.assign(globalThis, {React});
mock.module('next/navigation', {namedExports:{useRouter:()=>({replace(){},refresh(){}})}});
const {ConnectionsClient} = await import('../components/integrations/ConnectionsClient.tsx');

test('expired account remains manageable but is not counted or described as connected', () => {
  const html = renderToStaticMarkup(React.createElement(ConnectionsClient, {
    toolkits:[{slug:'gmail',name:'Gmail',blurb:'Email tools',initial:'G',accent:'#f00',connected:true,accountId:'expired',status:'EXPIRED'}],
    otherApps:[{slug:'notion',accountId:'active',status:'ACTIVE'},{slug:'slack',accountId:'failed',status:'FAILED'}],
    justConnected:null,
  }));
  assert.match(html,/1 connected\./);
  assert.match(html,/Not active · expired/);
  assert.match(html,/Not active · failed/);
  assert.match(html,/Reconnect/);
  assert.match(html,/Disconnect/);
  assert.doesNotMatch(html,/Connected · expired/);
});


const {ArtieQuickStart} = await import('../components/agent/ArtieQuickStart.tsx');
test('first chat offers immediate usage, BYOK and instructions without a profile gate', () => {
  const html = renderToStaticMarkup(React.createElement(ArtieQuickStart,{usage:null}));
  assert.match(html,/No AI key or card needed/);
  assert.match(html,/Your artist profile can wait/);
  assert.match(html,/href="\/app\/settings\/keys#add-key"/);
  assert.match(html,/href="\/free-ai-key#gemini-steps"/);
});
test('exhausted users see a real limit rather than an unlimited-free promise', () => {
  const html = renderToStaticMarkup(React.createElement(ArtieQuickStart,{usage:{limited:true,remaining:0,used:20,limit:20,resetsAt:'2026-11-20T00:00:00Z'}}));
  assert.match(html,/free messages are used/);
  assert.match(html,/provider quota/);
  assert.doesNotMatch(html,/No AI key or card needed/);
});
