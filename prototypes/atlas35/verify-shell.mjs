// Bounded shell-state verification only. No browser, GPU, rendered layout or device.
// Main completion and optional completion use explicit fixtures here. Real player
// routes are independently recorded by verify-expanded.mjs.
import { createServer } from 'vite';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const root = fileURLToPath(new URL('.', import.meta.url));
const loader = await createServer({ configFile: false, root, server: { middlewareMode: true }, appType: 'custom' });
const lines = ['Atlas35.3 shell state simulation', 'View.init/build/draw are mocked; DOM, localStorage, RAF and gamepad are stand-ins.'];
for (const file of ['src/main.ts', 'src/input.ts', 'src/sim.ts', 'index.html']) {
  lines.push(`${file} SHA256 ${createHash('sha256').update(readFileSync(join(root, file))).digest('hex')}`);
}
let failures = 0;
const check = (value, label) => { lines.push(`${value ? 'PASS' : 'FAIL'} ${label}`); if (!value) failures++; };
const near = (a, b) => Math.abs(a - b) < 0.000001;
const dispatch = (target, type, values = {}) => {
  const event = new Event(type, { cancelable: true });
  for (const [key, value] of Object.entries(values)) Object.defineProperty(event, key, { value });
  target.dispatchEvent(event);
  return event;
};

class ElementStandIn extends EventTarget {
  style = { setProperty(name, value) { this[name] = value; } };
  dataset = {};
  children = [];
  hidden = false;
  open = false;
  textContent = '';
  onclick = null;
  captures = new Set();
  constructor(tag = 'div', id = '') { super(); this.tagName = tag.toUpperCase(); this.id = id; }
  set innerHTML(value) {
    this.html = value;
    this.children = [];
    for (const match of value.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/g)) {
      const button = new ElementStandIn('button');
      button.disabled = /\bdisabled\b/.test(match[1]);
      const visit = /data-visit="([^"]+)"/.exec(match[1]);
      if (visit) button.dataset.visit = visit[1];
      button.textContent = match[2];
      this.children.push(button);
    }
  }
  get innerHTML() { return this.html ?? ''; }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  querySelectorAll(selector) {
    return this.children.flatMap(child => [...(selector === 'button' && child.tagName === 'BUTTON' ? [child] : []), ...child.querySelectorAll(selector)]);
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  focus() { this.focused = true; }
  setAttribute(name, value) { this[name] = value; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100 }; }
  setPointerCapture(id) { this.captures.add(id); }
  releasePointerCapture(id) { this.captures.delete(id); }
  getContext() {
    return Object.fromEntries(['clearRect', 'fillRect', 'strokeRect', 'beginPath', 'arc', 'fill', 'save', 'translate', 'rotate', 'moveTo', 'lineTo', 'closePath', 'stroke', 'restore'].map(name => [name, () => {}]));
  }
  click() { if (this.disabled) return; const event = dispatch(this, 'click'); this.onclick?.(event); }
}

