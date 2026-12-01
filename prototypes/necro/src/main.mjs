import * as THREE from 'three/webgpu';
import { WORLD } from './world.mjs';
import { COPY } from './content.mjs';
import { SIM_VERSION, createState, step, chooseDestination, dismiss, serialize, nearestInteraction, resetToSafe } from './sim.mjs';
import { createWorldView } from './world-view.mjs';
import { createAvatar } from './avatar.mjs';
import { createAudio } from './audio.mjs';
import { clipBoom } from './camera.mjs';
import { VERSION, BUILD_ID } from './identity.mjs';
import { taskView, drawDistrictMap } from './navigation.mjs';
import './style.css';

const $ = id => document.getElementById(id);
const escape = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SAVE_KEY='bon3dr.necro.prototype.v1';
const audio=createAudio();
let state=createState(), renderer, view, avatar, backend='Starting graphics', started=false, screen='loading', overlayKey='', previousDistrict='', discoveryUntil=0, lastSave='', storageNote='', mutedRenderError=false;
let announcedDistricts=new Set();
let trackedTask='auto',cameraExtras=[];
let saved=null;
try { const raw=localStorage.getItem(SAVE_KEY); if(raw) saved=JSON.parse(raw); } catch {storageNote='Browser storage unavailable. Export your city pass from the notebook to keep progress.';}
let cameraYaw=0, cameraPitch=.5, cameraDistance=14, previousScene='', previousPlayer=new THREE.Vector3(), frameTime=0, accumulator=0, uiClock=0, saveClock=0, lastFrame=performance.now(), visible=true;
let pendingActions={jump:false,form:false,interact:false};
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(58,innerWidth/innerHeight,.12,240);
scene.background=new THREE.Color(0x152735);scene.fog=new THREE.FogExp2(0x152735,.008);
const hemi=new THREE.HemisphereLight(0x9db9c9,0x30302c,2.05),sun=new THREE.DirectionalLight(0xf6dca6,2.25);
sun.position.set(-35,65,25);scene.add(hemi,sun);
const moon=new THREE.Mesh(new THREE.SphereGeometry(6,20,12),new THREE.MeshBasicMaterial({color:0xe8dcb0}));moon.position.set(30,62,-105);scene.add(moon);
const leadMarker=new THREE.Group();
const leadCone=new THREE.Mesh(new THREE.ConeGeometry(.27,.62,4),new THREE.MeshBasicMaterial({color:0xe9c778}));
leadCone.rotation.z=Math.PI;leadMarker.add(leadCone);scene.add(leadMarker);
const keys=new Set(),edges=new Set(),touch={x:0,z:0,jump:false,brake:false};
let pointer=null,stickPointer=null,padPrevious=[],padNavTime=0,gamepadConnected=false;
const aim=new THREE.Vector3(),desired=new THREE.Vector3();

