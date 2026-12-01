// Synthetic input-to-menu evidence only. The DOM stub has no layout or renderer.
// Browser, physical controller and Fold7 acceptance remain separate.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Input } from '../src/input/input';
import { UI, type App } from '../src/ui/ui';
import { Game } from '../src/sim/game';
import { MemoryKV } from '../src/sim/save';
import { defaultSettings } from '../src/ui/settings';
import type { AudioSys } from '../src/audio/audio';
import { FieldGuide } from '../src/orientation/guide';
import { openGuide } from '../src/orientation/view';

class ElementStub {
  listeners: Record<string, ((e: any) => void)[]> = {};
  children: ElementStub[] = [];
  className = ''; textContent = ''; id = ''; scrollTop = 0; clientHeight = 240;
  style: Record<string, any> = { setProperty() {} };
  private html = '';
  classList = {
    contains: (name: string) => this.className.split(' ').includes(name),
    add: (name: string) => { if (!this.classList.contains(name)) this.className += ' ' + name; },
    remove: (name: string) => { this.className = this.className.split(' ').filter(c => c !== name).join(' '); },
    toggle: (name: string, on?: boolean) => { const value = on ?? !this.classList.contains(name); value ? this.classList.add(name) : this.classList.remove(name); return value; },
  };
  set innerHTML(html: string) { this.html = html; this.children = []; }
  get innerHTML() { return this.html; }
  get firstElementChild() { return this.children[0] ?? new ElementStub(); }
  addEventListener(type: string, fn: (e: any) => void) { (this.listeners[type] ??= []).push(fn); }
  appendChild(child: ElementStub) { this.children.push(child); return child; }
  setPointerCapture() {} scrollIntoView() {} setAttribute() {}
  querySelector(selector: string): ElementStub | null {
    const match = (e: ElementStub) => selector.startsWith('.') ? e.classList.contains(selector.slice(1)) : selector.startsWith('#') && e.id === selector.slice(1);
    for (const child of this.children) { if (match(child)) return child; const found = child.querySelector(selector); if (found) return found; }
    return selector === 'i' ? new ElementStub() : null;
  }
  fire(type: string, event: object = {}) { for (const fn of this.listeners[type] ?? []) fn({ preventDefault() {}, stopPropagation() {}, ...event }); }
}

function harness(candidate = true) {
  const win = new ElementStub(), doc = Object.assign(new ElementStub(), { hidden: false, pointerLockElement: null, createElement: () => new ElementStub() });
  const pad = { id: 'synthetic Xbox layout', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0],
    buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  vi.stubGlobal('window', win); vi.stubGlobal('document', doc);
  vi.stubGlobal('navigator', { getGamepads: () => [pad] });
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '1' }));
  const touch = new ElementStub(), root = new ElementStub();
  const input = new Input(new ElementStub() as any, touch as any);
  const game = new Game(new MemoryKV()); game.newGame(); game.mode = 'play'; game.cutscene = null;
  game.player.pos = { x: 0, y: 0.5, z: 13 }; game.player.grounded = true;
  const guide = new FieldGuide(game);
  const app = { settings: defaultSettings(), resume: () => { ui.closeAll(); input.releaseAll(); input.clearPresses(); },
    pausePages: candidate ? [{ label: 'Field guide (optional)', open: () => openGuide(ui, game, guide, input) }] : undefined } as unknown as App;
  const ui = new UI(root as any, input, { sfx() {}, unlock: async () => {} } as unknown as AudioSys, app);
  input.onDevice = () => ui.refreshLabels();
  const frame = () => {
    input.poll(1 / 60, 1); const press = input.takeUi();
    if (!ui.menuOpen && press.pause) { input.releaseAll(); ui.showPause(game); }
    else ui.handle(press);
    input.clearPresses();
  };
  const key = (code: string) => { win.fire('keydown', { code, repeat: false, target: {} }); frame(); win.fire('keyup', { code }); frame(); };
  const button = (index: number) => { pad.buttons[index] = { pressed: true, value: 1 }; frame(); pad.buttons[index] = { pressed: false, value: 0 }; frame(); };
  const panel = () => root.querySelector('.panel')!;
  const title = () => panel()?.children[0]?.textContent;
  const tap = (text: string) => {
    const row = panel().children.find(c => c.classList.contains('btn') && c.textContent === text);
    expect(row, text).toBeDefined();
    win.fire('pointerdown', { pointerType: 'touch' }); row!.fire('pointerdown', { pointerType: 'touch' });
    expect(title()).toBeTruthy(); // Pointer down must not activate a row while a finger starts scrolling.
    win.fire('pointerup', { pointerType: 'touch' }); row!.fire('click', { pointerType: 'touch' }); frame();
  };
  return { win, root, touch, input, ui, game, guide, frame, key, button, tap, title, panel };
}
afterEach(() => vi.unstubAllGlobals());

