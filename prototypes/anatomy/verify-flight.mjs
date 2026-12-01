// Bounded input-only reachability probes. No renderer, browser, position edits or unlock injection.
import {writeFile} from 'node:fs/promises';
import {COURSES,KITS} from './courses.mjs';
import {createLab,stepLab,FIXED_DT,clamp} from './model.mjs';
const results=[];
function run(index,driver){
  const c=COURSES[index],lab=createLab(c,KITS.find(k=>k.id===c.kit));let frames=0;const stages=[];
  function step(input={}){stepLab(lab,input,FIXED_DT);if(++frames>18000)throw Error('Bounded frame limit');}
  function until(test,input,seconds=12,label='phase'){
    let n=0;while(!test(lab)&&!lab.finished&&n++<seconds/FIXED_DT)step(typeof input==='function'?input(lab):input);
    stages.push({label,time:+lab.time.toFixed(2),x:+lab.p.x.toFixed(2),y:+lab.p.y.toFixed(2),z:+lab.p.z.toFixed(2),grab:lab.p.grab?.id,rings:[...lab.collected]});
    if(!test(lab)&&!lab.finished)throw Error('Timed out: '+label);
  }
  function wait(seconds,input){for(let j=0;j<seconds/FIXED_DT&&!lab.finished;j++)step(input);}
  const steer=(x,extra={})=>l=>({mx:clamp((x-l.p.x)*.7,-1,1),...extra});
  try{wait(.08,{});driver({lab,step,until,wait,steer});if(!lab.finished)throw Error('Finish not reached');results.push({course:c.id,pass:true,time:lab.finishTime,falls:lab.falls,events:[...lab.events],metrics:lab.metrics,stages,sequence:lab.sequence});}
  catch(error){results.push({course:c.id,pass:false,error:error.message,time:lab.time,falls:lab.falls,p:lab.p,events:[...lab.events],stages});}
}
run(0,({lab,step,until,wait,steer})=>{
  until(l=>l.p.x>3.8,{mx:1},5,'bank');step({mx:1,jump:true});wait(.18,{mx:1});step({mx:1,grab:true});
  until(l=>l.p.x>9.8,{mx:1},8,'swing release');step({mx:1,jump:true});
  until(l=>l.finished,steer(21),10,'far bank finish');
});
run(5,({lab,step,until,wait,steer})=>{
  until(l=>l.p.x>3,{mx:1},5,'boardwalk lip');step({mx:1,jump:true,jumpHeld:true});
  until(l=>l.p.y>8,steer(7,{jumpHeld:true}),10,'ride draft');
  until(l=>l.p.x>18,{mx:1,jumpHeld:true},7,'lighthouse approach');
  until(l=>l.finished,steer(25),10,'lighthouse finish');
});
run(7,({lab,step,until,wait,steer})=>{
  until(l=>l.p.x>4.1,{mx:1},5,'launch bank');step({mx:1,jump:true});wait(.2,{mx:1});step({mx:1,grab:true});
  until(l=>l.p.x>12,{mx:1},10,'front of swing');step({mx:1,jump:true,jumpHeld:true});
  until(l=>l.p.x>22,{mx:1,jumpHeld:true},10,'observatory approach');
  until(l=>l.finished,steer(28),10,'observatory finish');
});
run(9,({lab,step,until,wait,steer})=>{
  step({form:true});wait(.95,{charge:true,mx:1});
  until(l=>l.p.x>20.5,{mx:1},6,'ramp crest');step({mx:1,jump:true});step({mx:1,form:true,jumpHeld:true});
  until(l=>l.p.x>29,{mx:1,jumpHeld:true},7,'Wing transfer');
  until(l=>l.finished,steer(34),10,'serving pass finish');
});
await writeFile(new URL('./evidence/routes-flight.json',import.meta.url),JSON.stringify({kind:'ordinary-input simulation only',dt:FIXED_DT,results},null,2)+'\n');
console.log(JSON.stringify(results.map(({course,pass,error,time,falls,stages,events})=>({course,pass,error,time,falls,stages,events})),null,2));
if(results.some(r=>!r.pass))process.exitCode=1;
