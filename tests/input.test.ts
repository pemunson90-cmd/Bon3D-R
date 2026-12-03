// The input layer against a minimal fake DOM (no browser needed): edges that must not be lost between
// the fixed-step simulation and the camera, controller unplugging, and what the touch layout offers.
import { describe, it, expect, beforeEach } from 'vitest';
import { Input } from '../src/input/input';
import { touchButtons } from '../src/input/touch-layout';
import { Game } from '../src/sim/game';
import { MemoryKV } from '../src/sim/save';
import { emptyInput, Player } from '../src/sim/player';

class FakeEl {
  listeners: Record<string, ((e: any) => void)[]> = {};
  classList = { add() { }, remove() { }, toggle() { return false; }, contains() { return false; } };
  style: Record<string, string> = {}; className = ''; innerHTML = ''; children: FakeEl[] = [];
  firstElementChild = { textContent: '' };
  addEventListener(t: string, f: (e: any) => void) { (this.listeners[t] ??= []).push(f); }
  appendChild(c: FakeEl) { this.children.push(c); return c; }
  setPointerCapture() { }
  fire(t: string, e: any = {}) { for (const f of this.listeners[t] ?? []) f({ preventDefault() { }, stopPropagation() { }, ...e }); }
}
const btn = (pressed = false, value = pressed ? 1 : 0) => ({ pressed, value, touched: pressed });
function fakePad() { return { id: 'Fake pad', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => btn()) }; }

