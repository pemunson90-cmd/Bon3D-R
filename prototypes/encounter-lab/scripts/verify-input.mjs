import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { root, vite } from './local-tools.mjs';

// This is a minimal event/DOM fixture, not a browser or visual/device observation.
class Hub {
  listeners = new Map(); parent = null;
  addEventListener(type, fn) { const list = this.listeners.get(type) || []; list.push(fn); this.listeners.set(type, list); }
  emit(type, fields = {}) {
    const event = { target: this, type, defaultPrevented: false, stopped: false, code: '', repeat: false, shiftKey: false,
      preventDefault() { this.defaultPrevented = true; }, stopPropagation() { this.stopped = true; }, ...fields };
    this.bubble(event); return event;
  }
  bubble(event) { for (const callback of this.listeners.get(event.type) || []) callback(event); if (!event.stopped && this.parent) this.parent.bubble(event); }
}
class Element extends Hub {
  children = []; hidden = false; disabled = false; options = []; selectedIndex = 0; clickCount = 0; attributes = {};
  style = { setProperty() {}, getPropertyValue() { return '1'; } };
  classList = { add() {}, remove() {}, toggle() {} };
  constructor(tag = 'div') { super(); this.tagName = tag.toUpperCase(); }
  appendChild(child) { this.children.push(child); child.parent = this; return child; }
  set innerHTML(html) { this.html = html; if (html.startsWith('<span>')) this.appendChild(new Element('span')); }
  get firstElementChild() { return this.children[0]; }
  setAttribute(name, value) { this.attributes[name] = value; }
  setPointerCapture() {}
  getClientRects() { if (this.hidden || this.parent instanceof Element && !this.parent.getClientRects().length) return []; return [{}]; }
  querySelectorAll() { return this.children.flatMap(child => [...(['BUTTON', 'SELECT', 'SUMMARY'].includes(child.tagName) && !child.disabled ? [child] : []), ...child.querySelectorAll()]); }
  contains(candidate) { return candidate === this || this.children.some(child => child.contains(candidate)); }
  focus() { document.activeElement = this; }
  click() { if (!this.disabled) { this.clickCount++; this.emit('click'); } }
}
const windowStub = new Hub(), documentStub = new Hub();
documentStub.parent = windowStub;
documentStub.createElement = tag => new Element(tag);
documentStub.body = new Element('body'); documentStub.body.parent = documentStub;
documentStub.activeElement = documentStub.body; documentStub.hidden = false;
globalThis.window = windowStub; globalThis.document = documentStub;
let pads = [];
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { getGamepads: () => pads } });
globalThis.getComputedStyle = () => ({ getPropertyValue: () => '1' });

const { build } = await vite();
async function load(filename) {
  const result = await build({ configFile: false, root, logLevel: 'error', build: { write: false, minify: false,
    lib: { entry: join(root, 'src', filename), formats: ['es'], fileName: () => 'input-check.mjs' } } });
  const item = (Array.isArray(result) ? result[0] : result).output.find(output => output.type === 'chunk');
  return import('data:text/javascript;base64,' + Buffer.from(item.code).toString('base64'));
}
const { Input } = await load('input.ts');
const { MenuNavigation } = await load('menu.ts');
const canvas = documentStub.body.appendChild(new Element('canvas'));
const touch = documentStub.body.appendChild(new Element('div'));
const input = new Input(canvas, touch);
const results = [];
function assert(value, message) { if (!value) throw new Error(message); }
function check(name, action) { try { const detail = action(); results.push({ name, pass: true, detail }); } catch (error) { results.push({ name, pass: false, error: String(error) }); } }
function clear() { pads = []; input.releaseAll(); input.clearPresses(); input.poll(1 / 60, 1); }
function key(code, down = true, target = documentStub.body) { return target.emit(down ? 'keydown' : 'keyup', { code }); }
function button(pressed = false) { return { pressed, value: pressed ? 1 : 0 }; }
function gamepad() { return { connected: true, id: 'fixture', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => button()) }; }

