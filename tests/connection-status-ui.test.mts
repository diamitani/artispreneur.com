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
