import {it,expect} from 'vitest';
import {Game} from '../src/sim/game';
import {MemoryKV,SAVE_KEY} from '../src/sim/save';
import {emptyInput,type SimInput} from '../src/sim/player';
import {v3,type V3} from '../src/sim/math';
import {surfaceBelow,sphereBlocked} from '../src/sim/colliders';
import {GB_CITY,GB_HAUL,GB_ALIGNED,GB_UPPER,GB_CANTEEN,GB_LENS,GB_FLOAT,GB_UPPER_PAD} from '../src/sim/great-beyond';
import {GB_ANCHOR,GB_MANTLE,GB_TETHER} from '../src/sim/great-beyond-finale';
const dt=1/60;
// Conditional regional fixture, not evidence of a full start-to-ending playthrough.
function fixture(cp='cp_central') {
  const kv=new MemoryKV();kv.setItem(SAVE_KEY,JSON.stringify({schemaVersion:1,checkpointId:cp,boneIds:['ribcage','pelvis','lumbar','sword','legs','arms','wing','kissmark'],skillIds:[],defeatedBossIds:['francis','bat','lilith'],unlockedStationIds:['stationA','central','crypt'],collectedIds:['quay_bookrest_fragment'],loreIds:[],tutorialIds:[],flags:['rail_unlocked','civic_permit'],sliceComplete:true,form:'upright',maxHealth:4,playTime:500}));
  const g=new Game(kv);expect(g.continueGame()).toBe(true);return {g,kv};
}
function step(g:Game,input:Partial<SimInput>={},n=1){for(let i=0;i<n;i++)g.step(dt,{...emptyInput(),...input});}
function move(g:Game,to:V3,n=1800){for(let i=0;i<n;i++){const dx=to.x-g.player.pos.x,dz=to.z-g.player.pos.z,d=Math.hypot(dx,dz);if(d<.27){step(g,{},12);return;}step(g,{mx:dx/d,mz:dz/d});}throw Error(`Blocked ${JSON.stringify(to)} from ${JSON.stringify(g.player.pos)}`);}
function door(g:Game,id:string){step(g);expect(g.prompt?.label).toBe(g.level.doors.find(d=>d.id===id)!.label);step(g,{interact:true});step(g,{},15);}
function fly(g:Game,to:V3,minFeet:number,startJump=false,n=900){
  let high=false;const origin={...g.player.pos};
  for(let i=0;i<n;i++){
    const p=g.player;if(p.pos.y-p.r>=minFeet+2)high=true;
    const target=high?to:origin,dx=target.x-p.pos.x,dz=target.z-p.pos.z,d=Math.hypot(dx,dz);
    if(high&&p.grounded&&p.pos.y-p.r>=minFeet-.05&&d<1.3)return;
    step(g,{mx:d>.05?dx/d:0,mz:d>.05?dz/d:0,jump:startJump&&i===0,jumpHeld:!high||d>.4});
  }
  throw Error(`No air landing ${JSON.stringify(to)} from ${JSON.stringify(g.player.pos)}`);
}
it('uses the supported public seam, low tube, real launch, arms haul, Heart instrument, Wing landing and earned return with saved outcomes',()=>{
  let {g,kv}=fixture();move(g,v3(151,0,-58));move(g,GB_CITY);door(g,'gb_in');
  expect(g.zone).toBe('gb_observatory');move(g,v3(2021,0,235));move(g,v3(2033,2,244));move(g,v3(2036,2,246));step(g,{form:true});
  move(g,v3(2046,2,246));step(g,{form:true});
  for(let i=0;i<700;i++) {const p=g.player,dx=2056-p.pos.x,dz=250-p.pos.z,d=Math.hypot(dx,dz);if(p.grounded&&p.pos.y-p.r>4.8&&d<1.1)break;step(g,{mx:dx/Math.max(1,d),mz:dz/Math.max(1,d),jumpHeld:true});}
  expect(g.player.pos.y-g.player.r,JSON.stringify(g.player.pos)).toBeCloseTo(5,1);
  move(g,v3(2061,5,252.75));step(g,{interact:true});expect(g.grips.hold?.id).toBe('gb_counterweight');
  for(let i=0;i<300&&!g.flags.has(GB_HAUL);i++)step(g,{mz:1});expect(g.flags.has(GB_HAUL)).toBe(true);
  move(g,v3(2064,5,258));move(g,v3(2083,11,276));move(g,GB_LENS);step(g,{ability:true});expect(g.flags.has(GB_ALIGNED)).toBe(true);
  move(g,v3(2095,11,285));move(g,v3(2109,11,288));move(g,GB_FLOAT);fly(g,GB_UPPER_PAD,20,true);
  step(g,{},10);expect(g.flags.has(GB_UPPER)).toBe(true);move(g,v3(2119,20,299));door(g,'gb_upper_home');expect(g.checkpointId).toBe('gb_cp_home_high');
  g=new Game(kv);expect(g.continueGame()).toBe(true);expect(g.flags.has(GB_HAUL)&&g.flags.has(GB_ALIGNED)&&g.flags.has(GB_UPPER)).toBe(true);expect(g.collected.has('quay_bookrest_fragment')).toBe(true);
  move(g,v3(2005,8,242));door(g,'gb_home_upper');expect(g.checkpointId).toBe('gb_cp_upper');
},30000);
it('breaks the canteen stopper by actual torso Rev and preserves its working draft; every authored arrival has support and upright clearance',()=>{
  let {g,kv}=fixture('gb_cp_canteen');move(g,v3(2032.3,-3,273));step(g,{form:true});move(g,v3(2036,-3,273));step(g,{mx:1,charge:true},50);step(g,{mx:1},70);
  expect(g.flags.has('broken:gb_oven_plug'),JSON.stringify(g.player.pos)).toBe(true);expect(g.flags.has(GB_CANTEEN)).toBe(true);
  g=new Game(kv);expect(g.continueGame()).toBe(true);expect(g.flags.has(GB_CANTEEN)).toBe(true);
  // The finale posts (added later) stand on floors that its own phase flags raise; earn those as well.
  for(const flag of [GB_HAUL,GB_ALIGNED,GB_UPPER,GB_ANCHOR,GB_MANTLE,GB_TETHER])g.flags.add(flag);
  for(const w of g.level.rootWalks)if(g.flags.has(w.flag))w.col.on=true;
  const landings=[...g.level.doors.filter(d=>d.id.startsWith('gb_')).map(d=>({id:d.id,p:d.to})),...g.level.checkpoints.filter(c=>c.id.startsWith('gb_')).map(c=>({id:c.id,p:c.pos}))];
  for(const {id,p}of landings){expect(surfaceBelow(g.cols,p.x,p.y+.1,p.z,.3),id).toBeCloseTo(p.y,1);expect(sphereBlocked(g.cols,p.x,p.y+1.44,p.z,.4),id).toBe(false);}
});