function save(){
  if(!started)return;
  const data=serialize(state),raw=typeof data==='string'?data:JSON.stringify(data);
  if(raw===lastSave)return;
  try{localStorage.setItem(SAVE_KEY,raw);lastSave=raw;saved=JSON.parse(raw);}catch{storageNote='Local storage is blocked. Use Export city pass in the notebook.';}
}
function panel(title,body,actions,subtitle='NECROPOLIS MUNICIPAL SERVICES'){
  $('overlay').classList.remove('hidden');
  $('panel').innerHTML=`<div class="eyebrow">${escape(subtitle)}</div><h2 class="panel-title">${escape(title)}</h2><div class="panel-body">${body}</div><div class="panel-actions">${actions}</div>`;
  $('panel').querySelector('button:not(:disabled)')?.focus({preventScroll:true});
}
function button(action,label,primary=false,extra=''){return `<button data-command="${action}" class="${primary?'primary':''}" ${extra}>${escape(label)}</button>`;}
function title(){screen='title';overlayKey='title';panel('The City That Never Wakes',`<div class="panel-subtitle">A NECROPOLIS DISTRICT & TRANSIT STUDY</div><p>A letter has gone astray. So has most of the city.</p><p>Find your feet in a crooked municipal hub. Take the roof road, follow the canal, then cross into Widow\u0027s Quay for a night-shift favor.</p><div class="rule"></div><p><strong>First stop:</strong> the Dead Letter Office. Two lost letters can open a very profitable door.</p><div class="panel-note">Independent atlas 02 prototype. Legs and Bone Wing are supplied for this visit. Your hero still has no skull and no spoken lines. Original procedural assets. Offline saves use a separate city pass.</div>`,`${saved?button('continue','Continue city pass',true):''}${button('start',saved?'New city pass':'Enter Necropolis',!saved)}${button('controls','Controls')}`);}
function start(continuing=false){state=createState(continuing?saved:undefined);started=true;screen='play';overlayKey='';previousScene='';previousDistrict='';trackedTask='auto';announcedDistricts=new Set(state.discovered);lastSave='';clearInput();save();}
function clearInput(){keys.clear();edges.clear();pendingActions={jump:false,form:false,interact:false};touch.x=touch.z=0;touch.jump=touch.brake=false;pointer=null;stickPointer=null;$('stick').querySelector('i').style.transform='';}
function controls(){screen='controls';panel('Know your way around',`<p><strong>Move:</strong> WASD or arrows. Drag the view to look around; mouse wheel changes camera distance. R recenters.</p><p><strong>Jump:</strong> Space. Press again in the air for Bone Wing, then hold to glide. <strong>F</strong> folds into a rolling torso. Shift brakes.</p><p><strong>Interact:</strong> E near a door, resident, parcel, lever or station. M opens the map and city notebook. Esc pauses.</p><p><strong>Touch:</strong> left stick moves; drag the open view to look. JUMP, USE, FOLD and held BRAKE support separate simultaneous fingers.</p><p><strong>Controller:</strong> left stick moves, right stick looks, A jumps/glides, B interacts, LB folds, RT brakes, R3 recenters, Y opens notebook, Start pauses. D-pad selects menu choices; A confirms.</p><div class="panel-note">All forms and the Wing are a visit fixture, not new progression rewards. Fall recovery keeps completed discoveries and letters. Device feel is awaiting owner play.</div>`,button('back','Back',true),'VISITOR INFORMATION');}
function pause(){screen='pause';save();panel('Take a breather',`<p>${escape(taskView(state,trackedTask).objective.detail)}</p><div class="panel-note">${escape(backend)} · ${escape(BUILD_ID)}<br>${escape(storageNote||'City pass saved locally. The opening campaign save is untouched.')}</div>`,button('resume','Return to streets',true)+button('notebook','District notebook')+button('controls','Controls')+button('recover','Return to safe ground')+button('title','Title screen'),'CITY HOURS: ALWAYS CLOSED');}
function notebook(){screen='notebook';save();panel('Your city notebook',`<canvas class="big-map" id="big-map" width="600" height="380"></canvas><div class="legend">Ivory: you · Gold diamond: next lead · Teal square: station · Violet diamond: delivery alternative<br>City survey shown. Neighborhood names appear as discovered. Roof paths use lighter paving.</div><div class="rule"></div>${COPY.journal(state).map(t=>`<div class="journal-entry">${escape(t)}</div>`).join('')}<div class="panel-note">${escape(storageNote||'Saved discoveries and rewards survive reloading. You resume at a safe arrival point.')}<br>Optional sightseeing: roof lift, commuter token, Quay terrace keepsake and residents after their shift.</div>`,button('resume','Back to the city',true)+button('track-postal','Track postal errand')+button('track-quays','Track Quay favor')+button('export','Export city pass')+button('import','Import city pass'),'ATLAS 02 / EXPLORATION RECORD');drawMap($('big-map'),true);}
function exportPass(){const data=serialize(state);const blob=new Blob([typeof data==='string'?data:JSON.stringify(data,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Necropolis-city-pass.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
function importPass(){const input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.onchange=async()=>{try{const file=input.files?.[0];if(!file)return;if(file.size>100000)throw Error('City pass file is too large.');const data=JSON.parse(await file.text());if(!data||typeof data!=='object'||!data.flags||data.prototype!==SIM_VERSION||data.version!==1)throw Error('Not a supported Necropolis city pass.');saved=data;start(true);}catch(e){panel('Could not read city pass',`<p>${escape(e.message)}</p>`,button('notebook','Back to notebook'));}};input.click();}
$('panel').addEventListener('click',event=>{
  const cmd=event.target.closest('[data-command]')?.dataset.command;if(!cmd)return;
  audio.effect('button');
  if(cmd==='start'){if(saved&&screen!=='confirm-new'){screen='confirm-new';panel('Start a fresh city pass?',`<p>Your saved Necropolis visit will be replaced. Export it first if you want to keep it.</p>`,button('start','Start fresh',true)+button('export-saved','Export saved pass')+button('title','Keep existing pass'));return;}start(false);}
  else if(cmd==='export-saved'){const old=state;state=createState(saved);exportPass();state=old;}
  else if(cmd==='continue')start(true);
  else if(cmd==='controls')controls();
  else if(cmd==='back'){if(started)pause();else title();}
  else if(cmd==='resume'){screen='play';overlayKey='';clearInput();}
  else if(cmd==='title'){save();started=false;title();}
  else if(cmd==='notebook')notebook();
  else if(cmd==='dismiss'){dismiss(state);overlayKey='';}
  else if(cmd==='recover'){resetToSafe(state);screen='play';overlayKey='';save();}
  else if(cmd==='export')exportPass();
  else if(cmd==='import')importPass();
  else if(cmd==='track-postal'||cmd==='track-quays'){trackedTask=cmd.slice(6);screen='play';overlayKey='';clearInput();}
  else if(cmd.startsWith('ride:')){chooseDestination(state,cmd.slice(5));overlayKey='';save();}
});
$('sound').onclick=()=>{$('sound').textContent=audio.toggle()?'SOUND ON':'SOUND OFF';};
$('pause-open').onclick=()=>{if(started)pause();};$('map-open').onclick=()=>{if(started)notebook();};
$('track-postal').onclick=()=>{trackedTask='postal';};$('track-quays').onclick=()=>{trackedTask='quays';};
$('build-id').textContent=`NECRO ${VERSION} · WIDOW'S QUAY`;

function handleMenus(){
  if(screen!=='play')return;
  if(state.dialogue){const key=JSON.stringify(state.dialogue);if(key!==overlayKey){overlayKey=key;panel(state.dialogue.title,state.dialogue.lines.map(line=>`<p>${escape(line)}</p>`).join(''),button('dismiss','Carry on',true),'DEAD LETTERS / LIVING NEIGHBORS');}return;}
  if(state.menu==='transit'){
    const current=nearestStation();const key=`transit:${current?.id}:${!!state.flags.permit}:${!!state.flags.quayRestored}`;
    if(key!==overlayKey){overlayKey=key;panel('Where to, bones?',`<p>The local line stops at inhabited districts. Your city pass opens routes as you help the people who live here.</p><div class="panel-note">You are at ${escape(current?.name||'a Franken Line stop')}. Train rides are visible and returnable.</div>`,WORLD.stations.map(st=>`<button class="station-button" data-command="ride:${st.id}" ${st.id===current?.id||(st.need&&!state.flags[st.need])?'disabled':''}>${escape(st.name)}<span>${st.id===current?.id?'HERE':st.need&&!state.flags[st.need]?(st.need==='quayRestored'?'RESTORE TOWPATH':'DELIVER LETTERS'):'BOARD →'}</span></button>`).join('')+button('dismiss','Stay on platform'),'FRANKEN LINE / LOCAL SERVICE');}return;
  }
  overlayKey='';$('overlay').classList.add('hidden');
}
function nearestStation(){return WORLD.stations.filter(v=>v.scene===state.scene).sort((a,b)=>Math.hypot(a.x-state.player.x,a.z-state.player.z)-Math.hypot(b.x-state.player.x,b.z-state.player.z))[0];}

addEventListener('keydown',e=>{
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code)&&screen==='play'&&!state.dialogue&&!state.menu)e.preventDefault();
  if(!keys.has(e.code))edges.add(e.code);keys.add(e.code);
  if(e.repeat)return;
  if(e.code==='Escape'){if(screen==='play'&&(state.dialogue||state.menu)){dismiss(state);overlayKey='';}else if(started){if(screen==='play')pause();else{screen='play';overlayKey='';}}}
  if(e.code==='KeyM'&&started){if(screen==='notebook'){screen='play';overlayKey='';}else if(!state.dialogue&&!state.menu)notebook();}
  if(e.code==='KeyR')cameraYaw=(state.player.yaw||0)+Math.PI;
  if((e.code==='KeyE'||e.code==='Space')&&screen==='play'&&state.dialogue){dismiss(state);overlayKey='';edges.delete(e.code);}
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{clearInput();if(started&&screen==='play')pause();save();});
document.addEventListener('visibilitychange',()=>{visible=!document.hidden;if(!visible){clearInput();save();}lastFrame=performance.now();accumulator=0;});
$('view').addEventListener('pointerdown',e=>{if(screen!=='play'||state.dialogue||state.menu)return;pointer={id:e.pointerId,x:e.clientX,y:e.clientY};$('view').setPointerCapture(e.pointerId);});
$('view').addEventListener('pointermove',e=>{if(pointer?.id!==e.pointerId)return;cameraYaw-=(e.clientX-pointer.x)*.006;cameraPitch=Math.max(.15,Math.min(1.12,cameraPitch+(e.clientY-pointer.y)*.004));pointer.x=e.clientX;pointer.y=e.clientY;});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])$('view').addEventListener(ev,e=>{if(pointer?.id===e.pointerId)pointer=null;});
$('view').addEventListener('wheel',e=>{e.preventDefault();cameraDistance=Math.max(7,Math.min(23,cameraDistance+e.deltaY*.012));},{passive:false});
addEventListener('contextmenu',e=>e.preventDefault());
const isTouch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;document.body.classList.toggle('touch',isTouch);
const stick=$('stick');
function moveStick(e){const r=stick.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dz=e.clientY-(r.top+r.height/2),length=Math.hypot(dx,dz),scale=length>40?40/length:1;touch.x=dx*scale/40;touch.z=dz*scale/40;stick.querySelector('i').style.transform=`translate(${dx*scale}px,${dz*scale}px)`;}
stick.addEventListener('pointerdown',e=>{if(stickPointer!==null)return;stickPointer=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e);});
stick.addEventListener('pointermove',e=>{if(stickPointer===e.pointerId)moveStick(e);});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(ev,e=>{if(stickPointer===e.pointerId){stickPointer=null;touch.x=touch.z=0;stick.querySelector('i').style.transform='';}});
document.querySelectorAll('[data-action]').forEach(b=>{const action=b.dataset.action;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);edges.add(action);if(action==='jump'||action==='brake')touch[action]=true;});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>{if(action==='jump'||action==='brake')touch[action]=false;});});

