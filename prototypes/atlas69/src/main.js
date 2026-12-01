import denile from './worlds/denile.js';
import industrial from './worlds/industrial.js';
import appetit from './worlds/appetit.js';
import beyond from './worlds/beyond.js';
import { createState, step, DT, requiredPickups, nearestInteraction, recover } from './sim.js';
import { createInput } from './input.js';
import { createView } from './view.js';

const worlds = [denile, industrial, appetit, beyond];
const $ = id => document.getElementById(id);
const canvas = $('scene'), input = createInput(canvas, $('touch'));
const sessions = new Map(), recordKey = 'bon3dr.atlas69.candidate1.records';
let records = {}, storageAvailable = true;
try { records = JSON.parse(localStorage.getItem(recordKey) || '{}'); if (!records || typeof records !== 'object' || Array.isArray(records)) records = {}; }
catch { records = {}; storageAvailable = false; }
let view = null, state = null, paused = false, overview = false, loading = false;
let accumulator = 0, lastFrame = performance.now(), lastEvent = 0, messageUntil = 0, recordedRun = false;
let soundEnabled = false, audio = null;
const formatTime = seconds => `${Math.floor(seconds/60)}:${String(Math.floor(seconds%60)).padStart(2,'0')}`;
const escape = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function picture(w) {
  const colors = w.palette;
  const bits = w.mechanic === 'sand'
    ? '<path d="M-20 170Q80 100 200 160T440 140V210H0Z" fill="#bf914f"/><path d="M68 165L155 38L238 165Z" fill="#e1bc7e"/><path d="M155 38L182 165H238Z" fill="#a37845"/><path d="M214 177L278 82L344 177Z" fill="#b99158"/><path d="M46 176V99H60V176M48 99L53 84L58 99" fill="#346e6b"/><circle cx="300" cy="42" r="22" fill="#f5d99b"/>'
    : w.mechanic === 'magnet'
    ? '<path d="M28 175V60H93V175M115 175V25H149V175M242 175V83H293V175" fill="#3e565a"/><path d="M30 60Q60 20 92 60M242 83Q266 42 293 83" fill="#718f88"/><path d="M0 174L164 115L352 177" stroke="#eeb46a" stroke-width="17" fill="none"/><path d="M164 115L352 177" stroke="#263e46" stroke-width="6" stroke-dasharray="4 12"/><path d="M179 48V97Q215 132 246 97V48" stroke="#6dd5bd" stroke-width="18" fill="none"/><circle cx="59" cy="85" r="14" fill="#9ac9a4"/>'
    : w.mechanic === 'heat'
    ? '<path d="M0 160L172 105L370 151L195 211Z" fill="#cea56b"/><path d="M204 91Q262 63 307 91V139Q260 167 204 139Z" fill="#849294"/><ellipse cx="255" cy="91" rx="51" ry="17" fill="#bce4bc"/><path d="M239 65Q214 43 243 23M267 63Q291 43 269 19" stroke="#ebdfbb" stroke-width="8" fill="none"/><path d="M62 101L123 77L146 137L81 162Z" fill="#ab744c"/><path d="M72 106L117 90L132 132L87 146Z" fill="#e9bf7d"/><path d="M161 142L196 131L215 150L182 162Z" fill="#ffd86d"/>'
    : '<circle cx="281" cy="51" r="27" fill="#756c99"/><ellipse cx="281" cy="51" rx="44" ry="9" transform="rotate(-25 281 51)" fill="none" stroke="#d9c894" stroke-width="3"/><path d="M30 148L85 126L142 148L87 170Z" fill="#b0bdd3"/><path d="M30 148L87 193L142 148L87 170Z" fill="#5b7194"/><path d="M151 102L193 83L237 103L196 126Z" fill="#e2d9c1"/><path d="M151 102L194 151L237 103L196 126Z" fill="#7b7b9b"/><path d="M80 121Q119 52 177 80" stroke="#d4debd" stroke-width="2" stroke-dasharray="4 7" fill="none"/><path d="M80 47h5M35 78h4M159 33h5M304 142h5M243 173h4" stroke="#e7e7cf" stroke-width="4"/>';
  return `<svg viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="360" height="200" fill="${colors.sky}"/>${bits}</svg>`;
}
function renderPicker() {
  $('cards').innerHTML = worlds.map(w=>{
    const r=records[w.id], cleared=r?.clears>0;
    return `<article class="card" style="--card-accent:${w.palette.accent};--card-sky:${w.palette.sky}"><div class="postcard">${picture(w)}<span class="index">DESTINATION / 0${w.number}</span><span class="seal">${cleared?'FIELD TRIP COMPLETE':'PROVISIONAL STUDY'}</span></div><div class="card-content"><h2>${escape(w.title)}</h2><div class="subtitle">${escape(w.subtitle.toUpperCase())}</div><p>${escape(w.description)}</p><div class="rule-summary">${escape(w.rule)}</div><button data-world="${w.id}">${sessions.has(w.id)?'Resume field trip':'Enter destination'} <span aria-hidden="true">↗</span></button></div></article>`;
  }).join('');
  $('comparison').innerHTML=worlds.map(w=>{
    const r=records[w.id];
    return `<tr><td>0${w.number} / ${escape(w.title)}</td><td>${escape(w.abilityName)}<br>${escape({sand:'Maintain momentum over quicksand',magnet:'Cancel conveyor drift; charge metal pads',heat:'Trade friction for rebound and steam lift',gravity:'Budget airtime between rising islands'}[w.mechanic])}</td><td>${escape({sand:'Three stamps; a relocated tomb stair',magnet:'Two relays; a factory backbone',heat:'Three ingredients; civic supper',gravity:'Three star charts; a route home'}[w.mechanic])}</td><td>${r?.clears?`${r.clears} clear${r.clears===1?'':'s'}<br>Best ${formatTime(r.best)} / ${r.recoveries} recoveries`:'Not yet completed'}</td></tr>`;
  }).join('');
  $('record-status').textContent=storageAvailable?'Records saved only in this browser':'Storage unavailable; records last this page';
  for(const b of $('cards').querySelectorAll('button'))b.onclick=()=>enter(b.dataset.world);
}
function saveRecord() {
  if(recordedRun||!state.complete)return;
  recordedRun=true;
  const prev=records[state.world.id]||{clears:0,best:Infinity};
  records[state.world.id]={clears:prev.clears+1,best:Math.min(prev.best,state.completedAt),recoveries:state.deaths,optional:state.world.pickups.filter(p=>p.optional&&state.collected.has(p.id)).length};
  try{localStorage.setItem(recordKey,JSON.stringify(records));}catch{storageAvailable=false;}
}
async function enter(id, fresh=false) {
  if(loading)return;
  const world=worlds.find(w=>w.id===id); if(!world)return;
  state=fresh||!sessions.has(id)?createState(world):sessions.get(id);
  sessions.set(id,state); recordedRun=state.complete;
  $('picker').hidden=true; $('play').hidden=false; $('guide').hidden=true;
  $('play').style.setProperty('--accent',world.palette.accent);
  $('place-number').textContent=`0${world.number}`; $('place-title').textContent=world.title;
  $('goal').textContent=world.goal; $('rule-name').textContent=`${world.abilityName} / Q · Y · RULE`;
  $('route').innerHTML=world.route.map(line=>`<li>${escape(line)}</li>`).join('');
  loading=true; $('loading').hidden=false; $('loading-title').textContent='Opening the atlas...'; $('loading-text').textContent='Building original procedural scenery.'; $('loading-back').hidden=true;
  try {
    if(!view)view=await createView(canvas);
    view.load(world); $('backend').textContent=view.backend;
    overview=false; paused=false; $('pause-panel').hidden=true;
    input.release(); accumulator=0; lastFrame=performance.now(); lastEvent=state.eventId; messageUntil=state.time+9;
    $('message').textContent=world.abilityHint; canvas.focus({preventScroll:true});
    $('loading').hidden=true; updateHud();
  }catch(error){
    $('loading-title').textContent='Graphics could not start.';
    $('loading-text').textContent=`This browser needs WebGPU or WebGL2. ${error.message}. If WebGPU is unavailable, try the same file with ?gl=1. This does not change your campaign.`;
    $('loading-back').hidden=false;
  }finally{loading=false;}
}
function leave() {
  if(loading)return;
  saveRecord(); $('play').hidden=true; $('picker').hidden=false; $('pause-panel').hidden=true; state=null;paused=false;input.release();renderPicker();
}
function setPaused(value) { if(!state||loading)return; paused=value; $('pause-panel').hidden=!value; input.release(); accumulator=0; if(value)$('resume').focus();else canvas.focus({preventScroll:true}); }
function tone(type) {
  if(!soundEnabled||!audio)return;
  const base={sand:174,magnet:131,heat:220,gravity:196}[state?.world.mechanic]||174;
  const pattern=type==='complete'?[1,1.25,1.5,2]:type==='pickup'?[1.5,2]:type==='recover'?[.75,.5]:type==='bounce'?[1,2]:type==='switch'?[1.25,1.5]:type==='ability'?[1.5]:[];
  pattern.forEach((pitch,i)=>{
    const at=audio.currentTime+i*.09,osc=audio.createOscillator(),gain=audio.createGain();
    osc.type=state?.world.mechanic==='magnet'?'triangle':'sine';osc.frequency.setValueAtTime(base*pitch,at);
    gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.055,at+.012);gain.gain.exponentialRampToValueAtTime(.0001,at+.23);
    osc.connect(gain).connect(audio.destination);osc.start(at);osc.stop(at+.24);
  });
}
async function toggleSound() {
  soundEnabled=!soundEnabled;
  if(soundEnabled){try{audio ||= new (window.AudioContext||window.webkitAudioContext)();await audio.resume();tone('pickup');}catch{soundEnabled=false;}}
  $('sound').textContent=soundEnabled?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',String(soundEnabled));
}
function updateHud() {
  if(!state)return;
  const w=state.world;
  $('play').classList.toggle('is-complete',state.complete);
  $('mission-label').textContent=state.complete?'FIELD TRIP COMPLETE':'FIELD OBJECTIVE';
  const list=w.pickups.map(p=>`<span class="${state.collected.has(p.id)?'got':''}">${state.collected.has(p.id)?'✓':'○'} ${escape(p.label)}</span>`).join('');
  if($('checklist').innerHTML!==list)$('checklist').innerHTML=list;
  $('timer').textContent=`${formatTime(state.time)} / ${state.deaths} recoveries`;
  const ruleState=w.mechanic==='sand'?(state.dashTime>0?'SURGING':state.abilityCooldown>0?`SURGE ${state.abilityCooldown.toFixed(1)}s`:'SURGE READY'):(state.ability?'RULE ON':'RULE OFF');
  $('form-state').textContent=`${state.player.form.toUpperCase()} / ${ruleState}`;
  $('rule-status').textContent=state.ruleStatus;
  $('rule-meter').value=w.mechanic==='sand'?state.sink:w.mechanic==='gravity'?state.charge/6:w.mechanic==='magnet'?Math.min(1,state.anchorTime):Number(state.ability);
  $('rule-meter').setAttribute('aria-label',w.mechanic==='sand'?'Sinking danger':w.mechanic==='gravity'?'Gravity allowance':w.mechanic==='magnet'?'Induction charge':'Burner heat');
  const near=nearestInteraction(state);$('interaction').hidden=!near;
  if(near)$('interaction').textContent=`E / B / USE: ${near.label}`;
  for(const event of state.events.filter(e=>e.n>lastEvent)){
    lastEvent=event.n;tone(event.type);
    if(event.text){$('message').textContent=event.text;messageUntil=state.time+(event.type==='dialogue'?14:event.type==='complete'?12:5);}
  }
  if(state.time>messageUntil)$('message').textContent='';
  saveRecord();
}
$('back').onclick=leave; $('loading-back').onclick=leave; $('exit-pause').onclick=leave;
$('pause').onclick=()=>setPaused(true); $('resume').onclick=()=>setPaused(false);
$('restart').onclick=()=>{if(state)enter(state.world.id,true);};
$('sound').onclick=toggleSound;
$('map').onclick=()=>{overview=!overview;};
$('guide-toggle').onclick=()=>{$('guide').hidden=!$('guide').hidden;};
$('recovery').onclick=()=>{if(state&&!paused)recover(state,'Manual recovery.');};
window.addEventListener('resize',()=>view?.resize());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state)setPaused(true);});
window.addEventListener('blur',()=>{if(state)setPaused(true);});

