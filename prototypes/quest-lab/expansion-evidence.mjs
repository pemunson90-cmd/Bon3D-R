// Owner-authorized evidence for intersecting favors and recovery paths only.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import './core.js';
const Q=globalThis.QuestLab,root=new URL('./',import.meta.url),checks=[];
const check=(question,fn)=>{fn();checks.push({question,result:'PASS'});};
const m=to=>({type:'move',to}),w=id=>({type:'work',id});
const scenario=id=>{const r=Q.SCENARIOS.find(r=>r.id===id);assert.ok(r,`Missing route ${id}`);return Q.replay(r.actions);};
const done=s=>['pump','bench','crew'].every(id=>s.flags.has(`quest_lab_${id}_done`));
check('Does pump-first spend the shared regulator once and finish the bench with recovered tools?',()=>{
  const {state,events}=scenario('pump-first');
  assert.ok(done(state));assert.ok(state.flags.has('regulator_pump'));assert.ok(!state.flags.has('regulator_bench'));assert.ok(state.flags.has('tools_found'));
  assert.ok(events.some(e=>e.action.id==='bench_hand'&&e.ok));assert.ok(events.every(e=>e.ok));
  assert.equal(Q.runner(state).at,'cache');
});
check('Does bench-first recover through the rope route after the powered-pump denial?',()=>{
  const {state,events}=scenario('bench-first-recovery');
  assert.ok(done(state));assert.ok(state.flags.has('regulator_bench'));assert.ok(!state.flags.has('regulator_pump'));assert.ok(state.flags.has('rope_rigged'));
  assert.ok(events.some(e=>e.action.id==='pump_power'&&!e.ok));
  assert.ok(events.some(e=>e.action.type==='move'&&e.action.to==='channel'&&e.ok&&!e.state.flags.includes('quest_lab_pump_done')));
  assert.ok(events.some(e=>e.action.id==='spillway'&&e.ok));
});
check('Does skipped/unaccepted out-of-order work keep its denials honest and still finish?',()=>{
  const {state,events}=scenario('world-first-expanded');assert.ok(done(state));
  assert.ok(events.some(e=>!e.ok));
  for(const e of events.filter(e=>!e.ok)){const prev=e.n===1?Q.snapshot(Q.fresh()):events[e.n-2].state;assert.deepEqual(e.state,prev);}
  assert.equal(events.filter(e=>e.tone==='reward'&&['pump_power','spillway','bench_power','bench_hand','crew_deliver'].includes(e.action.id)).length,3);
});
const manualTape=[m('cache'),w('rope'),m('mechanism'),m('ridge'),w('rig'),m('channel'),w('tools'),w('spillway'),w('tools'),m('ridge'),m('mechanism'),m('yard'),w('bench_hand'),w('axle'),m('mechanism'),m('landing'),m('channel'),w('crew_deliver')];
check('Can a player recover manually before choosing a regulator destination?',()=>{
  const {state,events}=Q.replay(manualTape);assert.ok(done(state));assert.equal(events.filter(e=>!e.ok).length,1);
  assert.equal(events[6].ok,false);assert.ok(!events[6].state.flags.includes('tools_found'));
  assert.ok(!state.flags.has('regulator_pump'));assert.ok(!state.flags.has('regulator_bench'));
});
check('Do newly opened passage, culvert and hoist links change actual travel in both directions?',()=>{
  const {state}=scenario('bench-first-recovery');
  for(const link of Q.LINKS.slice(3))for(const [from,to] of [link.ends,[...link.ends].reverse()]){
    const before=Q.fresh();before.at=from;assert.equal(Q.step(before,m(to)).ok,false);
    const ready={...state,at:from};const r=Q.step(ready,m(to));assert.equal(r.ok,true);assert.equal(r.state.at,to);assert.equal(r.state.uses,state.uses+1);assert.match(r.message,/Unlocked route used/);
  }
});
check('Are shared allocation and completion stable under repeated and conflicting actions?',()=>{
  for(const id of ['pump-first','bench-first-recovery']){
    let {state}=scenario(id);const old=Q.snapshot(state),originalCount=Q.count(state);
    for(const action of [w('regulator'),w('pump_power'),w('bench_power'),w('bench_hand'),w('spillway'),w('crew_deliver')]){
      const place=Q.WORK[action.id].place;state={...state,at:place};state=Q.step(state,action).state;
      assert.ok(!(state.flags.has('regulator_pump')&&state.flags.has('regulator_bench')));assert.equal(Q.count(state),originalCount);
    }
    assert.deepEqual([...state.flags].sort(),old.flags);
  }
});
check('Does the runner require both intersecting favors before moving or opening the hoist?',()=>{
  let s=Q.replay([m('cache'),w('rope'),m('mechanism'),m('ridge'),w('rig'),m('channel')]).state;
  let denied=Q.step(s,w('crew_deliver'));assert.equal(denied.ok,false);assert.equal(Q.runner(denied.state).at,'channel');
  s=Q.step(s,w('spillway')).state;denied=Q.step(s,w('crew_deliver'));assert.equal(denied.ok,false);assert.equal(Q.count(s),1);
  assert.ok(!s.flags.has('quest_lab_crew_done'));
});
const legacy=[];
for(const name of ['ordered','world-first','skip-return']){
  const raw=await readFile(new URL(`fixtures/v0.2-${name}.json`,root),'utf8'),old=JSON.parse(raw),restored=Q.unpack(raw);
  assert.deepEqual([...restored.state.flags].sort(),old.state.flags);assert.equal(restored.state.at,old.state.checkpointId);
  for(const id of ['pump','bench','crew'])assert.equal(Q.status(restored.state,Q.QUESTS.find(q=>q.id===id)),'available');
  const damaged=structuredClone(old);damaged.state.flags.push('quest_lab_pump_done');assert.throws(()=>Q.unpack(JSON.stringify(damaged)));
  legacy.push(name);
}
checks.push({question:'Do all three exact v0.2 tape fixtures import while tampered legacy states are rejected?',result:'PASS'});
const all=Q.SCENARIOS[0].actions.concat(Q.SCENARIOS.find(r=>r.id==='pump-first').actions);
check('Can all six favors coexist without losing original rewards or the guest badge?',()=>{
  const {state}=Q.replay(all);assert.equal(Q.count(state),6);assert.equal(Q.npc(state).service,true);assert.equal(Q.runner(state).at,'cache');
  const s={...state,at:'channel'},returned=Q.step(s,{type:'return'});assert.equal(returned.ok,true);assert.equal(Q.count(returned.state),6);
  assert.deepEqual(Q.snapshot(Q.unpack(JSON.stringify(Q.pack(all))).state),Q.snapshot(state));
});
await mkdir(new URL('evidence/',root),{recursive:true});
await writeFile(new URL('evidence/manual-first.json',root),JSON.stringify(Q.pack(manualTape),null,2)+'\n');
const report={build:Q.BUILD,generatedAt:new Date().toISOString(),kind:'Focused expansion state evidence; no browser',checks,legacyFixtures:legacy,manualFirst:{state:Q.snapshot(Q.replay(manualTape).state),events:Q.replay(manualTape).events}};
await writeFile(new URL('evidence/expansion-report.json',root),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({build:Q.BUILD,checks,legacyFixtures:legacy},null,2));