function input(dt){
  let x=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+touch.x;
  let z=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0)+touch.z;
  let jumpHeld=keys.has('Space')||touch.jump,brake=keys.has('ShiftLeft')||keys.has('ShiftRight')||touch.brake;
  const pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean);gamepadConnected=!!pad;
  if(pad){
    const axis=i=>Math.abs(pad.axes[i]||0)>.17?pad.axes[i]:0;
    x+=axis(0);z+=axis(1);cameraYaw-=axis(2)*dt*2.3;cameraPitch=Math.max(.15,Math.min(1.12,cameraPitch+axis(3)*dt*1.6));
    const pressed=pad.buttons.map(b=>b.pressed),edge=i=>pressed[i]&&!padPrevious[i];
    if(screen==='play'&&!state.dialogue&&!state.menu){if(edge(0))edges.add('jump');if(edge(1))edges.add('interact');if(edge(4))edges.add('form');if(edge(3))notebook();if(edge(11))cameraYaw=state.player.yaw+Math.PI;}
    else{
      const choices=[...$('panel').querySelectorAll('button:not(:disabled)')];
      if(performance.now()>padNavTime&&(edge(12)||edge(13)||Math.abs(axis(1))>.5)){const dir=edge(12)||axis(1)<-.5?-1:1;let index=choices.indexOf(document.activeElement);choices[(index+dir+choices.length)%choices.length]?.focus();padNavTime=performance.now()+230;}
      if(edge(0))document.activeElement?.click();
      if(edge(1)&&screen==='play'){dismiss(state);overlayKey='';}
    }
    if(edge(9)&&started){if(screen==='play')pause();else{screen='play';overlayKey='';}}
    jumpHeld ||= !!pressed[0];brake ||= !!pressed[7];padPrevious=pressed;
  } else padPrevious=[];
  const len=Math.hypot(x,z);if(len>1){x/=len;z/=len;}
  const result={moveX:x*Math.cos(cameraYaw)+z*Math.sin(cameraYaw),moveZ:-x*Math.sin(cameraYaw)+z*Math.cos(cameraYaw),jump:edges.has('Space')||edges.has('jump'),jumpHeld,form:edges.has('KeyF')||edges.has('form'),interact:edges.has('KeyE')||edges.has('interact'),brake};
  edges.clear();return result;
}

