import {expect,it} from 'vitest';
import {Game} from '../src/sim/game';
import {MemoryKV,SAVE_KEY,BACKUP_KEY} from '../src/sim/save';
it('a stale second game cannot replace newer primary or backup progress',()=>{
 const kv=new MemoryKV();const seed=new Game(kv);seed.newGame();
 const first=new Game(kv),stale=new Game(kv);first.continueGame();stale.continueGame();
 first.flags.add('synthetic_newer');expect(first.save()).toBe(true);
 const newer=[kv.getItem(SAVE_KEY),kv.getItem(BACKUP_KEY)];
 stale.flags.add('synthetic_stale');expect(stale.save()).toBe(false);
 expect([kv.getItem(SAVE_KEY),kv.getItem(BACKUP_KEY)]).toEqual(newer);
 expect(stale.saveFailed).toBe(true);
});

it('does not rearm stale writes after save queries or Continue',()=>{
 const kv=new MemoryKV(),a=new Game(kv);a.newGame();const b=new Game(kv);b.continueGame();a.flags.add('newer');a.save();
 expect(b.hasSave()).toBe(true);b.continueGame();expect(b.save()).toBe(false);
 expect(b.events.some(e=>e.t==='toast'&&e.text?.includes('Another tab'))).toBe(true);
 const fresh=new Game(kv);fresh.continueGame();fresh.flags.add('fresh');expect(fresh.save()).toBe(true);
});
it('protects backup-only external changes and blocks stale wipe',()=>{
 const kv=new MemoryKV(),a=new Game(kv);a.newGame();const original=kv.getItem(SAVE_KEY);kv.setItem(BACKUP_KEY,original+' ');
 expect(a.save()).toBe(false);a.wipeSave();expect(kv.getItem(SAVE_KEY)).toBe(original);expect(kv.getItem(BACKUP_KEY)).toBe(original+' ');
});
it('allows repeated owner saves and same-session new games',()=>{
 const kv=new MemoryKV(),a=new Game(kv);a.newGame();a.flags.add('one');expect(a.save()).toBe(true);a.flags.add('two');expect(a.save()).toBe(true);
 expect(JSON.parse(kv.getItem(BACKUP_KEY)!).flags).toContain('one');
 a.newGame();expect(a.saveFailed).toBe(false);
});

