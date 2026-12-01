// UI event/state checks against a small fake page, with no browser, layout engine or device claims.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Input, DEFAULT_BINDINGS, type UiPress } from '../src/input/input';
import { UI, type App } from '../src/ui/ui';
import { defaultSettings, loadSettings, saveSettings } from '../src/ui/settings';
import { MemoryKV } from '../src/sim/save';
import type { AudioSys } from '../src/audio/audio';

class El {
  className = ''; id = ''; tagName: string; tabIndex = -1; scrollTop = 0; clientHeight = 300;
  children: El[] = []; attributes: Record<string, string> = {};
  listeners: Record<string, ((e: any) => void)[]> = {};
  style: any = { setProperty(name: string, value: string) { this[name] = value; } };
  private html = ''; private text = '';
  constructor(tag = 'div') { this.tagName = tag.toUpperCase(); }
  classList = {
    contains: (c: string) => this.className.split(' ').includes(c),
    add: (c: string) => { if (!this.classList.contains(c)) this.className += ' ' + c; },
    remove: (c: string) => { this.className = this.className.split(' ').filter(v => v !== c).join(' '); },
    toggle: (c: string, on = !this.classList.contains(c)) => { if (on) this.classList.add(c); else this.classList.remove(c); return on; },
  };
  set innerHTML(value: string) { this.html = value; this.text = ''; this.children = []; }
  get innerHTML() { return this.html; }
  set textContent(value: string) { this.text = value; this.html = ''; this.children = []; }
  get textContent(): string { return this.text + this.html.replace(/<[^>]*>/g, '') + this.children.map(c => c.textContent).join(' '); }
  get firstElementChild() { return this.children[0] ?? new El('span'); }
  setAttribute(k: string, v: string) { this.attributes[k] = v; }
  getAttribute(k: string) { return this.attributes[k]; }
  appendChild(el: El) { this.children.push(el); return el; }
  addEventListener(t: string, fn: (e: any) => void) { (this.listeners[t] ??= []).push(fn); }
  fire(t: string, props: any = {}) { for (const fn of this.listeners[t] ?? []) fn({ target: this, preventDefault() {}, stopPropagation() {}, ...props }); }
  querySelectorAll(selector: string): El[] {
    const matches = (el: El) => selector.startsWith('.') ? el.classList.contains(selector.slice(1)) : el.tagName.toLowerCase() === selector;
    return this.children.flatMap(c => [...(matches(c) ? [c] : []), ...c.querySelectorAll(selector)]);
  }
  querySelector(selector: string): El | null {
    const found = this.querySelectorAll(selector)[0];
    if (found) return found;
    // The UI only queries these decorative children of innerHTML during menu construction.
    if (selector === 'i' || selector === '.slider') { const child = new El(selector === 'i' ? 'i' : 'div'); child.className = selector.slice(1); return this.appendChild(child); }
    return null;
  }
  focus() { doc.activeElement = this; this.fire('focus'); }
  scrollIntoView() {}
  remove() {}
  setPointerCapture() {}
}

let win: El, doc: El & { activeElement: El | null }, root: El, input: Input, ui: UI;
let settings: ReturnType<typeof defaultSettings>, kv: MemoryKV, applySettings: ReturnType<typeof vi.fn>;
let pads: any[];
const u = (press: Partial<UiPress>): UiPress => ({ up: false, down: false, left: false, right: false, confirm: false, back: false, pause: false, ...press });
const key = (code: string, repeat = false) => { win.fire('keydown', { code, repeat }); ui.handle(input.takeUi()); win.fire('keyup', { code }); };
const panel = () => root.querySelector('.panel')!;
const row = (label: string) => panel().querySelectorAll('.item').find(el => el.getAttribute('aria-label')?.startsWith(label))!;
const click = (label: string) => { const el = row(label); expect(el, label).toBeDefined(); el.fire('click'); };
const keyboard = () => { ui.showControls(); click('Keyboard & mouse'); };
const focused = () => panel().querySelector('.focus');

