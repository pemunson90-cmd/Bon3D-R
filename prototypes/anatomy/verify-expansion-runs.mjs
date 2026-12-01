// Ordinary-input reachability for the three linked circuits. No positions or state injected.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {EXPANSION_RUNS} from './expansion-runs.mjs';
import {KITS} from './courses.mjs';
import {createLab,stepLab,FIXED_DT,clamp} from './model.mjs';
const evidenceURL=new URL('./evidence/runs-expansion-history.json',import.meta.url);
const walk=(lab,x,z=0,extra={})=>{const dx=x-lab.p.x,dz=z-lab.p.z,d=Math.hypot(dx,dz),speed=Math.min(1,d/1.2);return {mx:d?dx/d*speed:0,mz:d?dz/d*speed:0,...extra};};
const close=(lab,x,z,t=.26)=>Math.hypot(lab.p.x-x,lab.p.z-z)<t;
function execute(course,driver){
  const lab=createLab(course,KITS.find(k=>k.id===course.kit),KITS),phases=[],samples=[];
  let frames=0,lastSecond=-1;
  const step=(input={})=>{stepLab(lab,input,FIXED_DT);if(++frames>180/FIXED_DT)throw Error('180 second route cap');const sec=Math.floor(lab.time);if(sec!==lastSecond){lastSecond=sec;samples.push({t:sec,x:+lab.p.x.toFixed(2),y:+lab.p.y.toFixed(2),z:+lab.p.z.toFixed(2),kit:lab.kit.id,checkpoint:lab.checkpointId||null});}};
  const until=(test,input,seconds=15,label='phase')=>{let n=0;while(!test(lab)&&!lab.finished&&n++<seconds/FIXED_DT)step(typeof input==='function'?input(lab):input);phases.push({label,time:+lab.time.toFixed(3),x:+lab.p.x.toFixed(3),y:+lab.p.y.toFixed(3),z:+lab.p.z.toFixed(3),rings:[...lab.collected],checkpoint:lab.checkpointId||null});if(!test(lab)&&!lab.finished)throw Error('Timed out: '+label);};
  const wait=(seconds,input)=>{for(let i=0;i<seconds/FIXED_DT&&!lab.finished;i++)step(input);};
  const reach=(x,z=0,label='reach')=>until(l=>close(l,x,z)&&l.p.grounded,l=>walk(l,x,z),20,label);
  const climb=(approach,landing,z=0)=>{reach(approach,z,'climb approach');step({mx:1});step({grab:true});until(l=>!!l.p.grab,{},1,'hold attached');until(l=>l.p.grab?.length<1.05,{climb:1},12,'reel');step({mx:1,jump:true});reach(landing,z,'mantle landing');};
  try{wait(.08,{});driver({lab,step,until,wait,reach,climb});if(!lab.finished)throw Error('Goal not completed');return {course:course.id,status:'pass',time:+lab.finishTime.toFixed(3),falls:lab.falls,metrics:lab.metrics,phases,events:Object.fromEntries(lab.events),sequence:lab.sequence,samples};}
  catch(error){return {course:course.id,status:'fail',error:error.message,time:+lab.time.toFixed(3),falls:lab.falls,player:lab.p,phases,events:Object.fromEntries(lab.events),sequence:lab.sequence,samples};}
}
const drivers=[
  ({lab,step,until,wait,reach,climb})=>{
    until(l=>l.p.x>3.8,{mx:1},6,'creek takeoff');step({mx:1,jump:true});wait(.18,{mx:1});step({mx:1,grab:true});until(l=>l.p.x>9.8,{mx:1},8,'creek swing');step({mx:1,jump:true});reach(19,0,'creek recovery');
    climb(21.7,27);climb(29.1,36);reach(38,0,'watch recovery');reach(40,4,'upper branch turn');
    until(l=>l.p.x>44.1,{mx:1},6,'upper takeoff');step({mx:1,jump:true});wait(.2,{mx:1});step({mx:1,grab:true});until(l=>l.p.x>52,{mx:1},10,'upper swing');step({mx:1,jump:true,jumpHeld:true});until(l=>l.p.x>62,{mx:1,jumpHeld:true},10,'crown approach');until(l=>l.finished,l=>walk(l,68,4),12,'canopy finish');
  },
  ({lab,step,until,wait,reach})=>{
    step({form:true});wait(.95,{mx:1,charge:true});until(l=>l.p.x>20.5,{mx:1},6,'service launch');step({mx:1,jump:true});step({mx:1,form:true,jumpHeld:true});until(l=>l.p.x>29,{mx:1,jumpHeld:true},7,'service glide');reach(34,0,'service recovery');reach(40,-4,'rhythm turn');
    let jumps=0,prevGround=false;
    until(l=>l.collected.has('rhythm-three')&&l.p.grounded,l=>{const p=l.p,justLanded=p.grounded&&!prevGround;prevGround=p.grounded;let jump=false;if(jumps===0&&p.x>42.4&&p.grounded){jumps++;jump=true;}else if(jumps===1&&justLanded){jumps++;jump=true;}else if(jumps===2&&p.grounded&&l.collected.has('rhythm-two')){jumps++;jump=true;}return {...walk(l,64,-4),jump};},18,'leg rhythm');
    reach(63,-4,'rhythm recovery');reach(64,2,'draft turn');until(l=>l.p.x>71,{mx:1},5,'draft takeoff');step({mx:1,jump:true,jumpHeld:true});until(l=>l.p.y>11.8,l=>walk(l,75,2,{jumpHeld:true}),10,'high draft');until(l=>l.p.x>86,{mx:1,jumpHeld:true},8,'high deck approach');until(l=>l.finished,l=>walk(l,93,2),12,'grand service finish');
  },
  ({lab,step,until,wait,reach,climb})=>{
    reach(3,3.3,'nursery alignment');until(l=>l.latched.has('nursery-socket'),{heartHeld:true},10,'plant seed');climb(2.5,8);climb(10.3,17);reach(19,0,'nursery recovery');reach(21,-3,'service turn');reach(25,-3,'upper service start');
    step({form:true});wait(.95,{mx:1,charge:true});until(l=>l.p.x>48.5,{mx:1},6,'relay launch');step({mx:1,jump:true});step({mx:1,form:true,jumpHeld:true});until(l=>l.p.x>57,{mx:1,jumpHeld:true},7,'relay glide');reach(60,-3,'relay recovery');reach(61,1,'crown turn one');reach(66,4,'crown turn two');
    until(l=>l.p.x>69,{mx:1},5,'crown takeoff');step({mx:1,jump:true,jumpHeld:true});until(l=>l.p.y>16.2,l=>walk(l,73,4,{jumpHeld:true}),10,'crown draft');until(l=>l.p.x>84,{mx:1,jumpHeld:true},8,'crown approach');until(l=>l.finished,l=>walk(l,91,4),12,'whole body finish');
  },
];
const sourceHashes={};for(const name of ['model.mjs','expansion-runs.mjs','verify-expansion-runs.mjs'])sourceHashes[name]=createHash('sha256').update(await readFile(new URL(name,import.meta.url))).digest('hex');
const current={at:new Date().toISOString(),sourceHashes,dt:FIXED_DT,results:EXPANSION_RUNS.map((c,i)=>execute(c,drivers[i]))};
let history={kind:'ordinary-input route simulation only; no renderer, browser, native input or device evidence',runs:[]};try{history=JSON.parse(await readFile(evidenceURL,'utf8'));}catch{}
history.runs.push(current);await mkdir(new URL('./evidence/',import.meta.url),{recursive:true});await writeFile(evidenceURL,JSON.stringify(history,null,2)+'\n');
console.log(JSON.stringify(current.results.map(({course,status,error,time,falls,phases,events})=>({course,status,error,time,falls,phases,events})),null,2));
if(current.results.some(r=>r.status!=='pass'))process.exitCode=1;
