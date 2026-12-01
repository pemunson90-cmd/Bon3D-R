import {world,BUILD} from './world.mjs';
import {createPlayer,stepPlayer,moveIntent} from './sim.mjs';
import {createCamera,stepCamera,segmentHit} from './camera.mjs';
import {createOrientation,stepOrientation} from './orientation.mjs';
import {createRenderer,projectPoint} from './renderer.mjs';
import {createInput} from './input.mjs';
import {createRecording,recordFrame,finalizeRecording,createPlayback,nextPlayback,comparisonReport} from './replay.mjs';
const $=id=>document.getElementById(id);
const scene=$('scene');
let renderer;
try{renderer=createRenderer(scene);}catch(error){$('fatal').hidden=false;$('fatal').textContent='The lab needs a browser with WebGL enabled. '+error.message;throw error;}
let player=createPlayer(),orientation=createOrientation(),cameras=[createCamera('classic'),createCamera('recovery')];
let view='split',paused=false,last=0,accumulator=0,hudClock=0,toastUntil=0,practice=false;
let recording=null,tape=null,playback=null,pending={lookX:0,lookY:0},lastReplay=null;
let validatedAspect=0;
const input=createInput(scene,document),map=$('map').getContext('2d');
const options={distance:5.4,sensitivity:1,recoveryStrength:.8,returnSpeed:1.75,invertX:false,invertY:false,autoFollow:false,turnRate:1.05,fov:62};
$('build-id').textContent=BUILD;
const toast=message=>{$('toast').textContent=message;$('toast').classList.add('show');toastUntil=performance.now()+3100;};
function setView(value){view=value;document.querySelectorAll('[data-view]').forEach(b=>{b.classList.toggle('selected',b.dataset.view===view);b.setAttribute('aria-pressed',String(b.dataset.view===view));});const labels=$('view-labels').children;labels[0].hidden=view==='recovery';labels[1].hidden=view==='classic';for(const label of labels)label.style.width=view==='split'?'50%':'100%';}
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{setView(b.dataset.view);b.blur();}));
function setPaused(value){paused=value;input.release();pending={lookX:0,lookY:0};accumulator=0;$('pause-overlay').hidden=!value;$('pause').innerHTML=value?'Resume <kbd>P</kbd>':'Pause <kbd>P</kbd>';}
function reset(pad=world.pads[0],isPractice=false){if(recording)stopRecording();if(playback)stopPlayback(false);player=createPlayer(pad);orientation=createOrientation(pad.yaw);cameras=[createCamera('classic'),createCamera('recovery')];practice=isPractice;player.gate=isPractice?[0,1,2,3,6,7][world.pads.indexOf(pad)]:0;accumulator=0;pending={lookX:0,lookY:0};input.release();seedCameras();toast(isPractice?pad.description:'Course reset. Follow the mint route, then climb toward the gold beacon.');}
$('help').addEventListener('click',()=>{const expanded=$('instructions').hidden;$('instructions').hidden=!expanded;$('help').setAttribute('aria-expanded',String(expanded));});
for(const [id,key,suffix] of [['distance','distance',' m'],['sensitivity','sensitivity','x'],['recovery','recoveryStrength',''],['return','returnSpeed','']]){
  const sync=()=>{options[key]=Number($(id).value);$(id+'-out').textContent=options[key].toFixed(id==='return'?2:1)+suffix;};
  $(id).addEventListener('input',sync);sync();
}
for(const [id,key] of [['invert-x','invertX'],['invert-y','invertY'],['auto-follow','autoFollow']])$(id).addEventListener('change',()=>options[key]=$(id).checked);
$('touch-toggle').checked=matchMedia('(pointer:coarse)').matches;
function touch(){document.body.classList.toggle('touch',$('touch-toggle').checked);}$('touch-toggle').addEventListener('change',touch);touch();
$('preset').addEventListener('change',()=>{const preset=$('preset').value;$('recovery').value=preset==='balanced'?.8:preset==='steady'?.35:0;$('return').value=preset==='balanced'?1.75:1;$('auto-follow').checked=false;options.autoFollow=false;for(const id of ['recovery','return'])$(id).dispatchEvent(new Event('input'));toast(preset==='manual'?'Manual placement: side recovery off; collision retraction remains active.':'Comfort preset applied. Automatic follow stays off.');});
world.pads.forEach((pad,i)=>{const opt=document.createElement('option');opt.value=String(i);opt.textContent=pad.name;$('station').appendChild(opt);});
function stationHint(){$('station-hint').textContent=world.pads[Number($('station').value)].description;}$('station').addEventListener('change',stationHint);stationHint();
$('visit').addEventListener('click',()=>reset(world.pads[Number($('station').value)],true));
const clone=value=>JSON.parse(JSON.stringify(value));
const cameraAspect=()=>scene.clientWidth/(view==='split'?2:1)/Math.max(1,scene.clientHeight);
function seedCameras(){validatedAspect=cameraAspect();for(const c of cameras)stepCamera(c,player,orientation,world.boxes,{...options,aspect:validatedAspect},0);}
function updateRecordUi(){
  $('record').textContent=recording?'Stop recording':'Record route';$('record').disabled=!!playback;
  $('replay').textContent=playback?'Stop replay':'Replay';$('replay').disabled=!!recording||!tape?.frames.length;
  $('export').disabled=!tape?.frames.length||!!recording;
  for(const id of ['preset','distance','sensitivity','recovery','return','invert-x','invert-y','auto-follow','station','visit'])$(id).disabled=!!playback;
}
function syncOptionUi(){
  for(const [id,key] of [['distance','distance'],['sensitivity','sensitivity'],['recovery','recoveryStrength'],['return','returnSpeed']]){$(id).value=options[key];$(id).dispatchEvent(new Event('input'));}
  for(const [id,key] of [['invert-x','invertX'],['invert-y','invertY'],['auto-follow','autoFollow']])$(id).checked=options[key];
}
function stopRecording(){
  if(!recording)return;finalizeRecording(recording,player);tape=recording;recording=null;
  $('record-status').textContent=`Recorded ${(tape.frames.length/120).toFixed(1)}s. Replay restores the starting pose and the recorded controls.`;updateRecordUi();
}
function stopPlayback(completed){
  if(!playback)return;
  if(completed){
    const end=tape.endPlayer,error=Math.hypot(player.x-end.x,player.y-end.y,player.z-end.z);
    lastReplay={completed:true,frames:playback.index,positionError:error,gateMatches:player.gate===end.gate,fallsMatch:player.falls===end.falls};
    $('record-status').textContent=`Replay complete. End position error ${error.toFixed(6)} m; gates ${player.gate}/${end.gate}.`;
    toast(error<.00001?'Replay matched the recorded player route.':'Replay finished with a different endpoint. Export the report to inspect.');
  } else $('record-status').textContent='Replay stopped. Live controls restored.';
  playback=null;pending={lookX:0,lookY:0};input.release();syncOptionUi();updateRecordUi();
}
$('record').addEventListener('click',()=>{
  if(recording){stopRecording();return;}
  recording=createRecording(clone({player,orientation,cameras,practice,options}),{build:BUILD,stepHz:120,maxSeconds:90});
  lastReplay=null;setPaused(false);$('record-status').textContent='Recording shared input, up to 90 seconds. Move, jump and orbit normally.';updateRecordUi();$('record').blur();
});
$('replay').addEventListener('click',()=>{
  if(playback){stopPlayback(false);return;}if(!tape?.frames.length)return;
  playback=createPlayback(tape);const start=clone(playback.initial);
  player=start.player;orientation=start.orientation;cameras=start.cameras;practice=start.practice;Object.assign(options,start.options);
  setPaused(false);syncOptionUi();updateRecordUi();$('replay').blur();$('record-status').textContent='Replaying recorded input. Pause and view switching remain available.';
});
$('export').addEventListener('click',()=>{
  if(!tape)return;const report={...comparisonReport(tape),lastReplay,course:'Camera Lab non-canon obstacle course',notes:['A/B share one player simulation, terrain, input and orientation.','Recorded input is in memory only. Refresh clears the tape.','Camera clearance uses the current viewport during replay.','Telemetry measures geometry; it does not establish comfort or visible screen framing.']};
  const blob=new Blob([JSON.stringify(report,null,2)+'\n'],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='Bon3D-R-camera-comparison.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('export').blur();
});
updateRecordUi();
window.addEventListener('blur',()=>setPaused(true));
document.addEventListener('visibilitychange',()=>{if(document.hidden)setPaused(true);});
function drawMap(){
  const w=270,h=175,s=2.5,px=x=>w/2-x*s,pz=z=>h-15-z*s;
  map.clearRect(0,0,w,h);
  for(const b of world.boxes){map.fillStyle=b.max.y-b.min.y>3?'#506068':'#243a40';map.fillRect(px(b.max.x),pz(b.max.z),(b.max.x-b.min.x)*s,(b.max.z-b.min.z)*s);}
  map.strokeStyle='#769e9655';map.lineWidth=1;map.beginPath();world.gates.forEach((g,i)=>{if(i)map.lineTo(px(g.x),pz(g.z));else map.moveTo(px(g.x),pz(g.z));});map.stroke();
  world.gates.forEach((g,i)=>{map.fillStyle=i<player.gate?'#91e2c4':i===player.gate?'#f5bd72':'#52666a';map.beginPath();map.arc(px(g.x),pz(g.z),i===player.gate?3.5:2,0,Math.PI*2);map.fill();});
  const x=px(player.x),y=pz(player.z);map.fillStyle='#ffffff';map.beginPath();map.arc(x,y,3,0,Math.PI*2);map.fill();map.strokeStyle='#ffffff';map.beginPath();map.moveTo(x,y);map.lineTo(x-Math.sin(orientation.yaw)*10,y-Math.cos(orientation.yaw)*10);map.stroke();
  map.fillStyle='#94aaa9';map.font='9px monospace';map.fillText('START',10,160);map.fillText('FINISH',10,35);map.fillText('shared pose',10,15);
}
function updateHud(){
  cameras.forEach((c,i)=>{$(i?'metric-b':'metric-a').innerHTML=`<strong>${i?'B':'A'} / ${c.status}</strong><br>${c.distance.toFixed(2)} m &nbsp; ${Math.round(c.visibility*3)}/3 body rays <small>${c.obstruction||'clear geometry'}</small>`;});
  $('lock-status').textContent=orientation.lockStatus;$('lock-button').setAttribute('aria-pressed',String(!!orientation.lockId));
  $('gates').textContent=`${player.gate}/${world.gates.length}`;
  $('gates-label').textContent=practice?'PRACTICE':'GATES';
  const sec=Math.floor(player.finishTime??player.time);$('timer').textContent=`${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`;
  $('objective').textContent=player.finished?(practice?'Practice segment complete':'Course complete'):`${practice?'Practice / ':''}Next: ${world.gates[player.gate]?.name||'Finish'}`;
  $('course-hint').textContent=practice?'Practice starts skip earlier gates. Restart course for a full run.':player.finished?`Finished with ${player.falls} fall${player.falls===1?'':'s'}. Compare comfort, then try another view.`:'Follow the pale steps. Gold rings mark progress gates. Both views share your input.';
  $('heading-text').textContent=`HEADING ${((orientation.yaw*180/Math.PI+360)%360).toFixed(0)}° · LOCK ${orientation.lockId?'ON':'OFF'}`;
  drawMap();
  const visible=view==='split'?cameras:[cameras[view==='classic'?0:1]],width=scene.clientWidth/visible.length,height=scene.clientHeight;
  $('reticles').replaceChildren();
  const target=world.beacons.find(t=>t.id===orientation.lockId);
  if(target)visible.forEach((c,i)=>{const p=projectPoint(c,target,width,height,options.fov);if(!p?.visible||segmentHit(c.position,target,world.boxes,.03))return;const el=document.createElement('div');el.className='reticle';el.style.left=(p.x+i*width)+'px';el.style.top=p.y+'px';el.innerHTML='◇<small>LOCK</small>';$('reticles').appendChild(el);});
}
function frame(now){
  const dt=Math.min(.05,(now-last)/1000||1/60);last=now;
  const controls=input.read(dt);$('device').textContent=controls.device;
  if(controls.pause)setPaused(!paused);
  if(controls.swap){setView(view==='split'?'recovery':view==='recovery'?'classic':'split');}
  if(controls.reset)reset();
  if(!paused){
    pending.lookX+=controls.lookX;pending.lookY+=controls.lookY;
    for(const action of ['jump','toggleLock','recenter'])pending[action]=pending[action]||controls[action];
    accumulator+=dt;
    while(accumulator>=1/120){
      let tick,settings;
      if(playback){
        const entry=nextPlayback(playback);if(!entry){stopPlayback(true);accumulator=0;break;}
        tick=entry.controls;settings={...entry.options,aspect:cameraAspect()};Object.assign(options,entry.options);
      } else {
        tick={x:controls.x,z:controls.z,precision:controls.precision,...pending};
        pending={lookX:0,lookY:0};settings={...options,aspect:cameraAspect()};
      }
      stepOrientation(orientation,player,tick,world.beacons,world.boxes,settings,1/120);
      const movement=moveIntent(tick.x,tick.z,orientation.yaw);
      const event=stepPlayer(player,{...movement,jump:tick.jump,precision:tick.precision},1/120);accumulator-=1/120;
      for(const c of cameras)stepCamera(c,player,orientation,world.boxes,settings,1/120);
      validatedAspect=settings.aspect;
      if(recording&&!recordFrame(recording,tick,settings,player,cameras)){stopRecording();toast('90-second recording captured. Replay is ready.');}
      if(event==='fall')toast('Back at the last safe landing. Camera orientation preserved.');
      if(event==='gate')toast(`${world.gates[player.gate-1].name} reached`);
      if(event==='finish')toast(practice?'Practice segment complete. Restart course for a full run.':'Course complete. Try the same route with a different camera view.');
    }
  }
  // Revalidate a resized near plane without advancing the camera's recovery timers.
  if(Math.abs(validatedAspect-cameraAspect())>.00001)seedCameras();
  renderer.render(world,player,view==='split'?cameras:[cameras[view==='classic'?0:1]],{...options,time:player.time,lockedId:orientation.lockId,completed:new Set(),showGuides:true});
  hudClock+=dt;if(hudClock>.1){hudClock=0;updateHud();if(recording)$('record-status').textContent=`Recording ${(recording.frames.length/120).toFixed(1)} / 90 seconds. Stop when you have a useful route.`;}
  if(now>toastUntil)$('toast').classList.remove('show');
  requestAnimationFrame(frame);
}
toast('Move with WASD. Drag to look. Space to jump. Both views share your route.');
seedCameras();
requestAnimationFrame(frame);
