import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { createHash } from 'node:crypto';

const artifactUrl = new URL('./Bon3D-VFX-Lab.html', import.meta.url);
const evidenceUrl = new URL('./evidence/', import.meta.url);
const html = readFileSync(artifactUrl, 'utf8');
const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
const results = [];

function check(name, verify) {
  try {
    results.push({ name, pass: true, details: verify() });
  } catch (error) {
    results.push({ name, pass: false, error: error.stack });
  }
}

function bootModules(context = createContext({})) {
  for (const [, , script] of scripts.slice(0, 2)) {
    runInContext(script, context, { filename: 'Bon3D-VFX-Lab.html', timeout: 1000 });
  }
  assert.ok(context.VFXCore, 'packed core loaded');
  assert.ok(context.VFXRender, 'packed renderer loaded');
  return context;
}

function tickFor(core, state, seconds, input) {
  for (let remaining = seconds; remaining > 1e-9; remaining -= 0.02) {
    core.tick(state, Math.min(remaining, 0.02), input);
  }
}

function walk(core, state, x, y, afterTick) {
  const dx = x - state.player.x;
  const dy = y - state.player.y;
  const distance = Math.hypot(dx, dy);
  assert.ok(distance > 0);
  const input = { x: dx / distance, y: dy / distance };
  for (let remaining = distance / 205; remaining > 1e-9; remaining -= 0.02) {
    core.tick(state, Math.min(remaining, 0.02), input);
    afterTick?.();
  }
  assert.ok(Math.hypot(state.player.x - x, state.player.y - y) < 0.01, `walk to ${x}, ${y}`);
}

function canvasRecorder() {
  let frame = [];
  let textBoxes = [];
  let totalCalls = 0;
  const alphaStack = [];
  const record = (method, args) => {
    for (const arg of args.flat()) {
      if (typeof arg === 'number') assert.ok(Number.isFinite(arg), `${method} contains a non-finite number`);
    }
    if (method === 'clearRect') { frame = []; textBoxes = []; }
    if (method === 'save') alphaStack.push(context.globalAlpha);
    if (method === 'restore') {
      assert.ok(alphaStack.length > 0, 'canvas restore has a matching save');
      context.globalAlpha = alphaStack.pop();
    }
    if (method === 'arc' || method === 'arcTo') assert.ok(args[method === 'arc' ? 2 : 4] >= 0, `${method} radius is nonnegative`);
    if (method === 'ellipse') assert.ok(args[2] >= 0 && args[3] >= 0, 'ellipse radii are nonnegative');
    if (method === 'fillText') {
      const [label, x, y, maxWidth] = args;
      const width = Math.min(context.measureText(label).width, maxWidth ?? Infinity);
      const height = Number(/([\d.]+)px/.exec(context.font)?.[1] ?? 10);
      const left = x - (context.textAlign === 'center' ? width / 2 : context.textAlign === 'right' ? width : 0);
      textBoxes.push({ label, left, right: left + width, top: y - height / 2, bottom: y + height / 2 });
    }
    frame.push([method, ...args]);
    totalCalls++;
  };
  const methods = ('arc arcTo beginPath bezierCurveTo clearRect clip closePath drawImage ellipse fill fillRect ' +
    'fillText lineTo moveTo quadraticCurveTo rect resetTransform restore rotate roundRect save scale setLineDash ' +
    'setTransform stroke strokeRect strokeText transform translate').split(' ');
  const context = Object.fromEntries(methods.map(method => [method, (...args) => record(method, args)]));
  context.globalAlpha = 1;
  context.measureText = label => ({ width: String(label).length * 8 });
  for (const method of ['createLinearGradient', 'createRadialGradient', 'createConicGradient']) {
    context[method] = (...args) => {
      record(method, args);
      return { addColorStop: (...stop) => record('addColorStop', stop) };
    };
  }
  const ctx = new Proxy(context, {
    set(target, key, value) {
      if (typeof value === 'number') assert.ok(Number.isFinite(value), `canvas ${key} is finite`);
      return Reflect.set(target, key, value);
    },
  });
  return {
    ctx,
    frame: () => frame,
    labels: () => frame.filter(([method]) => method === 'fillText' || method === 'strokeText').map(([, label]) => label),
    textBoxes: () => textBoxes,
    totalCalls: () => totalCalls,
    finishFrame: () => assert.equal(alphaStack.length, 0, 'canvas save and restore stay balanced'),
    clearFrame: () => { frame = []; textBoxes = []; },
  };
}

function walkFoundry(core, state, render = () => {}) {
  const outcomes = [];
  const mark = () => outcomes.push(state.events.at(-1)?.kind);
  assert.equal(core.action(state, 'bonk'), true);
  assert.equal(state.step, 1);
  mark();
  render();

  walk(core, state, 350, 170, render);
  assert.equal(core.action(state, 'poke'), true);
  tickFor(core, state, 0.3);
  assert.equal(state.step, 2);
  assert.equal(state.hits, 1);
  mark();
  render();

  walk(core, state, 630, 170, render);
  assert.equal(state.readyTarget, 'ready');
  mark();
  assert.equal(core.action(state, 'interact'), true);
  assert.equal(state.lever, true);
  assert.equal(state.step, 3);
  mark();
  render();

  walk(core, state, 610, 380, render);
  assert.equal(state.hazard, 'warning');
  mark();
  tickFor(core, state, 1.6);
  assert.equal(state.mistakes, 1);
  assert.equal(state.step, 3);
  mark();
  render();
  tickFor(core, state, 1.4);
  assert.equal(state.hazard, 'idle', 'the hazard stays disarmed until the player leaves');
  assert.equal(state.mistakes, 1);
  walk(core, state, 725, 380, render);
  walk(core, state, 610, 380, render);
  assert.equal(state.hazard, 'warning');
  walk(core, state, 725, 380, render);
  tickFor(core, state, state.hazardT + 0.04);
  assert.equal(state.hazard, 'resolve');
  assert.equal(state.step, 3, 'a clear warning alone does not finish the danger station');
  tickFor(core, state, 0.7);
  assert.equal(state.step, 4);
  assert.equal(state.mistakes, 1);
  mark();
  render();

  walk(core, state, 825, 400, render);
  assert.equal(state.readyTarget, 'reward');
  assert.equal(core.action(state, 'interact'), true);
  mark();
  render();
  assert.deepEqual(outcomes, ['bonk', 'poke', 'ready', 'interact', 'danger', 'hurt', 'safe', 'reward']);
  return outcomes;
}

