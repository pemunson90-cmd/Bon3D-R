// Bounded interaction evidence: start at authored spawn, send ordinary world-relative inputs.
// No browser, rendering, input-device or owner-acceptance claim is made by this script.
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { COURSES, KITS } from './courses.mjs';
import { createLab, stepLab, blankInput, FIXED_DT } from './model.mjs';

const near = (p,x,z,t=.24) => Math.hypot(p.x-x,p.z-z)<t;
const walk = (p,x,z=0) => {
  const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz),s=Math.min(1,d/1.2);
  return {mx: d ? dx/d*s:0,mz:d ? dz/d*s:0};
};
const forward = {mx:1,mz:0};
const routes = [];
const add = (id,kit,driver) => routes.push({id,kit,driver});

function climbRoute(points) {
  let stage=0;
  return lab => {
    const p=lab.p, point=points[Math.floor(stage/3)];
    if(!point) return walk(p,lab.course.goal.x,lab.course.goal.z);
    const phase=stage%3;
    if(phase===0){
      if(near(p,point.approach,0,.32)){stage++;return {grab:true};}
      return walk(p,point.approach);
    }
    if(phase===1){
      if(!p.grab)return {grab:true};
      if(p.grab.length<1.05){stage++;return {...forward,jump:true};}
      return {climb:1};
    }
    if(near(p,point.land,0,.5)&&p.grounded){stage++;return {};}
    return walk(p,point.land);
  };
}
add('02-social-climber','arms',climbRoute([{approach:1.7,land:7},{approach:9.1,land:16}]));

{
  let stage=0;
  add('03-manual-handling','arms',lab=>{
    const p=lab.p;
    if(stage===0){if(near(p,0,0,.4)){stage++;return {grab:true};}return walk(p,0);}
    if(stage===1){if(near(p,6,0,.25)){stage++;return {mx:1,grab:true};}return walk(p,6);}
    if(stage===2){if(lab.latched.size)stage++;return {};}
    return walk(p,23);
  });
}
{
  let jumps=0,prevGround=false;
  add('04-leg-day','legs',lab=>{
    const p=lab.p;
    const justLanded=p.grounded&&!prevGround;prevGround=p.grounded;
    let jump=false;
    if(jumps===0&&p.x>2.4&&p.grounded){jumps++;jump=true;}
    else if(jumps===1&&justLanded){jumps++;jump=true;}
    else if(jumps===2&&p.grounded&&lab.collected.has('step-two')){jumps++;jump=true;}
    return {...walk(p,24),jump};
  });
}
{
  let stage=0;
  add('05-rib-rally','torso',lab=>{
    const p=lab.p;
    if(stage===0){if(lab.time>.95)stage++;return {mx:1,charge:true};}
    if(stage===1&&p.x>20.7&&p.grounded){stage++;return {...forward,jump:true};}
    return walk(p,29);
  });
}
{
  let stage=0;
  add('07-attractive-nuisance','heart',lab=>{
    const p=lab.p;
    if(stage===0){if(near(p,6,.7,.22)){stage++;return {};}return walk(p,6,.7);}
    if(stage===1){if(lab.latched.size)stage++;return {heartHeld:true};}
    return walk(p,17.5);
  });
}
{
  let stage=0;
  const climb=climbRoute([{approach:2.5,land:8},{approach:10.3,land:17}]);
  add('09-growth-spurt','heartarms',lab=>{
    const p=lab.p;
    if(stage===0){if(near(p,3,3.3,.22)){stage++;return {};}return walk(p,3,3.3);}
    if(stage===1){if(lab.latched.size)stage++;return {heartHeld:true};}
    return climb(lab);
  });
}
{
  let stage=0;
  const points=[[-3,10],[34,10],[34,0],[35,0]];
  add('11-comparison','legs',lab=>{
    const p=lab.p,point=points[stage]||points.at(-1);
    if(near(p,...point,.4))stage++;
    return walk(p,...point);
  });
}
{
  let stage=0,jumped=false;
  add('11-comparison','torso',lab=>{
    const p=lab.p;
    if(stage===0){if(near(p,0,-4.5,.3))stage++;return walk(p,0,-4.5);}
    if(stage===1){
      if(!jumped&&p.x>21.3&&p.grounded){jumped=true;return {...forward,jump:true};}
      if(p.x>28&&p.grounded)stage++;
      return walk(p,30,-4.5);
    }
    return walk(p,35,0);
  });
}
{
  let stage=0;
  add('11-comparison','heart',lab=>{
    const p=lab.p;
    if(stage===0){if(near(p,7,2,.22))stage++;return walk(p,7,2);}
    if(stage===1){if(lab.latched.size)stage++;return {heartHeld:true};}
    if(stage===2){if(near(p,6,0,.22))stage++;return walk(p,6,0);}
    return walk(p,35,0);
  });
}

const evidence=[];
for(const route of routes){
  const course=COURSES.find(c=>c.id===route.id),kit=KITS.find(k=>k.id===route.kit);
  const lab=createLab(course,kit),samples=[];
  let lastSecond=-1;
  for(let frame=0;frame<120*60&&!lab.finished;frame++){
    const input={...blankInput(),...route.driver(lab)};
    stepLab(lab,input,FIXED_DT);
    const second=Math.floor(lab.time);
    if(second!==lastSecond){lastSecond=second;samples.push({t:second,x:+lab.p.x.toFixed(2),y:+lab.p.y.toFixed(2),z:+lab.p.z.toFixed(2),grab:lab.p.grab?.id,rope:lab.p.grab?+lab.p.grab.length.toFixed(2):undefined,ground:lab.p.grounded});}
  }
  const result={course:route.id,kit:route.kit,finished:lab.finished,time:+lab.time.toFixed(3),falls:lab.falls,position:{x:lab.p.x,y:lab.p.y,z:lab.p.z},collected:[...lab.collected],latched:[...lab.latched],events:Object.fromEntries(lab.events),sequence:lab.sequence,samples};
  evidence.push(result);
  console.log(`${result.finished?'PASS':'FAIL'} ${result.course} / ${result.kit}: ${result.time}s, falls ${result.falls}, rings ${result.collected.length}/${course.rings.length}, pos ${result.position.x.toFixed(2)},${result.position.y.toFixed(2)},${result.position.z.toFixed(2)}`);
}
const dir=fileURLToPath(new URL('./evidence/',import.meta.url));mkdirSync(dir,{recursive:true});
writeFileSync(dir+'routes-worker.json',JSON.stringify({kind:'ordinary-input fixed-step simulation; not browser or device evidence',generatedAt:new Date().toISOString(),runs:evidence},null,2));
if(evidence.some(e=>!e.finished))process.exitCode=1;