function objectiveTarget(){return taskView(state,trackedTask).target;}
function drawMap(canvas,big=false){drawDistrictMap(canvas,state,taskView(state,trackedTask),big);}
function updateHud(now){
  const task=taskView(state,trackedTask),objective=task.objective;$('objective-title').textContent=objective.title;$('objective-detail').textContent=objective.detail;
  $('objective-label').textContent=task.id==='quays'?'WIDOW\'S QUAY / A NEIGHBORLY FAVOR':'CIVIC AFTERLIFE / POSTAL ERRAND';
  $('track-postal').classList.toggle('active',task.id==='postal');$('track-quays').classList.toggle('active',task.id==='quays');
  $('progress').innerHTML=task.tags.map(([label,done])=>`<span class="${done?'done':''}">${done?'✓ ':''}${label}</span>`).join('');
  const lead=task.target,p=state.player;
  $('lead-distance').textContent=lead&&lead.scene===state.scene?`${Math.round(Math.hypot(lead.x-p.x,lead.z-p.z))} m away${lead.y>p.y+2?' · ABOVE':lead.y<p.y-2?' · BELOW':''}${task.alternate?' · VIOLET: RELAY OPTION':''}`:'';
  $('map-caption').textContent=state.scene==='office'?'OFFICE / CITY EXIT':p.y<-4?'UNDERPASS / LOCAL SURVEY':p.y<-.5?'CANAL / LOCAL SURVEY':p.y>4?'ROOFS / LOCAL SURVEY':'STREET / LOCAL SURVEY';
  const district=WORLD.districts.find(d=>d.id===state.district);$('district').textContent=(district?.name||'Franken Line Arrival').toUpperCase();
  if(started&&state.district&&state.district!==previousDistrict){const prior=previousDistrict;previousDistrict=state.district;if(prior){const fresh=!announcedDistricts.has(state.district);announcedDistricts.add(state.district);const desc=COPY.districts?.[state.district];$('discovery').querySelector('small').textContent=fresh?'NEIGHBORHOOD DISCOVERED':'BACK IN';$('discovery').querySelector('strong').textContent=district?.name||state.district;$('discovery').querySelector('span').textContent=desc?.detail||district?.subtitle||'';discoveryUntil=now+(fresh?4200:2200);}}
  $('discovery').classList.toggle('show',started&&screen==='play'&&now<discoveryUntil&&!state.dialogue&&!state.menu);
  const nearest=nearestInteraction(state);$('prompt').style.display=started&&screen==='play'&&!state.dialogue&&!state.menu&&!state.ride&&nearest?'block':'none';
  if(nearest){let label=nearest.label;if(state.flags.quayParcel&&nearest.id==='quay_ferryman')label='Deliver parcel via Rusk (relay)';if(state.flags.quayParcel&&nearest.id==='quay_nurse')label='Deliver parcel to Hester (direct)';$('prompt').innerHTML=`<b>${gamepadConnected?'B':isTouch?'USE':'E'}</b>${escape(label)}`;}
  $('toast').style.display=state.toast&&state.toastTime>0&&screen==='play'?'block':'none';$('toast').textContent=state.toast||'';
  $('travel').style.display=state.ride?'block':'none';if(state.ride){$('travel').querySelector('strong').textContent=WORLD.stations.find(v=>v.id===state.ride.to)?.name||'Cross-city service';$('travel').querySelector('progress').value=state.ride.progress||0;}
  $('form-chip').textContent=state.ride?'FRANKEN LINE':state.player.form==='torso'?'TORSO / ROLL':state.player.gliding?'BONE WING':'LEGS / JUMP';
  drawMap($('minimap'));handleMenus();
}