check('Keyboard emits one jump/Poke edge, sustained glide hold, then clean release', () => {
  clear(); key('KeyW'); key('Space'); key('KeyF'); input.poll(1 / 60, 1);
  const first = input.sim(0, 1), next = input.sim(0, 1);
  assert(first.mz === 1 && first.jump && first.jumpHeld && first.attack, 'First keyboard frame missing actions');
  assert(!next.jump && next.jumpHeld && !next.attack, 'Edge actions repeated while held');
  key('Space', false); key('KeyW', false); key('KeyF', false); input.poll(1 / 60, 1);
  const released = input.sim(0, 1); assert(!released.jumpHeld && released.mz === 0, 'Release left movement or glide stuck');
  return { first, next, released };
});
check('Gamepad vocabulary and disconnect clear ordinary actions', () => {
  clear(); const pad = gamepad(); pads = [pad]; pad.axes = [.6, -.8, .4, -.3];
  for (const number of [0, 1, 2, 4, 6, 7]) pad.buttons[number] = button(true);
  input.poll(1 / 60, 1); const state = input.sim(0, 1);
  assert(state.jump && state.jumpHeld && state.attack && state.interact && state.form && state.charge && input.isHeld('lock'), 'Gamepad mapping missing');
  assert(state.mx < 0 && state.mz > 0 && input.lookX > 0 && input.lookY < 0, 'Gamepad sticks missing or inconsistent with right vector (-fz, fx)');
  input.clearPresses(); pads = []; input.poll(1 / 60, 1); const disconnected = input.sim(0, 1);
  assert(!disconnected.jumpHeld && !disconnected.charge && disconnected.mx === 0 && disconnected.mz === 0 && !input.isHeld('lock'), 'Disconnect left stale holds');
  return { state, disconnected };
});
check('Touch move, jump and Poke own separate pointers and cancellation releases each', () => {
  clear(); const move = touch.children.find(element => element.className === 't-zone t-move');
  const jump = touch.children.find(element => element.className === 't-btn b-jump');
  const poke = touch.children.find(element => element.className === 't-btn b-attack');
  move.emit('pointerdown', { pointerType: 'touch', pointerId: 1, clientX: 100, clientY: 100 });
  move.emit('pointermove', { pointerType: 'touch', pointerId: 1, clientX: 100, clientY: 40 });
  jump.emit('pointerdown', { pointerType: 'touch', pointerId: 2 });
  poke.emit('pointerdown', { pointerType: 'touch', pointerId: 3 });
  input.poll(1 / 60, 1); const simultaneous = input.sim(0, 1);
  assert(simultaneous.mz > .8 && simultaneous.jump && simultaneous.jumpHeld && simultaneous.attack, 'Simultaneous touch actions missing');
  jump.emit('pointercancel', { pointerId: 2 }); input.poll(1 / 60, 1);
  const jumpCancelled = input.sim(0, 1); assert(!jumpCancelled.jumpHeld && jumpCancelled.mz > .8 && input.isHeld('attack'), 'One pointer cancelled another action');
  move.emit('lostpointercapture', { pointerId: 1 }); poke.emit('pointercancel', { pointerId: 3 }); input.poll(1 / 60, 1);
  const released = input.sim(0, 1); assert(released.mz === 0 && !input.isHeld('attack'), 'Touch capture loss left stale actions');
  return { simultaneous, jumpCancelled, released };
});