describe('synthetic real input and menu paths', () => {
  it.each(['keyboard', 'controller', 'touch'] as const)('%s can opt in, read, scroll, back out and resume without a gameplay press leak', device => {
    const h = harness();
    const select = device === 'keyboard' ? () => h.key('Enter') : () => h.button(0);
    const down = device === 'keyboard' ? () => h.key('ArrowDown') : () => h.button(13);
    const back = device === 'keyboard' ? () => h.key('Escape') : () => h.button(1);
    if (device === 'touch') {
      h.touch.querySelector('.b-pause')!.fire('pointerdown', { pointerType: 'touch', pointerId: 1 }); h.frame();
      h.touch.querySelector('.b-pause')!.fire('pointerup', { pointerType: 'touch', pointerId: 1 }); h.frame();
      expect(h.title()).toBe('Paused'); h.tap('Field guide (optional)');
    } else {
      device === 'keyboard' ? h.key('Escape') : h.button(9);
      expect(h.title()).toBe('Paused'); down(); down(); select();
    }
    expect(h.title()).toBe('Field guide'); expect(h.guide.enabled).toBe(false);
    device === 'touch' ? h.tap('Start recording landmarks') : select();
    expect(h.guide.enabled).toBe(true); expect(h.guide.discovered.map(l => l.id)).toEqual(['crater']);
    device === 'touch' ? h.tap('1. The Big Finish crater') : select();
    expect(h.title()).toBe('The Big Finish crater');
    if (device !== 'touch') { down(); expect(h.panel().scrollTop).toBeGreaterThan(0); }
    device === 'touch' ? h.tap('Back') : back(); expect(h.title()).toBe('Field guide');
    if (device === 'touch') {
      h.tap('Stop recording (keep notes)'); expect(h.guide.enabled).toBe(false);
      h.tap('1. The Big Finish crater'); expect(h.title()).toBe('The Big Finish crater'); h.tap('Back');
    }
    device === 'touch' ? h.tap('Back') : back(); expect(h.title()).toBe('Paused');
    device === 'touch' ? h.tap('Resume') : back(); expect(h.ui.menuOpen).toBe(false);
    expect(h.input.take('jump')).toBe(false); expect(h.input.take('interact')).toBe(false); expect(h.input.take('attack')).toBe(false);
    expect(h.game.player.pos).toEqual({ x: 0, y: 0.5, z: 13 });
    expect(h.input.device).toBe(device === 'keyboard' ? 'kbm' : device === 'controller' ? 'pad' : 'touch');
  });

  it('leaves the default pause menu unchanged when the candidate extension is absent', () => {
    const h = harness(false); h.key('Escape');
    expect(h.panel().children.filter(c => c.classList.contains('btn')).map(c => c.textContent)).toEqual([
      'Resume', 'Bones & Memories', 'Controls', 'Options', 'Restart from checkpoint', 'Quit to title',
    ]);
  });

  it('updates device hints without replacing a row underneath an active touch', () => {
    const h = harness(); h.key('Escape'); h.key('ArrowDown'); h.key('ArrowDown'); h.key('Enter');
    expect(h.panel().querySelector('.foot')!.innerHTML).toContain('Enter');
    h.button(14); h.ui.update(h.game, 0, false);
    expect(h.panel().querySelector('.foot')!.innerHTML).toContain('D-pad');
    h.win.fire('pointerdown', { pointerType: 'touch' }); h.ui.update(h.game, 0, false);
    expect(h.panel().querySelector('.foot')!.innerHTML).toContain('D-pad');
    h.win.fire('pointerup', { pointerType: 'touch' }); h.ui.update(h.game, 0, false);
    expect(h.panel().querySelector('.foot')!.innerHTML).toContain('Swipe');
  });
});
