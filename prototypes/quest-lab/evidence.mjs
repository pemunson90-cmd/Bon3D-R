// Bounded candidate evidence. This does not run a browser or the campaign suite.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import './core.js';
const Q = globalThis.QuestLab, root = new URL('./',import.meta.url);
const checks = [];
const check = (question,fn) => {fn();checks.push({question,result:'PASS'});};
const m = to => ({type:'move',to}), w = id => ({type:'work',id});
check('Can the original ordered run earn its three favors and use the guest badge?',()=>{
  const {state,events} = Q.replay(Q.SCENARIOS[0].actions);
  assert.equal(Q.count(state),3);assert.equal(state.at,'yard');assert.equal(state.uses,1);
  assert.ok(events.every(e=>e.ok));assert.equal(Q.npc(state).at,'landing');assert.equal(Q.npc(state).service,true);
});
check('Does completing work before the request open real travel and credit it only once?',()=>{
  const tape=Q.SCENARIOS[1].actions, {state,events}=Q.replay(tape);
  assert.equal(Q.count(state),1);assert.equal(state.at,'landing');assert.equal(state.uses,1);
  assert.equal(Q.status(state,Q.QUESTS[0]),'complete');
  assert.equal(events.filter(e=>e.tone==='reward').length,1);
  assert.equal(state.requests.gate,'available');
});
check('Can a skipped favor be completed later after an honest prerequisite denial?',()=>{
  const {state,events}=Q.replay(Q.SCENARIOS[2].actions);
  assert.equal(events.filter(e=>!e.ok).length,1);
  assert.equal(events[3].ok,false);assert.match(events[3].message,/No power/);
  assert.ok(!events[3].state.flags.includes('quest_lab_signal_done'));
  assert.equal(state.requests.gate,'skipped');assert.equal(Q.status(state,Q.QUESTS[0]),'complete');assert.equal(Q.count(state),3);
  assert.ok(events.find(e=>e.title==='Service running').n < events.find(e=>e.title==='Crossing open').n);
});
check('Do the original three shortcuts still allow travel only after their rewards?',()=>{
  const initial=Q.fresh();assert.equal(Q.step(initial,m('landing')).ok,false);
  for(const link of Q.LINKS.slice(0,3)){
    const ready=Q.replay(Q.SCENARIOS[0].actions).state;ready.at=link.ends[0];
    const used=Q.step(ready,m(link.ends[1]));assert.equal(used.ok,true);assert.equal(used.state.uses,ready.uses+1);
    const locked=Q.fresh();locked.at=link.ends[0];assert.equal(Q.step(locked,m(link.ends[1])).ok,false);
  }
});
check('Can the player reach the far side while skipping all favors?',()=>{
  const {state,events}=Q.replay(Q.QUESTS.map(q=>({type:'skip',id:q.id})).concat([m('mechanism'),m('ridge'),m('landing')]));
  assert.ok(events.every(e=>e.ok));assert.equal(state.at,'landing');assert.equal(Q.count(state),0);
});
check('Can wrong-location, missing-item or premature badge actions grant nothing?',()=>{
  let state=Q.fresh();
  for(const action of [w('gear'),w('deliver'),{type:'return'}]){const r=Q.step(state,action);assert.equal(r.ok,false);assert.deepEqual(Q.snapshot(r.state),Q.snapshot(state));}
  state=Q.step(state,m('mechanism')).state;
  const r=Q.step(state,w('fit'));assert.equal(r.ok,false);assert.equal(Q.count(r.state),0);
});
check('Are rewards idempotent and input state immutable?',()=>{
  const initial=Q.fresh(), before=Q.snapshot(initial);Q.step(initial,m('cache'));assert.deepEqual(Q.snapshot(initial),before);
  const tape=Q.SCENARIOS[0].actions.concat([m('mechanism'),w('fit'),m('ridge'),w('align'),w('parcel'),m('landing'),w('deliver')]);
  const r=Q.replay(tape);assert.equal(Q.count(r.state),3);assert.equal(r.events.filter(e=>e.tone==='reward'&&e.action.type==='work').length,3);
});
check('Do reloads and replay prefixes reproduce every route with no lost or ghost state?',()=>{
  for(const route of Q.SCENARIOS){
    for(let n=0;n<=route.actions.length;n++){
      const prefix=route.actions.slice(0,n), imported=Q.unpack(JSON.stringify(Q.pack(prefix)));
      assert.deepEqual(Q.snapshot(imported.state),Q.snapshot(Q.replay(route.actions,n).state));
      assert.deepEqual(Q.snapshot(Q.replay(imported.actions.concat(route.actions.slice(n))).state),Q.snapshot(Q.replay(route.actions).state));
    }
  }
});
check('Are malformed, foreign, tampered and oversized tapes rejected?',()=>{
  for(const raw of ['not json','null',JSON.stringify({schemaVersion:1,flags:[]}),JSON.stringify({...Q.pack([]),actions:[{type:'move',to:'__proto__'}]}),JSON.stringify({...Q.pack([]),state:{}})])assert.throws(()=>Q.unpack(raw));
  const p=Q.pack([]);p.actions=[{type:'work',id:'visit',surprise:true}];assert.throws(()=>Q.unpack(JSON.stringify(p)));
  for(const action of [{type:'work',id:['visit']},{type:'move',to:['cache']},{type:'work',id:{}}])assert.throws(()=>Q.replay([action]));
  assert.throws(()=>Q.replay(Array(Q.MAX_ACTIONS+1).fill({type:'return'})));
});
const html=await readFile(new URL('output/Quest-Lab.html',root),'utf8');
check('Is the packaged artifact self-contained, syntactically valid and wired to existing controls?',()=>{
  assert.ok(!/<(?:script|link)[^>]+(?:src|href)=/i.test(html));
  assert.ok(!/\b(?:fetch|XMLHttpRequest|WebSocket)\s*\(/.test(html));
  assert.ok(!/(?:src|href)\s*=\s*["']https?:/i.test(html));
  assert.ok(!html.includes('bon3dr.save.v1'));assert.ok(!html.includes('bon3dr.save.bak'));
  const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];assert.equal(scripts.length,2);
  for(const [,code] of scripts)new vm.Script(code);
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]);
  // The only dynamically generated IDs are SVG title/description and pattern IDs.
  const app=scripts[1][1];
  for(const [,id] of app.matchAll(/\$\('([^']+)'\)/g))assert.ok(ids.includes(id),`Missing element: ${id}`);
});
await mkdir(new URL('evidence/',root),{recursive:true});
const routes=Q.SCENARIOS.map(route=>{
  const r=Q.replay(route.actions);
  return {id:route.id,name:route.name,actions:route.actions.length,blocked:r.events.filter(e=>!e.ok).map(e=>e.n),final:Q.snapshot(r.state),npc:Q.npc(r.state),favors:Q.count(r.state)};
});
for(const route of Q.SCENARIOS){
  await writeFile(new URL(`evidence/${route.id}.json`,root),JSON.stringify(Q.pack(route.actions),null,2)+'\n');
  await writeFile(new URL(`evidence/${route.id}-trace.json`,root),JSON.stringify(Q.replay(route.actions).events,null,2)+'\n');
}
const report={build:Q.BUILD,generatedAt:new Date().toISOString(),kind:'Focused Node simulation and artifact evidence; no browser execution',artifactSha256:createHash('sha256').update(html).digest('hex'),checks,routes,unobserved:['browser rendering','real file-origin persistence','touch','physical controller','audio playback','owner acceptance']};
await writeFile(new URL('evidence/report.json',root),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
