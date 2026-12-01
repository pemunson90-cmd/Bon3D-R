import './style.css';
import { createScareground } from './worlds/scareground';
import { createResort } from './worlds/resort';
import { createHeights } from './worlds/heights';
import { createGame, step } from './sim';
import { emptyInput, type GameState, type World } from './types';
import { Inputs } from './input';
import { View } from './render';

const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const factories=[createScareground,createResort,createHeights];
const catalog=factories.map(f=>f());
const view=new View($<HTMLCanvasElement>('game'));
const input=new Inputs();
let current:World|null=null,game:GameState|null=null,selected=0,paused=true,wasComplete=false,ready=false;
let accumulator=0,last=performance.now(),cue=0,audioOn=false,audioContext:AudioContext|null=null;
type RecordEntry={best:number;visits:number;completions:number;optional:string[]};
let records:Record<string,RecordEntry>={};
try{
  const stored=JSON.parse(localStorage.getItem('bon3d-atlas35-candidate-v1')??'{}');
  for(const id of [3,4,5]){const r=stored?.[id];if(r&&Number.isFinite(r.best)&&r.best>=0&&Number.isInteger(r.visits)&&r.visits>=0&&Number.isInteger(r.completions)&&r.completions>=0)records[id]={best:r.best,visits:r.visits,completions:r.completions,optional:Array.isArray(r.optional)?r.optional.filter((v:unknown)=>typeof v==='string'):[]};}
}catch{/* Comparison records are optional. Fresh runs never depend on browser storage. */}
const save=()=>{try{localStorage.setItem('bon3d-atlas35-candidate-v1',JSON.stringify(records));}catch{/* Offline private windows may decline optional comparison memory. */}};
const clock=(seconds:number)=>`${Math.floor(seconds/60)}:${Math.floor(seconds%60).toString().padStart(2,'0')}`;
function tone(frequency:number,duration=.12){
  if(!audioOn)return;
  try{
    audioContext??=new AudioContext();if(audioContext.state==='suspended')void audioContext.resume();
    const o=audioContext.createOscillator(),g=audioContext.createGain();o.type='triangle';o.frequency.setValueAtTime(frequency,audioContext.currentTime);o.frequency.exponentialRampToValueAtTime(frequency*1.3,audioContext.currentTime+duration);
    g.gain.setValueAtTime(.0001,audioContext.currentTime);g.gain.exponentialRampToValueAtTime(.055,audioContext.currentTime+.015);g.gain.exponentialRampToValueAtTime(.0001,audioContext.currentTime+duration);
    o.connect(g);g.connect(audioContext.destination);o.start();o.stop(audioContext.currentTime+duration+.01);
  }catch{audioOn=false;$('sound').textContent='Sound unavailable';}
}
input.onInteractGesture=()=>{if(audioOn&&audioContext?.state==='suspended')void audioContext.resume();};
const art=[
  '<svg viewBox="0 0 340 130" aria-hidden="true"><path d="M0 112Q80 63 165 111T340 88V130H0" fill="#50384e"/><circle cx="73" cy="62" r="45" fill="none" stroke="#ed7a9a" stroke-width="4"/><path d="M73 17V107M28 62H118M41 30L105 94M41 94L105 30M52 130L73 62L94 130" fill="none" stroke="#edb582" stroke-width="2"/><path d="M185 105L256 42L327 105Z" fill="#e98194"/><path d="M256 42L237 105H275Z" fill="#f3ba79"/><path d="M195 105V130H317V105" fill="#595870"/><circle cx="256" cy="39" r="4" fill="#ffe1a0"/></svg>',
  '<svg viewBox="0 0 340 130" aria-hidden="true"><path d="M0 77Q60 61 130 81T340 70V130H0" fill="#5eaaa8"/><path d="M0 99Q100 85 190 111T340 94V130H0" fill="#85c9bd"/><path d="M237 111L248 30H270L281 111Z" fill="#f6dec0"/><path d="M245 50H274L277 68H242Z" fill="#d68574"/><path d="M240 29L259 12L278 29Z" fill="#416779"/><circle cx="259" cy="33" r="7" fill="#ffe4a5"/><path d="M66 109Q80 61 60 41" fill="none" stroke="#b29472" stroke-width="5"/><path d="M60 41Q24 16 20 45Q40 39 60 41Q75 9 102 32Q81 29 60 41Q96 40 104 62Q83 48 60 41" fill="#607c66"/><circle cx="175" cy="99" r="7" fill="#ffe399"/></svg>',
  '<svg viewBox="0 0 340 130" aria-hidden="true"><path d="M0 130L90 17L153 98L212 1L340 130" fill="#8795b6"/><path d="M54 62L90 17L125 63L104 54L89 64L77 49Z M170 55L212 1L261 59L230 43L211 55L199 35Z" fill="#e5f2fa"/><path d="M85 130Q160 72 214 72Q193 101 240 130" fill="#acdce8"/><path d="M18 118V91H68V118Z" fill="#615675"/><path d="M10 91L43 65L76 91Z" fill="#eaf2ff"/><path d="M36 118V99H51V118Z" fill="#ffca7e"/></svg>'
];
function refreshCards(){
  $('cards').replaceChildren();
  catalog.forEach((w,i)=>{
    const record=records[w.id];const card=document.createElement('article');card.className='card';card.style.setProperty('--accent',w.palette.accent);card.style.setProperty('--wash',w.palette.ground);
    const detour=w.optionalGoals?.()[0];
    card.innerHTML=`<div class="card-art">${art[i]}<span class="card-num">ATLAS 0${w.id}</span></div><div class="card-body"><h3>${w.title}</h3><p class="sub">${w.subtitle}</p><dl><dt>Move</dt><dd>${w.traversal}</dd><dt>Skill</dt><dd>${w.skill}</dd><dt>Goal</dt><dd>${w.goal}</dd>${detour?`<dt>Detour</dt><dd>${detour.title}</dd>`:''}</dl><div class="best">${record?.completions?`${record.completions} clear${record.completions===1?'':'s'} · best ${clock(record.best)}`:record?.visits?'Visited · goal still open':'Unvisited · a fresh set of bones'}${detour?`<br>${record?.optional.includes(detour.id)?'Optional goal previously completed':'Optional goal undiscovered'}`:''}</div><button data-visit="${i}" ${ready?'':'disabled'}>${ready?'Visit destination':'Preparing renderer...'}</button></div>`;
    card.querySelector('button')!.addEventListener('click',()=>start(i));$('cards').append(card);
  });
}
function start(index:number){
  if(!ready)return;
  selected=index;current=factories[index]();game=createGame(current);view.build(current,game);wasComplete=false;cue=game.cue;
  const old=records[current.id];records[current.id]={best:Number.isFinite(old?.best)?old.best:0,visits:(old?.visits??0)+1,completions:old?.completions??0,optional:old?.optional??[]};save();
  $('world-title').textContent=current.title;$('world-subtitle').textContent=`ATLAS 0${current.id} / ${current.subtitle}`;$('skill-name').textContent=current.skill;
  $('complete').hidden=true;$('hud').hidden=false;$('map-panel').hidden=false;$('controls').hidden=false;$('touch').hidden=!isTouch();
  $<HTMLDetailsElement>('optional-panel').open=innerHeight>=650;hudTick=0;pending=emptyInput();
  menu(false);tone([220,330,440][index]);
}
function menu(show:boolean){
  if(!game&&!show)return;
  paused=show;input.enabled=!paused;input.clear();accumulator=0;pending=emptyInput();
  $('selector').hidden=!show;$('resume').hidden=!game;$('complete').hidden=true;
  if(show)refreshCards();
}
input.onMenu=()=>menu(Boolean($('selector').hidden));input.onRestart=()=>{if(game)start(selected);};
$('compare').onclick=()=>menu(true);$('restart').onclick=()=>start(selected);$('resume').onclick=()=>menu(false);
$('again').onclick=()=>start(selected);$('next').onclick=()=>menu(true);
$('explore').onclick=()=>menu(false);
$('sound').onclick=()=>{audioOn=!audioOn;$('sound').textContent=audioOn?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',String(audioOn));tone(480);};
const isTouch=()=>matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0;
document.body.classList.toggle('touch',isTouch());
let menuIndex=0;
input.onNavigate=(direction)=>{menuIndex=(menuIndex+direction+3)%3;($('cards').querySelectorAll('button')[menuIndex] as HTMLButtonElement)?.focus();};
input.onConfirm=()=>{if(!$('selector').hidden)start(menuIndex);else if(!$('complete').hidden)menu(false);};
input.onBack=()=>{if(game&&(!$('selector').hidden||!$('complete').hidden))menu(false);};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&game)menu(true);});
window.addEventListener('blur',()=>{if(game)menu(true);});
const map=$<HTMLCanvasElement>('map'),ctx=map.getContext('2d')!;
function drawMap(w:World,g:GameState){
  const b=w.bounds,sx=(x:number)=>8+(x-b.minX)/(b.maxX-b.minX)*164,sz=(z:number)=>8+(z-b.minZ)/(b.maxZ-b.minZ)*164;
  ctx.clearRect(0,0,180,180);ctx.fillStyle='#112234';ctx.fillRect(0,0,180,180);
  for(let j=0;j<24;j++)for(let i=0;i<24;i++){const x=b.minX+(b.maxX-b.minX)*(i+.5)/24,z=b.minZ+(b.maxZ-b.minZ)*(j+.5)/24;ctx.fillStyle=w.groundColor?.(x,z)??w.palette.ground;ctx.globalAlpha=.55;ctx.fillRect(8+i*164/24,8+j*164/24,164/24+1,164/24+1);}
  ctx.globalAlpha=1;ctx.strokeStyle='#c9dfed70';ctx.strokeRect(8,8,164,164);
  for(const m of w.markers){if(m.visible===false)continue;ctx.fillStyle=m.color??'#ffd27d';ctx.beginPath();ctx.arc(sx(m.x),sz(m.z),3.2,0,Math.PI*2);ctx.fill();}
  ctx.save();ctx.translate(sx(g.player.x),sz(g.player.z));ctx.rotate(-g.player.yaw);ctx.fillStyle='#fff';ctx.strokeStyle='#142438';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,7);ctx.lineTo(-5,-5);ctx.lineTo(5,-5);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
}
let hudTick=0;
function updateHud(dt:number){
  if(!game||!current)return;hudTick-=dt;if(hudTick>0)return;hudTick=.1;
  const h=current.hud(game);$('objective').textContent=h.objective;$('progress').textContent=h.progress;$('hint').textContent=h.hint;
  const optional=current.optionalGoals?.()??[];$('optional-panel').hidden=optional.length===0;
  $('optional-summary').textContent=optional.map(goal=>`${goal.complete?'Done':'Optional'}: ${goal.title}`).join(' / ');
  $('optional-progress').textContent=optional.map(goal=>goal.progress).join(' / ');
  $('optional-description').textContent=optional.map(goal=>goal.description).join(' ');
  const record=records[current.id];let updated=false;
  for(const goal of optional)if(goal.complete&&!record.optional.includes(goal.id)){record.optional.push(goal.id);updated=true;}
  if(updated)save();
  $('form-status').textContent=`${game.player.form==='torso'?'TORSO':'LEGS'}${input.gamepadConnected?' / XBOX CONNECTED':''}`;$('timer').textContent=game.mainTime===null?clock(game.elapsed):`Main ${clock(game.mainTime)} / visit ${clock(game.elapsed)}`;
  $('message').textContent=game.message;$('message').style.opacity=game.messageTime>0?'1':'0';drawMap(current,game);
  if(game.cue!==cue){tone(game.completed?660:current.id===3?220:current.id===4?440:550,game.completed?.35:.13);cue=game.cue;}
  if(game.completed&&!wasComplete){
    wasComplete=true;paused=true;input.enabled=false;input.clear();
    const time=game.mainTime??game.elapsed;record.completions++;record.best=record.best>0?Math.min(record.best,time):time;save();
    $('finish-title').textContent=current.title+' main goal complete';$('finish-copy').textContent=`${game.message} Time ${clock(time)}. Keep exploring for optional routes, or start a fresh visit.`;$('complete').hidden=false;
  }
}
function frame(now:number){
  const dt=Math.min((now-last)/1000,.1);last=now;
  try{
    if(game&&current){
      // Read once per visible frame, retaining edge actions until a fixed simulation step consumes them.
      const fresh=input.read(view.yaw);pending.x=fresh.x;pending.z=fresh.z;pending.brake=fresh.brake;
      for(const key of ['jump','skill','interact','form'] as const)pending[key]||=fresh[key];
      if(!paused){view.yaw+=input.cameraTurn*dt*1.5;accumulator+=dt;while(accumulator>=1/60){step(current,game,pending);pending.jump=pending.skill=pending.interact=pending.form=false;accumulator-=1/60;}}
      else pending=emptyInput();
      if(ready)view.draw(game,dt);updateHud(dt);
    }else input.read(0);
  }catch(error){showError(error);return;}
  requestAnimationFrame(frame);
}
let pending=emptyInput();
function showError(error:unknown){const e=$('error');e.hidden=false;e.textContent=`The local prototype could not continue: ${error instanceof Error?error.message:String(error)}. Restart this file in a WebGPU or WebGL2 capable browser. The candidate source and offline build stay local.`;paused=true;input.enabled=false;}
refreshCards();
view.init().then(()=>{ready=true;$('backend').textContent=`atlas35.3 / ${view.backend} / expanded routes / local candidate`;refreshCards();requestAnimationFrame(frame);}).catch(showError);