try {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const elements = new Map();
  for (const match of html.matchAll(/<([a-z][\w-]*)\b([^>]*\bid="([^"]+)"[^>]*)>/gi)) {
    const element = new ElementStandIn(match[1], match[3]);
    element.hidden = /\bhidden\b/.test(match[2]);
    elements.set(element.id, element);
  }
  const byId = id => { const el = elements.get(id); if (!el) throw new Error(`Stand-in missing actual HTML id ${id}`); return el; };
  const actions = ['form', 'interact', 'jump', 'skill', 'brake'].map(action => { const el = new ElementStandIn('button'); el.dataset.action = action; return el; });
  const fakeWindow = new EventTarget();
  const fakeDocument = new EventTarget();
  fakeDocument.hidden = false;
  fakeDocument.body = { classList: { toggle() {} } };
  fakeDocument.getElementById = id => elements.get(id) ?? null;
  fakeDocument.createElement = tag => new ElementStandIn(tag);
  fakeDocument.querySelector = selector => selector.startsWith('#') ? byId(selector.slice(1)) : null;
  fakeDocument.querySelectorAll = selector => selector === '[data-action]' ? actions : [];
  const storage = new Map();
  let writes = 0, pads = [], raf = [], active = null, builds = 0, draws = 0;
  const put = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  put('window', fakeWindow); put('document', fakeDocument);
  put('navigator', { maxTouchPoints: 0, getGamepads: () => pads });
  put('innerHeight', 800); put('innerWidth', 1200); put('devicePixelRatio', 1);
  put('matchMedia', () => ({ matches: false }));
  put('localStorage', { getItem: key => storage.get(key) ?? null, setItem: (key, value) => { storage.set(key, String(value)); writes++; } });
  put('requestAnimationFrame', callback => { raf.push(callback); return raf.length; });
  const { View } = await loader.ssrLoadModule('/src/render.ts');
  View.prototype.init = async function () { this.backend = 'MOCKED - no graphics'; };
  View.prototype.build = function (world, game) { this.world = world; this.yaw = world.id === 5 ? Math.PI : 0; active = { world, game }; builds++; };
  View.prototype.draw = function () { draws++; };
  await loader.ssrLoadModule('/src/main.ts');
  await Promise.resolve();
  let now = performance.now();
  const frames = (count = 8) => {
    for (let i = 0; i < count; i++) {
      const callback = raf.shift();
      if (!callback) throw new Error(`RAF stopped: ${byId('error').textContent}`);
      now += 20;
      callback(now);
    }
  };
  const record = id => JSON.parse(storage.get('bon3d-atlas35-candidate-v1') ?? '{}')[id];
  const visit = index => byId('cards').querySelectorAll('button')[index].click();
  const pad = { mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false })) };
  const press = index => { pad.buttons[index].pressed = true; frames(1); pad.buttons[index].pressed = false; frames(1); };

  check(!byId('selector').hidden && byId('cards').querySelectorAll('button').length === 3 && !active, 'Initial ready shell offers only three destinations before creating a visit');
  visit(0); frames();
  check(active?.world.id === 3 && active.game.elapsed > 0 && byId('selector').hidden && !byId('hud').hidden, 'Destination button starts the actual world factory and ordinary simulation');
  check(record(3).visits === 1 && record(3).completions === 0, 'Starting records a visit without inventing completion');

  byId('compare').click(); const pausedAt = active.game.elapsed; frames(15);
  check(!byId('selector').hidden && !byId('resume').hidden && near(active.game.elapsed, pausedAt), 'Compare offers resume and freezes simulation elapsed time');
  byId('resume').click(); frames();
  check(byId('selector').hidden && active.game.elapsed > pausedAt, 'Resume button returns to the same active visit');

  lines.push('FIXTURE: call game.finish("shell fixture") to isolate completion workflow, not gameplay reachability.');
  active.game.finish('shell fixture'); const mainTime = active.game.mainTime; frames();
  check(!byId('complete').hidden && !byId('explore').hidden && byId('finish-copy').textContent.includes('Keep exploring'), 'Completion fixture displays Keep exploring without discarding the visit');
  const finishedAt = active.game.elapsed; frames(15);
  check(near(active.game.elapsed, finishedAt), 'Completion modal pauses the simulation');
  check(record(3).completions === 1 && near(record(3).best, mainTime), 'First completion records the captured main time exactly once');

  byId('explore').click(); frames(15);
  check(byId('complete').hidden && byId('selector').hidden && active.game.elapsed > finishedAt && near(active.game.mainTime, mainTime), 'Keep exploring resumes elapsed time while preserving the main finish time');
  check(record(3).completions === 1 && near(record(3).best, mainTime), 'Continued exploration does not duplicate completion or replace best time');
  byId('compare').click(); const completedPauseAt = active.game.elapsed; frames();
  check(!byId('resume').hidden && near(active.game.elapsed, completedPauseAt), 'Compare after main completion still offers paused visit resume');
  byId('resume').click(); frames();
  check(active.game.completed && active.game.elapsed > completedPauseAt && near(active.game.mainTime, mainTime), 'Completed visit resumes through selector without resetting goal state');

  lines.push('FIXTURE: optionalGoals returns the actual goal id with complete=true to isolate record persistence.');
  const optional = active.world.optionalGoals()[0];
  active.world.optionalGoals = () => [{ ...optional, complete: true, progress: 'shell completion fixture' }];
  const beforeOptionalWrites = writes; frames(15); const afterOptionalWrites = writes; frames(15);
  check(record(3).optional.filter(id => id === optional.id).length === 1 && afterOptionalWrites === beforeOptionalWrites + 1 && writes === afterOptionalWrites, 'Optional completion adds one isolated record and saves once across repeated HUD updates');
  check(byId('optional-summary').textContent.startsWith('Done:'), 'Optional fixture updates the shell goal summary from its live state');

  const beforeRestart = active.game; byId('restart').click(); frames();
  check(active.game !== beforeRestart && !active.game.completed && active.game.mainTime === null && !active.world.optionalGoals()[0].complete, 'Restart reconstructs main and optional gameplay state');
  check(record(3).visits === 2 && record(3).completions === 1 && record(3).optional.includes(optional.id), 'Restart preserves historical comparison records separately from fresh goals');

  pads = [pad]; frames(1);
  active.game.finish('controller A shell fixture'); frames(); const controllerMainTime = active.game.mainTime;
  press(0); const afterControllerA = active.game.elapsed; frames();
  check(byId('complete').hidden && active.game.elapsed > afterControllerA && near(active.game.mainTime, controllerMainTime), 'Controller A continues from the completion modal without changing main time');
  press(9); const gamepadPauseAt = active.game.elapsed; frames();
  check(!byId('selector').hidden && near(active.game.elapsed, gamepadPauseAt), 'Controller Start opens Compare and pauses the completed visit');
  press(1); frames();
  check(byId('selector').hidden && active.game.elapsed > gamepadPauseAt, 'Controller B resumes the completed visit from Compare');

  byId('restart').click(); frames(); active.game.finish('controller B shell fixture'); frames();
  const beforeControllerB = active.game.elapsed; press(1); frames();
  check(byId('complete').hidden && active.game.elapsed > beforeControllerB, 'Controller B also continues directly from the completion modal');

  byId('compare').click(); visit(1); frames();
  check(active.world.id === 4 && !active.game.completed && active.game.mainTime === null && !active.world.optionalGoals()[0].complete, 'Switching destination creates a fresh independent world with its own optional state');
  check(record(4).visits === 1 && record(4).completions === 0 && record(3).optional.includes(optional.id), 'Comparison memory remains separated by world');
  check(byId('error').hidden && builds === 4 && draws > 0, 'Shell completes the bounded transition sequence without its error surface');
} catch (error) {
  lines.push(`FAIL harness or shell exception: ${error.stack ?? error}`);
  failures++;
} finally {
  await loader.close();
  lines.push('LIMIT: State transitions used actual main.ts and real simulation with explicit completion fixtures. View methods were mocked. No browser layout, GPU, rendering, human/device input, audio, or player-route evidence is claimed.');
  lines.push(`RESULT ${failures === 0 ? 'PASSED' : 'FAILED'}; ${failures} unresolved failure(s).`);
  mkdirSync(join(root, 'qa/atlas35.3'), { recursive: true });
  writeFileSync(join(root, 'qa/atlas35.3/shell.txt'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
  if (failures) process.exitCode = 1;
}