function routeRenderer(renderer, state, style, reduced) {
  const canvas = canvasRecorder();
  return {
    canvas,
    render() {
      canvas.clearFrame();
      renderer.world(canvas.ctx, state, { style, reduced, intensity: 1 });
      canvas.finishFrame();
    },
  };
}

function simulateRoute(core, renderer, style, reduced) {
  const state = core.createState();
  const { canvas, render } = routeRenderer(renderer, state, style, reduced);
  core.startRoute(state);
  const outcomes = walkFoundry(core, state, render);
  assert.equal(state.completed, true);
  assert.equal(state.collected, true);
  assert.equal(state.step, 5);
  const elapsed = state.elapsed;
  assert.equal(core.action(state, 'interact'), false);
  tickFor(core, state, 0.2);
  assert.equal(state.elapsed, elapsed);
  assert.equal(state.events.filter(event => event.kind === 'reward').length, 1);
  assert.equal(state.ready, false);
  core.startRoute(state);
  assert.equal(state.collected, false);
  assert.equal(state.completed, false);
  assert.equal(state.step, 0);
  assert.equal(state.mistakes, 0);
  assert.equal(state.elapsed, 0);
  assert.equal(state.events.length, 0);

  return { elapsed, outcomes, drawCalls: canvas.totalCalls() };
}

function enterAnnex(core, state, render) {
  core.startRoute(state, 'extended');
  const outcomes = walkFoundry(core, state, render);
  assert.equal(state.completed, false, 'the Foundry seal leaves the relay open');
  assert.equal(state.step, 5);
  assert.equal(state.room, 'course');
  assert.equal(core.action(state, 'interact'), true, 'Interact at the transfer after the Foundry seal');
  assert.equal(state.step, 6);
  assert.equal(state.room, 'annex');
  assert.ok(Math.hypot(state.player.x - 95, state.player.y - 190) < 0.01, 'arrive at the annex entry');
  render?.();
  return outcomes;
}

function armTrial(core, state, id, warning) {
  assert.equal(core.action(state, 'interact'), true, `arm ${id} with Interact`);
  assert.equal(state.trial?.id, id);
  assert.equal(state.trial?.phase, 'warning');
  assert.equal(state.trial?.remaining, warning);
}

function waitForActive(core, state) {
  tickFor(core, state, state.trial.remaining + 0.003);
  assert.equal(state.trial?.phase, 'active');
}

function finishTrial(core, state) {
  tickFor(core, state, state.trial.remaining + 0.003);
  assert.equal(state.trial, null, 'the next attempt can be armed after resolution');
}

function lateAttempt(core, state, exitLead, render = () => {}) {
  walk(core, state, 136, 190, render);
  armTrial(core, state, 'late', 1.5);
  render();
  tickFor(core, state, state.trial.remaining - exitLead - 6 / 205);
  walk(core, state, 124, 190, render);
  assert.ok(Math.abs(state.trial.exitLead - exitLead) < 0.001, 'lead is measured at the interpolated circle exit');
  waitForActive(core, state);
  render();
  finishTrial(core, state);
  render();
}

function nearAttempt(core, state, distance, render = () => {}) {
  walk(core, state, 690 - distance, 190, render);
  armTrial(core, state, 'near', 1);
  render();
  waitForActive(core, state);
  render();
  finishTrial(core, state);
  render();
}

function walkToMixerPad(core, state, render = () => {}) {
  walk(core, state, 420, 390, render);
  armTrial(core, state, 'overlap', 1.4);
  render();
  walk(core, state, 544, 390, render);
  walk(core, state, 540, 390, render);
  assert.equal(state.player.fx, -1, 'the movement input faces the Poke target');
  waitForActive(core, state);
  render();
}

function finishMixer(core, state, render = () => {}) {
  walkToMixerPad(core, state, render);
  assert.equal(core.action(state, 'poke'), true);
  tickFor(core, state, 0.26);
  assert.equal(state.trial.pokeHit, false, 'mixer Poke uses the same delayed active window');
  tickFor(core, state, 0.03);
  assert.equal(state.trial.pokeHit, true);
  finishTrial(core, state);
  render();
  const events = state.events.slice(-3);
  assert.deepEqual(Array.from(events, event => event.kind), ['safe', 'poke', 'reward']);
  assert.equal(new Set(Array.from(events, event => event.start)).size, 1, 'all three cues start on the same simulation tick');
  assert.equal(new Set(Array.from(events, event => event.batch)).size, 1, 'all three cues share a replay batch');
  assert.ok(events[0].batch, 'the replay batch has an ID');
  return events;
}

function listenerTarget() {
  const listeners = new Map();
  return {
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(listener);
    },
    dispatch(type, props = {}) {
      const event = { type, target: this, currentTarget: this, defaultPrevented: false,
        preventDefault() { this.defaultPrevented = true; }, ...props };
      this[`on${type}`]?.(event);
      for (const listener of listeners.get(type) ?? []) listener(event);
      return event;
    },
  };
}

