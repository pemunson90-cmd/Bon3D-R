import {it,expect} from 'vitest';
import {Player,emptyInput} from '../src/sim/player';
for(const state of ['dead','frozen','knocked'] as const) for(const airborne of [false,true]) {
 it(`discards buffered jump while ${state}, airborne=${airborne}`,()=>{
  const p=new Player(),events:string[]=[];p.grounded=!airborne;p.jumpBuf=.1;p.caps.add('airjump');
  if(state==='dead')p.health=0;if(state==='frozen')p.frozen=true;if(state==='knocked')p.knockT=.2;
  p.step(1/60,emptyInput(),[],e=>events.push(e));
  expect(events).not.toContain('jump');expect(events).not.toContain('flap');expect(p.jumpBuf).toBe(0);
  p.health=4;p.frozen=false;p.knockT=0;p.grounded=true;
  p.step(1/60,emptyInput(),[],e=>events.push(e));expect(events).not.toContain('jump');
 });
}
it('keeps normal, air jumps and buffered Poke working',()=>{
 const p=new Player(),events:string[]=[];p.grounded=true;p.caps.add('airjump');p.caps.add('thrust');
 const step=(a={})=>p.step(1/60,{...emptyInput(),...a},[],e=>events.push(e));
 step({jump:true,jumpHeld:true});expect(events).toContain('jump');
 step({jump:true,jumpHeld:true});expect(events).toContain('flap');
 p.thrustCd=.05;step({attack:true});expect(p.pokeQueued).toBe(true);
 for(let i=0;i<5;i++)step();expect(events.filter(e=>e==='thrust')).toHaveLength(1);
});
