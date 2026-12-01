// Bounded event-wiring simulation only. No browser, graphics, hardware or network listener.
import { createServer } from 'vite';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const loader = await createServer({ configFile: false, root, server: { middlewareMode: true }, appType: 'custom' });
const sourceHash = createHash('sha256').update(readFileSync(join(root, 'src/input.ts'))).digest('hex');
const lines = ['Atlas 3-5 bounded input event simulation', `input.ts SHA256 ${sourceHash}`];
let failures = 0;
const check = (condition, label) => {
  lines.push(`${condition ? 'PASS' : 'FAIL'} ${label}`);
  if (!condition) failures++;
};
class ElementStandIn extends EventTarget {
  style = { transform: '' };
  dataset = {};
  captures = new Set();
  constructor(action) { super(); if (action) this.dataset.action = action; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100 }; }
  setPointerCapture(id) { this.captures.add(id); }
}
const dispatch = (target, type, values = {}) => {
  const event = new Event(type, { cancelable: true });
  for (const [key, value] of Object.entries(values)) Object.defineProperty(event, key, { value });
  target.dispatchEvent(event);
};
const noAction = frame => !frame.jump && !frame.skill && !frame.interact && !frame.form && !frame.brake;
const still = frame => frame.x === 0 && frame.z === 0 && noAction(frame);
const near = (a, b) => Math.abs(a - b) < 0.000001;

