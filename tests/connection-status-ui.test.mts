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
  assert.match(html,/Add your own AI key to keep chatting/);
  assert.match(html,/daily reset/);
  assert.doesNotMatch(html,/No AI key or card needed/);
});
test('pending approvals show every input including long body and selected account',()=>{
 const body='complete body '.repeat(100);
 const html=renderToStaticMarkup(React.createElement(ConnectionsClient,{toolkits:[],justConnected:null,activity:[{id:'a',summary:'Review',app:'gmail',status:'pending',error:null,createdAt:'2026-11-20T20:00:00Z',arguments:[{key:'selected account',value:'account-1'},{key:'bcc',value:'copy@example.test'},{key:'body',value:body}]}]}));
 assert.ok(html.includes(body));assert.match(html,/copy@example.test/);assert.match(html,/account-1/);assert.match(html,/Review selected account and every input/);
});