function fakeDom() {
  const elements = [];
  const canvases = [];
  const document = { ...listenerTarget(), hidden: false };
  const match = (element, selector) => {
    const data = /^\[data-([\w-]+)(?:="([^"]+)")?\]$/.exec(selector);
    if (data) return data[2] === undefined ? data[1] in element.dataset : element.dataset[data[1]] === data[2];
    if (selector.startsWith('#')) return element.id === selector.slice(1);
    if (selector.startsWith('.')) return element.className.split(/\s+/).includes(selector.slice(1));
    return element.tagName.toLowerCase() === selector;
  };
  function createElement(tag, attrs = '') {
    const attributes = new Map();
    for (const [, key, value] of attrs.matchAll(/([\w-]+)="([^"]*)"/g)) attributes.set(key, value);
    const classes = new Set();
    const element = {
      ...listenerTarget(), tagName: tag.toUpperCase(), id: attributes.get('id') ?? '',
      textContent: '', className: attributes.get('class') ?? '', style: {}, checked: false, value: attributes.get('value') ?? '',
      width: Number(attributes.get('width') ?? 0), height: Number(attributes.get('height') ?? 0),
      children: [], captures: new Set(), dataset: {},
      classList: {
        toggle(name, force = !classes.has(name)) {
          if (force) classes.add(name);
          else classes.delete(name);
          return force;
        },
        contains: name => classes.has(name),
      },
      setAttribute: (name, value) => attributes.set(name, String(value)),
      getAttribute: name => attributes.get(name) ?? null,
      append(...children) { this.children.push(...children); },
      replaceChildren(...children) { this.children = children; },
      querySelector(selector) { return this.children.find(child => match(child, selector)) ?? null; },
      focus() { document.activeElement = this; },
      click() { return this.dispatch('click', { detail: 0 }); },
      setPointerCapture(id) { this.captures.add(id); },
      hasPointerCapture(id) { return this.captures.has(id); },
      releasePointerCapture(id) { this.captures.delete(id); },
      set innerHTML(markup) {
        this.children = [...markup.matchAll(/<(canvas|p)\b([^>]*)>/gi)].map(([, child, childAttrs]) => createElement(child, childAttrs));
      },
    };
    for (const [key, value] of attributes) {
      if (key.startsWith('data-')) element.dataset[key.slice(5)] = value;
    }
    if (tag === 'canvas') {
      const recorder = canvasRecorder();
      canvases.push(recorder);
      element.getContext = name => {
        assert.equal(name, '2d');
        return recorder.ctx;
      };
      recorder.ctx.canvas = element;
    }
    elements.push(element);
    return element;
  }
  document.body = createElement('body');
  document.activeElement = document.body;
  document.createElement = createElement;
  document.getElementById = id => elements.find(element => element.id === id) ?? null;
  document.querySelectorAll = selector => elements.filter(element => match(element, selector));
  document.querySelector = selector => document.querySelectorAll(selector)[0] ?? null;
  for (const [, tag, attrs] of html.split(/<script\b/i)[0].matchAll(/<([a-z][\w-]*)\b([^>]*)>/gi)) {
    if (/\b(?:id|data-[\w-]+)="/.test(attrs)) createElement(tag, attrs);
  }
  return { document, canvases };
}

function bootApp(startReduced) {
  const { document, canvases } = fakeDom();
  const byId = id => {
    const element = document.getElementById(id);
    assert.ok(element, `DOM element #${id}`);
    return element;
  };
  const byData = (name, value) => {
    const element = document.querySelector(`[data-${name}="${value}"]`);
    assert.ok(element, `DOM control ${name}=${value}`);
    return element;
  };
  const callbacks = [];
  const requestAnimationFrame = callback => callbacks.push(callback);
  const window = { ...listenerTarget(), requestAnimationFrame,
    matchMedia: () => ({ matches: startReduced, addEventListener() {}, addListener() {} }),
  };
  const context = bootModules(createContext({ document, window, requestAnimationFrame }));
  const createState = context.VFXCore.createState;
  let state;
  context.VFXCore.createState = () => { state = createState(); return state; };
  runInContext(scripts[2][2], context, { filename: 'Bon3D-VFX-Lab.html', timeout: 1000 });
  assert.ok(state, 'packed app creates its course state');
  let time = 1000;
  function frame(count = 1) {
    for (let i = 0; i < count; i++) {
      assert.equal(callbacks.length, 1, 'one scheduled frame');
      canvases.forEach(canvas => canvas.clearFrame());
      callbacks.shift()(time);
      canvases.forEach(canvas => canvas.finishFrame());
      time += 20;
    }
  }
  return { document, window, canvases, state, frame, byId, byData };
}

check('Packed artifact is self-contained', () => {
  assert.equal(scripts.length, 3, 'core, renderer, and app are inline');
  assert.ok(scripts.every(([, attrs]) => !/\bsrc\s*=/i.test(attrs)));
  assert.doesNotMatch(html, /\/\* (?:STYLES|CORE|RENDERER|APP) \*\//);
  assert.doesNotMatch(html, /(?:https?:\/\/|@import\b|\b(?:src|srcset|href)\s*=\s*["'](?!#)|url\()/i);
  for (const [, , script] of scripts) {
    assert.doesNotMatch(script, /\b(?:fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|localStorage|sessionStorage|indexedDB|caches|require)\b|\bimport(?:\s|\()|\bdocument\s*\.\s*cookie\b/);
  }
  return { bytes: Buffer.byteLength(html), inlineScripts: scripts.length };
});

check('Poke window, recovery, guard, and eligibility drive distinct outcomes', () => {
  const { VFXCore: core } = bootModules();
  const pointedState = (x, fx = 1) => {
    const state = core.createState();
    Object.assign(state.player, { x, y: 170, fx, fy: 0 });
    return state;
  };
  const state = pointedState(280);
  core.action(state, 'poke');
  assert.equal(state.cooldown, 0.5);
  assert.equal(state.attack, 0.28);
  assert.equal(state.hits, 0);
  assert.equal(state.events.at(-1)?.kind, 'thrust', 'Poke gives immediate action feedback');
  assert.ok(!state.events.some(event => event.kind === 'miss'), 'miss waits for the active window');
  tickFor(core, state, 0.271);
  assert.ok(state.attack > 0);
  assert.ok(!state.events.some(event => event.kind === 'miss'));
  tickFor(core, state, 0.012);
  assert.equal(state.attack, 0);
  assert.equal(state.events.at(-1)?.kind, 'miss');
  tickFor(core, state, 0.206);
  assert.ok(state.cooldown > 0);
  assert.equal(core.action(state, 'poke'), false);
  assert.equal(state.attack, 0, 'recovering input starts no second attack');
  assert.equal(state.events.filter(event => event.kind === 'miss').length, 1);
  tickFor(core, state, 0.012);
  assert.equal(state.cooldown, 0);
  core.action(state, 'poke');
  assert.equal(state.attack, 0.28);

  const away = pointedState(350, -1);
  core.action(away, 'poke');
  tickFor(core, away, 0.29);
  assert.equal(away.events.at(-1)?.kind, 'miss');
  assert.equal(away.hits, 0);

  const guard = pointedState(350);
  guard.targetBlocked = true;
  core.action(guard, 'poke');
  tickFor(core, guard, 0.29);
  assert.equal(guard.events.at(-1)?.kind, 'blocked');
  assert.equal(guard.hits, 0);
  tickFor(core, guard, 0.22);
  guard.targetBlocked = false;
  core.action(guard, 'poke');
  tickFor(core, guard, 0.29);
  assert.equal(guard.events.at(-1)?.kind, 'poke');
  assert.equal(guard.hits, 1);

  const earlySeal = core.createState();
  core.startRoute(earlySeal);
  Object.assign(earlySeal.player, { x: 710, y: 170 });
  core.tick(earlySeal, 0.02);
  assert.equal(earlySeal.ready, false);
  assert.equal(core.action(earlySeal, 'interact'), false);
  assert.equal(earlySeal.lever, false);
  assert.match(earlySeal.message, /Finish Bonk and Poke/i);
  Object.assign(earlySeal.player, { x: 830, y: 400 });
  core.tick(earlySeal, 0.02);
  assert.equal(earlySeal.ready, false);
  assert.equal(core.action(earlySeal, 'interact'), false);
  assert.equal(earlySeal.events.length, 0, 'ineligible interactions give no success effect');
  assert.match(earlySeal.message, /Complete the four feedback stations/i);
  assert.equal(earlySeal.collected, false);
  assert.equal(earlySeal.step, 0);
  return { activeSeconds: 0.28, cooldownSeconds: 0.5, outcomes: ['miss', 'blocked', 'poke'], ineligibleInteractions: ['lever', 'reward'] };
});

check('The five-station walking route gives the same outcome in all presentations', () => {
  const { VFXCore: core, VFXRender: renderer } = bootModules();
  assert.equal(core.STYLES.length, 3);
  let baseline;
  const variants = [];
  for (const style of core.STYLES) {
    for (const reduced of [false, true]) {
      const run = simulateRoute(core, renderer, style.id, reduced);
      const { drawCalls, ...outcome } = run;
      baseline ??= outcome;
      assert.deepEqual(outcome, baseline);
      assert.ok(drawCalls > 0);
      variants.push({ style: style.id, reduced, drawCalls });
    }
  }
  return { ...baseline, variants };
});

check('The ten-station relay walks from Foundry to annex and completes in every presentation', () => {
  const { VFXCore: core, VFXRender: renderer } = bootModules();
  const variants = [];
  let baseline;
  for (const { id: style } of core.STYLES) {
    for (const reduced of [false, true]) {
      const state = core.createState();
      const { canvas, render } = routeRenderer(renderer, state, style, reduced);
      const outcomes = enterAnnex(core, state, render);
      assert.equal(core.getRoute(state).length, 10);
      assert.ok(core.getStations(state).some(station => station.id === 'late'));

      lateAttempt(core, state, 0.25, render);
      assert.equal(state.step, 7);
      assert.equal(state.annexDone.late, true);
      assert.equal(state.events.at(-1)?.kind, 'lateDodge');
      outcomes.push(state.events.at(-1).kind);

      nearAttempt(core, state, 80, render);
      assert.equal(state.step, 8);
      assert.equal(state.annexDone.near, true);
      assert.equal(state.events.at(-1)?.kind, 'nearMiss');
      outcomes.push(state.events.at(-1).kind);

      const batch = finishMixer(core, state, render);
      assert.equal(state.step, 9);
      assert.equal(state.annexDone.overlap, true);
      outcomes.push(...Array.from(batch, event => event.kind));
      walk(core, state, 830, 420, render);
      assert.equal(state.readyTarget, 'finale');
      assert.equal(core.action(state, 'interact'), true);
      assert.equal(state.step, 10);
      assert.equal(state.completed, true);
      assert.equal(state.annexCollected, true);
      assert.equal(state.events.at(-1)?.kind, 'reward');
      outcomes.push(state.events.at(-1).kind);
      render();

      const elapsed = state.elapsed;
      const serial = state.serial;
      assert.equal(core.action(state, 'interact'), false, 'the finale seal cannot be collected twice');
      tickFor(core, state, 0.2);
      assert.equal(state.serial, serial);
      assert.equal(state.elapsed, elapsed);
      const run = { elapsed, outcomes, mistakes: state.mistakes };
      assert.equal(run.mistakes, 1, 'only the intentional Foundry catch increments retries');
      baseline ??= run;
      assert.deepEqual(run, baseline);

      core.startRoute(state, 'extended');
      assert.equal(state.room, 'course');
      assert.equal(state.step, 0);
      assert.equal(state.collected, false);
      assert.equal(state.annexCollected, false);
      assert.equal(state.completed, false);
      assert.equal(state.trial, null);
      assert.ok(Object.values(state.annexDone).every(done => done === false));
      assert.equal(state.events.length, 0);
      variants.push({ style, reduced, drawCalls: canvas.totalCalls() });
    }
  }
  return { ...baseline, stations: 10, variants };
});

check('Annex trials distinguish early, late, near, too far, and caught outcomes', () => {
  const { VFXCore: core } = bootModules();
  const state = core.createState();
  enterAnnex(core, state);
  walk(core, state, 610, 190);
  assert.equal(core.action(state, 'interact'), false, 'a later station cannot skip the first trial');
  assert.equal(state.trial, null);
  walk(core, state, 830, 420);
  assert.equal(core.action(state, 'interact'), false, 'the finale cannot skip the trials');
  assert.equal(state.step, 6);

  lateAttempt(core, state, 0.35);
  assert.equal(state.step, 6, 'leaving just before the late window does not progress');
  assert.equal(state.annexDone.late, false);
  assert.match(state.message, /early/i);
  assert.equal(state.trialStats.at(-1)?.kind, 'early');
  assert.ok(!state.events.some(event => event.kind === 'lateDodge'));
  lateAttempt(core, state, 0.25);
  assert.equal(state.step, 7, 'the same trial advances when exit is within the late window');

  nearAttempt(core, state, 93);
  assert.equal(state.step, 7, 'clear of both the active circle and the near-miss band');
  assert.equal(state.annexDone.near, false);
  assert.match(state.message, /far|closer/i);
  assert.equal(state.trialStats.at(-1)?.kind, 'tooFar');
  assert.ok(!state.events.some(event => event.kind === 'nearMiss'));
  nearAttempt(core, state, 67);
  assert.equal(state.step, 7, 'the active circle still catches an inside position');
  assert.equal(state.annexDone.near, false);
  assert.equal(state.trialStats.at(-1)?.kind, 'hurt');
  assert.equal(state.events.filter(event => event.kind === 'hurt').length, 1, 'one catch for the entire active phase');

  walk(core, state, 688, 259.99);
  armTrial(core, state, 'near', 1);
  waitForActive(core, state);
  assert.ok(Math.hypot(state.player.x - 690, state.player.y - 190) > 70);
  walk(core, state, 692, 259.99);
  assert.ok(Math.hypot(state.player.x - 690, state.player.y - 190) > 70);
  assert.equal(state.trial.caught, true, 'an active segment crossing catches even when both endpoints are clear');
  finishTrial(core, state);
  assert.equal(state.step, 7);

  nearAttempt(core, state, 73);
  assert.equal(state.step, 8, 'a retry just outside the active circle is eligible');
  assert.equal(state.events.at(-1)?.kind, 'nearMiss');
  assert.ok(Math.abs(state.trialStats.at(-1).clearance - 3) < 0.001);

  walkToMixerPad(core, state);
  finishTrial(core, state);
  assert.equal(state.step, 8, 'escaping without an active Poke cannot award the mixer seal');
  assert.equal(state.annexDone.overlap, false);
  assert.ok(!state.events.some(event => event.batch));

  walkToMixerPad(core, state);
  tickFor(core, state, state.trial.remaining - 0.275);
  assert.ok(Math.abs(state.trial.remaining - 0.275) < 0.001);
  assert.equal(core.action(state, 'poke'), true, 'the target is in range and faced');
  tickFor(core, state, 0.3);
  assert.equal(state.step, 8, 'Poke contact after the active window cannot complete the mixer');
  assert.equal(state.annexDone.overlap, false);
  assert.ok(!state.events.some(event => event.batch));

  const batch = finishMixer(core, state);
  assert.equal(state.step, 9);
  assert.equal(batch.length, 3);
  return { lateExitLeadSeconds: [0.35, 0.25], nearDistances: [93, 67, 73], sweptCatch: true, mixerLateAttemptSecondsLeft: 0.275, mixerRetry: true };
});

check('Canvas effects stay distinct, keep finite geometry, and keep reduced-motion labels', () => {
  const { VFXCore: core, VFXRender: renderer } = bootModules();
  const cueKinds = ['bonk', 'thrust', 'poke', 'miss', 'blocked', 'ready', 'interact', 'danger', 'dangerActive', 'hurt', 'safe', 'reward'];
  for (const kind of cueKinds) {
    const drawings = new Set();
    assert.ok(core.LABELS[kind], `label for ${kind}`);
    for (const style of core.STYLES) {
      const canvas = canvasRecorder();
      const options = { kind, label: core.LABELS[kind], x: 160, y: 118, dx: 1, dy: 0 };
      const normal = core.effectPlan(kind, style.id, false, 1.5);
      const reduced = core.effectPlan(kind, style.id, true, 1.5);
      assert.ok(normal.particles > 0);
      assert.deepEqual([reduced.particles, reduced.travel, reduced.scale, reduced.shake], [0, 0, 0, 0]);
      assert.ok(reduced.duration >= 1.4);
      renderer.sample(canvas.ctx, options, normal.duration / 3, style.id, false, 1.5);
      canvas.finishFrame();
      assert.ok(canvas.labels().includes(options.label), `full-motion label for ${kind}/${style.id}`);
      drawings.add(JSON.stringify(canvas.frame()));

      canvas.clearFrame();
      renderer.sample(canvas.ctx, options, 0.1, style.id, true, 0.5);
      canvas.finishFrame();
      const stamp = JSON.stringify(canvas.frame());
      canvas.clearFrame();
      renderer.sample(canvas.ctx, options, 1.39, style.id, true, 1.5);
      canvas.finishFrame();
      assert.ok(canvas.labels().includes(options.label), `reduced label for ${kind}/${style.id} at 1.39s`);
      assert.equal(JSON.stringify(canvas.frame()), stamp, `${kind}/${style.id} reduced geometry is stable`);
    }
    if (kind !== 'miss') assert.equal(drawings.size, 3, `distinct full-motion canvas paint commands for ${kind}`);
  }
  return { kinds: cueKinds, styleCount: 3, reducedLabelProbeSeconds: 1.39 };
});

function composedLabelBoxes(canvas, labels, width, height) {
  const boxes = labels.map(label => {
    const occurrences = canvas.textBoxes().filter(box => box.label === label);
    assert.equal(occurrences.length, 1, `${label} is painted once`);
    return occurrences[0];
  });
  for (const box of boxes) {
    assert.ok(box.left >= 0 && box.right <= width && box.top >= 0 && box.bottom <= height, `${box.label} fits in the canvas`);
    const row = canvas.frame().find(([method, x, y, w, h]) => method === 'roundRect'
      && h < 60 && w > 200 && x < box.left && x + w > box.right && y < box.top && y + h > box.bottom);
    assert.ok(row, `${box.label} has a reserved row with padding`);
  }
  assert.ok(boxes.every((box, i) => i === 0 || boxes[i - 1].bottom < box.top), 'cue labels occupy separate vertical lanes');
  return boxes;
}

check('Simultaneous cues share a replay while reduced-motion labels hold in separate lanes', () => {
  const { VFXCore: core, VFXRender: renderer } = bootModules();
  const state = core.createState();
  core.startPractice(state, 'annex');
  const batch = finishMixer(core, state);
  const group = core.composeCue([...batch].reverse());
  assert.equal(group.kind, 'simultaneous');
  assert.deepEqual(Array.from(group.events, cue => cue.kind), ['safe', 'poke', 'reward']);
  assert.equal(group.start, batch[0].start);
  const labels = Array.from(group.events, cue => cue.label);
  const canvas = canvasRecorder();
  const sample = (event, age, style, reduced, intensity) => {
    canvas.clearFrame();
    renderer.sample(canvas.ctx, event, age, style, reduced, intensity);
    canvas.finishFrame();
  };
  const fullDrawings = new Set();
  for (const { id } of core.STYLES) {
    for (const [kind, fullDuration, reducedDuration] of [['lateDodge', 1.15, 2.1], ['nearMiss', 0.75, 1.7], ['simultaneous', 2.8, 3.2]]) {
      const full = core.effectPlan(kind, id, false);
      const reduced = core.effectPlan(kind, id, true);
      assert.equal(full.duration, fullDuration);
      assert.equal(reduced.duration, reducedDuration);
      assert.deepEqual([reduced.particles, reduced.travel, reduced.scale, reduced.shake], [0, 0, 0, 0]);
      if (kind === 'simultaneous') continue;
      const event = { kind, label: core.LABELS[kind], dx: 1, dy: 0 };
      sample(event, 0.1, id, true, 0.5);
      const beginning = canvas.frame();
      sample(event, reducedDuration - 0.01, id, true, 1.5);
      assert.ok(canvas.labels().includes(event.label));
      assert.deepEqual(canvas.frame(), beginning, `${kind} keeps the same reduced-motion geometry while visible`);
    }

    sample(group, 0.15, id, false, 1);
    const fullBoxes = composedLabelBoxes(canvas, labels, 320, 210);
    fullDrawings.add(JSON.stringify(canvas.frame()));
    sample(group, 2.79, id, false, 1);
    assert.deepEqual(composedLabelBoxes(canvas, labels, 320, 210), fullBoxes, 'all three full-motion labels hold until the group ends');
    sample(group, 2.81, id, false, 1);
    assert.ok(!canvas.labels().some(label => labels.includes(label)), 'the full-motion replay ends');

    sample(group, 0.15, id, true, 0.5);
    const reducedStart = canvas.frame();
    const startBoxes = composedLabelBoxes(canvas, labels, 320, 210);
    sample(group, 3.19, id, true, 1.5);
    assert.deepEqual(canvas.frame(), reducedStart, 'reduced mixer geometry does not travel or scale as cues age');
    assert.deepEqual(composedLabelBoxes(canvas, labels, 320, 210), startBoxes, 'all reduced labels remain in place for inspection');
    sample(group, 3.21, id, true, 1.5);
    assert.ok(!canvas.labels().some(label => labels.includes(label)), 'the reduced replay ends');
  }
  assert.equal(fullDrawings.size, 3, 'the mixer preserves the three presentation styles');

  tickFor(core, state, 3.19);
  canvas.clearFrame();
  renderer.world(canvas.ctx, state, { style: 'marrow', reduced: true, intensity: 1 });
  canvas.finishFrame();
  composedLabelBoxes(canvas, labels, 960, 560);
  return { labels, reducedProbeSeconds: 3.19, distinctStyles: fullDrawings.size };
});

check('Packed UI connects keyboard, touch pointers, pause, and cue controls', () => {
  const { document, window, state, frame, canvases, byId, byData } = bootApp(true);
  const sendKey = (type, code, target = byId('world')) => document.dispatch(type, { code, target });
  frame();
  assert.equal(canvases.length, 4);
  assert.equal(byId('reduced').checked, true);
  assert.equal(document.body.classList.contains('reduced'), true);
  byId('target').value = 'blocked';
  byId('target').dispatch('change');
  frame();
  assert.equal(state.targetBlocked, true);
  assert.ok(canvases[0].labels().includes('GUARDED'));
  byId('reduced').checked = false;
  byId('reduced').dispatch('change');
  assert.equal(document.body.classList.contains('reduced'), false);

  const style = byData('style', 'woodcut');
  style.click();
  assert.equal(style.getAttribute('aria-pressed'), 'true');
  assert.equal(byData('style', 'marrow').getAttribute('aria-pressed'), 'false');
  byId('route').click();
  frame();
  assert.equal(document.activeElement, byId('world'));
  assert.equal(byId('target').disabled, true);
  assert.equal(state.targetBlocked, false);
  assert.match(byId('mode').textContent, /CHALLENGE/);
  assert.equal(byId('interactState').textContent, 'INTERACT: not ready');
  assert.equal(sendKey('keydown', 'KeyB').defaultPrevented, true);
  frame();
  assert.equal(state.step, 1);
  assert.equal(state.bonks, 1);
  assert.match(byId('actionState').textContent, /POKE READY/);
  assert.ok(canvases.slice(1).every(canvas => canvas.labels().includes('BONK!')));

  const startX = state.player.x;
  sendKey('keydown', 'KeyD');
  frame(10);
  assert.ok(state.player.x > startX + 30);
  sendKey('keyup', 'KeyD');
  const keyEnd = state.player.x;
  frame(3);
  assert.equal(state.player.x, keyEnd);
  sendKey('keydown', 'KeyD', byId('intensity'));
  frame(3);
  assert.equal(state.player.x, keyEnd, 'range control retains its keyboard input');

  const right = byData('move', 'right');
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    const x = state.player.x;
    assert.equal(right.dispatch('pointerdown', { pointerId: 11 }).defaultPrevented, true);
    assert.ok(right.hasPointerCapture(11));
    right.dispatch('pointerdown', { pointerId: 12 });
    frame(2);
    assert.ok(state.player.x > x, `pointer movement before ${type}`);
    right.dispatch(type, { pointerId: 11 });
    const oneHeld = state.player.x;
    frame(2);
    assert.ok(state.player.x > oneHeld, 'one pointer release leaves the other held');
    right.dispatch(type, { pointerId: 12 });
    const allReleased = state.player.x;
    frame(2);
    assert.equal(state.player.x, allReleased, `movement clears after ${type}`);
  }

  right.dispatch('pointerdown', { pointerId: 13 });
  frame(34);
  right.dispatch('pointerup', { pointerId: 13 });
  assert.ok(state.player.x > 310 && state.player.x < 425, 'held touch movement reaches Poke range');
  const poke = byData('action', 'poke');
  assert.equal(poke.dispatch('pointerdown', { pointerId: 15 }).defaultPrevented, true);
  const afterPoke = state.message;
  poke.dispatch('click', { detail: 1 });
  assert.equal(state.message, afterPoke, 'the pointer-generated click does not fire a second action');
  frame();
  assert.match(byId('actionState').textContent, /RECOVER/);
  frame(15);
  assert.equal(state.hits, 1);
  assert.equal(state.step, 2);
  assert.equal(byId('cueLabel').textContent, 'POKE HIT');

  sendKey('keydown', 'KeyD');
  right.dispatch('pointerdown', { pointerId: 14 });
  byId('pause').click();
  const pausedX = state.player.x;
  const pausedTime = state.time;
  frame(4);
  assert.match(byId('mode').textContent, /PAUSED/);
  assert.equal(state.time, pausedTime);
  byData('action', 'bonk').click();
  assert.equal(state.bonks, 1);
  byId('pause').click();
  frame(3);
  assert.equal(state.player.x, pausedX, 'pause cleared keyboard and pointer state');
  sendKey('keydown', 'KeyD');
  window.dispatch('blur');
  frame(3);
  assert.match(byId('mode').textContent, /PAUSED/);
  byId('pause').click();
  frame(3);
  assert.equal(state.player.x, pausedX, 'blur cleared held input');

  const beforeSample = state.serial;
  const rewardSample = byId('samples').children.find(button => /reward/i.test(button.textContent));
  assert.ok(rewardSample, 'reward sample control');
  rewardSample.click();
  frame();
  assert.equal(state.serial, beforeSample);
  assert.equal(state.collected, false);
  assert.equal(byId('cueLabel').textContent, '+1 LAB SEAL');
  byId('scrub').value = '0.75';
  byId('scrub').dispatch('input');
  frame();
  assert.match(byId('mode').textContent, /PAUSED/);
  assert.equal(byId('cueAge').textContent, '0.75s');
  byId('replay').click();
  frame();
  assert.ok(Number.parseFloat(byId('cueAge').textContent) <= 0.02);
  const replayTime = state.time;
  frame(4);
  assert.ok(Number.parseFloat(byId('cueAge').textContent) >= 0.08);
  assert.equal(state.time, replayTime, 'cue replay runs while the course stays paused');
  const hitHistory = byId('history').children.find(button => /POKE HIT/.test(button.textContent));
  assert.ok(hitHistory, 'live Poke result is available in history');
  hitHistory.click();
  frame();
  assert.equal(byId('cueLabel').textContent, 'POKE HIT');

  byId('pause').click();
  byData('style', 'spectral').click();
  const holdKey = (code, frames) => {
    sendKey('keydown', code);
    frame(frames);
    sendKey('keyup', code);
  };
  holdKey('ArrowRight', 75);
  assert.equal(state.readyTarget, 'ready');
  sendKey('keydown', 'KeyE');
  assert.equal(state.step, 3);
  frame();
  assert.equal(byId('interactState').textContent, 'INTERACT: not ready', 'used lever does not falsely claim to be out of reach');
  holdKey('ArrowDown', 51);
  assert.equal(state.hazard, 'warning');
  holdKey('ArrowRight', 27);
  frame(110);
  assert.equal(state.step, 4);
  holdKey('ArrowRight', 20);
  assert.equal(state.readyTarget, 'reward');
  byData('action', 'interact').click();
  frame(3);
  assert.equal(state.completed, true);
  assert.equal(byId('results').children.length, 1);
  assert.match(byId('results').children[0].textContent, /Mixed settings/);
  byId('practice').click();
  frame();
  assert.match(byId('mode').textContent, /FREE PRACTICE/);
  assert.equal(state.route, false);
  assert.equal(state.hits, 0);
  assert.equal(byId('target').disabled, false);
  assert.equal(byId('results').children.length, 1, 'practice reset leaves the session comparison available');
  return { canvasCount: canvases.length, pointerEndings: ['pointerup', 'pointercancel', 'lostpointercapture'] };
});

check('Packed annex controls arm from touch, clear canceled movement, and replay the live mixer group', () => {
  const { document, state, frame, canvases, byId, byData } = bootApp(true);
  const world = byId('world');
  const hold = (direction, frames, end = 'pointerup') => {
    const control = byData('move', direction);
    control.dispatch('pointerdown', { pointerId: 31 });
    assert.ok(control.hasPointerCapture(31));
    frame(frames);
    control.dispatch(end, { pointerId: 31 });
  };
  const tap = action => {
    const control = byData('action', action);
    assert.equal(control.dispatch('pointerdown', { pointerId: 32 }).defaultPrevented, true);
    control.dispatch('pointerup', { pointerId: 32 });
    control.dispatch('click', { detail: 1 });
  };
  frame();
  byId('extended').click();
  frame();
  assert.equal(document.activeElement, world);
  assert.equal(state.routeKind, 'extended');
  assert.equal(byId('routeSteps').children.length, 10);

  byId('annexPractice').click();
  frame();
  assert.equal(document.activeElement, world);
  assert.equal(state.room, 'annex');
  assert.equal(state.route, false);
  hold('right', 12, 'pointercancel');
  const armedX = state.player.x;
  frame(2);
  assert.equal(state.player.x, armedX, 'cancelled movement leaves the player at the timing rim');
  assert.equal(state.readyTarget, 'late');
  tap('interact');
  frame();
  assert.equal(state.trialAttempts.late, 1, 'the touch-generated click does not arm twice');
  assert.match(byId('trialStatus').textContent, /WARNING/);
  frame(62);
  assert.match(byId('trialStatus').textContent, /EXIT WINDOW NOW/);
  hold('left', 5, 'lostpointercapture');
  const clearX = state.player.x;
  frame(40);
  assert.equal(state.player.x, clearX, 'lost capture ends movement through the rest of the trial');
  assert.equal(state.annexDone.late, true);

  byId('annexPractice').click();
  frame();
  hold('right', 79);
  hold('down', 49);
  assert.equal(state.readyTarget, 'overlap');
  const key = document.dispatch('keydown', { code: 'KeyE', target: world });
  assert.equal(key.defaultPrevented, true);
  assert.equal(state.trial?.id, 'overlap');
  hold('right', 30);
  hold('left', 1);
  frame(41);
  assert.match(byId('trialStatus').textContent, /ACTIVE.*POKE NOW/);
  tap('poke');
  frame(15);
  assert.match(byId('trialStatus').textContent, /HIT REGISTERED/);
  frame(30);
  assert.equal(state.annexDone.overlap, true);
  const labels = ['DANGER CLEAR', 'POKE HIT', '+1 SYNC SEAL'];
  const previews = canvases.slice(1);
  assert.ok(previews.every(canvas => labels.every(label => canvas.labels().includes(label))));
  assert.match(byId('cueLabel').textContent, /SIMULTANEOUS/);
  assert.equal(byId('cueTranscript').textContent, labels.join(' | '));

  const groupHistory = byId('history').children.find(button => /SIMULTANEOUS/.test(button.textContent));
  assert.ok(groupHistory, 'live mixer batch has a replayable history entry');
  byId('pause').click();
  const frozenTime = state.time;
  groupHistory.click();
  frame();
  assert.ok(previews.every(canvas => labels.every(label => canvas.labels().includes(label))));
  byId('scrub').value = '3.19';
  byId('scrub').dispatch('input');
  frame();
  assert.equal(byId('cueAge').textContent, '3.19s');
  assert.ok(previews.every(canvas => labels.every(label => canvas.labels().includes(label))));
  byId('replay').click();
  frame();
  assert.ok(Number.parseFloat(byId('cueAge').textContent) <= 0.021);
  assert.ok(previews.every(canvas => labels.every(label => canvas.labels().includes(label))));
  assert.equal(state.time, frozenTime, 'history, scrub, and replay leave the trial simulation paused');

  byId('route').click();
  frame();
  assert.equal(state.room, 'course');
  assert.equal(state.routeKind, 'classic');
  assert.equal(byId('routeSteps').children.length, 5);
  return { replayLabels: labels, scrubSeconds: 3.19, canceledPointerEndings: ['pointercancel', 'lostpointercapture'] };
});

const passed = results.filter(result => result.pass).length;
const evidence = {
  artifact: 'Bon3D-VFX-Lab.html',
  bytes: Buffer.byteLength(html),
  sha256: createHash('sha256').update(html).digest('hex'),
  method: 'Node VM with synthetic events and recorded Canvas 2D commands',
  limitations: 'No browser layout, real input hardware, pixels, audio, or play feel observed.',
  passed,
  total: results.length,
  results,
};
const log = [
  `${passed}/${results.length} synthetic check groups passed.`,
  evidence.limitations,
  ...results.map(({ name, pass, error }) => `${pass ? 'PASS' : 'FAIL'} ${name}${error ? `\n${error}` : ''}`),
].join('\n');
mkdirSync(evidenceUrl, { recursive: true });
writeFileSync(new URL('verification.json', evidenceUrl), JSON.stringify(evidence, null, 2) + '\n');
writeFileSync(new URL('verification.log', evidenceUrl), log + '\n');
console.log(log);
if (passed !== results.length) process.exitCode = 1;
