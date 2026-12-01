// Candidate 2 connected-course evidence. Ordinary actions only, no state injection.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createState, step, DT, activeSurfaces } from '../src/sim.js';
import denile from '../src/worlds/denile.js';
import industrial from '../src/worlds/industrial.js';

const results = [], selection = process.argv[2];
const snapshot = s => ({ x:+s.player.x.toFixed(3), y:+s.player.y.toFixed(3), z:+s.player.z.toFixed(3), ground:s.groundId, deaths:s.deaths });
function run(world, route) {
  if(selection && selection!==world.id)return;
  const s=createState(world), notes=[];
  let steps=0;
  const tick=(input={},count=1)=>{for(let n=0;n<count;n++){step(s,input,DT);steps++;}};
  const note=label=>notes.push({label,seconds:+s.time.toFixed(2),...snapshot(s)});
  function go(x,z,{jump=false,maxSeconds=20,radius=.22}={}) {
    const deaths=s.deaths;
    for(let n=0;n<Math.ceil(maxSeconds/DT);n++){
      const dx=x-s.player.x,dz=z-s.player.z,d=Math.hypot(dx,dz);
      if(d<radius&&s.player.grounded&&Math.hypot(s.player.vx,s.player.vz)<.45)return;
      const amount=Math.min(1,d/.75);
      tick({x:d>.08?dx/d*amount:0,z:d>.08?dz/d*amount:0,jump:jump&&s.player.grounded&&d>.8});
      if(s.deaths!==deaths)throw new Error(`Unplanned recovery approaching ${x},${z}: ${JSON.stringify(snapshot(s))}`);
    }
    throw new Error(`Timeout approaching ${x},${z}: ${JSON.stringify(snapshot(s))}`);
  }
  function use(id) { const i=world.interactables.find(i=>i.id===id);assert(i);go(i.x,i.z);tick({interact:true}); }
  const settle=()=>tick({},80);
  try {
    assert(!s.flags.has('core-clear'));
    assert(!activeSurfaces(s).some(p=>p.requires===world.leg2.entryFlag),'Second-leg bridge initially unavailable');
    tick({},5);
    route({s,tick,go,use,settle,note});
    assert.equal(s.complete,true,'First completion preserved');
    assert.ok(s.flags.has(world.leg2.completeFlag),'Second-leg quest completed');
    assert.ok(s.returnRequested,'Returned physically to an original portal');
    assert.equal(s.deaths,0,'Connected route completes with no recovery');
    const kept=[...s.collected].sort(),flags=[...s.flags].sort();
    const checkpoint=s.checkpointId;
    tick({recover:true});tick({},4);
    assert.deepEqual([...s.collected].sort(),kept);assert.deepEqual([...s.flags].sort(),flags);
    assert.ok(s.player.grounded,'Recovery lands on real safe geometry');
    const reset=createState(world);
    assert.equal(reset.collected.size,0);assert.equal(reset.flags.size,0);assert.equal(reset.complete,false);
    results.push({world:world.id,passed:true,steps,primaryCompleteAt:+s.completedAt.toFixed(2),secondCompleteAt:+s.leg2CompletedAt.toFixed(2),totalRouteSeconds:notes.at(-1).seconds,routeRecoveries:0,checkpointAfterReturn:checkpoint,recoveryRetainsBothLegs:true,resetClearsBothLegs:true,physicalReturn:true,pickups:kept,flags,notes,hashes:Object.fromEntries(['../src/sim.js',`../src/worlds/${world.id}.js`].map(p=>[p,createHash('sha256').update(readFileSync(new URL(p,import.meta.url))).digest('hex')]))});
  } catch(error) {
    results.push({world:world.id,passed:false,error:error.message,steps,seconds:+s.time.toFixed(2),snapshot:snapshot(s),pickups:[...s.collected],flags:[...s.flags],notes,lastEvents:s.events.slice(-8)});
  }
}
run(denile,({s,tick,go,use,settle,note})=>{
  tick({form:true});go(0,2);go(0,-4,{jump:true});use('relocation-desk');
  go(4,-4);tick({ability:true,x:1});go(15,-4);go(20,-4,{jump:true});go(2,-4);
  tick({form:true});go(0,-6);go(0,-9,{jump:true});go(0,-12.5,{jump:true});go(0,-16,{jump:true});use('file-arrival');
  assert.ok(s.complete&&s.flags.has('core-clear'));assert.equal(s.collected.size,3);note('Original three-stamp goal remains independently completable');
  use('irrigation-appeal');assert.ok(s.flags.has('irrigation-open'));
  go(0,-25);go(0,-32);tick({form:true});go(-18,-32);go(-24,-32,{jump:true});
  assert.ok(s.collected.has('ceramic-axle'));assert.equal(s.checkpointId,'kiln-island');note('West canal crossed and kiln axle recovered');
  go(-24,-35);go(-24,-50);go(-24,-56,{jump:true});
  assert.ok(s.collected.has('reed-gasket'));assert.equal(s.checkpointId,'waterwheel-court');note('North reed channel crossed and pump gasket recovered');
  use('restore-irrigation');assert.ok(s.flags.has('irrigation-restored'));note('Pump restored and dry return levee unlocked');
  go(-12,-56);go(-2,-56);go(0,-51);go(0,-42);go(0,-25);go(0,-17);
  assert.equal(s.groundId,'raised-archive');note('Connected dry return reaches original archive geometry');
  use('archive-return');note('Original departure window returns to comparison');
});
run(industrial,({s,tick,go,use,settle,note})=>{
  tick({ability:true});go(0,.7);go(0,-3,{jump:true});settle();go(11.2,-3);go(15,-3,{jump:true});settle();
  use('assembly-console');tick({ability:true});go(15,-4.8);go(15,-7,{jump:true});go(15,-10,{jump:true});go(15,-13.3,{jump:true});use('quality-inspector');
  assert.ok(s.complete&&s.flags.has('core-clear'));assert.equal(s.collected.size,3);note('Original backbone goal remains independently completable');
  use('night-shift-request');assert.ok(s.flags.has('night-shift-open'));
  tick({ability:true});go(25,-14);go(40,-14);go(45,-14,{jump:true});settle();
  assert.ok(s.collected.has('safety-relay-one'));assert.equal(s.checkpointId,'safety-coil-one');note('North-pushing east belt crossed and first safety relay charged');
  go(45,-36);go(45,-42,{jump:true});settle();assert.ok(s.collected.has('safety-relay-two'));assert.equal(s.checkpointId,'safety-coil-two');note('West-pushing north belt crossed and second safety relay charged');
  use('restore-safety-line');assert.ok(s.flags.has('night-shift-safe'));note('Crew catwalk restored');
  tick({ability:true});go(32,-42);go(20,-42);go(18,-36);go(18,-25);go(18,-17);go(18,-15);
  assert.equal(s.groundId,'quality-balcony');note('Connected amber catwalk returns to original quality balcony');
  use('dispatch-return');note('Original dispatch portal returns to comparison');
});
let previous={attempts:[]};
try { previous=JSON.parse(readFileSync(new URL('./second67.json',import.meta.url),'utf8')); } catch {}
const attempt={at:new Date().toISOString(),command:`node prototypes/atlas69/evidence/second67.mjs${selection?' '+selection:''}`,results};
const report={method:'Fixed-step ordinary movement, jump, form, ability and use actions. No teleports or injected state.',notObserved:['Browser rendering','Actual audio','Physical device input','Real-time feel'],attempts:[...(previous.attempts||[]),attempt]};
writeFileSync(new URL('./second67.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(attempt,null,2));
if(results.some(r=>!r.passed))process.exitCode=1;
