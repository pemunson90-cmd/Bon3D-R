import {it,expect} from 'vitest';
import {Game} from '../src/sim/game';
import {MemoryKV,SAVE_KEY} from '../src/sim/save';
import {emptyInput} from '../src/sim/player';
import {AC_PRACTICE,AC_RETURN} from '../src/sim/arms-grove';
import {Bot} from './bot';

function priorForest() {
 const kv=new MemoryKV();
 kv.setItem(SAVE_KEY,JSON.stringify({schemaVersion:1,checkpointId:'cp_tributary',boneIds:['ribcage','pelvis','lumbar','sword','legs','wing','kissmark'],skillIds:[],defeatedBossIds:['francis','bat','lilith'],unlockedStationIds:['stationA','stationB','central','crypt'],collectedIds:[],loreIds:[],tutorialIds:[],flags:['rail_unlocked','civic_permit','wood_seed','wood_planted','wood_water','wood_root_walk','wood_crown'],sliceComplete:true,form:'upright',maxHealth:4,playTime:400}));
 const g=new Game(kv);expect(g.continueGame()).toBe(true);return {g,kv};
}

it('walks from the known crown bank, recovers arms, hauls twice and keeps the return through Continue',()=>{
 const {g,kv}=priorForest(),b=new Bot(g);b.idle(.2);
 b.go(311,-168);b.go(333,-168);b.go(335.9,-179.6);b.brake();b.press('interact');b.idle(.2);
 expect(g.zone).toBe('ac_grove');
 b.go(348,-213);b.brake();b.press('interact');expect(g.grips.hold).toBeNull();expect(g.flags.has(AC_RETURN)).toBe(false);
 b.go(351,-213);b.go(351,-230);b.go(349,-230);b.go(365,-239);b.go(396,-258);b.go(408,-264);b.go(419,-276);b.go(422,-282);b.settle();
 expect(g.bones.has('arms')).toBe(true);expect(g.skills.has('ac_grip')).toBe(true);expect(g.effectiveCaps().has('ac_grip')).toBe(true);expect(g.bones.has('skull')).toBe(false);
 b.go(426,-279);b.go(420,-285);b.go(417.35,-285);b.go(417.35,-287,{tol:.16});b.brake();b.press('interact');expect(g.grips.hold?.id).toBe('ac_graft_haul');
 b.idle(.7,{mx:-1});const speed=g.player.speedH();b.press('form',{mx:-1});
 expect(g.grips.hold).toBeNull();expect(g.player.form).toBe('torso');expect(g.player.speedH()).toBeGreaterThan(speed-.5);expect(g.skills.has('ac_grip')).toBe(true);expect(g.effectiveCaps().has('ac_grip')).toBe(false);
 b.brake();b.press('form');b.press('interact');expect(g.grips.hold?.id).toBe('ac_graft_haul');b.idle(2,{mx:-1});
 expect(g.flags.has(AC_PRACTICE)).toBe(true);
 b.go(409,-287);b.go(398,-287);b.go(395,-270);b.go(395,-259);b.go(399,-258);b.go(397,-258);b.go(365,-239);b.go(349,-230);b.go(351,-213);b.go(348,-213.25,{tol:.12});b.brake();b.press('interact');
 expect(g.grips.hold?.id).toBe('ac_landing_haul');b.idle(2.2,{mz:1});expect(g.flags.has(AC_RETURN)).toBe(true);
 b.go(354,-216);b.go(381,-216);b.go(385,-218);expect(g.collected.has('ac_funny_store')).toBe(true);
 b.go(391,-222);b.press('form');b.go(397,-222);b.brake();b.press('form');expect(g.player.form).toBe('torso');
 b.go(403,-222);b.press('form');b.go(423,-230);b.go(423,-270);b.go(419,-276);b.go(426,-279);b.brake();
 g.save();const saved=JSON.parse(kv.getItem(SAVE_KEY)!);expect(saved.schemaVersion).toBe(1);
 const loaded=new Game(kv);expect(loaded.continueGame()).toBe(true);
 for(const flag of [AC_PRACTICE,AC_RETURN,'wood_root_walk'])expect(loaded.flags.has(flag)).toBe(true);
 expect(loaded.bones.has('arms')).toBe(true);expect(loaded.collected.has('ac_funny_store')).toBe(true);expect(loaded.grips.hold).toBeNull();
 expect(loaded.level.rootWalks.filter(w=>[AC_PRACTICE,AC_RETURN].includes(w.flag)).every(w=>w.col.on)).toBe(true);
 console.log('AC motor route: crown entry, pre-arms denial, source, partial release with momentum, first draw, return draw, crossing, low store, Continue; '+b.where());
});

it('has unique identities and keeps old movement abilities when arms collapse',()=>{
 const {g}=priorForest();
 for(const group of [g.level.colliders.filter(c=>c.id.startsWith('ac_')),g.level.doors,g.level.checkpoints,g.level.collectibles,g.level.gripTargets])expect(new Set(group.map(x=>x.id)).size).toBe(group.length);
 g.acquireBone('arms');g.mode='play';g.card=null;
 const p=g.player;p.vel.x=8;p.vel.y=2;p.grounded=false;
 const old={...p.vel};expect(p.setForm('torso',g.cols)).toBe(true);expect(p.vel).toEqual(old);
 expect(p.caps.has('thrust')&&p.caps.has('charge')&&p.caps.has('heart')&&p.caps.has('airjump')).toBe(true);
 expect(g.effectiveCaps().has('ac_grip')).toBe(false);expect(p.setForm('upright',g.cols)).toBe(true);expect(p.vel).toEqual(old);
 g.step(1/60,{...emptyInput(),attack:true});expect(p.thrustT).toBeGreaterThan(0);
});
