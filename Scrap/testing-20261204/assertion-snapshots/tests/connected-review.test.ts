import {it,expect} from 'vitest';
import {Game} from '../src/sim/game';
import {MemoryKV,SAVE_KEY} from '../src/sim/save';
import {buildLevel} from '../src/sim/level';
import {audioCue} from '../src/audio/mix';

it('retains both expansions and unique progress identities in one level',()=>{
 const l=buildLevel();
 for(const group of [l.doors,l.checkpoints,l.collectibles,l.activities])expect(new Set(group.map(x=>x.id)).size).toBe(group.length);
 expect(l.collectibles.filter(x=>x.type==='fragment'&&!/^(ac_|ck_|hn_)/.test(x.id))).toHaveLength(42);
 for(const id of ['bank_in','bank_lift','wood_in','wood_out','industrial_in','industrial_freight_back'])expect(l.doors.some(x=>x.id===id)).toBe(true);
 expect(l.gates.some(x=>x.id==='quay_stair_gate')).toBe(true);
 expect(l.activities.some(x=>x.name==='Plot Inspection')).toBe(true);
});
it('restores factory and quay flags together without granting a town favor',()=>{
 const kv=new MemoryKV();
 const flags=['rail_unlocked','civic_permit','wood_seed','wood_planted','wood_water','wood_root_walk','wood_crown','wood_quay_walk','latch:crypt_book_scale','quay_stair_open','industrial_rotor','industrial_clutch','industrial_yard_freight','industrial_service','industrial_airflow'];
 kv.setItem(SAVE_KEY,JSON.stringify({schemaVersion:1,checkpointId:'cp_counting_roof',boneIds:['ribcage','pelvis','sword','legs','wing','kissmark'],skillIds:[],defeatedBossIds:['francis','bat','lilith'],unlockedStationIds:['stationA','stationB','central','crypt'],collectedIds:['quay_bookrest_fragment'],loreIds:[],tutorialIds:[],flags,sliceComplete:true,form:'upright',maxHealth:4,playTime:400}));
 let g=new Game(kv);expect(g.continueGame()).toBe(true);expect(g.checkpointId).toBe('cp_counting_roof');
 for(const flag of flags)expect(g.flags.has(flag)).toBe(true);
 expect(g.level.rootWalks.filter(x=>flags.includes(x.flag)).every(x=>x.col.on)).toBe(true);expect(g.localFavors()).toBe(0);
 g.save();g=new Game(kv);expect(g.continueGame()).toBe(true);expect(g.flags.has('industrial_airflow')).toBe(true);expect(g.collected.has('quay_bookrest_fragment')).toBe(true);
});
it('preserves boss and rail priority over the new factory music alias',()=>{
 const scene={title:false,menu:false,mode:'play',zone:'industrial',boss:null,reunited:false};
 expect(audioCue(scene).track).toBe('works');expect(audioCue({...scene,boss:'francis'}).track).toBe('boss_francis');expect(audioCue({...scene,mode:'rail'}).track).toBe('rail');
});
