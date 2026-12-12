import {it,expect} from 'vitest';
import {Game} from '../src/sim/game';
import {MemoryKV,SAVE_KEY} from '../src/sim/save';
import {emptyInput,type SimInput} from '../src/sim/player';
import {v3,type V3} from '../src/sim/math';
import {surfaceBelow,sphereBlocked} from '../src/sim/colliders';
import {CameraRig,type CamOpts} from '../src/render/camera';
import {cameraBlocked,cameraObstacles} from '../src/render/camera-obstacles';
import {HN_LINEN_TAKEN,HN_LINEN_DONE,HN_LINEN_RACK,HN_LINEN_STEPS,HN_LINEN_VENT} from '../src/sim/heights-nile-linen';

const dt=1/60;
const opts:CamOpts={sens:1,invertY:false,invertX:false,auto:true,lock:false,shakeScale:0,dist:5,overhead:false};
function fixture(cp='hn_cp_drain') {
  const kv=new MemoryKV();kv.setItem(SAVE_KEY,JSON.stringify({schemaVersion:1,checkpointId:cp,boneIds:['ribcage','pelvis','lumbar','sword','legs','wing','kissmark'],skillIds:[],defeatedBossIds:['francis','bat','lilith'],unlockedStationIds:['stationA','stationB','central','crypt'],collectedIds:['quay_bookrest_fragment'],loreIds:[],tutorialIds:[],flags:['rail_unlocked','civic_permit','hn_tomb_shifted'],sliceComplete:true,form:'upright',maxHealth:4,playTime:500}));
  const g=new Game(kv);expect(g.continueGame()).toBe(true);return {g,kv};
}
function step(g:Game,input:Partial<SimInput>={},n=1) {for(let i=0;i<n;i++)g.step(dt,{...emptyInput(),...input});}
function move(g:Game,to:V3,limit=1500) {
  for(let i=0;i<limit;i++) {const dx=to.x-g.player.pos.x,dz=to.z-g.player.pos.z,d=Math.hypot(dx,dz);if(d<.3){step(g,{},10);return;}step(g,{mx:dx/d,mz:dz/d});}
  throw new Error(`Blocked toward ${JSON.stringify(to)} from ${JSON.stringify(g.player.pos)}`);
}
function door(g:Game,id:string) {step(g);expect(g.prompt?.label,g.prompt?.label).toBe(g.level.doors.find(d=>d.id===id)!.label);step(g,{interact:true});step(g,{},15);}
function closeDialogue(g:Game) {for(let i=0;i<10&&g.mode==='dialogue';i++)step(g,{interact:true});expect(g.mode).toBe('play');}

it('carries one saved roll through the low passage, delivers to the resident, then uses the real draft and changed chute return',()=>{
  let {g,kv}=fixture();
  move(g,v3(1829,4,372));move(g,v3(1808,4,372));move(g,HN_LINEN_RACK);step(g,{ability:true});
  expect(g.flags.has(HN_LINEN_TAKEN)).toBe(true);expect(g.flags.has(HN_LINEN_DONE)).toBe(false);
  g=new Game(kv);expect(g.continueGame()).toBe(true);expect(g.flags.has(HN_LINEN_TAKEN)).toBe(true);
  move(g,v3(1835,4,381));door(g,'hn_linen_in');expect(g.zone).toBe('hn_linen');
  move(g,v3(1857,0,394.5));step(g,{form:true});move(g,v3(1865,0,394.5));step(g,{form:true});
  for(const p of HN_LINEN_STEPS)move(g,p);
  move(g,v3(1880,6,373));step(g);expect(g.prompt?.label).toBe('Deliver dry wrapping');step(g,{interact:true});closeDialogue(g);
  expect(g.flags.has(HN_LINEN_DONE)).toBe(true);
  move(g,v3(1875,6,374));for(const p of HN_LINEN_STEPS.slice(0,-1).reverse())move(g,p);
  move(g,v3(1865,0,394.5));step(g,{form:true});move(g,v3(1857,0,394.5));step(g,{form:true});move(g,HN_LINEN_VENT);
  let reachedHeight=false;
  for(let i=0;i<500;i++) {
    const p=g.player.pos;if(p.y>8.25)reachedHeight=true;
    const target=reachedHeight?v3(1853,7,394.5):HN_LINEN_VENT;
    const dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz);
    step(g,{mx:d>.05?dx/d:0,mz:d>.05?dz/d:0,jump:i===0,jumpHeld:!reachedHeight||d>.45});
    if(reachedHeight&&g.player.grounded&&g.player.pos.y>7)break;
  }
  expect(reachedHeight).toBe(true);expect(g.player.pos.y,JSON.stringify(g.player.pos)).toBeGreaterThan(7);
  move(g,v3(1853,7,395));door(g,'hn_linen_loft_out');expect(g.zone).toBe('hn_heights');
  const reloaded=new Game(kv);expect(reloaded.continueGame()).toBe(true);expect(reloaded.flags.has(HN_LINEN_DONE)).toBe(true);
  expect(reloaded.collected.has('quay_bookrest_fragment')).toBe(true);door(reloaded,'hn_linen_loft_in');expect(reloaded.zone).toBe('hn_linen');
},30000);

it('supports new travel landings and clears the observed dry-cave arrival camera at both review aspect ratios',()=>{
  const {g}=fixture('hn_cp_cave');
  for(const d of g.level.doors.filter(d=>d.id.startsWith('hn_linen_')||d.id==='hn_upper_out'||d.id==='hn_shelter_tow')) {
    const y=surfaceBelow(g.cols,d.to.x,d.to.y+.1,d.to.z,.5);expect(y,d.id).not.toBeNull();expect(Math.abs(y!-d.to.y),d.id).toBeLessThan(.2);
    expect(sphereBlocked(g.cols,d.to.x,d.to.y+.58,d.to.z,.48),d.id).toBe(false);
  }
  for(const aspect of [16/9,9/16]) {
    const cam=new CameraRig();cam.setAspect(aspect);cam.snapBehind(g.player.yaw);
    for(let i=0;i<120;i++)cam.update(g,0,0,dt,opts,0,false);
    const c=cam.cam.position,p=g.player.pos;
    expect(Math.hypot(c.x-p.x,c.y-p.y-1,c.z-p.z),JSON.stringify(c)).toBeGreaterThan(2.5);
    expect(cameraBlocked(cameraObstacles(g.level,g.cols,p,8),c.x,c.y,c.z,cam.cam.near)).toBe(false);
  }
});
