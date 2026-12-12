// Lane C save audit on the earned campaign route (8 Dec 2026, approved Lane C persistence scope).
// The route below is a copy of tests/connected-campaign.test.ts (real simulated inputs from New Game to the epilogue).
// After every step that wrote the save, the saved bytes are loaded into a fresh Game and compared with the live game:
// nothing durable may be lost, a second reload must change nothing, and flag-derived world state must match.
// This is headless simulation play, not native input, rendering or device evidence.
import {it,expect} from 'vitest';
import {Game} from '../src/sim/game';
import {MemoryKV} from '../src/sim/save';
import {emptyInput,type SimInput} from '../src/sim/player';
import {Bot} from './bot';
import {SaveAudit} from './save-audit';
import {GB_HAUL,GB_ALIGNED,GB_UPPER} from '../src/sim/great-beyond';
import {GB_ANCHOR,GB_MANTLE,GB_TETHER,GB_DEFEATED,GB_CLAIM,GB_RECONCILED,GB_CREDITS} from '../src/sim/great-beyond-finale';

const audit=new SaveAudit();
it('verifies every save made on the earned New Game to epilogue route by loading it into a fresh game',()=>{
  const kv=new MemoryKV();let g=audit.watch(new Game(kv),kv),b=new Bot(g);
  const step=(input:Partial<SimInput>={},n=1)=>{for(let i=0;i<n;i++)g.step(1/60,{...emptyInput(),...input});};
  const move=(x:number,z:number)=>{for(let i=0;i<1800;i++){const dx=x-g.player.pos.x,dz=z-g.player.pos.z,d=Math.hypot(dx,dz);if(d<.25){step({},10);return;}step({mx:dx/d,mz:dz/d});}throw Error(`Blocked ${x},${z}: ${b.where()}`);};
  const use=(id:string)=>{b.brake();step();expect(g.prompt?.label,b.where()).toBe(g.level.doors.find(d=>d.id===id)!.label);step({interact:true});step({},12);};
  const mark=(name:string)=>console.log(`[campaign] ${name}: ${b.where()}`);
  const reload=()=>{g=audit.watch(new Game(kv),kv);expect(g.continueGame()).toBe(true);b=new Bot(g);};
  const pulse=()=>{b.brake();b.idle(1.3);b.press('ability');b.idle(.3);};
  const steam=(id:string,x:number)=>{b.brake();let n=0;while((g.hazardHot[id]||g.steamWarn(id)<1.2)&&n++<600)b.step();b.go(x,-50,{timeout:5,tol:.35});b.brake();};
  const crusher=(id:string,x:number)=>{b.brake();let previous=g.crusherOff[id];for(let n=0;n<600;n++){b.step();const now=g.crusherOff[id];if(previous>=-.9&&now<-.9){b.go(x,-59.9,{timeout:5,tol:.3});return;}previous=now;}throw Error(`No crusher opening ${id}`);};

  g.newGame();b.settle();b.idle(.5);
  expect([...g.bones].sort()).toEqual(['pelvis','ribcage']);
  b.go(-3.4,8.2);b.go(1.6,8,{timeout:6});
  b.go(9.3,8.2,{tol:.9,timeout:8,jumpIf:p=>p.p.pos.x>5.45&&p.p.pos.x<6.4&&p.p.grounded});b.settle();
  expect(g.bones.has('lumbar')).toBe(true);
  b.go(8.8,7);b.go(10,5.6);b.go(10,1.2);b.go(13,2.5,{tol:1.2});b.go(4.5,-8);b.rev(11,-8,1);b.go(10.6,-8,{tol:.9});b.idle(1);
  b.go(7,-8);b.go(7,-3);b.go(15,0);b.go(19.6,0);b.go(20.4,.2,{tol:.6});b.go(22,0,{tol:1.3});b.settle();
  expect(g.bones.has('sword')).toBe(true);b.go(21.4,2.3);b.go(24.2,.4,{tol:.4});b.press('attack',{mx:1});b.idle(.5);b.go(28.4,0,{tol:1});
  b.go(32.4,0,{tol:1});b.go(38,9);b.go(38,14.5,{timeout:20});b.go(38,20.4,{tol:1.2,timeout:25});b.go(38,25.4);b.settle();b.fightFrancis();mark('Francis');
  expect(g.bones.has('legs')).toBe(true);
  b.idle(.5);b.go(38,21.5);b.go(38,8);b.go(50,.4);b.go(55.5,0);b.go(57.4,0,{tol:.7});b.press('interact');b.ride('right');b.idle(.2);
  b.go(12,-50);b.go(11.4,-50);b.press('form');b.go(7,-50,{tol:.3});b.go(4.4,-50,{tol:.3});steam('steam_1',.8);steam('steam_2',-3.2);
  b.go(-3.6,-50);b.press('form');b.go(-7.5,-50,{timeout:4,jumpIf:p=>p.p.pos.x< -4.15&&p.p.grounded&&p.p.pos.y<15});
  b.go(-8,-50,{tol:1.2});b.go(-6.4,-52);b.go(-8,-54.3,{tol:.6});b.press('interact');b.go(-6,-57);b.go(-6,-59.9,{tol:.35});
  crusher('crusher_1',-10.1);crusher('crusher_2',-13.2);b.go(-14.5,-61.5);b.go(-23,-61.5);b.go(-31.5,-61.8,{tol:1.2});b.go(-30,-56);b.settle();b.fightBat();mark('Bat');
  reload();expect(g.bones.has('wing')).toBe(true);b.idle(1);
  b.go(-30,-57);b.go(-33,-46);b.go(-37.6,-40.4);b.go(-38.6,-38.8,{tol:.4});b.fly(-43.2,-37.2,{tol:1});b.go(-43.6,-36.4,{tol:.4});
  b.fly(-49,-22,{tol:1});b.go(-49,-22,{tol:1});b.go(-49.8,-20.6,{tol:.4});b.fly(-54,-11,{tol:1});b.go(-54,-11.2,{tol:1});b.go(-56.5,-6);b.settle();b.fightLilith();mark('Lilith');
  b.idle(.5);b.go(-65.6,.4);pulse();b.idle(1);b.go(-71.4,1.4,{tol:1.2});b.go(-77.9,-1.4,{timeout:16});pulse();b.idle(2.2);
  b.go(-81.5,0);b.go(-86.6,0,{tol:1.5,until:p=>p.g.mode==='complete'||p.g.sliceComplete});b.settle();expect(g.sliceComplete).toBe(true);g.continueExploring();
  b.go(-81,0);b.go(-72,.5);b.go(-66.4,-1.2,{tol:1.2});b.go(-58,0);b.go(-50.4,0);b.go(-24,0);b.go(-21,1.9);b.brake();b.press('interact');b.idle(1);
  expect(g.flags.has('lever_west')).toBe(true);b.go(-15,0);b.go(0,0);b.go(15,0);b.go(20,2.4);b.go(23,2.4);b.go(24.2,.4);b.go(28.4,0);b.go(32,0);b.go(50,0);b.go(55.5,0);b.go(57.4,0);b.go(57.1,-3.6,{tol:.35});b.brake();
  expect(g.prompt?.label).toBe('Board night post to Necropolis');b.press('interact');b.ride('left');mark('Night post');
  b.go(137,-60);b.go(137,-66);b.go(137,-83);b.go(142,-86);b.fly(155.4,-86,{tol:.8});b.brake();b.go(155.4,-86,{tol:.2});b.brake();b.press('interact');expect(g.flags.has('civic_roof'),b.where()).toBe(true);
  b.go(155,-78);b.go(155,-60);b.go(161,-60);b.go(161,-69);b.press('form');b.go(161,-80,{tol:.3});b.brake();b.press('interact');expect(g.flags.has('civic_canal')).toBe(true);
  b.go(161,-69);b.go(161,-60);b.press('form');b.go(146,-60);b.go(146,-69.15);use('civic_office_in');b.go(459,347.1,{tol:.3});b.brake();b.press('interact');b.settle();expect(g.flags.has('civic_permit')).toBe(true);
  b.go(460,355.9);use('civic_office_out');b.go(156,-67);b.go(161,-71);b.go(176.6,-71);b.go(176.6,-66.5);b.go(189,-66.5);use('wood_in');mark('Mourning Wood');
  b.go(299,-175.2);pulse();b.go(311,-168);pulse();b.go(313,-180);pulse();expect(g.flags.has('wood_root_walk')).toBe(true);
  b.go(311,-168);b.go(333,-168);b.go(335.9,-179.6);use('ac_wood_in');
  b.go(351,-213);b.go(351,-230);b.go(349,-230);b.go(365,-239);b.go(396,-258);b.go(408,-264);b.go(419,-276);b.go(422,-282);b.settle();expect(g.bones.has('arms')).toBe(true);mark('Original arms');
  b.go(419,-276);b.go(408,-264);b.go(396,-258);b.go(365,-239);b.go(349,-230);b.go(351,-213);b.go(342,-204);use('ac_wood_out');
  b.go(333,-168);b.go(311,-168);b.go(298,-168);b.go(291,-170);use('wood_out');b.go(176.6,-66.5);b.go(176.6,-71);b.go(160,-71);b.go(155,-71);b.go(155,-65);b.go(154,-60.5);use('gb_in');
  move(2021,235);move(2033,244);move(2036,246);step({form:true});move(2046,246);step({form:true});
  for(let i=0;i<700;i++){const p=g.player,dx=2056-p.pos.x,dz=250-p.pos.z,d=Math.hypot(dx,dz);if(p.grounded&&p.pos.y-p.r>4.8&&d<1.1)break;step({mx:dx/Math.max(1,d),mz:dz/Math.max(1,d),jumpHeld:true});}
  expect(g.player.pos.y-g.player.r).toBeCloseTo(5,1);move(2061,252.75);step({interact:true});expect(g.grips.hold?.id).toBe('gb_counterweight');
  for(let i=0;i<300&&!g.flags.has(GB_HAUL);i++)step({mz:1});expect(g.flags.has(GB_HAUL)).toBe(true);
  move(2064,258);move(2083,276);move(2086,278);step({ability:true});expect(g.flags.has(GB_ALIGNED)).toBe(true);move(2095,285);move(2109,288);move(2111,292);
  let high=false;const origin={...g.player.pos};
  for(let i=0;i<900;i++){const p=g.player;if(p.pos.y-p.r>=22)high=true;const target=high?{x:2118,z:298}:origin,dx=target.x-p.pos.x,dz=target.z-p.pos.z,d=Math.hypot(dx,dz);if(high&&p.grounded&&p.pos.y-p.r>=19.95&&d<1.3)break;step({mx:d>.05?dx/d:0,mz:d>.05?dz/d:0,jump:i===0,jumpHeld:!high||d>.4});}
  step({},10);expect(g.flags.has(GB_UPPER)).toBe(true);mark('Observatory');move(2122,296);use('gb_final_in');move(2215,414);step({interact:true});b.settle();
  move(2220,420);move(2230,420);step({form:true});step({mz:-1,charge:true},50);step({mz:-1},60);expect(g.flags.has(GB_ANCHOR)).toBe(true);
  move(2225,410);step({form:true});move(2213,402);move(2213,387);move(2212,383.75);step({interact:true});expect(g.grips.hold?.id).toBe('gb_mantle_handle');
  for(let i=0;i<300&&!g.flags.has(GB_MANTLE);i++)step({mz:1});expect(g.flags.has(GB_MANTLE)).toBe(true);
  move(2213,387);move(2213,402);move(2237,407);move(2244,399);high=false;
  for(let i=0;i<700;i++){const p=g.player;if(p.pos.y-p.r>10)high=true;const target=high?{x:2246,z:391}:{x:2244,z:399},dx=target.x-p.pos.x,dz=target.z-p.pos.z,d=Math.hypot(dx,dz);if(high&&p.grounded&&p.pos.y-p.r>7.9&&d<1)break;step({mx:d>.05?dx/d:0,mz:d>.05?dz/d:0,jump:i===0,jumpHeld:!high||d>.4});}
  expect(g.player.pos.y-g.player.r).toBeCloseTo(8,1);step({ability:true});expect(g.flags.has(GB_TETHER)).toBe(true);
  move(2243,389);move(2234,395);move(2233,401);move(2231.8,401);step({mx:-1},6);step({attack:true});step({},12);expect(g.flags.has(GB_DEFEATED)).toBe(true);
  expect(g.bones.has('skull')).toBe(false);step({interact:true});expect(g.flags.has(GB_CLAIM)).toBe(true);expect(g.bones.has('skull')).toBe(true);mark('Final skull');
  reload();step({interact:true});b.settle();expect(g.flags.has(GB_RECONCILED)&&g.flags.has(GB_CREDITS)).toBe(true);
  move(2243,409);use('gb_end_home');expect(g.zone).toBe('arena');expect(g.mode).toBe('play');mark('Big Finish epilogue');
  reload();expect(g.bones.has('skull')).toBe(true);expect(g.flags.has(GB_RECONCILED)).toBe(true);
  move(3,13);use('gb_end_return');expect(g.checkpointId).toBe('gb_cp_resolution');expect(g.defeated.size).toBe(3);
  audit.report();
  expect(audit.saves).toBeGreaterThan(50);
  expect(audit.unexpected().map(p=>`#${p.save} ${p.kind} ${p.where}: ${p.detail}`)).toEqual([]);
},180000);
