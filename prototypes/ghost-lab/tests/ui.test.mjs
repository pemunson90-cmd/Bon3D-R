import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createContext, runInContext } from 'node:vm';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const markup = read('../index.html');

class Target {
  listeners = new Map();

  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) ?? [];
    listeners.push(listener);
    this.listeners.set(type, listeners);
  }

  emit(type, detail = {}) {
    const event = {
      target: this, type, defaultPrevented: false,
      preventDefault() { this.defaultPrevented = true; },
      ...detail,
    };
    for (const listener of this.listeners.get(type) ?? []) listener(event);
    return event;
  }
}

class Element extends Target {
  constructor(tag) {
    super();
    this.tagName = tag.toUpperCase();
    this.children = [];
    this.dataset = {};
    this.style = {};
    this.disabled = false;
    this.hidden = false;
    this.options = [];
    this.content = '';
    this.className = '';
    this.captures = new Set();
    const classes = () => new Set(this.className.split(/\s+/).filter(Boolean));
    this.classList = {
      contains: name => classes().has(name),
      add: name => { this.className = [...classes().add(name)].join(' '); },
      remove: name => { const values = classes(); values.delete(name); this.className = [...values].join(' '); },
      toggle: (name, force) => { if (force) this.classList.add(name); else this.classList.remove(name); },
    };
  }

  get textContent() { return this.content + this.children.map(child => child.textContent).join(''); }
  set textContent(value) { this.content = String(value); this.children = []; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.content = ''; this.children = children; }
  click() { if (!this.disabled) this.emit('click'); }
  choose(value) {
    assert.equal(this.tagName, 'SELECT');
    assert.ok(this.options.includes(value), `Unknown option ${value}`);
    if (this.disabled || this.value === value) return;
    this.value = value;
    this.emit('change');
  }
  setPointerCapture(id) { this.captures.add(id); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100 }; }
}

// Parse just the attributes this harness needs from the real lab markup.
function readControls() {
  const controls = [];
  const ids = new Map();
  for (const match of markup.matchAll(/<([a-z][\w-]*)\b([^>]*)>/gi)) {
    const [, name, attrs] = match;
    const attr = key => attrs.match(new RegExp(`(?:^|\\s)${key}="([^"]*)"`))?.[1];
    const flag = key => new RegExp(`(?:^|\\s)${key}(?:\\s|$)`).test(attrs);
    const id = attr('id');
    const hold = attr('data-hold');
    if (!id && !hold) continue;
    const el = new Element(name);
    el.className = attr('class') ?? '';
    el.disabled = flag('disabled');
    el.hidden = flag('hidden');
    el.checked = flag('checked');
    el.value = attr('value') ?? '';
    if (hold) el.dataset.hold = hold;
    if (name === 'select') {
      const body = markup.slice(match.index + match[0].length).split('</select>', 1)[0];
      const options = [...body.matchAll(/<option\s+value="([^"]*)"([^>]*)>/g)];
      el.options = options.map(option => option[1]);
      el.value = options.find(option => /\bselected\b/.test(option[2]))?.[1] ?? el.options[0];
    }
    if (id) { assert.ok(!ids.has(id), `Duplicate id ${id}`); ids.set(id, el); }
    controls.push(el);
  }
  return { controls, ids };
}

function harness() {
  const { controls, ids } = readControls();
  const document = Object.assign(new Target(), {
    hidden: false,
    getElementById(id) { assert.ok(ids.has(id), `index.html is missing #${id}`); return ids.get(id); },
    createElement: name => new Element(name),
    querySelectorAll(selector) {
      const match = {
        '[data-hold]': el => el.dataset.hold,
        '[data-watch]': el => el.dataset.watch,
        '.pressed': el => el.classList.contains('pressed'),
      }[selector];
      assert.ok(match, `Unsupported synthetic selector ${selector}`);
      const walk = el => [el, ...el.children.flatMap(walk)];
      return controls.flatMap(walk).filter(match);
    },
  });
  const window = new Target();
  let now = 0;
  let pending;
  let snapshot;
  const pads = [];
  const context = createContext({
    window, document, navigator: { getGamepads: () => pads },
    performance: { now: () => now },
    requestAnimationFrame(callback) { assert.equal(pending, undefined); pending = callback; },
    recordFrame(pose, ghost, gate, trail, overview, _dt, course) {
      const route = { id: course.id, rings: course.gates.length };
      snapshot = structuredClone({ pose, ghost, gate, trail, overview, route });
    },
  });
  return {
    context, document, window, pads,
    el: id => document.getElementById(id),
    key: (type, code, detail = {}) => window.emit(type, { code, ...detail }),
    tick(count) {
      for (let i = 0; i < count; i++) {
        assert.equal(typeof pending, 'function', 'The app did not schedule another frame');
        const callback = pending;
        pending = undefined;
        now += 1000 / 60;
        callback(now);
      }
    },
    frame: () => snapshot,
  };
}

