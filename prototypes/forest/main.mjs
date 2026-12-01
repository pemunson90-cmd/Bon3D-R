import * as THREE from 'three/webgpu';
import {createState,step,getPrompt,getObjective,serialize,restore,FIXED_STEP} from './sim.mjs';
import {createWorld} from './world.mjs';
import {ForestAudio} from './audio.mjs';
import {ForestInput} from './input.mjs';
import {CONTENT} from './content.mjs';
import {terrainHeight,OBJECTS,ROUTE_HINTS,GROWTH_PATH,RETURN_PATH,CANOPY,EXTENT,SPORES} from './layout.mjs';

const BUILD='FOREST STUDY 01 · 2026.12.01';
const SAVE_KEY='bon3dr.prototype.forest.20261201.v1';
const $=id=>document.getElementById(id);
let state=createState(),started=false,ready=false,modal='start',completedShown=false,saveAvailable=false,lastSaved=-10;
let gentle=matchMedia('(prefers-reduced-motion: reduce)').matches,touchMode='automatic';
const audio=new ForestAudio();let renderer,world,camera;
let cameraYaw=.26,cameraPitch=.43,cameraDistance=12,cameraSnap=true;
const cameraTarget=new THREE.Vector3(),desired=new THREE.Vector3(),direction=new THREE.Vector3();
const ray=new THREE.Raycaster(),clock=new THREE.Clock();let accumulator=0,mapClock=0;
let saved=null;
try{saved=JSON.parse(localStorage.getItem(SAVE_KEY));saveAvailable=saved?.version===1;}catch{saved=null;}
$('continue').hidden=!saveAvailable;
$('build-label').textContent=BUILD;
$('begin').disabled=true;$('continue').disabled=true;

function setModal(name){
  modal=name;for(const id of ['start','pause','guide','complete'])$(id).hidden=id!==name;
  document.body.classList.toggle('paused',!!name);input?.clear();accumulator=0;
  if(name&&name!=='start')requestAnimationFrame(()=>$(name).querySelector('button')?.focus());
}
function togglePause(){if(!started||!ready)return;if(modal==='pause'||modal==='guide'||modal==='complete')setModal(null);else setModal('pause');}
function toggleGuide(){if(!started)return;setModal(modal==='guide'?null:'guide');}
function recenter(){cameraYaw=state.player.yaw+Math.PI;cameraPitch=.43;}
const input=new ForestInput($('game'),{pause:togglePause,guide:toggleGuide,recenter,isModal:()=>!!modal,blur:()=>{if(started&&!modal)setModal('pause');}});
function save(){
  try{localStorage.setItem(SAVE_KEY,JSON.stringify(serialize(state)));$('save-status').textContent='Saved on this browser. Continue resumes at safe ground with your discoveries.';lastSaved=state.time;saveAvailable=true;}
  catch{$('save-status').textContent='This browser declined local storage. This walk still works; progress lasts for this tab only.';}
}
async function begin(resume){
  if(!ready)return;state=resume&&saved?restore(saved):createState();started=true;completedShown=state.flags.returned;cameraSnap=true;cameraYaw=.15;setModal(null);save();await audio.start();soundLabels();
}
$('begin').onclick=()=>begin(false);$('continue').onclick=()=>begin(true);
$('pause-button').onclick=togglePause;$('resume').onclick=()=>setModal(null);
$('guide-button').onclick=toggleGuide;$('guide-close').onclick=()=>setModal(null);
function soundLabels(){for(const id of ['sound','pause-sound'])$(id).textContent=audio.enabled?'Sound on':'Sound off';}
$('sound').onclick=$('pause-sound').onclick=()=>{audio.toggle();setTimeout(soundLabels,120);};
$('recover').onclick=()=>{step(state,{recover:true},FIXED_STEP);audio.event('recover');cameraSnap=true;save();setModal(null);};
$('new-walk').onclick=()=>{state=createState();completedShown=false;cameraSnap=true;cameraYaw=.15;save();setModal(null);};
$('explore').onclick=()=>setModal(null);$('complete-guide').onclick=()=>setModal('guide');
$('motion-toggle').onclick=()=>{gentle=!gentle;$('motion-toggle').textContent=`Gentle motion: ${gentle?'on':'off'}`;};
$('motion-toggle').textContent=`Gentle motion: ${gentle?'on':'off'}`;
function updateTouch(){const active=touchMode==='on'||touchMode==='automatic'&&matchMedia('(pointer:coarse)').matches;$('touch').classList.toggle('active',active);document.body.classList.toggle('touch-mode',active);$('touch-toggle').textContent=`Touch controls: ${touchMode}`;}
$('touch-toggle').onclick=()=>{touchMode=touchMode==='automatic'?'on':touchMode==='on'?'off':'automatic';updateTouch();};updateTouch();
window.addEventListener('pagehide',()=>{if(started)save();});

