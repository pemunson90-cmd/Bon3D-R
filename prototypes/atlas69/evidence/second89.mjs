// Candidate 2 connected routes. Ordinary fixed-step inputs only, no state injection.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createState, step, DT } from '../src/sim.js';
import appetit from '../src/worlds/appetit.js';
import beyond from '../src/worlds/beyond.js';

const selection=process.argv[2], file=new URL('./second89.json',import.meta.url);
let previous={attempts:[],results:[]};
try{previous=JSON.parse(readFileSync(file,'utf8'));}catch{}
const evidence={at:new Date().toISOString(),method:'Ordinary input simulation from fresh spawn through original goal, connected second leg, quest outcome, physical return to old terrain and atlas portal.',caveats:['No browser, renderer, audible output, physical device or human feel observation.','No player coordinates, velocities, items, flags or charge injected.'],attempts:previous.attempts||[],results:previous.results||[]};

function run(world,route){
  if(selection&&selection!==world.id)return;
  const s=createState(world),notes=[];let steps=0;
  const tick=(action={})=>{step(s,action,DT);steps++;};
  const wait=n=>{for(let i=0;i<n;i++)tick({brake:true});};
  const snapshot=()=>({x:+s.player.x.toFixed(2),y:+s.player.y.toFixed(2),z:+s.player.z.toFixed(2),ground:s.groundId,deaths:s.deaths});
  const mark=label=>notes.push({label,seconds:+s.time.toFixed(2),...snapshot()});
  const form=value=>{if(s.player.form!==value)tick({form:true});};
  const ability=value=>{if(s.ability!==value){while(s.abilityCooldown>0)tick({brake:true});tick({ability:true});}};
  function go(x,z,opts={}){
    const startDeaths=s.deaths;
    for(let i=0;i<(opts.limit||800);i++){
      const dx=x-s.player.x,dz=z-s.player.z,dist=Math.hypot(dx,dz);
      if(dist<.16&&(opts.airOK||s.player.grounded)){wait(6);return;}
      const speed=s.player.form==='torso'?7.2:5.5;
      const scale=Math.min(1,dist*2.8/speed)/(dist||1);
      tick({x:dx*scale,z:dz*scale,jump:opts.jump&&s.player.grounded&&dist>.7});
      if(s.deaths>startDeaths)throw new Error(`Unexpected recovery approaching (${x},${z}): ${JSON.stringify(snapshot())}`);
    }
    throw new Error(`Cannot reach (${x},${z}): ${JSON.stringify(snapshot())}`);
  }
  function jumpTo(x,z){
    assert.ok(s.player.grounded,'Jump begins on actual ground');form('standing');ability(true);
    const dx=x-s.player.x,dz=z-s.player.z,d=Math.hypot(dx,dz);
    tick({jump:true,x:dx/d,z:dz/d});go(x,z);ability(false);wait(130);
  }
  function use(id){const item=world.interactables.find(i=>i.id===id);assert.ok(item);go(item.x,item.z);tick({interact:true});}
  try{
    wait(3);route({s,tick,wait,go,jumpTo,form,ability,use,mark});
    assert.equal(s.complete,true,'Original goal remains complete');
    assert.ok(s.flags.has(world.leg2.completeFlag),'Connected quest complete');
    assert.ok(s.returnRequested,'Physical atlas return reached');
    assert.equal(s.deaths,0,'No unplanned recovery on complete route');
    for(const id of world.leg2.pickupIds)assert.ok(s.collected.has(id));
    const before=[...s.collected],flags=[...s.flags];tick({recover:true});wait(5);
    assert.deepEqual([...s.collected],before);assert.deepEqual([...s.flags],flags);
    const fresh=createState(world);assert.equal(fresh.collected.size,0);assert.equal(fresh.flags.size,0);assert.equal(fresh.complete,false);
    const hashes=Object.fromEntries(['../src/sim.js',`../src/worlds/${world.id}.js`].map(p=>[p,createHash('sha256').update(readFileSync(new URL(p,import.meta.url))).digest('hex')]));
    const result={world:world.id,pass:true,steps,seconds:+s.time.toFixed(2),coreGoalSeconds:+s.completedAt.toFixed(2),leg2GoalSeconds:+s.leg2CompletedAt.toFixed(2),requiredCoreItems:world.pickups.filter(p=>!p.optional&&!p.quest).map(p=>p.id),questItems:world.leg2.pickupIds,completedFlag:world.leg2.completeFlag,physicalReturn:true,recoveryRetainsProgress:true,freshReset:true,sourceHashes:hashes,notes};
    evidence.results=evidence.results.filter(r=>r.world!==world.id);evidence.results.push(result);evidence.attempts.push({at:evidence.at,world:world.id,pass:true,steps});
    console.log(JSON.stringify(result));
  }catch(error){
    const result={world:world.id,pass:false,error:error.message,steps,seconds:+s.time.toFixed(2),snapshot:snapshot(),items:[...s.collected],flags:[...s.flags],notes,lastEvents:s.events.slice(-5)};
    evidence.results=evidence.results.filter(r=>r.world!==world.id);evidence.results.push(result);evidence.attempts.push({at:evidence.at,...result});console.log(JSON.stringify(result));
  }
}