let win: FakeEl, doc: FakeEl & { createElement: () => FakeEl; hidden: boolean; pointerLockElement: unknown }, pads: (ReturnType<typeof fakePad> | null)[];
function boot(): Input {
  win = Object.assign(new FakeEl(), {visualViewport:new FakeEl()});
  doc = Object.assign(new FakeEl(), { createElement: () => new FakeEl(), hidden: false, pointerLockElement: null });
  pads = [];
  Object.defineProperty(globalThis, 'window', { value: win, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'document', { value: doc, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => pads }, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'getComputedStyle', { value: () => ({ getPropertyValue: () => '1' }), configurable: true, writable: true });
  return new Input(new FakeEl() as unknown as HTMLElement, new FakeEl() as unknown as HTMLElement);
}
const key = (code: string, down: boolean) => win.fire(down ? 'keydown' : 'keyup', { code, repeat: false, target: {} });

describe('input edges', () => {
  let input: Input;
  beforeEach(() => { input = boot(); });

  it('a re-centre press is still there for the camera after the simulation has taken its input', () => {
    key('KeyV', true);
    input.sim(0, 1);                                   // the frame loop builds simulation input first...
    expect(input.take('recenter')).toBe(true);          // ...and the camera asks afterwards
    expect(input.take('recenter')).toBe(false);         // once per press
  });
  it('simulation presses are edge-triggered once and holds persist', () => {
    key('Space', true);
    const a = input.sim(0, 1), b = input.sim(0, 1);
    expect([a.jump, a.jumpHeld, b.jump, b.jumpHeld]).toEqual([true, true, false, true]);
    key('Space', false);
    expect(input.sim(0, 1).jumpHeld).toBe(false);
  });
  it('stale lock presses do not pile up (lock is read as a hold, never as an edge)', () => {
    key('Tab', true); key('Tab', false); input.sim(0, 1);
    expect(input.take('lock')).toBe(false);
  });

  it('Tab selects menu rows in both directions without queuing boss lock, then still locks during play', () => {
    input.menuOpen = true;
    key('Tab', true);
    expect(input.takeUi().down).toBe(true);
    expect(input.lock).toBe(false); expect(input.take('lock')).toBe(false);
    win.fire('keydown', { code: 'Tab', shiftKey: true, target: {} });
    expect(input.takeUi().up).toBe(true);
    input.menuOpen = false;
    key('Tab', true);
    expect(input.lock).toBe(true);
    key('Tab', false);
    expect(input.lock).toBe(false);
  });

  it('menu navigation never queues movement or gameplay actions', () => {
    input.menuOpen = true;
    key('KeyW', true); key('Space', true); input.poll(1 / 60, 1);
    expect(input.takeUi()).toMatchObject({ up: true, confirm: true });
    expect(input.moveY).toBe(0);
    expect(input.sim(0, 1)).toMatchObject({ jump: false, jumpHeld: false });
  });
});

describe('controller', () => {
  let input: Input;
  beforeEach(() => { input = boot(); });

  it('unplugging a controller lets go of everything it was holding', () => {
    const pad = fakePad(); pads = [pad];
    pad.buttons[7] = btn(true); pad.buttons[0] = btn(true); pad.buttons[6] = btn(true);       // RT, A, LT held
    input.poll(1 / 60, 1);
    expect([input.isHeld('charge'), input.isHeld('jump'), input.lock]).toEqual([true, true, true]);
    pads = []; win.fire('gamepaddisconnected', { gamepad: pad });
    input.poll(1 / 60, 1);
    expect([input.isHeld('charge'), input.isHeld('jump'), input.lock]).toEqual([false, false, false]);
    expect(input.sim(0, 1).charge).toBe(false);
  });
  it('a controller that simply vanishes from the list (no event) is let go of as well', () => {
    const pad = fakePad(); pads = [pad]; pad.buttons[7] = btn(true);
    input.poll(1 / 60, 1); expect(input.isHeld('charge')).toBe(true);
    pads = [null];
    input.poll(1 / 60, 1);
    expect(input.isHeld('charge')).toBe(false);
  });
  it('keys held on the keyboard survive the controller being unplugged', () => {
    const pad = fakePad(); pads = [pad]; pad.buttons[7] = btn(true);
    key('ShiftLeft', true); input.poll(1 / 60, 1);
    pads = []; win.fire('gamepaddisconnected', { gamepad: pad }); input.poll(1 / 60, 1);
    expect(input.isHeld('charge')).toBe(true);
    key('ShiftLeft', false);
    expect(input.isHeld('charge')).toBe(false);
  });
  it('a controller button press is offered as a gesture (to start sound) once per press', () => {
    let n = 0; input.onGesture = () => { n++; };
    const pad = fakePad(); pads = [pad];
    input.poll(1 / 60, 1); expect(n).toBe(0);
    pad.buttons[0] = btn(true); input.poll(1 / 60, 1); input.poll(1 / 60, 1);
    expect(n).toBe(1);
  });
});

describe('touch layout', () => {
  const g = new Game(new MemoryKV());
  g.newGame(); for (let i = 0; i < 90; i++) { const s = emptyInput(); s.skip = i === 70; g.step(1 / 60, s); } g.events.length = 0;

  it('the button brakes from the start, revs once the torso can, and stays as a brake when standing (the motor brakes in either shape)', () => {
    expect(g.mode).toBe('play');
    const t0 = touchButtons(g);
    expect(t0.show.charge).toBe(true); expect(t0.labels.charge).toBe('BRAKE');      // no Lumbar Support yet: nothing to rev
    g.bones.add('lumbar'); g.repairDerived(); g.recomputeCaps();        // (state set directly)
    const t = touchButtons(g);
    expect(t.show.charge).toBe(true); expect(t.labels.charge).toBe('REV');
    g.bones.add('legs'); g.repairDerived(); g.recomputeCaps();          // (state set directly)
    expect(g.player.setForm('upright', g.cols)).toBe(true);
    const u = touchButtons(g);
    expect(u.show.charge).toBe(true); expect(u.labels.charge).toBe('BRAKE');
    expect(u.show.form).toBe(true);
  });
  it('only buttons that do something are offered', () => {
    const fresh = new Game(new MemoryKV()); fresh.newGame();
    const t = touchButtons(fresh);
    expect(t.show.attack).toBe(false); expect(t.show.ability).toBe(false); expect(t.show.form).toBe(false); expect(t.show.lock).toBe(false);
  });
});

describe('simultaneous touch gestures', () => {
  it('spends a late touch tap once and drops it on interruption', () => {
    const input = boot();
    const root = input.touchRoot as unknown as FakeEl;
    const button = root.children.find(x => x.className.includes('b-attack'))!;
    const tap = () => {
      button.fire('pointerdown', { pointerType: 'touch', pointerId: 2 });
      button.fire('pointerup', { pointerId: 2 });
    };
    const player = new Player();
    player.caps.add('thrust');
    const starts: number[] = [];
    for (let tick = 0; tick < 95; tick++) {
      if (tick === 0 || tick === 25 || tick === 57) tap();
      player.step(1 / 60, input.sim(0, 1), [], event => {
        if (event === 'thrust') starts.push(tick);
      });
      if (tick === 25 || tick === 57) expect(player.pokeQueued).toBe(true);
      if (tick === 58) player.knock(1, 0);
    }
    expect(starts).toEqual([0, 31]);
  });

  it('keeps movement and camera active while poking, and releases only the matching pointer', () => {
    const input = boot();
    const root = input.touchRoot as unknown as FakeEl;
    const move = root.children.find(x => x.className === 't-zone t-move')!;
    const look = root.children.find(x => x.className === 't-zone t-look')!;
    const poke = root.children.find(x => x.className.includes('b-attack'))!;
    move.fire('pointerdown', { pointerType: 'touch', pointerId: 1, clientX: 50, clientY: 300 });
    move.fire('pointermove', { pointerId: 1, clientX: 90, clientY: 280 });
    look.fire('pointerdown', { pointerType: 'touch', pointerId: 2, clientX: 450, clientY: 180 });
    look.fire('pointermove', { pointerId: 2, clientX: 465, clientY: 180 });
    poke.fire('pointerdown', { pointerType: 'touch', pointerId: 3 });
    input.poll(1 / 60, 1);
    const action = input.sim(0, 1);
    expect(action.attack).toBe(true); expect(action.mx).not.toBe(0); expect(input.lookX).toBeGreaterThan(0);
    poke.fire('pointerup', { pointerId: 2 });
    expect(input.isHeld('attack')).toBe(true);
    poke.fire('lostpointercapture', { pointerId: 3 });
    expect(input.isHeld('attack')).toBe(false);
    move.fire('lostpointercapture', { pointerId: 1 }); input.poll(1 / 60, 1);
    expect(input.moveX).toBe(0);
  });
});

describe('viewport interruption',()=>{
 for(const event of ['resize','orientationchange','visualViewport']) it(`drops old gestures and queued presses on ${event}`,()=>{
  const input=boot();
  // boot installs a viewport listener when supported; window resize remains the common fallback.
  const root=input.touchRoot as unknown as FakeEl;
  const move=root.children.find(x=>x.className==='t-zone t-move')!;
  const jump=root.children.find(x=>x.className.includes('b-jump'))!;
  move.fire('pointerdown',{pointerType:'touch',pointerId:1,clientX:50,clientY:300});
  move.fire('pointermove',{pointerId:1,clientX:90,clientY:280});
  jump.fire('pointerdown',{pointerType:'touch',pointerId:2});key('KeyW',true);
  input.poll(1/60,1);expect(input.moveY).not.toBe(0);
  (event==='visualViewport'?(win as any).visualViewport:win).fire(event==='visualViewport'?'resize':event);
  input.poll(1/60,1);expect(input.moveY).toBe(0);expect(input.sim(0,1)).toMatchObject({jump:false,jumpHeld:false});
  move.fire('pointermove',{pointerId:1,clientX:100,clientY:250});input.poll(1/60,1);expect(input.moveX).toBe(0);
  key('KeyW',false);key('KeyW',true);input.poll(1/60,1);expect(input.moveY).toBe(1);
 });
 it('requires a held pad to return neutral before resuming after resize',()=>{
  const input=boot(),pad=fakePad();pads=[pad];pad.axes[1]=-1;pad.buttons[0]=btn(true);input.poll(1/60,1);
  win.fire('resize');input.poll(1/60,1);expect(input.moveY).toBe(0);expect(input.sim(0,1)).toMatchObject({jump:false,jumpHeld:false});
  pad.axes[1]=0;pad.buttons[0]=btn(false);input.poll(1/60,1);
  pad.axes[1]=-1;pad.buttons[0]=btn(true);input.poll(1/60,1);expect(input.moveY).toBe(1);expect(input.sim(0,1).jump).toBe(true);
 });
});
