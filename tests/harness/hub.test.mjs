import test from 'node:test';
import assert from 'node:assert/strict';
import { SupabaseHub } from '../../lib/rostr/hub.ts';
import { compileManifest, validateManifest } from '../../lib/rostr/pal.ts';
const uid='12345678-1234-4234-8234-123456789abc';
const other='87654321-1234-4234-8234-123456789abc';
const agent={id:'artispreneur-master',name:'Artie',systemPrompt:'',skills:[]};

test('run hub requires a verified UUID and bound service role',()=>{
  assert.throws(()=>new SupabaseHub('https://example.test','key','api_key'));
  assert.throws(()=>new SupabaseHub('https://example.test','',uid));
});

test('every read and write filters owner and project',async()=>{
  const old=globalThis.fetch; const calls=[];
  globalThis.fetch=async(url,init)=>{
    calls.push({url:String(url),method:init.method??'GET',body:init.body});
    if(init.method==='POST') return Response.json([{id:'ok'}]);
    return Response.json([]);
  };
  try{
    const hub=new SupabaseHub('https://example.test','key',uid);
    const run=await hub.createRun('artispreneur','artispreneur-master','EPK');
    assert.equal(run.status,'queued');
    assert.equal(JSON.parse(calls[0].body).user_id,uid);
    assert.equal(await hub.getRun('artispreneur',run.id),null);
    assert.match(calls[1].url,/project_id=eq.artispreneur/);
    assert.ok(calls[1].url.includes(`user_id=eq.${uid}`));
    await assert.rejects(()=>hub.updateRun('other',run),/project mismatch/);
    await assert.rejects(()=>hub.updateRun('artispreneur',run),/not found or not owned/);
    assert.equal(await hub.checkEntitlement(other,'artispreneur','epk'),false);
    assert.equal(calls.length,3);
  }finally{globalThis.fetch=old;}
});

test('PAL rejects effect tool widening before execution',()=>{
  const m=compileManifest({projectId:'artispreneur',agent,goal:'Create an EPK',allowedTools:['write_file','read_file']});
  assert.deepEqual(m.allowedTools,['read_file']);
  assert.doesNotThrow(()=>validateManifest(m));
  assert.throws(()=>validateManifest({...m,version:2}),/invalid PAL manifest/);
  assert.throws(()=>validateManifest({...m,allowedTools:['write_file']}),/allow\/deny conflict/);
});

test('atomic worker RPCs bind owner, project and task identity',async()=>{
  const old=globalThis.fetch; const calls=[];
  globalThis.fetch=async(url,init)=>{
    calls.push({url:String(url),body:JSON.parse(init.body)});
    return Response.json(null);
  };
  try {
    const hub=new SupabaseHub('https://example.test','key',uid);
    assert.equal((await hub.claimRun('artispreneur','12345678-1234-4234-8234-123456789abc')).state,undefined);
    assert.equal(await hub.settleRun('artispreneur','12345678-1234-4234-8234-123456789abc',
      '87654321-1234-4234-8234-123456789abc','failed','failure',
      {objective:'draft',complete:false,checks:[],unverified:['Library artifact'],rejected:[]},10000),null);
    assert.match(calls[0].url,/rpc\/rostr_claim_run/);
    assert.match(calls[1].url,/rpc\/rostr_settle_run/);
    for(const call of calls){
      assert.equal(call.body.p_user_id,uid);
      assert.equal(call.body.p_project_id,'artispreneur');
    }
    assert.equal(calls[1].body.p_status,'failed');
    assert.equal(calls[1].body.p_actual_tokens,10000);
  }finally{globalThis.fetch=old;}
});