try {
  const { Inputs } = await loader.ssrLoadModule('/src/input.ts');
  const fakeWindow = new EventTarget();
  const fakeDocument = new EventTarget();
  const stick = new ElementStandIn(), knob = new ElementStandIn();
  const actions = Object.fromEntries(['jump', 'skill', 'interact', 'form', 'brake'].map(name => [name, new ElementStandIn(name)]));
  fakeDocument.hidden = false;
  fakeDocument.querySelector = selector => selector === '#stick' ? stick : selector === '#knob' ? knob : null;
  fakeDocument.querySelectorAll = selector => selector === '[data-action]' ? Object.values(actions) : [];
  let pads = [];
  Object.defineProperty(globalThis, 'window', { value: fakeWindow, configurable: true });
  Object.defineProperty(globalThis, 'document', { value: fakeDocument, configurable: true });
  Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => pads }, configurable: true });
  const input = new Inputs();
  input.enabled = true;

  dispatch(fakeWindow, 'keydown', { code: 'KeyW', repeat: false });
  dispatch(fakeWindow, 'keydown', { code: 'KeyE', repeat: false });
  let frame = input.read(0);
  check(frame.z === -1 && frame.skill, 'Held keyboard movement and skill edge coexist');
  frame = input.read(0);
  check(frame.z === -1 && !frame.skill, 'Held E is consumed once while W remains held');
  dispatch(fakeWindow, 'keydown', { code: 'KeyE', repeat: true });
  check(!input.read(0).skill, 'Keyboard repeat does not retrigger skill');
  dispatch(fakeWindow, 'keyup', { code: 'KeyW' });
  dispatch(fakeWindow, 'keyup', { code: 'KeyE' });
  check(still(input.read(0)), 'Keyboard keyup releases movement');

  dispatch(stick, 'pointerdown', { pointerId: 41, clientX: 50, clientY: 16 });
  dispatch(actions.skill, 'pointerdown', { pointerId: 42 });
  frame = input.read(0);
  check(near(frame.z, -1) && frame.skill, 'Independent touch pointers move and activate skill simultaneously');
  frame = input.read(0);
  check(near(frame.z, -1) && !frame.skill, 'Held touch skill is one-shot while stick remains active');
  dispatch(actions.skill, 'pointercancel', { pointerId: 42 });
  dispatch(stick, 'pointercancel', { pointerId: 41 });
  check(still(input.read(0)) && knob.style.transform === '', 'Stick pointercancel clears movement and recenters knob');
  dispatch(actions.brake, 'pointerdown', { pointerId: 43 });
  check(input.read(0).brake, 'Touch brake is held');
  dispatch(actions.brake, 'pointercancel', { pointerId: 43 });
  check(!input.read(0).brake, 'Touch brake pointercancel releases brake');

  dispatch(fakeWindow, 'keydown', { code: 'KeyW', repeat: false });
  dispatch(fakeWindow, 'keydown', { code: 'ShiftLeft', repeat: false });
  dispatch(stick, 'pointerdown', { pointerId: 44, clientX: 84, clientY: 50 });
  dispatch(actions.brake, 'pointerdown', { pointerId: 45 });
  dispatch(fakeWindow, 'blur');
  check(still(input.read(0)) && knob.style.transform === '', 'Blur clears held keyboard, touch movement and brake state');
  dispatch(stick, 'pointerdown', { pointerId: 46, clientX: 16, clientY: 50 });
  check(input.read(0).x === -1, 'A new stick pointer can move after blur without an old pointer release event');
  dispatch(stick, 'pointercancel', { pointerId: 44 });
  dispatch(stick, 'pointercancel', { pointerId: 46 });
  input.clear();

  const pad = { mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) };
  pads = [pad];
  input.read(0);
  for (const [index, action, name] of [[0, 'jump', 'A'], [2, 'skill', 'X'], [1, 'interact', 'B'], [4, 'form', 'LB'], [7, 'brake', 'RT']]) {
    pad.buttons[index].pressed = true;
    frame = input.read(0);
    check(frame[action] && ['jump', 'skill', 'interact', 'form', 'brake'].every(key => key === action || !frame[key]), `Standard controller ${name} maps only to ${action}`);
    frame = input.read(0);
    check(action === 'brake' ? frame.brake : !frame[action], `Standard controller ${name} uses ${action === 'brake' ? 'held' : 'edge'} behavior`);
    pad.buttons[index].pressed = false;
    check(!input.read(0)[action], `Standard controller ${name} releases`);
  }
  pad.axes[0] = 1; pad.axes[1] = -1;
  frame = input.read(0);
  check(near(frame.x, Math.SQRT1_2) && near(frame.z, -Math.SQRT1_2), 'Standard analog movement normalizes diagonal input');
  pad.axes[0] = pad.axes[1] = 0;
  input.read(0);

  const navigation = [];
  let confirms = 0, menus = 0, backs = 0;
  input.onNavigate = direction => navigation.push(direction);
  input.onConfirm = () => confirms++;
  input.onMenu = () => menus++;
  input.onBack = () => backs++;
  input.enabled = false;
  for (const [index, expected, name] of [[15, 1, 'right'], [13, 1, 'down'], [14, -1, 'left'], [12, -1, 'up']]) {
    const before = navigation.length;
    pad.buttons[index].pressed = true;
    frame = input.read(0);
    input.read(0);
    check(navigation.length === before + 1 && navigation.at(-1) === expected && still(frame), `Selector D-pad ${name} navigates once and does not move the player`);
    pad.buttons[index].pressed = false;
    input.read(0);
  }
  pad.buttons[0].pressed = true; input.read(0); input.read(0);
  check(confirms === 1, 'Selector controller A confirms once');
  pad.buttons[0].pressed = false; input.read(0);
  pad.buttons[1].pressed = true; input.read(0); input.read(0);
  check(backs === 1, 'Selector controller B backs out once');
  pad.buttons[1].pressed = false; input.read(0);
  pad.buttons[9].pressed = true; input.read(0); input.read(0);
  check(menus === 1, 'Controller Start requests menu once while disabled');
  pad.buttons[9].pressed = false; input.read(0);
  input.enabled = true;
  pad.buttons[9].pressed = true; input.read(0); input.read(0);
  check(menus === 2, 'Controller Start requests menu once while playing');
  pad.buttons[9].pressed = false; input.read(0);

  input.enabled = false;
  pad.axes[0] = 1; pad.axes[1] = 1; pad.axes[2] = 1;
  pad.buttons[2].pressed = true; pad.buttons[7].pressed = true;
  dispatch(fakeWindow, 'keydown', { code: 'KeyW', repeat: false });
  dispatch(stick, 'pointerdown', { pointerId: 47, clientX: 84, clientY: 50 });
  dispatch(actions.skill, 'pointerdown', { pointerId: 48 });
  frame = input.read(0);
  check(still(frame) && input.cameraTurn === 0, 'Disabled input blocks movement, skills, brake and camera from keyboard, touch and controller');
  lines.push('LIMIT: EventTarget stand-ins simulate event wiring. No browser dispatch behavior, rendered UI, physical touch, controller hardware or real-time feel has been observed.');
} catch (error) {
  failures++;
  lines.push('ERROR ' + error.stack);
} finally {
  await loader.close();
  lines.push(`RESULT ${failures ? 'FAILED' : 'PASSED'}; ${failures} unresolved failure(s).`);
  mkdirSync(join(root, 'qa'), { recursive: true });
  writeFileSync(join(root, 'qa/input.txt'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
  if (failures) process.exitCode = 1;
}