const map=$('map').getContext('2d');
function drawMap(){
  const w=240,scale=2.85,c=120;map.clearRect(0,0,w,w);
  const pos=p=>[c+p.x*scale,c+p.z*scale];
  for(let z=-35;z<=35;z+=4)for(let x=-35;x<=35;x+=4){const h=terrainHeight(x,z);map.fillStyle=h<-.5?'#25403e':h>2?'#355449':'#29483d';map.fillRect(c+x*scale,c+z*scale,11.6,11.6);}
  const path=(pts,color,dashed=false)=>{map.beginPath();pts.forEach((p,i)=>{const [x,z]=pos(p);i?map.lineTo(x,z):map.moveTo(x,z);});map.strokeStyle=color;map.lineWidth=3;map.setLineDash(dashed?[4,5]:[]);map.stroke();map.setLineDash([]);};
  path(ROUTE_HINTS.root,'#d3a563');path(GROWTH_PATH,state.flags.grown?'#a2d8a3':'#607668',!state.flags.grown);path(RETURN_PATH,state.flags.canopyReward?'#99d4c6':'#4c6760',!state.flags.canopyReward);
  map.beginPath();map.arc(c,c,CANOPY.radius*scale,0,Math.PI*2);map.strokeStyle=state.player.y>8?'#d8e9ae':'#6b9c78';map.lineWidth=5;map.stroke();map.beginPath();map.arc(c,c,4.1*scale,0,Math.PI*2);map.fillStyle='#b29664';map.fill();
  for(const [key,p]of Object.entries(OBJECTS)){if(key==='weight')continue;const [x,z]=pos(p);map.beginPath();map.arc(x,z,key==='home'?4:3,0,Math.PI*2);map.fillStyle=key==='reward'?'#f4dc8d':'#b8c6a2';map.fill();}
  for(const p of SPORES)if(!state.spores.includes(p.id)){const[x,z]=pos(p);map.fillStyle='#8dc9d1';map.fillRect(x-1,z-1,2,2);}
  const [x,z]=pos(state.player);map.save();map.translate(x,z);map.rotate(-state.player.yaw);map.beginPath();map.moveTo(0,6);map.lineTo(-4,-4);map.lineTo(4,-4);map.closePath();map.fillStyle='#fff8da';map.shadowColor='#fff';map.shadowBlur=7;map.fill();map.restore();
}
function stage(){return state.flags.returned?'complete':state.flags.canopyReward?'return':state.flags.grown?'canopy':state.plateActive?(state.vane?'growth':'wind'):'weight';}
function ui(){
  const p=state.player,high=p.y>7;
  $('zone').textContent=high?'The high green road':p.x<-16&&p.z<13&&p.z>-7?'The roots below':'The widow\'s clearing';
  $('form-label').textContent=(p.form==='torso'?'TORSO / ROLL':p.gliding?'LEAF GLIDE':'UPRIGHT')+(state.weight.carried?' · CARRYING':'');
  const prompt=getPrompt(state);$('prompt').textContent=prompt?`USE / E / B  ·  ${prompt.text}`:'';
  $('objective-text').textContent=!state.flags.rootVisited&&!state.plateActive&&!state.weight.carried&&!state.flags.grown?'Follow the amber root trail west. Roll through the hollow log to the nursery.':getObjective(state);
  $('objective-label').textContent=CONTENT.stages[stage()].title.toUpperCase();
  $('weight-status').classList.toggle('done',state.plateActive);$('wind-status').classList.toggle('done',state.vane===1);$('growth-status').classList.toggle('done',state.flags.grown);
  $('toast').textContent=state.message;$('toast').classList.toggle('shown',started&&!modal&&state.messageTime>0);
  $('field-notes').textContent=`${state.spores.length} / ${SPORES.length} wandering spores · Root passage ${state.flags.rootVisited?'visited':'unexplored'} · Canopy ${state.flags.canopyVisited?'visited':'unexplored'}. ${CONTENT.npcs.rootKeeper.name}: "${CONTENT.npcs.rootKeeper.lines[state.flags.returned?'returned':state.flags.grown?'grown':'greeting']}"`;
  updateWaypoint();
}
function updateWaypoint(){
  const p=state.player;let point,label;
  if(state.flags.returned){$('waypoint').hidden=true;return;}
  if(state.flags.canopyReward){point=OBJECTS.home;label='Trailhead';}
  else if(state.flags.grown){point=OBJECTS.reward;label='Crown seed';}
  else if(state.weight.carried){point=OBJECTS.plate;label='Root scale';}
  else if(!state.flags.rootVisited&&!state.plateActive){point={x:-20,z:p.z>10?12:-6};label='Root trail';}
  else if(!state.plateActive){point=state.weight;label='Seedstone';}
  else if(!state.vane){point=OBJECTS.vane;label='Wind vane';}
  else{point=OBJECTS.seed;label='Growth bed';}
  const y=point.y??terrainHeight(point.x,point.z),worldPoint=new THREE.Vector3(point.x,y+2,point.z),projected=worldPoint.clone().project(camera);
  const inFront=worldPoint.sub(camera.position).dot(camera.getWorldDirection(new THREE.Vector3()))>0;
  $('waypoint').hidden=!!modal||!inFront||Math.abs(projected.x)>.92||Math.abs(projected.y)>.84;
  $('waypoint').style.left=`${(projected.x*.5+.5)*innerWidth}px`;$('waypoint').style.top=`${(-projected.y*.5+.5)*innerHeight}px`;
  $('waypoint').textContent=`${label} · ${Math.round(Math.hypot(point.x-p.x,y-p.y,point.z-p.z))}m`;
}
function updateCamera(dt){
  const p=state.player,look=input.consumeLook();if(!modal){cameraYaw-=look.x;cameraPitch=Math.max(.16,Math.min(1.05,cameraPitch+look.y));cameraDistance=Math.max(6,Math.min(19,cameraDistance+look.zoom));}
  let yaw=cameraYaw,pitch=cameraPitch,distance=cameraDistance;
  if(!started){yaw=.4+(gentle?0:Math.sin(performance.now()*.000025)*.12);pitch=.3;distance=52;}
  const target=started?new THREE.Vector3(p.x,p.y+(p.form==='torso'?.65:1.05),p.z):new THREE.Vector3(-2,10,4);
  if(cameraSnap)cameraTarget.copy(target);else cameraTarget.lerp(target,1-Math.exp(-dt*(gentle?10:7)));
  desired.set(cameraTarget.x+Math.sin(yaw)*Math.cos(pitch)*distance,cameraTarget.y+Math.sin(pitch)*distance,cameraTarget.z+Math.cos(yaw)*Math.cos(pitch)*distance);
  desired.y=Math.max(desired.y,terrainHeight(desired.x,desired.z)+1.1);
  direction.subVectors(desired,cameraTarget);ray.set(cameraTarget,direction.clone().normalize());ray.far=direction.length();ray.near=.4;
  const hits=ray.intersectObjects(world.cameraObstacles||[],false);
  const nearest=hits.find(h=>h.distance>1.1&&h.object.visible&&!(h.object.material?.transparent&&h.object.material.opacity<.5));
  if(started&&nearest)desired.copy(cameraTarget).addScaledVector(direction.normalize(),Math.max(1.25,nearest.distance-.45));
  if(cameraSnap){camera.position.copy(desired);cameraSnap=false;}else camera.position.lerp(desired,1-Math.exp(-dt*12));
  camera.lookAt(cameraTarget);world.player.visible=camera.position.distanceTo(cameraTarget)>1.35;
}
async function boot(){
  try{
    world=createWorld();camera=new THREE.PerspectiveCamera(57,innerWidth/innerHeight,.12,180);
    const forceWebGL=new URLSearchParams(location.search).get('gl')==='1';
    renderer=new THREE.WebGPURenderer({canvas:$('game'),antialias:true,forceWebGL,powerPreference:'high-performance'});
    await renderer.init();renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
    const backend=renderer.backend?.isWebGPUBackend?'WebGPU':'WebGL2 fallback';$('backend').textContent=`${BUILD} · Three ${THREE.REVISION} · ${backend}`;
    const resize=()=>{renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65));renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();updateTouch();};resize();window.addEventListener('resize',resize);
    ready=true;$('begin').disabled=false;$('continue').disabled=false;$('begin').focus();$('loading').textContent=`Ready · ${backend} · all assets included · no network needed`;
    world.update(state,0);world.scene.updateMatrixWorld(true);drawMap();ui();
    renderer.setAnimationLoop(frame);
  }catch(error){showError(error);}
}
function showError(error){$('error').hidden=false;$('error-text').textContent=error?.message||String(error);console.error('Forest startup/render error',error);renderer?.setAnimationLoop(null);}
function frame(){
  try{
    const dt=Math.min(clock.getDelta(),.05);input.poll(dt,!!modal);
    if(started&&!modal){
      accumulator+=dt;
      while(accumulator>=FIXED_STEP){step(state,input.consume(cameraYaw),FIXED_STEP);for(const event of state.events){audio.event(event.type);if(['drop','plate','vane','growth','grown','reward','return','spore','recover'].includes(event.type))save();if(event.type==='recover')cameraSnap=true;}accumulator-=FIXED_STEP;}
      audio.update(state,dt);if(state.time-lastSaved>12)save();
      if(state.flags.returned&&!completedShown){completedShown=true;save();$('completion-details').textContent=`Root trail: ${state.flags.rootVisited?'explored':'still to explore'} · Canopy: ${state.flags.canopyVisited?'explored':'still to explore'} · Spores: ${state.spores.length} / ${SPORES.length}`;setModal('complete');}
    }
    world.update(state,modal?0:dt,{gentle});world.scene.updateMatrixWorld(true);updateCamera(dt);renderer.render(world.scene,camera);
    ui();mapClock+=dt;if(mapClock>.15){drawMap();mapClock=0;}
  }catch(error){showError(error);}
}
boot();