run(appetit,({s,tick,go,form,ability,use,mark})=>{
  go(0,2);go(-5.2,6.8);go(-9,6.8);form('torso');go(-9,-3.4);
  go(-5.1,-3.4);go(-5.1,5.7);go(9,5.7);ability(true);go(9,-5.6);
  ability(false);go(5.1,-5.6);go(5.1,10.6);use('plating-desk');
  assert.ok(s.flags.has('core-clear'));mark('Original civic supper plated');
  use('night-porter');assert.ok(s.flags.has('night-shift-open'));mark('Connected night service opened');
  go(18,13);go(27,10);go(27,-1.1);assert.ok(s.collected.has('night-starter'));mark('Second dough launch reached night starter');
  go(31.3,-1.1);go(34,2.2);go(42,1);ability(true);go(42,-11.3);assert.ok(s.collected.has('citrus-glaze'));ability(false);mark('Stronger steam reached citrus loft');
  go(36,-11);use('night-dessert-delivery');assert.ok(s.flags.has('night-service-restored'));mark('Night service restored; shortcut unfolded');
  go(24,-11);go(21,-11);go(21,1.5);go(18.4,3);go(15,5);go(12,5);
  assert.ok(s.player.x<14);mark('Connected return reached original kitchen counter');
  go(5.1,10.6);use('appetit-return');mark('Original kitchen portal returned to atlas');
});

run(beyond,({s,tick,go,jumpTo,ability,use,mark})=>{
  go(0,10.1);jumpTo(0,1.1);go(0,0);go(3.8,-3.2);jumpTo(10.6,-7.5);go(12,-9);
  go(8.2,-12.4);jumpTo(1.3,-16.4);go(-1,-16.4);use('file-charts');use('observatory-goal');
  assert.ok(s.flags.has('core-clear'));mark('Original boundary desk cleared');
  use('relay-duty-hatch');assert.ok(s.flags.has('relay-duty-open'));go(9,-18);mark('Eastern slipway connected to original observatory');
  go(9,-20);jumpTo(9,-29.5);go(9,-31);assert.ok(s.collected.has('near-lens'));mark('Near lens recovered; relay checkpoint reached');
  go(5,-34);jumpTo(-2.3,-39.3);go(-4,-41);assert.ok(s.collected.has('far-lens'));mark('Three-metre gravity ascent reached far lens');
  use('relay-repair-console');assert.ok(s.flags.has('relay-beacon-lit'));ability(false);mark('Far-side beacon repaired');
  go(-14,-42);go(-18,-42);go(-18,-32);go(-18,-19);go(-16,-18);go(-10,-18);
  assert.equal(s.groundId,'home-gallery-a');mark('Unpowered new return joined original golden gallery');
  go(-13,-18);go(-13,-8);go(-13,5);go(-13,13);go(-4.2,13);use('beyond-return');mark('Original arrival portal returned to atlas');
});

writeFileSync(file,JSON.stringify(evidence,null,2)+'\n');
if(evidence.results.some(r=>!r.pass))process.exitCode=1;
