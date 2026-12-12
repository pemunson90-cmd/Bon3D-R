import { describe, expect, it } from 'vitest';
import { MemoryKV, tributaryStorage, SAVE_KEY, BACKUP_KEY, loadSave } from '../src/sim/save';
import { loadSettings, saveSettings, SETTINGS_KEY } from '../src/ui/settings';
const preview='preview.', origin='source.';
const raw=(time=12)=>JSON.stringify({schemaVersion:1,checkpointId:'cp_yard',boneIds:['ribcage'],skillIds:[],defeatedBossIds:[],unlockedStationIds:[],collectedIds:[],loreIds:[],tutorialIds:[],flags:[],sliceComplete:false,form:'upright',maxHealth:4,playTime:time});
const boot=(kv:MemoryKV)=>tributaryStorage(kv,preview,origin);
describe('preview boot storage boundary',()=>{
  it('retries after an empty visit and an old ready marker',()=>{
    const kv=new MemoryKV();kv.setItem(preview+'profile.ready','1');
    expect(loadSave(boot(kv)).data).toBeNull();
    kv.setItem(origin+SAVE_KEY,raw());
    expect(loadSave(boot(kv)).data?.playTime).toBe(12);
    expect(kv.getItem(origin+SAVE_KEY)).toBe(raw());
  });
  it.each([SAVE_KEY,BACKUP_KEY])('preserves local ownership through valid %s',key=>{
    const kv=new MemoryKV();kv.setItem(preview+SAVE_KEY,'broken');kv.setItem(preview+key,raw(3));kv.setItem(origin+SAVE_KEY,raw(99));
    const before=[kv.getItem(preview+SAVE_KEY),kv.getItem(preview+BACKUP_KEY)];
    expect(loadSave(boot(kv)).data?.playTime).toBe(3);
    expect([kv.getItem(preview+SAVE_KEY),kv.getItem(preview+BACKUP_KEY)]).toEqual(before);
  });
  it('imports over invalid slots and preserves damaged bytes',()=>{
    const kv=new MemoryKV();kv.setItem(preview+SAVE_KEY,'broken');kv.setItem(preview+BACKUP_KEY,'{}');kv.setItem(origin+SAVE_KEY,raw());kv.setItem(origin+BACKUP_KEY,raw(11));
    const p=boot(kv);expect(loadSave(p).data?.playTime).toBe(12);
    expect(p.getItem('profile.preimport.'+SAVE_KEY)).toBe('broken');expect(p.getItem('profile.preimport.'+BACKUP_KEY)).toBe('{}');
  });
  it('uses source backup without mixing in base progress',()=>{
    const kv=new MemoryKV();kv.setItem(origin+SAVE_KEY,'broken');kv.setItem(origin+BACKUP_KEY,raw(11));kv.setItem(SAVE_KEY,raw(99));
    const p=boot(kv);expect(loadSave(p).data?.playTime).toBe(11);expect(p.getItem(SAVE_KEY)).toBeNull();
  });
  it('ignores invalid preferred source and retries a later valid base save',()=>{
    const kv=new MemoryKV();kv.setItem(origin+SAVE_KEY,'{}');expect(loadSave(boot(kv)).data).toBeNull();kv.setItem(SAVE_KEY,raw(5));expect(loadSave(boot(kv)).data?.playTime).toBe(5);
  });
  it('isolates inherited settings and keeps preview choices on later boots',()=>{
    const kv=new MemoryKV();const base=JSON.stringify({music:.23,sens:1.7});kv.setItem(SETTINGS_KEY,base);
    let p=boot(kv);const inherited=loadSettings({...p,getItem:k=>p.getItem(k)??kv.getItem(k)});expect(inherited.music).toBe(.23);inherited.music=.61;saveSettings(p,inherited);
    p=boot(kv);expect(loadSettings(p).music).toBe(.61);expect(kv.getItem(SETTINGS_KEY)).toBe(base);
  });
  it('handles denied storage without boot throwing',()=>{
    const denied={getItem(){throw Error('denied');},setItem(){throw Error('denied');},removeItem(){throw Error('denied');}};
    expect(()=>tributaryStorage(denied)).not.toThrow();expect(loadSave(tributaryStorage(denied)).data).toBeNull();
  });
});

it('selects the first valid paired source and skips a damaged preferred profile',()=>{
  const kv=new MemoryKV();kv.setItem('new.'+SAVE_KEY,'broken');kv.setItem('old.'+BACKUP_KEY,raw(17));kv.setItem(SAVE_KEY,raw(99));
  const p=tributaryStorage(kv,preview,['new.','old.']);expect(loadSave(p).data?.playTime).toBe(17);expect(p.getItem(SAVE_KEY)).toBeNull();
  expect(kv.getItem('new.'+SAVE_KEY)).toBe('broken');
});
it('does not merge independent source lanes or replace local progress on later boots',()=>{
  const kv=new MemoryKV();kv.setItem('quay.'+SAVE_KEY,raw(24));kv.setItem('region.'+SAVE_KEY,raw(80));
  const p=tributaryStorage(kv,preview,['quay.','region.']);expect(loadSave(p).data?.playTime).toBe(24);
  kv.setItem('region.'+SAVE_KEY,raw(100));expect(loadSave(tributaryStorage(kv,preview,['region.','quay.'])).data?.playTime).toBe(24);
});
