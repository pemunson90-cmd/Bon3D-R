import * as THREE from 'three/webgpu';
import { Lab, BUILD, RINGS, dt } from './lab.mjs';
import { Controls } from './controls.mjs';
import { AudioFeedback } from './audio.mjs';
import { createRouteView } from './route-view.mjs';
import { routeMap } from './route-map.mjs';
import { railPos } from '../vendor/sim/rail.mjs';
import './style.css';

const $ = id => document.getElementById(id);
const textCache=new Map();
const setText=(id,value)=>{if(textCache.get(id)!==value){$(id).textContent=value;textCache.set(id,value);}};
let lastProgress='',lastControlDevice='';
let lab = new Lab(), playing = false, paused = false, prompts = true, accumulator = 0, orbit = 0, signOpen = false;
let reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches, last = performance.now(), messageUntil = 0, flashUntil = 0;
const sound = new AudioFeedback();
const scene = new THREE.Scene(); scene.background = new THREE.Color('#182a36'); scene.fog = new THREE.Fog('#182a36', 55, 150);
const camera = new THREE.PerspectiveCamera(49, innerWidth / innerHeight, .1, 300);
const renderer = new THREE.WebGPURenderer({ canvas: $('world'), antialias: true });
const materials = new Map();
function mat(color, glow = false) { const key = color + glow; if (!materials.has(key)) materials.set(key, glow ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: true })); return materials.get(key); }
const world = new THREE.Group(); scene.add(world);
scene.add(new THREE.HemisphereLight('#d1e8d1', '#4b3541', 2.4));
const sun = new THREE.DirectionalLight('#ffd4a2', 2.6); sun.position.set(-15, 40, 25); scene.add(sun);
function box(x,y,z,w,h,d,color,parent=world) { const m = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color)); m.position.set(x,y,z); parent.add(m); return m; }
function sphere(x,y,z,r,color,parent=world) { const m=new THREE.Mesh(new THREE.IcosahedronGeometry(r,1),mat(color));m.position.set(x,y,z);parent.add(m);return m; }
function label(text,x,y,z,color='#f1d3a0',size=1) {
  const c=document.createElement('canvas');c.width=768;c.height=192;
  const g=c.getContext('2d'),texture=new THREE.CanvasTexture(c);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:texture,depthTest:true}));
  s.userData.setText=text=>{
    g.fillStyle='#152b32';g.fillRect(0,0,768,192);g.strokeStyle=color;g.lineWidth=5;g.strokeRect(8,8,752,176);
    g.textAlign='center';g.textBaseline='middle';g.font='bold 38px Arial';g.fillStyle=color;
    const lines=text.split('\n');lines.forEach((line,i)=>g.fillText(line,384,96+(i-(lines.length-1)/2)*52,730));
    texture.needsUpdate=true;s.userData.text=text;
  };
  s.userData.setText(text);s.position.set(x,y,z);s.scale.set(5.5*size,1.375*size,1);world.add(s);return s;
}
const colors={ground:'#41605a',stone:'#52606a',bramble:'#bb735a',shelf:'#b7a57c',roof:'#64737a',gate:'#bd9c6c',platform:'#746e64'};
const meshes=new Map();
for(const c of lab.cols){const m=box(c.c.x,c.c.y,c.c.z,c.h.x*2,c.h.y*2,c.h.z*2,colors[c.mat]);m.material=m.material.clone();meshes.set(c.id,m);}
// Walkable geometry and collision come from the same collider records.
const ringMeshes=RINGS.map(([x,z])=>{const m=new THREE.Mesh(new THREE.TorusGeometry(1,.12,6,20),mat('#e7b877',true));m.rotation.x=-Math.PI/2;m.position.set(x,.12,z);world.add(m);return m;});
RINGS.forEach(([x,z],i)=>label(String(i+1),x,1.4,z,'#e7b877',.23));
const bay=new THREE.Mesh(new THREE.RingGeometry(1.7,2,28),mat('#d9c994',true));bay.rotation.x=-Math.PI/2;bay.position.set(14,.03,6);world.add(bay);
label('THE BIG FINISH\nROLLING PRACTICE',2,3.7,12,undefined,1.2);
label('STOPPING BAY',14,2.8,9);label('BRAMBLES\nPOKE',19,3.3,6);
label('POKE PRACTICE',14,2.5,-7);
label('PRACTICE LEGS\nBORROW / SWAP',26,3,6);
label('HIGH STEP\nLEGS',34,3.2,6);label('LOW CUT  >\nTORSO / 1.26 m',44,3,9);
label('LONG WAY  ^\nEITHER FORM',44,3,-9);label('DEAD END\nFRANKEN LINE',61,4,0);
label('BELFRY WORKS\nRETURN PLATFORM',18,18,-48);
const brambleVisuals=lab.barriers.map(barrier=>{
  const group=new THREE.Group();world.add(group);
  for(let i=0;i<24;i++){
    const a=new THREE.Vector3(barrier.x-.3+(i%3)*.25,.2+(i%4)*.25,barrier.z-2.85+(i%12)*.48);
    const b=new THREE.Vector3(barrier.x-.3+((i+1)%3)*.25,1.6+(i%5)*.17,Math.min(barrier.z+2.8,a.z+.7*(i%2?1:-1)));
    const twig=new THREE.Mesh(new THREE.CylinderGeometry(.035,.1,a.distanceTo(b),5),mat(i%2?'#bd8b66':'#695343'));
    twig.position.copy(a).add(b).multiplyScalar(.5);twig.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());group.add(twig);
  }
  return {id:barrier.col.id,group};
});
for(const x of [32.55,37.45])box(x,1.315,6,.1,.03,5.8,'#edc68c');
const borrowedLegs = new THREE.Group(); world.add(borrowedLegs);
for(const [sx,sz] of [[26,6],[51,48]])for(const dx of [-.2,.2]){
  const x=sx+dx;box(x,1.1,sz,.13,1.1,.13,'#eee0bd',borrowedLegs);sphere(x,.6,sz,.15,'#eee0bd',borrowedLegs);box(x,.5,sz+.1,.22,.1,.35,'#eee0bd',borrowedLegs);
}
const routeView=createRouteView({world,box,label,mat,initialLab:lab});
for(const s of Object.values(lab.rail.segs)) {
  for(let i=0;i<s.samples.length-1;i++) {
    const a=s.samples[i],b=s.samples[i+1];
    const length=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
    const flat=Math.hypot(b.x-a.x,b.z-a.z)||1;
    for(const side of [-.5,.5]) {const r=box((a.x+b.x)/2+(b.z-a.z)/flat*side,(a.y+b.y)/2-.1,(a.z+b.z)/2-(b.x-a.x)/flat*side,.09,.12,length+.05,'#aeb5a8');r.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(b.x-a.x,b.y-a.y,b.z-a.z).normalize());}
    if(i%3===0) {const t=box(a.x,a.y-.2,a.z,1.5,.12,.3,'#6f6560');t.rotation.y=Math.atan2(b.x-a.x,b.z-a.z);}
    if(i%20===0&&a.z < -18)box(a.x,(a.y-6)/2,a.z,.8,a.y+5.5,.8,'#44585e');
  }
}
label('< BELFRY EXPRESS\nSCENIC SKULL LOOP >',56,8,-36,undefined,1.4);
label('SCENIC LOOP\nHOP THE THREE BARS',64,11,-52);
label('EXPRESS / TRIANGLE',49,10,-45,'#b8ddd2',.8);
label('SCENIC / O',63,10,-45,'#e5b66c',.8);
for(const bar of lab.hopBars){const p={x:0,y:0,z:0},t={x:0,y:0,z:0};railPos(lab.rail.segs.seg_scenic,bar.s,p,t);
  const beam=box(p.x,p.y+.65,p.z,1.9,.28,.22,'#d6a265');beam.rotation.y=Math.atan2(t.x,t.z);
  const before={x:0,y:0,z:0};railPos(lab.rail.segs.seg_scenic,bar.s-3,before);const stripe=box(before.x,before.y+.02,before.z,1.6,.03,.4,'#f2dfaa');stripe.rotation.y=beam.rotation.y;
}
const hero=new THREE.Group();scene.add(hero);
const body=new THREE.Group();hero.add(body);
for(let i=0;i<4;i++){const rib=new THREE.Mesh(new THREE.TorusGeometry(.32-i*.018,.055,5,10,Math.PI*1.65),mat('#e6d9b8'));rib.rotation.y=Math.PI/2;rib.position.y=(i-1.5)*.12;body.add(rib);}
box(0,0,0,.12,.65,.12,'#e6d9b8',body);
const pelvis=box(0,-.22,0,.58,.18,.35,'#c9b695',body);
const sword=new THREE.Group();hero.add(sword);
const blade=box(0,0,.65,.1,.07,.9,'#f1c27e',sword);box(0,0,.22,.38,.08,.09,'#8d7355',sword);
const legs=new THREE.Group();hero.add(legs);
for(const x of [-.2,.2]){box(x,-.6,0,.12,.85,.12,'#e6d9b8',legs);box(x,-1.05,.08,.2,.1,.3,'#d5c5a4',legs);}
const cart=new THREE.Group();scene.add(cart);box(0,-.3,0,1.5,.18,1.8,'#95634e',cart);
for(const x of [-.72,.72])box(x,.02,0,.12,.65,1.8,'#95634e',cart);
for(const z of [-.84,.84])box(0,.02,z,1.5,.65,.12,'#95634e',cart);
for(const x of [-.8,.8])for(const z of [-.55,.55])sphere(x,-.4,z,.24,'#303d43',cart);
const bells=lab.targets.map(t=>sphere(t.x,t.y,t.z,.45,'#dcb06b'));
const controls = new Controls({
  mode: () => !playing ? 'title' : signOpen ? 'sign' : paused ? 'menu' : 'play',
  start: () => start(true), pause: togglePause, camera: () => { orbit=(orbit+1)%4; }, gesture: () => sound.unlock()
});
function closeSign(){signOpen=false;$('sign').hidden=true;controls.release();accumulator=0;}
function openSign(){$('route-map').innerHTML=routeMap(lab);signOpen=true;$('sign').hidden=false;controls.release();accumulator=0;$('close-sign').focus();}
function togglePause(){
  if(!playing)return;if(signOpen){closeSign();return;}
  paused=!paused;$('menu').hidden=!paused;controls.release();accumulator=0;
  if(paused){updateMenu();$('resume').focus();}else document.activeElement?.blur();
}
function updateMenu(){
  $('prompts').textContent='Prompts: '+(prompts?'on':'off');
  $('sound').textContent='Sound: '+(sound.enabled?'on':'off');
  $('assist').textContent='Aim assist: '+(lab.assist?'on':'off');
  $('motion').textContent='Reduced motion: '+(reducedMotion?'on':'off');
  $('run-summary').textContent=lab.done.filter(Boolean).length+' / 5 actions connected | '+lab.loops+' movement loops | '+lab.revCompleted+' rev circuits | '+lab.bodyCompleted+' body relays | '+lab.ridden.size+' / 2 rail branches | Best scenic hops: '+lab.railBest+' / 3'+(lab.loopBest===null?'':' | Best loop: '+lab.loopBest.toFixed(1)+'s');
  $('control-help').textContent='Move: WASD / arrows, left stick or D-pad, touch pad. Jump: Space / A. Poke: F / X. Swap: C / LB. Interact: E / B. Rev and brake: Shift / RT. Camera: V / R3. Pause: Esc / Menu. Menus: Tab + Enter or D-pad + A; B returns.';
}
function start(withPrompts){prompts=withPrompts;playing=true;paused=false;signOpen=false;$('cover').hidden=true;controls.release();document.activeElement?.blur();accumulator=0;}
$('pause').onclick=togglePause;$('resume').onclick=togglePause;
$('camera').onclick=()=>{orbit=(orbit+1)%4;};$('close-sign').onclick=closeSign;
$('prompts').onclick=()=>{prompts=!prompts;updateMenu();$('message').textContent='';};
$('sound').onclick=()=>{sound.enabled=!sound.enabled;sound.unlock();updateMenu();sound.play('ring');};
$('assist').onclick=()=>{lab.assist=!lab.assist;updateMenu();};
$('motion').onclick=()=>{reducedMotion=!reducedMotion;updateMenu();};
$('recover').onclick=()=>{lab.resetPosition();togglePause();};
$('restart').onclick=()=>{lab=new Lab();paused=false;playing=false;signOpen=false;orbit=0;$('menu').hidden=true;$('cover').hidden=false;controls.release();$('guided').focus();};
$('guided').onclick=()=>start(true);$('quiet').onclick=()=>start(false);
const aimRing=new THREE.Mesh(new THREE.RingGeometry(.55,.62,24),mat('#c2d3a0',true));aimRing.rotation.x=-Math.PI/2;scene.add(aimRing);
const hitRing=new THREE.Mesh(new THREE.RingGeometry(.7,1,24),mat('#f6db9c',true));hitRing.rotation.x=-Math.PI/2;scene.add(hitRing);
const raycaster=new THREE.Raycaster();
function hud(){const d=lab.done,step=d.findIndex(x=>!x);
  const data=[['01 / FIND YOUR FEET. LATER.','Roll the practice loop','Follow the four copper rings, then stop inside the bay. Shift / RT / REV brakes; hold at rest and release to rev.'],['02 / OPEN THE WAY','A deliberate Poke','Face the brambles, get close, then use F / X / POKE. The meter refills after every thrust.'],['03 / CHANGE YOUR SHAPE','Borrow legs. Try both.','Use E / B / ACT at the stand. Jump onto the high step. C / LB / SWAP switches between legs and torso.'],['04 / READ THE PLACE','Take the low cut','The sign gives the clearance. Legs take the long way. Torso fits below the roof. Try swapping under it.'],['05 / MAKE A CONNECTION','Catch the Franken Line','Use E / B / ACT at Dead End. Left chooses Express, right chooses Scenic. Both reach Belfry.'],['CONNECTED / KEEP EXPLORING','Five actions, one journey','Return to Dead End, try the other branch, or revisit the movement loop in both forms.']];
  let [chapter,title,hint]=data[step<0?5:step];
  // Respond to the current obstacle if earlier optional practice was skipped.
  const x=lab.player.pos.x;
  if(!lab.cart && x>16 && x<23 && !lab.poked)[chapter,title,hint]=data[1];
  if(!lab.cart && x>24 && x<42 && (!lab.shelf || !lab.swapped))[chapter,title,hint]=data[2];
  if(!lab.cart && x>42 && x<55 && !lab.shortcut)[chapter,title,hint]=data[3];
  if(lab.cart || (!lab.arrived && x>55))[chapter,title,hint]=data[4];
  if(lab.complete)[chapter,title,hint]=data[5];
  if(lab.player.pos.z>18){
    if(!lab.legs)[chapter,title,hint]=['LONG LOOP / TWO APPROACHES','Follow rings or triangles','Rings tour the outer rolling circuit. Triangles take the inner walk. Poke opens either thorn gate; both meet at the leg stand.'];
    else if(!lab.shelf)[chapter,title,hint]=['CHANGE YOUR SHAPE','Hold Jump for the high step','The bright lip marks the leg-height step. After landing, rings lead through the low cut; triangles go around it.'];
    else if(!lab.shortcut&&!lab.returned)[chapter,title,hint]=['READ THE CLEARANCE','Low cut or tall way','The rib lintel shows torso clearance. The triangle path stays tall. You can take the low cut for the first time on your return.'];
    else if(!lab.returned)[chapter,title,hint]=['CONNECT THE LOOP','Follow tracks to transit','Rings circle the overlook. Triangles go straight to the station. Ride either branch, then return to close the loop.'];
    else [chapter,title,hint]=['RETURN / SQUARES','Open the cut. Go home.','If you took the tall way, cross the low cut on return. Open the station-side latch, follow squares home, and brake in the original bay.'];
  }
  if(lab.complete&&!lab.returned)[chapter,title,hint]=['FIVE ACTIONS / KEEP GOING','Return to Dead End','The first visit is a loop. Board the return cart, find the square-marked cut, and brake back at the starting bay.'];
  if(lab.returned&&!lab.loopClosed&&lab.player.pos.z<=18)[chapter,title,hint]=['CLOSE THE LOOP','Follow squares home','Open the return cut from its station side. Finish any missed practice, then hold brake in the original bay.'];
  if(lab.loopClosed)[chapter,title,hint]=['LOOP CLOSED / FREE PRACTICE','Choose another approach','Try the other approach, Rev Circuit, Body Relay, or a clean three-hop Scenic ride. Nothing resets until you choose a fresh run.'];
  setText('chapter',chapter);setText('objective',title);setText('hint',hint);
  $('coach').hidden=!prompts||!playing||paused||signOpen;const progress=d.join(',');if(progress!==lastProgress){$('progress').innerHTML=d.map(v=>`<span class="${v?'done':''}"></span>`).join('');lastProgress=progress;}
  $('form').textContent=lab.cart?'FRANKEN LINE':lab.player.form==='torso'?'TORSO':'LEGS';
  $('poke').textContent=lab.cart?'ON RAILS':lab.player.thrustCd>0?'POKE '+Math.round((1-lab.player.thrustCd/.5)*100)+'%':'POKE READY';
  $('poke').style.setProperty('--ready',`${Math.max(0,1-lab.player.thrustCd/.5)*100}%`);
  const act=controls.device==='pad'?'B':controls.device==='touch'?'ACT':'E';
  $('practice').hidden=!(lab.revRun||lab.bodyRun);
  $('practice').textContent=lab.revRun?'REV '+lab.revRun.marker+'/5 | '+(lab.revRun.boosted?'BOOST DONE':'REV REQUIRED'):lab.bodyRun?'BODY RELAY '+(lab.bodyRun.stage+1)+'/3':'';
  $('context').textContent=lab.context?(lab.context==='LEGS EQUIPPED'?lab.context:`${act} / ${lab.context}`):'';$('build').textContent=BUILD;
  $('rail').hidden=!lab.cart||!playing||paused;
  if(lab.cart){const c=lab.cart;const selecting=!c.reverse&&c.seg==='seg_a';
    $('rail-choice').textContent=selecting?`< EXPRESS ${lab.choice==='seg_direct'?'[SELECTED]':''} | SCENIC ${lab.choice==='seg_scenic'?'[SELECTED]':''} >`:c.reverse?'RETURNING TO DEAD END':c.seg==='seg_scenic'?`SCENIC | HOPS ${c.cleared}/3 | RIBS ${lab.player.health}/4`:lab.rail.segs[c.seg].label.toUpperCase();
    $('rail-meter').style.width=`${(c.reverse?1-lab.railProgress:lab.railProgress)*100}%`;
  }
  if(controls.device!==lastControlDevice){lastControlDevice=controls.device;
  if(controls.device==='pad')$('controls').innerHTML='<span>Left stick / D-pad: move</span><span>A: jump</span><span>X: Poke</span><span>LB: swap</span><span>B: interact</span><span>RT: rev / brake</span><span>R3: camera</span>';
  else $('controls').innerHTML='<span>WASD / arrows: move</span><span>Space: jump</span><span>F: Poke</span><span>C: swap</span><span>E: interact</span><span>Shift: rev / brake</span><span>V: camera</span>';
  }
}
function animate(now){const elapsed=Math.min((now-last)/1000,.1);last=now;
  controls.poll();
  if(playing&&!paused&&!signOpen){accumulator+=elapsed;while(accumulator>=dt){lab.step(controls.read(orbit));accumulator-=dt;}}
  for(const e of lab.drain()){
    sound.play(e.id);
    if(e.id==='sign')openSign();
    if(['cut','bell','ring','blocked','swap','hop_miss','hop_clear','rev_marker','rev_complete','body_complete','return_cut','loop_complete'].includes(e.id)){flashUntil=now+300;hitRing.material=mat(e.id==='blocked'||e.id==='hop_miss'?'#d99076':'#f6db9c',true);}
    if(e.text&&prompts){$('message').textContent=e.text;messageUntil=now+4200;}
  }
  if(now>messageUntil||!prompts)$('message').textContent='';
  for(const c of lab.cols)meshes.get(c.id).visible=c.on&&!c.hidden&&c.mat!=='bramble';
  for(const {id,group} of brambleVisuals)group.visible=lab.cols.find(c=>c.id===id).on;
  routeView.update(lab);
  ringMeshes.forEach((m,i)=>{m.material=mat(i<lab.ring?'#7da885':i===lab.ring?'#f4cc88':'#536f6a',true);});
  bells.forEach((m,i)=>m.material=mat(lab.targets[i].hit?'#8ed7a4':'#dcb06b'));
  const p=lab.player;hero.position.set(p.pos.x,p.pos.y+(p.form==='upright'?.7:0),p.pos.z);hero.rotation.y=p.yaw;
  body.rotation.x=p.form==='torso'&&!reducedMotion&&!lab.cart?p.rollPhase:0;legs.visible=p.form==='upright';
  // Keep the sword pointing at its hit volume while the ribcage rolls.
  sword.position.y=p.form==='upright'?-.2:.1;blade.scale.z=p.thrustT>0?1.45:1;borrowedLegs.visible=!lab.legs;
  if(lab.cart){cart.position.set(p.pos.x,p.pos.y-.35,p.pos.z);cart.rotation.y=p.yaw;}
  else {cart.position.set(lab.parkedAt==='B'?18:61,lab.parkedAt==='B'?15.25:1.25,lab.parkedAt==='B'?-50:0);cart.rotation.y=0;}
  aimRing.visible=!lab.cart&&playing;aimRing.position.set(p.pos.x+Math.sin(p.yaw)*1.15,Math.max(.04,p.pos.y-p.r+.04),p.pos.z+Math.cos(p.yaw)*1.15);
  aimRing.material=mat(p.thrustCd>0?'#718e88':'#edc68c',true);
  hitRing.visible=now<flashUntil&&playing;hitRing.position.set(p.pos.x,p.pos.y-p.r+.06,p.pos.z);
  const angle=orbit*Math.PI/2,offset=new THREE.Vector3(0,14,20).applyAxisAngle(new THREE.Vector3(0,1,0),angle);
  const target=new THREE.Vector3(p.pos.x,p.pos.y+.5,p.pos.z),desired=target.clone().add(offset);
  if(reducedMotion)camera.position.copy(desired);else camera.position.lerp(desired,1-Math.exp(-elapsed*8));camera.lookAt(target);
  // Fade only geometry currently blocking the hero, retaining its silhouette and collision.
  scene.updateMatrixWorld(true);
  const direction=camera.position.clone().sub(target);raycaster.set(target,direction.clone().normalize());raycaster.far=direction.length()+1;
  const occluded=new Set(raycaster.intersectObjects(Array.from(meshes.values()).filter(m=>m.visible),false).map(h=>h.object));
  for(const [id,m] of meshes){const fade=occluded.has(m)&&!id.includes('ground');m.material.transparent=fade;m.material.opacity=fade?.18:1;m.material.depthWrite=!fade;}
  hud();renderer.render(scene,camera);requestAnimationFrame(animate);
}
function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);
$('guided').disabled=$('quiet').disabled=true;
try{await renderer.init();resize();camera.position.set(-4,16,28);$('boot').textContent=BUILD+' | '+(renderer.backend.isWebGPUBackend?'WebGPU':'WebGL2 fallback')+' | Works offline';$('guided').disabled=$('quiet').disabled=false;requestAnimationFrame(animate);}
catch(e){$('boot').textContent='Graphics could not start: '+e.message+'. Try a browser with WebGL2 or WebGPU support.';}
