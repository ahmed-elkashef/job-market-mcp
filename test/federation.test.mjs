import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCatalog,loadCatalog,Federation,loadRegistry,validateRegistry,countrySources,scanPlan,publicName,backendSpecs} from '../lib/federation.mjs';

const descriptor=(name,annotations)=>({name,description:'Synthetic read tool',inputSchema:{type:'object',properties:{}},annotations});
test('provider credentials stay scoped to their backend and arbitrary environment secrets are excluded',()=>{
  const specs=backendSpecs({PATH:'/bin',HOME:'/synthetic',INTERAMT_API_KEY:'synthetic',UNRELATED_SECRET:'never',THEMUSE_API_KEY:'muse'});
  assert.equal(specs.public_de.env.INTERAMT_API_KEY,'synthetic');
  assert.ok(!('INTERAMT_API_KEY'in specs.egypt.env));assert.ok(!('UNRELATED_SECRET'in specs.public_de.env));
  assert.equal(specs.public.env.THEMUSE_API_KEY,'muse');
});
function fake(tools,result={content:[],structuredContent:{description:'Full '.repeat(4000),coverage_complete:false}}){
  return {listTools:async()=>({tools}),callTool:async()=>result,close:async()=>{}};
}
test('complete country registry distinguishes working routes, access limits and discovery gaps',async()=>{
  const r=await loadRegistry();
  assert.deepEqual(r.countries.map(c=>c.code),['EG','DE']);
  assert.ok(countrySources(r,'DE').some(s=>s.id==='ba_jobs'));
  assert.ok(countrySources(r,'EG').some(s=>s.id==='wuzzuf'));
  assert.ok(!countrySources(r,'DE').some(s=>s.id==='wuzzuf'));
  assert.equal(r.sources.find(s=>s.id==='forasna').status,'access_limited');
  assert.equal(r.sources.find(s=>s.id==='interamt').status,'credential_required');
  assert.ok(countrySources(r,'DE').some(s=>s.id==='greenhouse'));
  assert.throws(()=>countrySources(r,'ZZ'));
});
test('registry rejects duplicate identities, invented tools and absent implemented routes',async()=>{
  const r=await loadRegistry();
  for(const corrupt of [
    x=>x.sources.push(x.sources[0]),
    x=>x.sources[0].routes[0].tool='send_application',
    x=>x.sources[0].routes=[],
  ]){const x=structuredClone(r);corrupt(x);assert.throws(()=>validateRegistry(x));}
});
test('country plan freezes exact aware bounds, retains gaps and never launches a source',async()=>{
  const r=await loadRegistry();
  const plan=scanPlan(r,{country:'DE',geography:'Germany, all published workplaces',from:'2026-10-01T00:00:00+02:00',to:'2026-10-08T00:00:00+02:00'});
  assert.equal(plan.status,'plan_only');assert.equal(plan.coverage_complete,false);
  assert.ok(plan.unresolved_sources.includes('interamt'));
  assert.ok(plan.source_partitions.some(s=>s.id==='ba_ausbildung'));
  assert.throws(()=>scanPlan(r,{country:'DE',geography:'DE',from:'2026-10-01',to:'2026-10-08'}));
  assert.throws(()=>scanPlan(r,{country:'DE',geography:'DE',from:'2026-10-08T00:00:00Z',to:'2026-10-01T00:00:00Z'}));
});
test('native namespaces cannot collide and new/unapproved backend tools stay unavailable',async()=>{
  const f=new Federation({catalog:{
    egypt:[descriptor('read_source_page')],ba:[descriptor('job_suche')],
    stepstone:[descriptor('get_capabilities')],public:[descriptor('get_public_inventory')]
  },specs:{egypt:{},ba:{},stepstone:{},public:{}},connect:async id=>fake([
    descriptor(id==='egypt'?'read_source_page':id==='ba'?'job_suche':id==='stepstone'?'get_capabilities':'get_public_inventory'),
    descriptor('send_application',{readOnlyHint:true}),
  ])});
  assert.deepEqual(f.tools().map(t=>t.name).sort(),['de_ba_job_suche','de_stepstone_get_capabilities','eg_read_source_page','shared_get_public_inventory']);
  assert.ok(f.tools().every(t=>t.annotations.readOnlyHint));
  assert.equal((await f.call('send_application',{})).isError,true);
  assert.equal(f.clients.size,0);
  assert.equal((await f.call('de_ba_job_suche')).structuredContent.coverage_complete,false);
  assert.equal(f.clients.size,1);
  assert.equal(publicName('egypt','read_remote_feed'),'shared_read_remote_feed');
  await f.close();
});
test('backend failure does not hide working country tools and is never zero supply',async()=>{
  const f=new Federation({catalog:{egypt:[descriptor('read_source_page')],ba:[descriptor('job_suche')]},specs:{egypt:{},ba:{}},connect:async id=>{if(id==='egypt')throw Error('secret path not exposed');return fake([descriptor('job_suche')]);}});
  const missing=await f.call('eg_read_source_page',{});
  assert.equal(f.health().egypt.state,'unavailable');
  assert.ok(!JSON.stringify(f.health()).includes('secret'));
  assert.deepEqual(f.tools().map(t=>t.name),['eg_read_source_page','de_ba_job_suche']);
  assert.ok((await f.call('de_ba_job_suche')).structuredContent.description);
  assert.equal(missing.structuredContent.coverage_complete,false);assert.ok(!('listings'in missing.structuredContent));
  await f.close();
});
test('proxy preserves complete descriptions, native errors and exact continuation',async()=>{
  const native={isError:false,content:[{type:'text',text:'Complete source'}],structuredContent:{description:'word '.repeat(5000),next_page:7,publication:'2026-10-02',coverage_complete:false}};
  const f=new Federation({catalog:{ba:[descriptor('job_suche')]},specs:{ba:{}},connect:async()=>fake([descriptor('job_suche')],native)});
  assert.deepEqual(await f.call('de_ba_job_suche',{}),native);await f.close();
});
test('legacy JSON-only native output gains equivalent structured content without losing original text',async()=>{
  const data={count:325,snapshot_id:'synthetic',jobs:[{description:'Full '.repeat(4000)}]};
  const text=JSON.stringify(data);
  const f=new Federation({catalog:{public:[descriptor('get_public_inventory')]},specs:{public:{}},connect:async()=>fake([descriptor('get_public_inventory')],{content:[{type:'text',text}]})});
  const result=await f.call('shared_get_public_inventory',{});
  assert.equal(result.content[0].text,text);assert.deepEqual(result.structuredContent,data);await f.close();
});
test('oversized complete source result becomes a limit without sliced listings',async()=>{
  const f=new Federation({catalog:{ba:[descriptor('job_details')]},specs:{ba:{}},connect:async()=>fake([descriptor('job_details')],{content:[],structuredContent:{description:'x'.repeat(10*1024*1024)}})});
  const r=await f.call('de_ba_job_details',{});
  assert.equal(r.isError,true);assert.equal(r.structuredContent.code,'response_too_large');
  assert.ok(!('description'in r.structuredContent));await f.close();
});
test('changed destructive/read-write contract fails closed before dispatch',async()=>{
  const f=new Federation({catalog:{ba:[descriptor('job_suche')]},specs:{ba:{}},connect:async()=>fake([descriptor('job_suche',{readOnlyHint:false})])});
  assert.equal((await f.call('de_ba_job_suche')).structuredContent.code,'backend_unavailable');
  assert.equal(f.health().ba.state,'unavailable');
  await f.close();
});