async function bootApp() {
  const h = harness();
  runInContext(read('../build/ui-app.synthetic.js'), h.context, { filename: 'ui-app.synthetic.js' });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(h.el('error').hidden, true, h.el('error').textContent);
  assert.equal(h.el('backend').textContent, 'Synthetic renderer');
  return h;
}

function assertReleased(input) {
  const { mx, mz, jump, jumpHeld, charge, form } = input.read();
  assert.deepEqual({ mx, mz, jump, jumpHeld, charge, form }, { mx: 0, mz: 0, jump: false, jumpHeld: false, charge: false, form: false });
}

function standardPad() {
  return { connected: true, mapping: 'standard', axes: [0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) };
}

test('keyboard, independent touch holds and standard pad emit single edges and release cleanly', () => {
  const h = harness();
  runInContext(read('../build/ui-input.synthetic.js'), h.context, { filename: 'ui-input.synthetic.js' });
  const commands = [];
  let interruptions = 0;
  const input = new h.context.LabInput(command => commands.push(command), () => interruptions++);
  h.key('keydown', 'KeyW', { target: h.el('ghost') });
  assertReleased(input);
  h.key('keydown', 'Enter', { target: h.el('start') });
  assert.deepEqual(commands, []);
  h.key('keydown', 'KeyW');
  assert.equal(h.key('keydown', 'Space').defaultPrevented, true);
  assert.equal(input.read().jump, true);
  h.key('keydown', 'Space', { repeat: true });
  const keyboardHold = input.read();
  assert.equal(keyboardHold.jumpHeld, true);
  assert.equal(keyboardHold.jump, false);
  assert.equal(keyboardHold.mz, -1);
  h.key('keydown', 'KeyC');
  assert.equal(input.read().form, true);
  assert.equal(input.read().form, false);
  h.key('keyup', 'Space');
  h.key('keyup', 'KeyW');
  assertReleased(input);

  const stick = h.el('stick');
  const holds = h.document.querySelectorAll('[data-hold]');
  const jump = holds.find(el => el.dataset.hold === 'jump');
  const brake = holds.find(el => el.dataset.hold === 'charge');
  assert.ok(jump && brake, 'Both touch hold buttons must exist');
  stick.emit('pointerdown', { pointerId: 1, clientX: 82, clientY: 50 });
  jump.emit('pointerdown', { pointerId: 2 });
  brake.emit('pointerdown', { pointerId: 3 });
  assert.equal(input.device, 'Touch');
  assert.ok(stick.captures.has(1) && jump.captures.has(2) && brake.captures.has(3));
  assert.ok(jump.classList.contains('pressed') && brake.classList.contains('pressed'));
  const touchHold = input.read();
  assert.equal(touchHold.mx, 1);
  assert.equal(touchHold.jump, true);
  assert.equal(touchHold.jumpHeld, true);
  assert.equal(touchHold.charge, true);
  assert.equal(input.read().jump, false);
  jump.emit('pointercancel', { pointerId: 2 });
  assert.equal(input.read().jumpHeld, false);
  assert.equal(input.read().charge, true);
  stick.emit('lostpointercapture', { pointerId: 1 });
  assert.equal(input.read().mx, 0);
  assert.equal(h.el('knob').style.transform, '');
  assert.equal(input.read().charge, true);
  h.window.emit('blur');
  assertReleased(input);
  assert.equal(brake.classList.contains('pressed'), false);

  const pad = standardPad();
  h.pads.push(pad);
  pad.axes = [.1, -.59];
  pad.buttons[0].pressed = true;
  pad.buttons[7].pressed = true;
  pad.buttons[9].pressed = true;
  input.pollPad();
  assert.equal(input.device, 'Xbox / standard pad');
  const padHold = input.read();
  assert.equal(padHold.mx, 0);
  assert.ok(Math.abs(padHold.mz + .5) < 1e-10);
  assert.equal(padHold.jump, true);
  assert.equal(padHold.jumpHeld, true);
  assert.equal(padHold.charge, true);
  input.pollPad();
  assert.equal(input.read().jump, false);
  assert.deepEqual(commands, ['pause']);
  pad.buttons[9].pressed = false;
  pad.buttons[2].pressed = true;
  input.pollPad();
  input.pollPad();
  assert.deepEqual(commands, ['pause', 'retry']);
  pad.buttons[2].pressed = false;
  pad.buttons[8].pressed = true;
  input.pollPad();
  input.pollPad();
  assert.deepEqual(commands, ['pause', 'retry', 'reset']);
  pad.connected = false;
  h.window.emit('gamepaddisconnected');
  assertReleased(input);
  assert.equal(interruptions, 2);
  h.key('keydown', 'KeyT');
  h.key('keydown', 'KeyT', { repeat: true });
  assert.deepEqual(commands, ['pause', 'retry', 'reset', 'retry']);
});