function updateCamera(dt){
  const p=state.player;aim.set(p.x,p.y+(p.form==='torso'?.65:1.25),p.z);
  const dist=state.ride?19:state.scene==='office'?Math.min(cameraDistance,10):cameraDistance;
  desired.set(aim.x+Math.sin(cameraYaw)*Math.cos(cameraPitch)*dist,aim.y+Math.sin(cameraPitch)*dist,aim.z+Math.cos(cameraYaw)*Math.cos(cameraPitch)*dist);
  desired.copy(clipBoom(aim,desired,state.scene,state.flags,cameraExtras));
  const snap=previousScene!==state.scene||previousPlayer.distanceToSquared(aim)>400;
  if(snap)camera.position.copy(desired);else camera.position.lerp(desired,1-Math.exp(-dt*10));
  camera.position.copy(clipBoom(aim,camera.position,state.scene,state.flags,cameraExtras));camera.lookAt(aim);
  previousScene=state.scene;previousPlayer.copy(aim);
  avatar.root.visible=camera.position.distanceTo(aim)>.85;
}

async function boot(){
  panel('Opening the city',`<p>Warming the lamps. Sorting yesterday's post.</p><div class="panel-note">All geometry, music and game code are contained in this file.</div>`,'','FRANKEN LINE / ARRIVAL');
  try{
    renderer=new THREE.WebGPURenderer({canvas:$('view'),antialias:true,forceWebGL:new URLSearchParams(location.search).get('gl')==='1'});
    await renderer.init();backend=renderer.backend?.isWebGPUBackend?'WebGPU':'WebGL2 fallback';
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));renderer.setSize(innerWidth,innerHeight,false);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
    view=createWorldView(THREE);cameraExtras=(view.solids||[]).filter(entry=>!WORLD.solids.includes(entry.box)).map(entry=>entry.box);scene.add(view.root);avatar=createAvatar(THREE);scene.add(avatar.root);title();
    renderer.setAnimationLoop(frame);
  }catch(e){console.error(e);screen='error';panel('The city could not open',`<p>${escape(e.message)}</p><p>This file needs a browser with WebGL2 or WebGPU. If WebGPU failed, try the explicit WebGL2 entry.</p><div class="panel-note">No progress was discarded.</div>`,`<button data-command="fallback">Try WebGL2</button>`,'GRAPHICS INITIALIZATION');$('panel').querySelector('button').onclick=()=>{const url=new URL(location.href);url.searchParams.set('gl','1');location.href=url.href;};}
}
function frame(now){
  if(!visible)return;
  const elapsed=Math.min((now-lastFrame)/1000,.1);lastFrame=now;frameTime+=elapsed;
  const controls=input(elapsed),suspended=!started||screen!=='play';state.paused=suspended;
  for(const action of ['jump','form','interact'])pendingActions[action] ||= controls[action];
  if(suspended)pendingActions={jump:false,form:false,interact:false};
  accumulator+=elapsed;let first=true;
  while(accumulator>=1/60){if(!suspended)step(state,first?{...controls,...pendingActions}:{...controls,jump:false,form:false,interact:false},1/60);accumulator-=1/60;first=false;pendingActions={jump:false,form:false,interact:false};}
  for(const ev of state.events||[]){audio.effect(typeof ev==='string'?ev:ev.type||'event');if(ev==='save')save();}state.events=[];
  view.update(state,elapsed);avatar.update(state,elapsed);updateCamera(elapsed);
  const lead=objectiveTarget();leadMarker.visible=started&&screen==='play'&&!state.ride&&!state.dialogue&&!state.menu&&lead?.scene===state.scene;
  if(lead){leadMarker.position.set(lead.x,lead.y+2.8+Math.sin(frameTime*2.5)*.16,lead.z);leadMarker.rotation.y=frameTime*.5;}
  $('curtain').style.opacity=String(Math.min(1,(state.transition||0)/.4));
  const interior=state.scene==='office';scene.background.set(interior?0x211f29:0x152735);scene.fog.color.copy(scene.background);scene.fog.density=interior?.018:.008;moon.visible=!interior;
  audio.tick(state,suspended||!!state.dialogue||!!state.menu);
  uiClock+=elapsed;if(uiClock>.1){updateHud(now);uiClock=0;}
  saveClock+=elapsed;if(saveClock>10){save();saveClock=0;}
  try{renderer.render(scene,camera);}catch(e){if(!mutedRenderError){mutedRenderError=true;console.error(e);screen='error';panel('Graphics paused',`<p>${escape(e.message)}</p><p>Your city pass has been saved. Reload this file or use a WebGL2-capable browser.</p>`,button('export','Export city pass'));save();}}
}
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer?.setSize(innerWidth,innerHeight,false);});
addEventListener('pagehide',save);
boot();
