// Three bounded state questions left after course reachability. No browser used.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {COURSES,KITS} from './courses.mjs';
import {createLab,stepLab,restartLab,FIXED_DT} from './model.mjs';
const observations=[];
const make=(id,kit)=>createLab(COURSES.find(c=>c.id===id),KITS.find(k=>k.id===kit));
const advance=(lab,seconds,input)=>{for(let i=0;i<seconds/FIXED_DT;i++)stepLab(lab,input,FIXED_DT);};
// Reach a real tunnel with normal movement, then request reconstruction.
const compact=make('10-service-course','wing');advance(compact,.1,{});stepLab(compact,{form:true});
while(compact.p.x<5.5&&compact.time<5)stepLab(compact,{mx:1},FIXED_DT);
advance(compact,.35,{});stepLab(compact,{form:true},FIXED_DT);
assert.equal(compact.p.form,'torso');assert.match(compact.message,/enough room/);
observations.push({question:'Can a form switch reconstruct inside the low hatch?',answer:'Rejected with feedback, torso retained.',x:compact.p.x});
// Ordinary movement off a bank reaches recovery without losing kit ownership.
const recovery=make('01-long-arm','arms');advance(recovery,3,{mz:1});
assert.ok(recovery.falls>=1);assert.equal(recovery.kit.arms,true);assert.equal(recovery.p.grab,null);assert.ok(Number.isFinite(recovery.p.x));
restartLab(recovery);assert.equal(recovery.falls,0);assert.equal(recovery.events.size,0);assert.equal(recovery.time,0);
observations.push({question:'Does falling recover, and does Retry clear attempt state?',answer:'Returned to a valid spawn with kit intact; Retry cleared timer, falls and events.'});
// Same held actions at the supported step sizes should reach the same physical route.
const a=make('11-comparison','legs'),b=make('11-comparison','legs');
for(let i=0;i<120;i++)stepLab(a,{mx:1},1/120);
for(let i=0;i<60;i++)stepLab(b,{mx:1},1/60);
assert.ok(Math.abs(a.p.x-b.p.x)<.06);assert.ok(Math.abs(a.p.y-b.p.y)<.02);
observations.push({question:'Does a one-second input diverge materially at 60 vs 120 fixed steps?',answer:'Position differs by less than 6 cm.',difference:Math.abs(a.p.x-b.p.x)});
await writeFile(new URL('./evidence/state.json',import.meta.url),JSON.stringify({kind:'bounded simulation, no renderer/device evidence',observations},null,2)+'\n');
console.log(JSON.stringify(observations,null,2));
