import {it,expect} from 'vitest';
import {Game} from '../src/sim/game';
import {MemoryKV,SAVE_KEY} from '../src/sim/save';
import {emptyInput,type SimInput} from '../src/sim/player';
import {surfaceBelow,sphereBlocked} from '../src/sim/colliders';
import {v3,type V3} from '../src/sim/math';
import {HN_ASCENT,HN_CHUTE,HN_CITY,HN_BASE,HN_SHIFT,HN_DRAIN,HN_DESCENT} from '../src/sim/heights-nile';

const dt=1/60;
function fixture(cp='cp_crypt') {
  const kv=new MemoryKV();
  kv.setItem(SAVE_KEY,JSON.stringify({schemaVersion:1,checkpointId:cp,boneIds:['ribcage','pelvis','lumbar','sword','legs','wing','kissmark'],skillIds:[],defeatedBossIds:['francis','bat','lilith'],unlockedStationIds:['stationA','stationB','central','crypt'],collectedIds:['bone_lumbar','bone_sword','quay_bookrest_fragment'],loreIds:[],tutorialIds:[],flags:['rail_unlocked','civic_permit'],sliceComplete:true,form:'upright',maxHealth:4,playTime:500}));
  const g=new Game(kv);expect(g.continueGame()).toBe(true);return {g,kv};
}
function step(g:Game,input:Partial<SimInput>={},n=1) { for(let i=0;i<n;i++)g.step(dt,{...emptyInput(),...input}); }
function move(g:Game,to:V3,limit=1800) {
  for(let i=0;i<limit;i++) {
    const dx=to.x-g.player.pos.x,dz=to.z-g.player.pos.z,d=Math.hypot(dx,dz);
    if(d<.32) {step(g,{},12);return;}
    step(g,{mx:dx/d,mz:dz/d});
    if(g.mode!=='play') throw new Error('Unexpected mode '+g.mode);
  }
  throw new Error(`Cannot walk to ${JSON.stringify(to)} from ${JSON.stringify(g.player.pos)} cp=${g.checkpointId}`);
}
function use(g:Game,id:string) {
  step(g);expect(g.prompt?.kind).toBeDefined();
  const door=g.level.doors.find(d=>d.id===id)!;
  expect(Math.hypot(g.player.pos.x-door.at.x,g.player.pos.z-door.at.z)).toBeLessThan(1.9);
  step(g,{interact:true});expect(g.checkpointId).toBe(door.checkpoint);step(g,{},15);
}

it('reaches the mountain from the existing public pavement, walks the sculpted ascent and rolls the separate chute',()=>{
  const {g}=fixture();
  move(g,v3(191,0,-61.5));move(g,HN_CITY);use(g,'hn_in');
  expect(g.zone).toBe('hn_heights');
  for(const p of HN_ASCENT.slice(1)) move(g,p);
  expect(g.checkpointId).toBe('hn_cp_summit');
  step(g,{interact:true});expect(g.activity?.id).toBe('hn_tray_descent');
  step(g,{form:true});expect(g.player.form).toBe('torso');
  for(const p of HN_CHUTE.slice(1)) move(g,p);
  expect(g.flags.has(HN_DESCENT)).toBe(true);
  use(g,'hn_tomb_in');expect(g.zone).toBe('hn_nile');
},30000);

it('folds through the lower linen slot, shifts the coffin bridge with Heart and persists its two-way upper exit',()=>{
  const {g,kv}=fixture('hn_cp_inlet');
  move(g,v3(1791,0,395));step(g,{form:true});
  move(g,v3(1801,0,395));move(g,v3(1829,0,400));step(g,{form:true});
  move(g,v3(1829,4,379));step(g,{ability:true});
  expect(g.flags.has(HN_SHIFT)).toBe(true);
  expect(g.level.rootWalks.find(w=>w.flag===HN_SHIFT)!.col.on).toBe(true);
  move(g,v3(1829,4,372));move(g,v3(1813,4,372));move(g,v3(1813,4,380));move(g,v3(1787,4,380));move(g,v3(1787,4,374));
  use(g,'hn_upper_out');expect(g.zone).toBe('hn_heights');
  const reload=new Game(kv);expect(reload.continueGame()).toBe(true);
  expect(reload.flags.has(HN_SHIFT)).toBe(true);expect(reload.collected.has('quay_bookrest_fragment')).toBe(true);
  expect(reload.level.rootWalks.find(w=>w.flag===HN_SHIFT)!.col.on).toBe(true);
  use(reload,'hn_upper_in');expect(reload.zone).toBe('hn_nile');
},30000);

it('keeps all HN landings supported, old identities unique, and the dry-ledge trigger out of the lower floor',()=>{
  const {g}=fixture();
  for(const group of [g.level.doors,g.level.checkpoints,g.level.collectibles,g.level.activities,g.level.colliders.filter(c=>c.id.startsWith('hn_'))])expect(new Set(group.map(d=>d.id)).size,group.filter((d,i)=>group.findIndex(a=>a.id===d.id)!==i).map(d=>d.id).join(',')).toBe(group.length);
  for(const door of g.level.doors.filter(d=>d.id.startsWith('hn_'))) {
    const floor=surfaceBelow(g.cols,door.to.x,door.to.y+.1,door.to.z,.5);
    expect(floor,door.id).not.toBeNull();expect(Math.abs(floor!-door.to.y),door.id).toBeLessThan(.2);
    expect(sphereBlocked(g.cols,door.to.x,door.to.y+.58,door.to.z,.48),door.id).toBe(false);
  }
  const before=g.flags.size;
  g.player.teleport(HN_DRAIN.x,.5,HN_DRAIN.z,0);step(g,{ability:true});expect(g.flags.size).toBe(before);
  expect(g.serialize().schemaVersion).toBe(1);
  expect(g.level.collectibles.filter(c=>!/^(ac_|ck_|hn_)/.test(c.id)&&c.type==='fragment')).toHaveLength(42);
});

it('uses the first-visit Wing gap and reaches the separate dry ledge reward from the reopened cave',()=>{
  const {g,kv}=fixture('hn_cp_inlet');
  move(g,v3(1786,0,395));move(g,v3(1786,4,380));move(g,v3(1790,4,380));
  for(let i=0;i<170;i++) {
    const dx=1804-g.player.pos.x;
    step(g,{mx:dx>.2?1:0,jump:i===0||i===31,jumpHeld:true});
  }
  expect(g.player.pos.x).toBeGreaterThan(1801);expect(g.player.pos.y).toBeGreaterThan(4);
  g.flags.add(HN_SHIFT);g.checkpointId='hn_cp_cave';g.save();
  const r=new Game(kv);expect(r.continueGame()).toBe(true);
  const target=v3(1651,14,252);
  for(let i=0;i<360;i++) {
    const dx=target.x-r.player.pos.x,dz=target.z-r.player.pos.z,d=Math.hypot(dx,dz);
    step(r,{mx:d>.3?dx/d:0,mz:d>.3?dz/d:0,jump:i===0,jumpHeld:d>1});
  }
  expect(r.collected.has('hn_funny_dry_ledge'),JSON.stringify(r.player.pos)).toBe(true);
},30000);