test('release catalogue matches every audited live descriptor',async()=>{
  assert.deepEqual(await loadCatalog(),await buildCatalog());
});

test('listing is offline and concurrent calls share exactly one backend startup',async()=>{
  const catalog={ba:[descriptor('job_suche'),descriptor('job_details')],egypt:[descriptor('read_source_page')]};
  const started=[],closed=[],calls=[];
  const f=new Federation({catalog,specs:{ba:{},egypt:{}},connect:async id=>{
    started.push(id);
    return {
      async listTools({cursor}) {
        return cursor ? {tools:[catalog.ba[1]]} : {tools:[catalog.ba[0]],nextCursor:'two'};
      },
      async callTool({name}){calls.push(name);return {content:[]};},
      async close(){closed.push(id);}
    };
  }});
  assert.equal(f.tools().length,3);
  assert.equal(f.health().ba.state,'idle');
  assert.deepEqual(started,[]);
  await Promise.all([f.call('de_ba_job_suche'),f.call('de_ba_job_details')]);
  await f.call('de_ba_job_suche');
  assert.deepEqual(started,['ba']);
  assert.deepEqual(calls.sort(),['job_details','job_suche','job_suche']);
  assert.equal(f.health().egypt.state,'idle');
  await Promise.all([f.close(),f.close()]);
  assert.deepEqual(closed,['ba']);
});

test('failed startup is shared, schema drift blocks dispatch, a later call can reconnect',async()=>{
  const catalog={ba:[descriptor('job_suche')]};
  let attempts=0,calls=0,closes=0,client;
  const f=new Federation({catalog,specs:{ba:{}},connect:()=>{
    attempts++;
    if(attempts===1)throw Error('private');
    client=fake(attempts===2?[{...catalog.ba[0],inputSchema:{type:'string'}}]:catalog.ba);
    client.callTool=async()=>{calls++;return {content:[]};};
    client.close=async()=>{closes++;};
    return client;
  }});
  const call=()=>f.call('de_ba_job_suche');
  const results=await Promise.all([call(),call()]);
  assert.ok(results.every(r=>r.isError));
  assert.equal(attempts,1);
  assert.equal((await call()).structuredContent.code,'backend_unavailable');
  assert.equal(closes,1);
  assert.equal(calls,0);
  await call();
  client.onclose();
  assert.equal(f.health().ba.state,'unavailable');
  await call();
  assert.equal(attempts,4);
  assert.equal(calls,2);
  await f.close();
});

test('shutdown during discovery closes the pending client once and never dispatches',async()=>{
  const catalog={ba:[descriptor('job_suche')]};
  let began,release,closes=0,calls=0;
  const pending=new Promise(resolve=>{began=resolve;});
  const f=new Federation({catalog,specs:{ba:{}},connect:async()=>({
    listTools:()=>new Promise(resolve=>{release=resolve;began();}),
    callTool:async()=>{calls++;},
    close:async()=>{closes++;}
  })});
  const result=f.call('de_ba_job_suche');
  await pending;
  const closing=f.close();
  release({tools:catalog.ba});
  await closing;
  assert.equal((await result).isError,true);
  assert.equal(calls,0);
  assert.equal(closes,1);
  assert.equal(f.clients.size,0);
  assert.equal(f.pending.size,0);
});
