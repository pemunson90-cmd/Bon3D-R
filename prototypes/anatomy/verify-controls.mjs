// Bounded source-level interaction simulation. This does not launch a browser or draw a frame.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { createControls } from './controls.mjs';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = fileURLToPath(new URL('./evidence/controls.json', import.meta.url));
const observations = [];
function send(target, type, values = {}) {
  const event = new Event(type, { cancelable: true });
  for (const [name, value] of Object.entries(values)) Object.defineProperty(event, name, { value });
  target.dispatchEvent(event);
  return event;
}
class Element extends EventTarget {
  constructor(tag = 'DIV', id = '') {
    super(); this.tagName = tag; this.id = id; this.dataset = {}; this.style = {}; this.hidden = false;
    this.attributes = new Map(); this.classes = new Set(); this.captured = new Set();
    this.classList = { toggle: (name, on) => on ? this.classes.add(name) : this.classes.delete(name) };
  }
  closest(selector) {
    if (selector === 'button') return this.tagName === 'BUTTON' ? this : null;
    if (selector.includes('select')) return ['INPUT', 'SELECT', 'TEXTAREA'].includes(this.tagName) ? this : null;
    return null;
  }
  setAttribute(name, value) { this.attributes.set(name, value); }
  setPointerCapture(id) { this.captured.add(id); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100 }; }
  focus() { document.activeElement = this; send(document, 'focusin', { target: this }); }
}
const elements = new Map();
for (const [id, tag] of [
  ['game', 'CANVAS'], ['stick', 'DIV'], ['knob', 'DIV'], ['touch-toggle', 'BUTTON'],
  ['help-panel', 'SECTION'], ['results', 'SECTION'], ['error', 'SECTION'],
  ['course-select', 'SELECT'], ['restart', 'BUTTON'],
]) elements.set(id, new Element(tag, id));
for (const id of ['help-panel', 'results', 'error']) elements.get(id).hidden = true;
const actions = ['jump', 'grab', 'heart', 'form', 'charge', 'recenter'].map(action => {
  const button = new Element('BUTTON', `touch-${action}`); button.dataset.action = action; return button;
});
const body = new Element('BODY');
const doc = new EventTarget();
Object.assign(doc, { body, activeElement: body, hidden: false, getElementById: id => elements.get(id), querySelectorAll: () => actions });
const win = new EventTarget();
win.matchMedia = () => ({ matches: false });
const storage = new Map();
let pads = [];
Object.defineProperties(globalThis, {
  window: { configurable: true, value: win }, document: { configurable: true, value: doc },
  navigator: { configurable: true, value: { getGamepads: () => pads } },
  localStorage: { configurable: true, value: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) } },
});
const canvas = elements.get('game');
const controls = createControls(canvas);
const sample = () => controls.sample(1 / 60);
const key = (type, code, more = {}) => send(win, type, { code, target: doc.activeElement, ...more });
const touch = (action, type, pointerId, more = {}) => send(actions.find(b => b.dataset.action === action), type, { pointerId, pointerType: 'touch', button: 0, clientX: 50, clientY: 50, ...more });
function expect(condition, message) { if (!condition) throw Error(message); }
function run(name, fn) {
  try { const detail = fn(); observations.push({ name, status: 'pass', detail }); }
  catch (error) { observations.push({ name, status: 'fail', error: error.message }); }
  controls.clear(); canvas.focus(); pads = []; sample();
}

run('keyboard edges, held actions, form and dual Shift sources', () => {
  canvas.focus(); key('keydown', 'KeyW'); key('keydown', 'Space');
  const first = sample();
  expect(first.mz === 1 && first.jump && first.jumpHeld, 'W + Space did not move and jump together');
  key('keydown', 'Space', { repeat: true }); const held = sample();
  expect(!held.jump && held.jumpHeld, 'Held jump or key repeat generated a new edge');
  key('keydown', 'KeyC'); const form = sample(); expect(form.form && !sample().form, 'Form was not an edge');
  key('keydown', 'ShiftLeft'); key('keydown', 'ShiftRight'); sample(); key('keyup', 'ShiftLeft');
  expect(sample().charge, 'Releasing one Shift cancelled the other held Shift');
  key('keyup', 'ShiftRight'); key('keyup', 'KeyW'); key('keyup', 'Space'); const released = sample();
  expect(!released.charge && !released.jumpHeld && released.mz === 0, 'Released keyboard input remained active');
  return { first, held, form: form.form, released };
});

run('simultaneous touch move, jump, grab and independent release', () => {
  const stick = elements.get('stick');
  send(stick, 'pointerdown', { pointerId: 1, pointerType: 'touch', clientX: 50, clientY: 50 });
  send(stick, 'pointermove', { pointerId: 1, clientX: 84, clientY: 16 });
  touch('jump', 'pointerdown', 2); touch('grab', 'pointerdown', 3);
  const together = sample();
  expect(together.mx > .65 && together.mz > .65 && together.jump && together.jumpHeld && together.grab && together.grabHeld, 'Three touch pointers did not preserve simultaneous movement and actions');
  touch('grab', 'pointerup', 3); const releasedGrab = sample();
  expect(!releasedGrab.grabHeld && releasedGrab.jumpHeld && releasedGrab.mx > .65, 'Grab release cancelled another finger');
  expect(!releasedGrab.jump && !releasedGrab.grab, 'Touch hold generated repeat edges');
  return { together, releasedGrab };
});

