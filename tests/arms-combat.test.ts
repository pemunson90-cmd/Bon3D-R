import { it, expect } from 'vitest';
import * as THREE from 'three/webgpu';
import { Game } from '../src/sim/game';
import { Player, emptyInput } from '../src/sim/player';
import { AC_BACKHAND, backhandStrike } from '../src/sim/arms-combat';
import { makeBox } from '../src/sim/colliders';
import { MemoryKV, SAVE_KEY } from '../src/sim/save';
import { PlayerView } from '../src/render/characters';
import { touchButtons } from '../src/input/touch-layout';

it('keeps Poke first, offers one earned upright Backhand, and makes late presses ordinary Pokes', () => {
  const run = (arms: boolean, upright: boolean, presses: number[]) => {
    const p = new Player(); p.caps.add('thrust');
    if (arms) p.caps.add('ac_backhand');
    if (upright) p.setForm('upright', [], true);
    const starts: string[] = [];
    for (let tick = 0; tick < 80; tick++) { p.step(1/60,
      {...emptyInput(), attack: presses.includes(tick)}, [], id => {
        if (id === 'thrust' || id === 'ac_backhand') starts.push(id);
      });
      if(tick===57 && presses.includes(tick)) {expect(p.pokeQueued).toBe(true);expect(p.attackLabel).toBe('POKE');}
    }
    return starts;
  };
  expect(run(true, true, [0,25,57])).toEqual(['thrust','ac_backhand','thrust']);
  expect(run(true, true, [0,55])).toEqual(['thrust','thrust']);
  expect(run(false, true, [0,25])).toEqual(['thrust','thrust']);
  expect(run(true, false, [0,25])).toEqual(['thrust','thrust']);
});

it('cancels the pending or active hand strike on interrupted play and restores its skill from owned arms', () => {
  for (const interrupt of [
    (p: Player) => p.cancelPendingPoke(),
    (p: Player) => p.knock(1,0),
    (p: Player) => p.teleport(2,1,2),
    (p: Player) => p.setForm('torso',[],true),
  ]) {
    const p = new Player(); p.caps.add('thrust').add('ac_backhand'); p.setForm('upright',[],true);
    for (let tick=0;tick<=25;tick++) p.step(1/60,{...emptyInput(),attack:tick===0||tick===25},[],()=>{});
    expect(p.pokeQueued && p.backhandReady).toBe(true);
    interrupt(p); expect(p.pokeQueued || p.backhandReady).toBe(false);
    const active = new Player();active.caps.add('thrust').add('ac_backhand');active.setForm('upright',[],true);
    for(let tick=0;tick<=31;tick++)active.step(1/60,{...emptyInput(),attack:tick===0||tick===25},[],()=>{});
    expect(active.strikeKind).toBe('backhand');interrupt(active);expect(active.thrustT).toBe(0);
  }
  // Explicit legacy arms fixture: acquisition remains the owner of both restored memories.
  const g=new Game(),kv=new MemoryKV();g.newGame();g.bones.add('arms').add('legs').add('sword');g.recomputeCaps();
  const save=g.serialize();save.checkpointId='ac_cp_graft';save.skillIds=['ac_grip'];save.form='upright';
  kv.setItem(SAVE_KEY,JSON.stringify(save));const loaded=new Game(kv);expect(loaded.continueGame()).toBe(true);
  expect(loaded.skills.has('ac_backhand')).toBe(true);expect(loaded.effectiveCaps().has('ac_backhand')).toBe(true);
  loaded.player.step(1/60,{...emptyInput(),attack:true},[],()=>{});
  expect(touchButtons(loaded).labels.attack).toBe('BACKHAND');
  expect(loaded.player.strikeKind).toBe('poke');expect(loaded.player.pokeQueued).toBe(false);
});

it('hits a nearby side target with the hand phase, respects walls, and leaves brambles for the sword', () => {
  // Synthetic isolated collision room. Normal Attack input drives both strikes.
  const run=(kind:'enemy'|'crate'|'bramble',wall=false)=>{
    const g=new Game();g.newGame();g.mode='play';g.cutscene=null;g.aimAssist=false;
    g.bones.add('sword').add('legs').add('arms');g.repairDerived();g.recomputeCaps();
    g.cols=[makeBox('ac_test_floor',120,-1,120,20,1,20,'stone')];g.level.crates=[];g.level.gongs=[];
    const p=g.player;p.teleport(120,.5,120,0);p.setForm('upright',g.cols);p.grounded=true;
    for(const e of g.enemies)e.alive=false;
    const enemy=g.enemies[0],hits:number[]=[];
    for(let tick=0;tick<55;tick++){
      if(tick===25){
        const pos={x:p.pos.x+.98,y:0,z:p.pos.z+.1};
        if(kind==='enemy') {enemy.pos=pos;enemy.def={...enemy.def,home:{...pos},needFlag:undefined};enemy.alive=true;enemy.state='stun';enemy.t=10;}
        else {const col=makeBox('ac_test_target',pos.x,.6,pos.z,.18,.6,.18,kind);g.cols.push(col);g.level.crates.push({id:col.id,col,kind,home:{...col.c}});}
        if(wall)g.cols.push(makeBox('ac_test_wall',p.pos.x+.6,1,p.pos.z,.02,1,2,'stone'));
      }
      g.events.length=0;g.step(1/60,{...emptyInput(),attack:tick===0||tick===25});
      if(g.events.some(e=>e.t==='pokehit'))hits.push(tick);
      if(tick===31)expect(enemy.alive || kind!=='enemy').toBe(true);
    }
    return {g,hits};
  };
  const open=run('enemy');expect(open.hits).toHaveLength(1);expect(open.hits[0]).toBeGreaterThan(31);
  expect(run('enemy',true).hits).toEqual([]);
  expect(run('crate').g.broken.has('ac_test_target')).toBe(true);
  expect(run('bramble').g.broken.has('ac_test_target')).toBe(false);
});

it('places the rendered right-hand knuckles at the shared striking point', () => {
  const g=new Game();g.newGame();g.mode='play';g.cutscene=null;g.bones.add('arms').add('legs').add('sword');g.recomputeCaps();
  const p=g.player;p.setForm('upright',[],true);p.pos={x:3,y:.4,z:6};p.prev={...p.pos};p.yaw=.7;p.strikeKind='backhand';
  const material=new THREE.MeshBasicMaterial({vertexColors:true});const view=new PlayerView({vc:material,vc2:material,glow:material});
  for(const fraction of [.15,.4,.65,.9]){
    p.thrustT=AC_BACKHAND.duration*(1-fraction);view.update(g,1/60,1,0);view.root.updateMatrixWorld(true);
    const actual=view.arms.find(a=>a.side>0)!.hand.localToWorld(new THREE.Vector3(0,-.05,0));
    const expected=backhandStrike(p.pos,p.yaw,p.thrustT).center;
    expect(actual.distanceTo(new THREE.Vector3(expected.x,expected.y,expected.z))).toBeLessThan(.00001);
  }
});