beforeEach(() => {
  win = new El(); root = new El(); pads = [];
  doc = Object.assign(new El(), { activeElement: null as El | null, createElement: (tag: string) => new El(tag), hidden: false, pointerLockElement: null });
  vi.stubGlobal('window', Object.assign(win, { innerWidth: 896, innerHeight: 414 }));
  vi.stubGlobal('document', doc);
  vi.stubGlobal('navigator', { getGamepads: () => pads });
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '1' }));
  input = new Input(new El() as unknown as HTMLElement, new El() as unknown as HTMLElement);
  settings = defaultSettings(); kv = new MemoryKV();
  applySettings = vi.fn(() => { input.bindings = settings.bindings; saveSettings(kv, settings); });
  const app = { settings, applySettings, gfx: { backend: 'fake', three: '187', adapter: '' }, canFullscreen: () => false } as unknown as App;
  ui = new UI(root as unknown as HTMLElement, input, { sfx() {}, unlock: async () => {} } as unknown as AudioSys, app);
  input.onDevice = () => ui.refreshLabels();
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('controls menus', () => {
  it('offers every device without requiring that device and keeps help stable while inputs change', () => {
    input.device = 'touch'; ui.showControls();
    expect(focused()?.textContent).toBe('Touch');
    click('Xbox controller');
    expect(panel().textContent).toContain('LT (hold)');
    expect(panel().textContent).toContain('R3');
    expect(panel().getAttribute('aria-label')).toBe('Xbox controller');
    key('ArrowUp');
    expect(panel().getAttribute('aria-label')).toBe('Xbox controller');
    click('Back'); click('Touch');
    expect(panel().textContent).toContain('CAM');
    expect(panel().textContent).toContain('REV / BRAKE');
    expect(panel().textContent).toContain('separate fingers');
    click('Back'); click('Keyboard & mouse');
    expect(row('Jump').textContent).toContain('Space');
    expect(settings.bindings).toEqual(DEFAULT_BINDINGS);
  });

  it('keeps real focus, the selected row and slider/switch values together for keys and controller navigation', () => {
    ui.showOptions();
    expect(doc.activeElement).toBe(focused());
    expect(focused()?.getAttribute('role')).toBe('slider');
    key('ArrowRight');
    expect(settings.music).toBe(0.8);
    expect(focused()?.getAttribute('aria-valuenow')).toBe('0.8');
    key('Tab');
    expect(focused()?.getAttribute('aria-label')).toBe('Sound effects');
    win.fire('keydown', { code: 'Tab', shiftKey: true }); ui.handle(input.takeUi());
    expect(focused()?.getAttribute('aria-label')).toBe('Music');
    ui.handle(u({ down: true }));
    expect(doc.activeElement).toBe(focused());
    expect(panel().querySelectorAll('.item').filter(el => el.tabIndex === 0)).toHaveLength(1);
    click('Invert camera Y');
    expect(focused()?.getAttribute('role')).toBe('switch');
    expect(focused()?.getAttribute('aria-checked')).toBe('true');
    ui.closeAll();
    expect(input.menuOpen).toBe(false);
  });

  it('reports a conflicting key swap, persists both actions, and preserves other saved settings', () => {
    settings.music = 0.3; settings.touchScale = 1.3;
    keyboard(); click('Jump');
    expect(panel().textContent).toContain('Press a key');
    expect(panel().textContent).toContain('currently Space');
    key('KeyF');
    expect(settings.bindings.jump).toEqual(['KeyF']);
    expect(settings.bindings.attack).toEqual(['Space']);
    expect(panel().textContent).toContain('Space to F');
    expect(panel().textContent).toContain('F to Space');
    expect(root.querySelector('.sr-only')?.textContent).toContain('F to Space');
    expect(loadSettings(kv)).toEqual(settings);
    expect(doc.activeElement).toBe(row('Jump'));
    expect(input.captureKey).toBeNull();
    expect(input.sim(0, 1).attack).toBe(false);
  });

  it('ignores the held activation key and cancels without saving via Escape, pointer or controller B', () => {
    keyboard(); key('Enter');
    key('Enter', true);
    expect(input.captureKey).not.toBeNull();
    key('Escape');
    expect(panel().textContent).toContain('Key change cancelled');
    click('Jump'); click('Cancel key change');
    click('Jump');
    pads = [{ connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === 1, value: i === 1 ? 1 : 0 })) }];
    input.poll(1 / 60, 1); ui.handle(input.takeUi());
    expect(input.captureKey).toBeNull();
    expect(settings.bindings).toEqual(DEFAULT_BINDINGS);
    expect(applySettings).not.toHaveBeenCalled();
  });

  it('keeps the existing Escape assignment for Pause explicit and confirms default restoration', () => {
    keyboard(); click('Pause');
    expect(panel().textContent).toContain('Esc assigns Escape to Pause');
    key('Escape');
    expect(settings.bindings.pause).toEqual(['Escape']);
    expect(panel().textContent).toContain('Esc / P to Esc');
    click('Reset keys to defaults');
    expect(loadSettings(kv).bindings).toEqual(DEFAULT_BINDINGS);
    expect(panel().textContent).toContain('Keyboard defaults restored');
  });

  it('lets the controller scroll a long help page and return without changing mappings', () => {
    input.device = 'pad'; ui.showControls(); ui.handle(u({ confirm: true }));
    expect(panel().getAttribute('aria-label')).toBe('Xbox controller');
    expect(panel().scrollTop).toBe(0);
    ui.handle(u({ down: true }));
    expect(panel().scrollTop).toBe(150);
    ui.handle(u({ back: true }));
    expect(panel().getAttribute('aria-label')).toBe('Controls');
    expect(focused()?.textContent).toBe('Xbox controller');
    expect(settings.bindings).toEqual(DEFAULT_BINDINGS);
  });
});
