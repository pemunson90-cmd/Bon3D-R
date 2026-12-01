// Actual authored spawn and ordinary controls only. No coordinates or progress are injected.
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {EXPANSION_PUZZLES} from './expansion-puzzles.mjs';
import {KITS} from './courses.mjs';
import {createLab,stepLab,FIXED_DT,clamp} from './model.mjs';

const near=(p,x,z=0,r=.22)=>Math.hypot(p.x-x,p.z-z)<r;
const walk=(x,z=0,extra={})=>lab=>{
  const dx=x-lab.p.x,dz=z-lab.p.z,d=Math.hypot(dx,dz),speed=Math.min(1,d/1.2);
  return {mx:d?dx/d*speed:0,mz:d?dz/d*speed:0,...extra};
};
const runs=[];
function probe(course,driver){
  const lab=createLab(course,KITS.find(k=>k.id===course.kit),KITS),phases=[],samples=[];let frame=0,second=-1;
  const step=(input={})=>{
    if(frame++>180/FIXED_DT)throw Error('180-second bounded route limit');
    stepLab(lab,input,FIXED_DT);
    const t=Math.floor(lab.time);if(t!==second){second=t;samples.push({t,x:+lab.p.x.toFixed(2),y:+lab.p.y.toFixed(2),z:+lab.p.z.toFixed(2),kit:lab.kit.id,checkpoint:lab.checkpointId,grab:lab.p.grab?.id});}
  };
  const until=(test,input,seconds=16,label='route segment')=>{
    let n=0;while(!test(lab)&&!lab.finished&&n++<seconds/FIXED_DT)step(typeof input==='function'?input(lab):input);
    phases.push({label,time:+lab.time.toFixed(3),x:+lab.p.x.toFixed(2),y:+lab.p.y.toFixed(2),z:+lab.p.z.toFixed(2),kit:lab.kit.id,checkpoint:lab.checkpointId,latched:[...lab.latched],rings:[...lab.collected]});
    if(!test(lab)&&!lab.finished)throw Error('Timed out: '+label);
  };
  const wait=(seconds,input={})=>{for(let i=0;i<seconds/FIXED_DT&&!lab.finished;i++)step(input);};
  const move=(x,z=0,label='walk')=>until(l=>near(l.p,x,z)&&l.p.grounded,walk(x,z),20,label);
  const exchange=(x,z,want)=>{move(x,z,'kit dock '+want);step({grab:true});if(lab.kit.id!==want)throw Error('Dock did not exchange to '+want+': '+lab.message);};
  const climb=(approach,landing)=>{
    move(approach,0,'climb approach');step({grab:true});
    if(!lab.p.grab)throw Error('No hold acquired: '+lab.message);
    until(l=>l.p.grab?.length<1.05,{climb:1},10,'reel to ledge');step({mx:1,jump:true});
    move(landing,0,'mantle landing');
  };
  try{wait(.1);driver({lab,step,until,wait,move,exchange,climb});if(!lab.finished)throw Error('Finish not reached');
    runs.push({course:course.id,pass:true,time:lab.finishTime,falls:lab.falls,kit:lab.kit.id,metrics:lab.metrics,events:Object.fromEntries(lab.events),checkpoint:lab.checkpointId,phases,samples,sequence:lab.sequence});
  }catch(error){runs.push({course:course.id,pass:false,error:error.message,time:lab.time,falls:lab.falls,p:lab.p,kit:lab.kit.id,metrics:lab.metrics,events:Object.fromEntries(lab.events),checkpoint:lab.checkpointId,phases,samples,sequence:lab.sequence});}
}

probe(EXPANSION_PUZZLES[0],({lab,step,until,wait,move,exchange,climb})=>{
  move(3,3.3,'stand behind seed socket');until(l=>l.latched.has('nursery-socket'),{heartHeld:true},8,'plant seed');
  exchange(-2,3,'arms');climb(2.5,8);climb(10.3,17);exchange(24,2,'wing');
  move(27,0,'canopy takeoff');step({mx:1,jump:true,jumpHeld:true});
  until(l=>l.p.y>15.2,walk(31,0,{jumpHeld:true}),12,'rise above lookout');
  until(l=>l.p.x>41,{mx:1,jumpHeld:true},10,'cross to lookout');move(46,0,'lookout checkpoint');
  move(49.7,0,'second flight lip');step({mx:1,jump:true,jumpHeld:true});
  until(l=>l.p.x>61,{mx:1,jumpHeld:true},8,'nursery flight ring');move(65,0,'pollinator landing');
  until(l=>l.finished,walk(70),8,'nursery finish');
});

probe(EXPANSION_PUZZLES[1],({lab,step,until,wait,move,exchange,climb})=>{
  move(0,0,'battery approach');step({grab:true});if(!lab.p.carrying)throw Error('Battery not carried');
  move(6,0,'throwing mark');step({mx:1,grab:true});until(l=>l.latched.has('freight-socket'),{},10,'battery latched');
  move(19,0,'arms freight ring');exchange(21,0,'torso');wait(.95,{charge:true,mx:1});
  until(l=>l.p.x>45,{mx:1},10,'service tunnel and ramp');move(48,0,'salvage checkpoint');exchange(48,3,'heart');
  move(51,1.6,'counterweight pulling position');until(l=>l.latched.has('counterweight-socket'),{heartHeld:true},10,'counterweight bridge latched');
  move(52,0,'align bridge');until(l=>l.finished,walk(71),16,'freight dispatch');
});

const sourceHashes={};for(const file of ['model.mjs','expansion-puzzles.mjs','verify-expansion-puzzles.mjs'])sourceHashes[file]=createHash('sha256').update(await readFile(new URL(file,import.meta.url))).digest('hex');
const stamp=new Date().toISOString().replaceAll(':','-').replaceAll('.','-');
const filename=`puzzles-expansion-${stamp}.json`;
await mkdir(new URL('./evidence/',import.meta.url),{recursive:true});
await writeFile(new URL('./evidence/'+filename,import.meta.url),JSON.stringify({kind:'ordinary-input simulation only; no browser or device evidence',dt:FIXED_DT,sourceHashes,runs},null,2)+'\n');
console.log(JSON.stringify({evidence:filename,runs:runs.map(({course,pass,error,time,falls,kit,metrics,checkpoint,phases})=>({course,pass,error,time,falls,kit,metrics,checkpoint,phases}))},null,2));
if(runs.some(r=>!r.pass))process.exitCode=1;
