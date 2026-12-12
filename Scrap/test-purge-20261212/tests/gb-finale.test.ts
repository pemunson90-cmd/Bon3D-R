import {it,expect} from 'vitest';
import {Game} from '../src/sim/game';
import {MemoryKV,SAVE_KEY} from '../src/sim/save';
import {emptyInput,type SimInput} from '../src/sim/player';
import {v3,type V3} from '../src/sim/math';
import {surfaceBelow,sphereBlocked} from '../src/sim/colliders';
import {GB_HAUL,GB_ALIGNED,GB_UPPER} from '../src/sim/great-beyond';
import {GB_READY,GB_ANCHOR,GB_MANTLE,GB_TETHER,GB_DEFEATED,GB_CLAIM,GB_RECONCILED,GB_CREDITS,GB_START,GB_HEART_POS,GB_HOME_MARK,gbFight} from '../src/sim/great-beyond-finale';
const dt=1/60;
function fixture(flags:string[]=[],cp='gb_cp_upper',missing:string[]=[]){
  const kv=new MemoryKV();kv.setItem(SAVE_KEY,JSON.stringify({schemaVersion:1,checkpointId:cp,boneIds:['ribcage','pelvis','lumbar','sword','legs','arms','wing','kissmark'].filter(id=>!missing.includes(id)),skillIds:[],defeatedBossIds:['francis','bat','lilith'],unlockedStationIds:['central','crypt'],collectedIds:['quay_bookrest_fragment'],loreIds:[],tutorialIds:[],flags:['rail_unlocked','civic_permit',GB_HAUL,GB_ALIGNED,GB_UPPER,...flags],sliceComplete:true,form:'upright',maxHealth:4,playTime:500}));
  const g=new Game(kv);expect(g.continueGame()).toBe(true);return{g,kv};
}
function step(g:Game,input:Partial<SimInput>={},n=1){for(let i=0;i<n;i++)g.step(dt,{...emptyInput(),...input});}
function move(g:Game,to:V3,n=1800){for(let i=0;i<n;i++){const dx=to.x-g.player.pos.x,dz=to.z-g.player.pos.z,d=Math.hypot(dx,dz);if(d<.25){step(g,{},10);return;}step(g,{mx:dx/d,mz:dz/d});}throw Error(`Blocked ${JSON.stringify(to)} from ${JSON.stringify(g.player.pos)}, ${g.player.health} ribs`);}
function close(g:Game){for(let i=0;i<100&&g.mode==='dialogue';i++)step(g,{interact:true});expect(g.mode).toBe('play');}
function door(g:Game,id:string){step(g);expect(g.prompt?.label).toBe(g.level.doors.find(d=>d.id===id)!.label);step(g,{interact:true});step(g,{},12);}
function begin(g:Game){move(g,GB_START);step(g,{interact:true});close(g);expect(gbFight(g).active).toBe(true);}
it('earns each physical encounter phase and skull-last speech, then returns to the original arena with repeat-safe credits and free exploration',()=>{
  let{g,kv}=fixture();expect(g.bones.has('skull')).toBe(false);move(g,v3(2122,20,296));door(g,'gb_final_in');begin(g);
  move(g,v3(2220,0,420));move(g,v3(2230,0,420));step(g,{form:true});step(g,{mz:-1,charge:true},50);step(g,{mz:-1},60);expect(g.flags.has(GB_ANCHOR),JSON.stringify(g.player.pos)).toBe(true);
  move(g,v3(2225,0,410));step(g,{form:true});expect(g.player.form).toBe('upright');move(g,v3(2213,0,402));move(g,v3(2213,6,387));move(g,v3(2212,6,383.75));step(g,{interact:true});expect(g.grips.hold?.id).toBe('gb_mantle_handle');
  for(let i=0;i<300&&!g.flags.has(GB_MANTLE);i++)step(g,{mz:1});expect(g.flags.has(GB_MANTLE)).toBe(true);
  move(g,v3(2213,6,387));move(g,v3(2213,0,402));move(g,v3(2237,0,407));move(g,v3(2244,0,399));
  let high=false;
  for(let i=0;i<700;i++){const p=g.player;if(p.pos.y-p.r>10)high=true;const target=high?GB_HEART_POS:v3(2244,0,399),dx=target.x-p.pos.x,dz=target.z-p.pos.z,d=Math.hypot(dx,dz);if(high&&p.grounded&&p.pos.y-p.r>7.9&&d<1)break;step(g,{mx:d>.05?dx/d:0,mz:d>.05?dz/d:0,jump:i===0,jumpHeld:!high||d>.4});}
  expect(g.player.pos.y-g.player.r,JSON.stringify(g.player.pos)).toBeCloseTo(8,1);step(g,{ability:true});expect(g.flags.has(GB_TETHER)).toBe(true);
  move(g,v3(2243,8,389));move(g,v3(2234,4,395));move(g,v3(2233,4,401));move(g,v3(2231.8,4,401));step(g,{mx:-1},6);step(g,{attack:true});step(g,{},12);
  expect(g.flags.has(GB_DEFEATED),JSON.stringify(g.player.pos)).toBe(true);expect(g.bones.has('skull')).toBe(false);expect(g.mode).toBe('play');
  step(g,{interact:true});expect(g.flags.has(GB_CLAIM)).toBe(true);expect(g.bones.has('skull')).toBe(true);expect(g.mode).toBe('card');
  // Interrupt the acquisition card. Continue must keep the real earned skull and resume dialogue safely.
  g=new Game(kv);expect(g.continueGame()).toBe(true);expect(g.bones.has('skull')).toBe(true);expect(g.flags.has(GB_RECONCILED)).toBe(false);step(g,{interact:true});expect(g.dialogue?.lines[0].who).toBe('You');close(g);
  expect(g.flags.has(GB_RECONCILED)&&g.flags.has(GB_CREDITS)).toBe(true);move(g,v3(2243,4,409));door(g,'gb_end_home');expect(g.zone).toBe('arena');expect(g.mode).toBe('play');expect(g.sliceComplete).toBe(true);
  move(g,GB_HOME_MARK);door(g,'gb_end_return');expect(g.checkpointId).toBe('gb_cp_resolution');expect(g.collected.has('quay_bookrest_fragment')).toBe(true);
  step(g,{interact:true});expect(g.mode).toBe('choice');step(g,{interact:true});close(g);expect(g.flags.has(GB_CREDITS)).toBe(true);expect([...g.bones].filter(id=>id==='skull')).toHaveLength(1);
  const landings=g.level.doors.filter(d=>d.id.startsWith('gb_')).map(d=>({id:d.id,p:d.to}));for(const{id,p}of landings){expect(surfaceBelow(g.cols,p.x,p.y+.1,p.z,.3),id).toBeCloseTo(p.y,1);expect(sphereBlocked(g.cols,p.x,p.y+1.44,p.z,.4),id).toBe(false);}
  g.newGame();expect(g.level.doors.some(d=>d.id==='gb_end_return')).toBe(false);expect(g.bones.has('skull')).toBe(false);
},30000);
it('requires actual defeat and claim with prior core bones, and makes telegraphed strikes damage a stationary body while ordinary movement avoids the next one',()=>{
  let{g}=fixture();expect(g.flags.has(GB_READY)).toBe(true);expect(g.bones.has('skull')).toBe(false);
  const missing=fixture([GB_DEFEATED,GB_CLAIM],'gb_cp_approach',['arms']).g;expect(missing.flags.has(GB_READY)).toBe(false);expect(missing.bones.has('skull')).toBe(false);
  expect(fixture([GB_CLAIM]).g.bones.has('skull')).toBe(false);
  expect(fixture([GB_DEFEATED]).g.bones.has('skull')).toBe(false);
  expect(fixture([GB_DEFEATED,GB_CLAIM],'gb_cp_resolution').g.bones.has('skull')).toBe(true);
  g=fixture([],'gb_cp_approach').g;begin(g);step(g,{},250);expect(g.player.health).toBe(3);
  for(let i=0;i<300&&gbFight(g).warning<=0;i++)step(g);expect(gbFight(g).warning).toBeGreaterThan(0);const health=g.player.health;step(g,{mx:1},100);expect(g.player.health).toBe(health);expect(g.player.pos.x).toBeGreaterThan(GB_START.x+3);
});