test('bundled UI starts, pauses, preserves a reset attempt, watches it and races again', async () => {
  const h = await bootApp();
  const { el, key, tick, frame } = h;
  assert.equal(el('start').disabled, false);
  assert.equal(el('state').textContent, 'READY WHEN YOU ARE');
  el('start').click();
  assert.equal(el('state').textContent, 'GET READY');
  assert.equal(el('start').disabled, true);
  assert.equal(el('ghost').disabled, true);
  el('ghost').choose('off');
  key('keydown', 'KeyG');
  key('keyup', 'KeyG');
  assert.equal(el('ghost').value, 'best');

  tick(180);
  key('keydown', 'KeyW');
  tick(24);
  assert.equal(el('banner').hidden, true);
  assert.ok(frame().pose.z < 20);
  key('keydown', 'KeyP');
  assert.equal(el('state').textContent, 'PAUSED');
  assert.equal(el('ghost').disabled, true);
  const pausedAt = { time: el('timer').textContent, frame: frame() };
  tick(30);
  assert.equal(el('timer').textContent, pausedAt.time);
  assert.deepEqual(frame(), pausedAt.frame);
  assert.equal(el('start').textContent, 'Resume / Enter');
  el('start').click();
  tick(12);
  assert.equal(el('banner').hidden, true);
  assert.notEqual(el('timer').textContent, pausedAt.time);
  const finalPose = frame().pose;
  key('keyup', 'KeyP');
  key('keyup', 'KeyW');
  el('reset').click();
  assert.equal(el('state').textContent, 'READY WHEN YOU ARE');
  assert.equal(el('timer').textContent, '0:00.00');
  assert.equal(el('best').textContent, '--:--.--');
  assert.equal(el('ghost').value, 'last');
  assert.match(el('history').textContent, /Incomplete attempt.*Reset/);
  assert.equal(el('history-empty').hidden, true);
  assert.equal(el('export').disabled, false);

  const [watch] = h.document.querySelectorAll('[data-watch]');
  assert.equal(watch.disabled, false);
  watch.click();
  assert.equal(el('replay-panel').hidden, false);
  assert.match(el('notice').textContent, /Watching an incomplete attempt/);
  const scrub = el('scrub');
  scrub.value = scrub.max;
  scrub.emit('input');
  tick(6);
  assert.deepEqual(frame().pose, finalPose);
  scrub.value = '8';
  scrub.emit('input');
  tick(6);
  assert.match(el('replay-time').textContent, /frame 8$/);
  el('step-forward').click();
  assert.equal(scrub.value, '9');
  el('step-back').click();
  assert.equal(scrub.value, '8');
  el('replay-speed').choose('2');
  el('replay-play').click();
  tick(6);
  const replayFrame = () => Number(el('replay-time').textContent.match(/frame (\d+)$/)[1]);
  const firstUpdate = replayFrame();
  tick(5);
  assert.equal(replayFrame() - firstUpdate, 10);
  const replayPose = frame().pose;
  el('replay-play').click();
  tick(6);
  assert.equal(el('replay-play').textContent, 'Play replay');
  assert.deepEqual(frame().pose, replayPose);
  el('replay-exit').click();
  assert.equal(el('replay-panel').hidden, true);
  assert.equal(el('ghost').disabled, false);
  assert.equal(el('ghost').value, 'last');
  tick(6);
  assert.ok(frame().ghost, 'The last-attempt ghost should be visible in ready mode');
  el('camera').choose('overview');
  tick(1);
  assert.equal(frame().overview, true);
  key('keydown', 'Enter');
  assert.equal(el('state').textContent, 'GET READY');
  assert.equal(watch.disabled, true);
  assert.equal(el('ghost').disabled, true);
  el('ghost').choose('off');
  assert.equal(el('ghost').value, 'last');
  tick(186);
  assert.equal(el('banner').hidden, true);
  assert.match(el('rival-status').textContent, /last attempt/i);
  assert.ok(frame().ghost, 'The next run should race the last-attempt ghost');

  const pad = standardPad();
  h.pads.push(pad);
  pad.buttons[9].pressed = true;
  tick(1);
  const frozenGhost = frame().ghost;
  tick(6);
  assert.equal(el('state').textContent, 'PAUSED');
  assert.equal(el('device').textContent, 'Xbox / standard pad');
  assert.deepEqual(frame().ghost, frozenGhost);
  pad.buttons[9].pressed = false;
  pad.buttons[8].pressed = true;
  tick(6);
  assert.equal(el('state').textContent, 'READY WHEN YOU ARE');
  assert.equal(h.document.querySelectorAll('[data-watch]').length, 2);
});

