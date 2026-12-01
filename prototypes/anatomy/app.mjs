import {COURSES,KITS} from './courses.mjs';
import {BUILD,createLab,stepLab,FIXED_DT} from './model.mjs';
import {createControls} from './controls.mjs';
import {createRenderer} from './render.mjs';

const $=id=>document.getElementById(id);
const escapeText=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=t=>`${Math.floor(t/60)}:${(t%60).toFixed(2).padStart(5,'0')}`;
const key='bon3dr.anatomy-lab.records.v1';
const labels={grab:'Grab a hold',swing:'Build a swing arc',climb:'Climb a hold',carry:'Carry the crate',throw:'Throw the crate',socket:'Latch the socket',chain:'Chain a landing jump',rev:'Release a charged roll',glide:'Open the Wing',wind:'Ride a draft',heart:'Use Heart On',form:'Change body form'};
let records=[],storageOkay=true;
try{const saved=localStorage.getItem(key);if(saved){const data=JSON.parse(saved);if(!Array.isArray(data))throw Error('Invalid lab records');records=data.filter(r=>r&&typeof r.course==='string'&&typeof r.kit==='string'&&Number.isFinite(r.time)&&r.time>=0&&Number.isFinite(r.falls)&&r.metrics&&Number.isFinite(r.metrics.maxHeight)&&Number.isFinite(r.metrics.maxSpeed)&&Array.isArray(r.trace)&&Array.isArray(r.sequence)).slice(-60);}}
catch{storageOkay=false;}
let view,controls,lab,index=0,paused=false,awaiting=true,help=false,helpWasPaused=false,accumulator=0,last=0,hudClock=0,seenEvents=0,sound=false,audioContext=null;
const startOption=(select,value,name)=>{const o=document.createElement('option');o.value=value;o.textContent=name;select.append(o);};
COURSES.forEach(c=>startOption($('course-select'),c.id,c.name));
KITS.forEach(k=>startOption($('kit-select'),k.id,k.name));
function audioGesture(){if(!sound)return;try{audioContext??=new (window.AudioContext||window.webkitAudioContext)();void audioContext.resume().catch(()=>{});}catch{sound=false;$('sound').textContent='Sound unavailable';}}
function note(event){
  if(!sound||!audioContext||audioContext.state!=='running')return;
  const pitches={jump:280,airjump:420,grab:180,release:310,ring:660,finish:880,socket:550,rev:110,climb:330,form:140,heart:440,wind:520,chain:400};
  if(!pitches[event])return;
  const t=audioContext.currentTime,osc=audioContext.createOscillator(),gain=audioContext.createGain();
  osc.type=event==='rev'?'triangle':'sine';osc.frequency.setValueAtTime(pitches[event],t);osc.frequency.exponentialRampToValueAtTime(pitches[event]*1.35,t+.11);
  gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.05,t+.012);gain.gain.exponentialRampToValueAtTime(.0001,t+.18);osc.connect(gain).connect(audioContext.destination);osc.start(t);osc.stop(t+.2);
}
function bestFor(course,kit){return records.filter(r=>r.course===course&&r.kit===kit).sort((a,b)=>a.time-b.time)[0];}
function recordsHTML(){
  const rows=KITS.map(k=>({k,r:bestFor(lab.course.id,k.id)})).filter(o=>o.r);
  if(!rows.length)return storageOkay?'No completed runs yet. Your first finish starts the comparison.':'Local storage unavailable. Runs stay in memory; Export runs preserves them.';
  return `<strong>LOCAL BESTS${lab.course.id==='11-comparison'?' / same geometry':''}</strong><table><thead><tr><th>Kit</th><th>Time</th><th>Falls</th><th>Peak</th></tr></thead><tbody>${rows.map(({k,r})=>`<tr><td>${escapeText(k.name)}</td><td>${fmt(r.time)}</td><td>${r.falls}</td><td>${r.metrics.maxHeight.toFixed(1)}m</td></tr>`).join('')}</tbody></table>`;
}
function loadCourse(n,kitId){
  index=(n+COURSES.length)%COURSES.length;const c=COURSES[index];const kit=KITS.find(k=>k.id===(kitId||c.kit));
  lab=createLab(c,kit);const best=bestFor(c.id,kit.id);lab.comparisonGhost=c.id==='11-comparison'?(best?.trace||[]):[];
  view.load(c);view.recenter();controls.clear();accumulator=0;seenEvents=0;paused=false;awaiting=true;
  $('course-select').value=c.id;$('kit-select').value=kit.id;$('kit-select').disabled=c.id!=='11-comparison';
  $('kit-select').title=c.id==='11-comparison'?'Changing kit resets this attempt.':'This trial uses its featured kit. All kits are selectable in experiment 11.';
  $('title').textContent=c.name.replace(/^\d+ \/ /,'');$('subtitle').textContent=c.region+' / '+c.subtitle;
  $('hint').textContent=c.hint;$('records').innerHTML=recordsHTML();$('results').hidden=true;$('pause').textContent='Begin';$('view').textContent='Map';
  $('course-guide').innerHTML=`<strong>${escapeText(c.name)}</strong><p>${escapeText(c.description)}</p><ol>${c.steps.map(s=>`<li>${escapeText(s)}</li>`).join('')}</ol>`;
  updateHUD();
  $('game').focus({preventScroll:true});
}
function pause(force){paused=force??!paused;controls.clear();accumulator=0;$('pause').textContent=paused?'Resume':'Pause';if(!help)$('game').focus({preventScroll:true});}
function helpPanel(show){
  if(show){helpWasPaused=paused;help=true;pause(true);$('help-panel').hidden=false;$('close-help').focus();}
  else{help=false;$('help-panel').hidden=true;pause(helpWasPaused);$('game').focus();}
}
function complete(){
  if(lab.finishSaved)return;lab.finishSaved=true;
  const record={build:BUILD,at:new Date().toISOString(),course:lab.course.id,kit:lab.kit.id,time:lab.finishTime,falls:lab.falls,metrics:{...lab.metrics},sequence:lab.sequence.map(e=>({...e})),trace:lab.ghost.map(p=>({...p}))};
  records.push(record);records=records.slice(-60);if(storageOkay)try{localStorage.setItem(key,JSON.stringify(records));}catch{storageOkay=false;}
  $('results-body').innerHTML=`<p>${escapeText(lab.course.name)}<br><strong>${escapeText(lab.kit.name)}</strong></p><table><tr><td>Time</td><td>${fmt(record.time)}</td></tr><tr><td>Recoveries</td><td>${record.falls}</td></tr><tr><td>Peak speed</td><td>${record.metrics.maxSpeed.toFixed(1)} m/s</td></tr><tr><td>Highest feet</td><td>${record.metrics.maxHeight.toFixed(1)} m</td></tr><tr><td>Grabs / form changes</td><td>${record.metrics.grabs} / ${record.metrics.forms}</td></tr></table><p>${storageOkay?'Saved locally. Export runs includes the route trace and move timeline.':'Storage unavailable. Export runs preserves this session.'}</p>`;
  $('records').innerHTML=recordsHTML();$('results').hidden=false;$('next').textContent=lab.course.id==='11-comparison'?'Next body kit':'Next experiment';$('again').focus();controls.clear();
}
function updateHUD(){
  const p=lab.p,c=lab.course,req=c.requirements||[],missing=req.filter(e=>!lab.events.has(e));
  $('time').textContent=fmt(lab.time);$('speed').textContent=Math.hypot(p.vx,p.vz).toFixed(1)+' m/s';$('height').textContent=p.y.toFixed(1)+' m';
  $('body').textContent=p.form==='torso'?'Rolling torso':'Standing legs';
  $('ability').textContent=p.grab?`Holding ${p.grab.id}. Rope ${p.grab.length.toFixed(1)}m`:p.carrying?'Carrying: GRAB throws':p.charge>.02?`Rev charge ${Math.round(p.charge*100)}%`:p.gliding?`Wing ${p.wingTime.toFixed(1)}s${p.inWind?' / lifting':''}`:`${lab.kit.name} / ${lab.falls} recoveries`;
  $('objective').textContent=missing.length?labels[missing[0]]||missing[0]:lab.collected.size<c.rings.length?'Follow the remaining floating rings.':'Land inside the green finish beacon.';
  $('progress').innerHTML=`<span>${lab.collected.size}/${c.rings.length} rings</span>${req.map(e=>`<span style="opacity:${lab.events.has(e)?1:.5}">${lab.events.has(e)?'✓ ':''}${escapeText(labels[e]||e)}</span>`).join('')}`;
  const notice=help?'':paused?'Paused. Resume when ready.':awaiting?'Move or press Begin to start. Take a moment to read the experiment.':lab.messageTime>0?lab.message:'';
  if($('notice').textContent!==notice)$('notice').textContent=notice;
}
function fail(error){console.error(error);$('error').hidden=false;$('error').textContent='The lab could not start or lost its graphics context.\n'+error.message+'\nThis standalone needs a browser with WebGL2. No network is needed. Reload after enabling graphics support.';}
try{
  view=createRenderer($('game'));controls=createControls($('game'));
  loadCourse(0);
  $('course-select').onchange=()=>loadCourse(COURSES.findIndex(c=>c.id===$('course-select').value));
  $('kit-select').onchange=()=>loadCourse(index,$('kit-select').value);
  $('restart').onclick=()=>loadCourse(index,lab.kit.id);
  $('pause').onclick=()=>{if(awaiting){awaiting=false;pause(false);}else pause();};
  const toggleView=()=>{const overview=view.getView?.()!=='overview';view.setView(overview?'overview':'follow');$('view').textContent=overview?'Follow':'Map';};
  $('view').onclick=toggleView;$('help').onclick=()=>helpPanel(true);$('close-help').onclick=()=>helpPanel(false);
  $('again').onclick=()=>loadCourse(index,lab.kit.id);
  $('next').onclick=()=>{if(lab.course.id==='11-comparison')loadCourse(index,KITS[(KITS.findIndex(k=>k.id===lab.kit.id)+1)%KITS.length].id);else loadCourse(index+1);};
  $('sound').onclick=()=>{sound=!sound;$('sound').textContent=sound?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',String(sound));audioGesture();};
  $('export').onclick=()=>{const data={build:BUILD,kind:'anatomy-lab-local-observations',records,currentAttempt:{course:lab.course.id,kit:lab.kit.id,time:lab.time,finished:lab.finished,sequence:lab.sequence,trace:lab.ghost},acceptance:'Local user runs only; no automatic balance verdict.'};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='Bon3D-R-Anatomy-Lab-runs.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  document.addEventListener('pointerdown',audioGesture,{passive:true});document.addEventListener('keydown',audioGesture,{passive:true});
  document.addEventListener('click',e=>{if(['view','sound','export'].includes(e.target.closest?.('button')?.id))$('game').focus({preventScroll:true});});
  window.addEventListener('resize',()=>view.resize());
  window.addEventListener('blur',()=>{if(!lab.finished)pause(true);});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true);});
  $('game').addEventListener('webglcontextlost',e=>{e.preventDefault();pause(true);fail(new Error('Graphics context lost; reload to restart the local lab.'));});
  // Dialog focus stays in its visible controls and never leaks gameplay input.
  document.addEventListener('keydown',e=>{
    const modal=help?$('help-panel'):!$('results').hidden?$('results'):null;
    if(help&&e.code==='Escape'){e.preventDefault();e.stopPropagation();helpPanel(false);return;}
    if(modal&&e.code==='Tab'){const choices=[...modal.querySelectorAll('button,select,[tabindex="0"]')];const first=choices[0],last=choices.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
  });
  let pending={};const edgeNames=['jump','grab','heart','form'];
  function frame(now){
    try{
      const dt=Math.min(.05,last?(now-last)/1000:1/60);last=now;
      const raw=controls.sample(dt);
      if(raw.reset&&!help){loadCourse(index,lab.kit.id);pending={};}
      if(raw.pause&&!help&&!lab.finished){awaiting=false;pause();}
      if(raw.view&&!help)toggleView();if(raw.recenter&&!help)view.recenter();
      if(!help&&!lab.finished)view.rotate(raw.lookX||0,raw.lookY||0);
      if(awaiting&&(Math.abs(raw.mx)+Math.abs(raw.mz)>.05||raw.jump||raw.grab||raw.heart||raw.form||raw.charge)){awaiting=false;$('pause').textContent='Pause';}
      if(!paused&&!help&&!lab.finished&&!awaiting){
        for(const k of edgeNames)pending[k]=pending[k]||raw[k];
        const yaw=view.getYaw();const input={...raw,mx:Math.sin(yaw)*raw.mz+Math.cos(yaw)*raw.mx,mz:Math.cos(yaw)*raw.mz-Math.sin(yaw)*raw.mx,climb:raw.mz,...pending};
        accumulator+=dt;
        while(accumulator>=FIXED_DT){stepLab(lab,input,FIXED_DT);for(const k of edgeNames){input[k]=false;pending[k]=false;}accumulator-=FIXED_DT;}
      }else{accumulator=0;pending={};}
      while(seenEvents<lab.sequence.length){note(lab.sequence[seenEvents++].event);}
      if(lab.finished)complete();
      view.draw(lab,dt);hudClock+=dt;if(hudClock>.08){updateHUD();hudClock=0;}
      requestAnimationFrame(frame);
    }catch(e){fail(e);}
  }
  requestAnimationFrame(frame);
  // Inspection hook is local to this file and never touches campaign state.
  window.anatomyLab={build:BUILD,get state(){return lab;},get records(){return records;},courses:COURSES};
}catch(e){fail(e);}
