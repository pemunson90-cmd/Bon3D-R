import {it,expect} from 'vitest';
import {Game} from '../src/sim/game';
import {MemoryKV,SAVE_KEY} from '../src/sim/save';
import {Bot} from './bot';
import {ROOT_CART,ROOT_DOCK,ROOT_LOADED} from '../src/sim/forest-rootyard';
it('folds into an occupied root ward, delivers the cart, opens both returns and retains the seated cargo',()=>{
  const kv=new MemoryKV();
  // Synthetic earlier anatomy/forest progress, with no Root Ward flag or reward.
  kv.setItem(SAVE_KEY,JSON.stringify({schemaVersion:1,checkpointId:'ac_cp_graft',boneIds:['ribcage','pelvis','lumbar','sword','legs','wing','kissmark','arms'],skillIds:[],defeatedBossIds:['francis','bat','lilith'],unlockedStationIds:['stationA','stationB','central','crypt'],collectedIds:['ac_bone_arms'],loreIds:[],tutorialIds:[],flags:['rail_unlocked','civic_permit','wood_seed','wood_planted','wood_water','wood_root_walk','wood_crown'],sliceComplete:true,form:'upright',maxHealth:4,playTime:400}));
  const g=new Game(kv);expect(g.continueGame()).toBe(true);const b=new Bot(g);b.idle(.2);
  b.go(426,-292);b.brake();b.press('interact');b.idle(.2);expect(g.zone).toBe('ac_rootyard');
  b.go(408,-342);b.press('form');b.go(408,-347.5);b.brake();b.press('form');expect(g.player.form).toBe('torso');
  b.go(408,-352);b.press('form');expect(g.player.form).toBe('upright');
  b.go(416,-367.1,{tol:.1});b.brake();b.press('interact');expect(g.dialogue?.lines[0].who).toBe('Hettie');b.settle();
  b.go(411,-362);b.push(ROOT_CART,'x',1,x=>x>432.5);expect(g.flags.has(ROOT_LOADED)).toBe(true);
  expect(g.blocks.find(q=>q.def.id===ROOT_CART)!.col.c).toEqual(ROOT_DOCK);
  b.go(433,-351);b.go(433,-343);expect(g.player.form).toBe('upright');
  b.go(433,-353);b.go(425,-362);b.go(425,-363);b.go(430,-370);expect(g.player.pos.y-g.player.r).toBeGreaterThan(5.5);
  b.go(437,-371);expect(g.collected.has('ac_funny_rootward')).toBe(true);
  b.go(437,-365);b.brake();b.press('interact');b.idle(.8);expect(g.zone).toBe('ac_grove');
  expect(g.player.pos.y-g.player.r).toBeGreaterThan(12.4);b.press('interact');b.idle(.2);expect(g.zone).toBe('ac_rootyard');
  g.save();const loaded=new Game(kv);expect(loaded.continueGame()).toBe(true);
  expect(loaded.flags.has(ROOT_LOADED)).toBe(true);expect(loaded.collected.has('ac_funny_rootward')).toBe(true);
  expect(loaded.blocks.find(q=>q.def.id===ROOT_CART)!.col.c).toEqual(ROOT_DOCK);expect(loaded.flags.has('wood_root_walk')).toBe(true);
  expect(b.deaths).toBe(0);console.log('Root Ward ordinary-input delivery, low form, tall exit, balcony, canopy return, Continue: '+b.where());
});