function controllerMenu(actions, buttons, now) {
  if(actions.mode!=='controller')return;
  const focused=buttons.includes(document.activeElement)?document.activeElement:buttons[0];
  if(actions.jump){focused?.click();return;}
  const axis=actions.x||actions.z;
  if(Math.abs(axis)>.5&&now-(controllerMenu.navTime||0)>300){
    controllerMenu.navTime=now;
    const index=buttons.indexOf(document.activeElement);
    buttons[(index+Math.sign(axis)+buttons.length)%buttons.length]?.focus();
  }
}

function frame(now) {
  const elapsed=Math.min(.08,(now-lastFrame)/1000);lastFrame=now;
  const actions=input.read(elapsed);
  if(state&&!loading&&view){
    if(actions.pause)setPaused(!paused);
    if(actions.overview)overview=!overview;
    if(paused){
      controllerMenu(actions,[$('resume'),$('restart'),$('exit-pause')],now);
      if(!state){requestAnimationFrame(frame);return;}
    } else {
      accumulator+=elapsed;
      let first=true;
      while(accumulator>=DT){
        step(state,first?actions:{x:actions.x,z:actions.z,brake:actions.brake},DT);accumulator-=DT;first=false;
      }
      // Preserve one-shot presses if a high-refresh frame had no fixed tick.
      if(first)for(const action of ['jump','form','ability','interact','recover'])if(actions[action])input.queue(action);
      updateHud();
      if(state.returnRequested){state.returnRequested=false;leave();requestAnimationFrame(frame);return;}
    }
    view.update(state,elapsed,{...actions.camera,overview});
  } else if(!state) controllerMenu(actions,[...$('cards').querySelectorAll('button')],now);
  requestAnimationFrame(frame);
}
renderPicker();requestAnimationFrame(frame);
// Read-only diagnostic snapshot for a later authorized browser check.
window.atlas69={build:'atlas69-candidate.1',snapshot:()=>state?{world:state.world.id,player:{...state.player},collected:[...state.collected],flags:[...state.flags],complete:state.complete,time:state.time,backend:view?.backend}:null};