const overlay = documentStub.body.appendChild(new Element('div'));
const disabled = overlay.appendChild(new Element('button')); disabled.disabled = true;
const hidden = overlay.appendChild(new Element('button')); hidden.hidden = true;
const retry = overlay.appendChild(new Element('button')), leave = overlay.appendChild(new Element('button'));
const select = overlay.appendChild(new Element('select')); select.options = [{}, {}, {}];
const go = overlay.appendChild(new Element('button')), summary = overlay.appendChild(new Element('summary'));
let backCalls = 0;
const menu = new MenuNavigation(overlay, () => backCalls++);
const frame = () => { input.poll(1 / 60, 1); menu.step(input.takeUi()); };
check('Keyboard menu traps Tab, skips unavailable choices and activates once per Enter edge', () => {
  clear(); menu.focusFirst(); assert(document.activeElement === retry, 'Disabled or hidden entry got focus');
  const tab = key('Tab', true, retry); assert(tab.defaultPrevented && tab.stopped && document.activeElement === leave && !input.isHeld('lock'), 'Tab did not transfer focus without gameplay lock');
  key('Enter', true, leave); frame(); assert(leave.clickCount === 1, 'Enter did not activate once');
  frame(); assert(leave.clickCount === 1, 'Held confirm repeated activation'); key('Enter', false, leave);
  const numpad = key('NumpadEnter', true, leave); assert(numpad.defaultPrevented, 'NumpadEnter native activation was not suppressed'); frame(); assert(leave.clickCount === 2, 'NumpadEnter did not activate once'); key('NumpadEnter', false, leave);
  const shifted = select.emit('keydown', { code: 'Tab', shiftKey: true });
  assert(shifted.defaultPrevented && document.activeElement === retry, 'Shift-Tab did not move backward from active focus');
  return { activated: leave.clickCount, hiddenAndDisabledSkipped: true };
});
check('Controller can reach practice, choose encounter, activate GO and invoke safe back', () => {
  clear(); menu.focusFirst(); const pad = gamepad(); pads = [pad]; frame();
  pad.axes[1] = 1; frame(); assert(document.activeElement === leave, 'Down did not focus next choice');
  pad.axes[1] = 0; frame(); pad.axes[1] = 1; frame(); assert(document.activeElement === select, 'Practice select unreachable');
  pad.axes[1] = 0; frame(); pad.axes[0] = 1; frame(); assert(select.selectedIndex === 1, 'Controller did not change practice');
  pad.axes[0] = 0; frame(); pad.buttons[0] = button(true); frame(); assert(document.activeElement === go && go.clickCount === 0, 'A did not move from select to GO');
  frame(); assert(go.clickCount === 0, 'Held A activated next control unexpectedly');
  pad.buttons[0] = button(); frame(); pad.buttons[0] = button(true); frame(); assert(go.clickCount === 1, 'Fresh A did not activate GO');
  pad.buttons[0] = button(); frame(); pad.buttons[1] = button(true); frame(); assert(backCalls === 1, 'B did not invoke back');
  return { selection: select.selectedIndex, goActivations: go.clickCount, backCalls };
});
check('Boot markup keeps all playable start choices disabled until renderer initialization', () => {
  const html = readFileSync(join(root, 'index.html'), 'utf8'), main = readFileSync(join(root, 'src/main.ts'), 'utf8');
  for (const id of ['start', 'resume', 'practice-go']) {
    const tag = html.match(new RegExp(`<button[^>]*id="${id}"[^>]*>`))?.[0];
    assert(tag && /\bdisabled\b/.test(tag), `${id} initially enabled`);
  }
  assert(main.indexOf('view = await LabView.create') < main.indexOf('resumeButton.disabled = false'), 'Resume enabled before renderer creation');
  return { initiallyDisabled: ['start', 'resume', 'practice-go'], method: 'Source and markup inspection, no DOM rendering' };
});
const output = { date: new Date().toISOString(), kind: 'Scoped event/input/menu evidence with minimal DOM and gamepad fixtures; not browser or physical-device acceptance', passed: results.filter(result => result.pass).length, failed: results.filter(result => !result.pass).length, results };
writeFileSync(join(root, 'evidence/input-results.json'), JSON.stringify(output, null, 2) + '\n');
console.log(JSON.stringify(output, null, 2)); process.exitCode = output.failed ? 1 : 0;