run('pointer cancel, window blur and visibility clear every held source', () => {
  const stick = elements.get('stick');
  send(stick, 'pointerdown', { pointerId: 11, pointerType: 'touch', clientX: 84, clientY: 50 });
  touch('jump', 'pointerdown', 12); touch('heart', 'pointerdown', 13); sample();
  send(stick, 'pointercancel', { pointerId: 11 }); const cancelled = sample();
  expect(cancelled.mx === 0 && !cancelled.jumpHeld && !cancelled.heartHeld && !cancelled.jump, 'Pointer cancellation left held input');
  key('keydown', 'KeyW'); key('keydown', 'Space'); send(win, 'blur'); const blurred = sample();
  expect(blurred.mz === 0 && !blurred.jumpHeld && !blurred.jump, 'Blur left keyboard input');
  key('keydown', 'KeyQ'); doc.hidden = true; send(doc, 'visibilitychange'); const hidden = sample(); doc.hidden = false;
  expect(!hidden.heartHeld && !hidden.heart, 'Hidden document left Heart held');
  return { cancelled, blurred, hidden };
});

run('controller edges, held actions and disconnect release', () => {
  const pad = { connected: true, index: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) };
  pads = [pad]; sample(); pad.axes[0] = .8; pad.buttons[0] = { pressed: true, value: 1 };
  const first = sample(); const held = sample();
  expect(first.mx > .7 && first.jump && first.jumpHeld && !held.jump && held.jumpHeld, 'Controller edge/hold state was wrong');
  pad.connected = false; pads = []; send(win, 'gamepaddisconnected', { gamepad: { index: 0 } }); const disconnected = sample();
  expect(disconnected.mx === 0 && !disconnected.jumpHeld, 'Disconnected controller left movement or jump held');
  return { first, held, disconnected };
});

run('select and dialog priority, with Escape available for dismissal', () => {
  elements.get('course-select').focus(); key('keydown', 'KeyW'); key('keydown', 'Space'); const selected = sample();
  expect(selected.mz === 0 && !selected.jump && !selected.jumpHeld, 'Course selection consumed gameplay inputs');
  canvas.focus(); elements.get('help-panel').hidden = false;
  key('keydown', 'KeyW'); key('keydown', 'Space'); key('keydown', 'Escape'); const modal = sample();
  expect(modal.mz === 0 && !modal.jump && modal.pause, 'Dialog did not suppress gameplay or permit Escape');
  elements.get('help-panel').hidden = true;
  return { selected, modal };
});

run('first gameplay touch restores focus after a toolbar button', () => {
  elements.get('restart').focus(); touch('jump', 'pointerdown', 21);
  const jumpAfterToolbar = sample();
  expect(jumpAfterToolbar.jump && jumpAfterToolbar.jumpHeld && doc.activeElement === canvas, 'Touch jump was suppressed by a previously focused toolbar button');
  touch('jump', 'pointerup', 21); elements.get('restart').focus();
  send(elements.get('stick'), 'pointerdown', { pointerId: 22, pointerType: 'touch', clientX: 84, clientY: 50 });
  const moveAfterToolbar = sample();
  expect(moveAfterToolbar.mx > .9 && doc.activeElement === canvas, 'Joystick was suppressed by a previously focused toolbar button');
  return { jumpAfterToolbar, moveAfterToolbar };
});

controls.destroy();
const runResult = {
  at: new Date().toISOString(), sourceSHA256: createHash('sha256').update(readFileSync(root + 'controls.mjs')).digest('hex'),
  status: observations.some(o => o.status === 'fail') ? 'fail' : 'pass', observations,
};
let previousRuns = [];
if (existsSync(output)) { try { previousRuns = JSON.parse(readFileSync(output, 'utf8')).runs ?? []; } catch { /* Preserve valid prior run records only. */ } }
mkdirSync(fileURLToPath(new URL('./evidence/', import.meta.url)), { recursive: true });
writeFileSync(output, JSON.stringify({
  kind: 'bounded-input-simulation',
  scope: 'Six unresolved input integration questions using native Node EventTarget and minimal explicit DOM fixtures.',
  limitations: 'No browser was launched. No rendering, layout, browser event propagation, physical touch, physical controller, audio, or device acceptance is established.',
  runs: [...previousRuns, runResult],
}, null, 2) + '\n');
console.log(JSON.stringify({ status: runResult.status, observations: observations.map(({ name, status, error }) => ({ name, status, error })), evidence: output }, null, 2));
if (runResult.status === 'fail') process.exitCode = 1;