test('alternate route locks during a run and retry compares its partial ghost without sharing route records', async () => {
  const h = await bootApp();
  const { el, key, tick, frame } = h;
  const classic = 'marrow-circuit-1';
  const alternate = 'long-way-home-2';
  const route = el('route');
  route.choose(alternate);
  tick(5);
  assert.equal(el('progress').textContent, '0 / 19');
  assert.equal(el('course-name').textContent, 'THE LONG WAY HOME');
  assert.match(el('route-details').textContent, /^19 rings /);
  assert.deepEqual(frame().route, { id: alternate, rings: 19 });
  el('start').click();
  assert.equal(route.disabled, true);
  tick(180);
  key('keydown', 'KeyW');
  tick(130);
  key('keyup', 'KeyW');
  assert.equal(el('progress').textContent, '1 / 19');
  assert.equal(el('delta').textContent, '--');
  assert.match(el('delta-context').textContent, /compare splits/i);
  assert.match(el('rival-status').textContent, /no rival selected/i);
  route.choose(classic);
  assert.equal(route.value, alternate);
  key('keydown', 'KeyP');
  key('keyup', 'KeyP');
  assert.equal(route.disabled, true);
  el('reset').click();
  assert.equal(route.disabled, false);
  assert.equal(el('ghost').value, 'last');
  assert.match(el('history').textContent, /Incomplete attempt.*1 \/ 19 rings/i);

  el('retry').click();
  assert.equal(el('state').textContent, 'GET READY');
  assert.equal(route.disabled, true);
  tick(180);
  assert.ok(frame().ghost);
  assert.match(el('rival-status').textContent, /prior attempt.*partial|partial.*prior attempt/i);
  // Start moving twelve simulation frames later than the recorded attempt.
  tick(12);
  key('keydown', 'KeyW');
  tick(130);
  key('keyup', 'KeyW');
  assert.equal(el('progress').textContent, '1 / 19');
  assert.equal(el('delta').textContent, '0.20s behind');
  assert.match(el('delta-context').textContent, /0\.20s slower/i);
  assert.match(el('splits').textContent, /Launch lane.*0\.20s slower.*\+0\.20s/);
  assert.match(el('rival-status').textContent, /ended/i);
  assert.equal(frame().ghost, null);
  el('reset').click();
  route.choose(classic);
  tick(5);
  assert.equal(el('progress').textContent, '0 / 8');
  assert.deepEqual(frame().route, { id: classic, rings: 8 });
  assert.equal(frame().ghost, null);
  assert.equal(el('history-empty').hidden, false);
  assert.equal(h.document.querySelectorAll('[data-watch]').length, 0);
  route.choose(alternate);
  assert.equal(el('progress').textContent, '0 / 19');
  assert.equal(h.document.querySelectorAll('[data-watch]').length, 2);
});
