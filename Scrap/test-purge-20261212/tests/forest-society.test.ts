import {it,expect} from 'vitest';
import {Game} from '../src/sim/game';
import {MemoryKV,SAVE_KEY} from '../src/sim/save';
import {emptyInput} from '../src/sim/player';
import {Bot,DT} from './bot';
import {AC_NURSERY_GRIP,AC_UPPER_WATER,AC_NURSERY_DRAWN,AC_NURSERY_WATER,
  AC_CANOPY_RETURN,AC_PHIPPS_WALK,AC_PHIPPS_AIR,AC_CANOPY_REWARD} from '../src/sim/forest-society';

// Explicit prior-forest fixture. New resident quest flags/reward are always absent.
function arrival(arms=false) {
  const kv=new MemoryKV();
  kv.setItem(SAVE_KEY,JSON.stringify({schemaVersion:1,checkpointId:'ac_cp_landing',
    boneIds:['ribcage','pelvis','lumbar','sword','legs','wing','kissmark',...(arms?['arms']:[])],skillIds:[],
    defeatedBossIds:['francis','bat','lilith'],unlockedStationIds:['stationA','stationB','central','crypt'],
    collectedIds:[],loreIds:[],tutorialIds:[],flags:['rail_unlocked','civic_permit','wood_seed','wood_planted','wood_water','wood_root_walk','wood_crown'],
    sliceComplete:true,form:'upright',maxHealth:4,playTime:400}));
  const g=new Game(kv);expect(g.continueGame()).toBe(true);const b=new Bot(g);b.idle(.2);return {g,b,kv};
}
function outlet(b:Bot) {b.go(349,-230);b.go(348,-235);b.go(349.1,-240,{tol:.1});b.brake();b.press('interact');}
function highBank(b:Bot) {b.go(349,-230);b.go(365,-239);b.go(396,-258);b.go(405,-254);b.brake();}
function menuOption(g:Game,index:number) {
  // Ordinary menu input, bypassing Bot's generic auto-choose-first convenience.
  for(let i=0;i<22;i++)g.step(DT,emptyInput());
  for(let i=0;i<index;i++) {g.step(DT,{...emptyInput(),menuY:-1});g.step(DT,emptyInput());}
  g.step(DT,{...emptyInput(),interact:true});
}

it('meets a dry cast, frees Alf, earns arms, waters recipients and physically returns from the fork',()=>{
  const {g,b,kv}=arrival();
  b.go(345,-230);b.go(344,-232.6,{tol:.1});b.brake();b.press('interact');
  expect(g.dialogue?.lines[0].who).toBe('Mrs. Phipps');b.settle();
  outlet(b);expect(g.grips.hold).toBeNull();expect(g.flags.has(AC_NURSERY_DRAWN)).toBe(false);
  highBank(b);b.press('ability');expect(g.flags.has(AC_UPPER_WATER)).toBe(true);expect(g.flags.has(AC_NURSERY_WATER)).toBe(false);
  b.go(408,-264);b.go(419,-276);b.go(422,-282);b.settle();expect(g.bones.has('arms')).toBe(true);
  b.go(419,-276);b.go(408,-264);b.go(396,-258);b.go(365,-239);outlet(b);
  expect(g.grips.hold?.id).toBe(AC_NURSERY_GRIP.id);b.idle(2.2,{mx:-1});expect(g.flags.has(AC_NURSERY_WATER)).toBe(true);
  b.go(345,-237);b.go(358,-236);b.go(361,-241.2);b.brake();b.press('interact');
  expect(g.dialogue?.lines[0].who).toBe('Celia');expect(g.dialogue?.lines[0].text).toContain('crop breathe');b.settle();
  b.go(366,-244);b.brake();b.fly(345,-266,{second:false});
  expect(g.player.pos.y-g.player.r).toBeGreaterThan(12.4);
  b.go(340.5,-271);expect(g.collected.has(AC_CANOPY_REWARD)).toBe(true);
  b.go(342,-266);b.brake();b.press('interact');expect(g.flags.has(AC_CANOPY_RETURN)).toBe(true);
  b.go(343,-264);b.go(343,-244.2);b.go(339.7,-232);b.brake();b.press('interact');expect(g.mode).toBe('choice');
  menuOption(g,1);expect(g.flags.has(AC_PHIPPS_AIR)).toBe(true);expect(g.flags.has(AC_PHIPPS_WALK)).toBe(false);
  expect(g.level.rootWalks.find(w=>w.flag===AC_PHIPPS_WALK)!.col.on).toBe(false);
  b.go(342,-240);b.brake();b.fly(344,-266,{second:false});expect(g.player.pos.y-g.player.r).toBeGreaterThan(12.4);
  // Deliberately step off the fork. The lower hollow and its broad ramp recover the miss.
  b.go(359,-270);expect(g.player.pos.y).toBeLessThan(1);b.go(368,-258);b.go(368,-246);b.go(365,-239);
  b.go(349,-230);b.go(339.7,-232);b.brake();b.press('interact');menuOption(g,0);
  expect(g.flags.has(AC_PHIPPS_WALK)).toBe(true);expect(g.flags.has(AC_PHIPPS_AIR)).toBe(false);
  b.go(343,-244.2);b.go(343,-264);expect(g.player.pos.y-g.player.r).toBeGreaterThan(12.4);
  g.save();const loaded=new Game(kv);expect(loaded.continueGame()).toBe(true);
  for(const f of [AC_UPPER_WATER,AC_NURSERY_DRAWN,AC_NURSERY_WATER,AC_CANOPY_RETURN,AC_PHIPPS_WALK,'wood_root_walk'])expect(loaded.flags.has(f)).toBe(true);
  expect(loaded.flags.has(AC_PHIPPS_AIR)).toBe(false);expect(loaded.collected.has(AC_CANOPY_REWARD)).toBe(true);
  expect(loaded.grips.hold).toBeNull();expect(loaded.level.rootWalks.find(w=>w.flag===AC_PHIPPS_WALK)!.col.on).toBe(true);
  expect(b.deaths).toBe(0);console.log('AC forest motor: cast, Heart, real arms, haul, Wing, reward, brace, both choices, miss recovery, reload; '+b.where());
});

it('resets a released partial draw, keeps a full draw, and accepts the intake second',()=>{
  const {g,b,kv}=arrival(true);outlet(b);expect(g.grips.hold).not.toBeNull();b.idle(.45,{mx:-1});b.press('interact');
  expect(g.grips.amount(AC_NURSERY_GRIP)).toBeGreaterThan(.3);expect(g.flags.has(AC_NURSERY_DRAWN)).toBe(false);g.save();
  const loaded=new Game(kv);expect(loaded.continueGame()).toBe(true);const route=new Bot(loaded);route.idle(.2);
  expect(loaded.grips.amount(AC_NURSERY_GRIP)).toBe(0);expect(loaded.grips.hold).toBeNull();
  outlet(route);route.idle(2.2,{mx:-1});expect(loaded.flags.has(AC_NURSERY_DRAWN)).toBe(true);expect(loaded.flags.has(AC_NURSERY_WATER)).toBe(false);
  route.go(345,-237);highBank(route);route.press('ability');expect(loaded.flags.has(AC_NURSERY_WATER)).toBe(true);
  const again=new Game(kv);expect(again.continueGame()).toBe(true);expect(again.flags.has(AC_NURSERY_WATER)).toBe(true);
  expect(again.grips.amount(AC_NURSERY_GRIP)).toBe(4);expect(again.bones.has('skull')).toBe(false);
});
