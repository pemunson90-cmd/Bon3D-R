import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createContext, Script } from 'node:vm';

// These fixtures use a small subset of the DOM. The mock records their actual
// event and SVG state changes without evaluating markup or rendering a page.
class MockElement extends EventTarget {
  attributes = new Map();
  children = [];
  dataset = {};
  textContent = '';

  constructor(elementsById) {
    super();
    this.elementsById = elementsById;
  }

  setAttribute(name, value) {
    const text = String(value);
    this.attributes.set(name, text);
    if (name === 'id') this.elementsById.set(text, this);
    if (name.startsWith('data-')) this.dataset[name.slice(5)] = text;
  }

  getAttribute(name) {
    return this.attributes.get(name) ?? null;
  }

  removeAttribute(name) {
    this.attributes.delete(name);
  }

  append(...children) {
    this.children.push(...children);
  }

  replaceChildren(...children) {
    this.children = children;
  }
}

class MockButton extends MockElement {}

function loadFixture(file) {
  const html = readFileSync(new URL(`../fixtures/${file}`, import.meta.url), 'utf8');
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 1, `${file} should contain one inline script`);
  const elementsById = new Map();
  const buttons = [];
  const document = new EventTarget();
  document.getElementById = id => elementsById.get(id) ?? null;
  document.querySelector = selector => document.getElementById(selector.slice(1));
  document.querySelectorAll = selector => {
    assert.match(selector, /^\[data-[a-z]+\]$/);
    const attribute = selector.slice(1, -1);
    return buttons.filter(button => button.getAttribute(attribute) !== null);
  };
  document.createElementNS = (namespace, tag) => {
    assert.equal(namespace, 'http://www.w3.org/2000/svg');
    assert.match(tag, /^[a-z]+$/);
    return new MockElement(elementsById);
  };

  const markup = html.replace(scripts[0][0], '');
  for (const [, tag, attributeText] of markup.matchAll(/<([a-z][\w-]*)(\s[^<>]*?)?>/gi)) {
    const attributes = [...(attributeText ?? '').matchAll(/([\w-]+)="([^"]*)"/g)];
    if (tag !== 'button' && !attributes.some(([, name]) => name === 'id')) continue;
    const element = tag === 'button' ? new MockButton(elementsById) : new MockElement(elementsById);
    for (const [, name, value] of attributes) element.setAttribute(name, value);
    if (element instanceof MockButton) buttons.push(element);
  }

  const script = new Script(scripts[0][1], { filename: file });
  const context = createContext({ document, HTMLButtonElement: MockButton });
  script.runInContext(context, { timeout: 1000 });

  function node(id) {
    const element = document.getElementById(id);
    assert.ok(element, `Missing #${id} in ${file}`);
    return element;
  }

  function click(button) {
    const element = typeof button === 'string' ? node(button) : button;
    assert.ok(element instanceof MockButton, `Missing button in ${file}`);
    element.dispatchEvent(new Event('click'));
  }

  function key(...keys) {
    for (const value of keys) {
      const event = new Event('keydown', { cancelable: true });
      Object.defineProperty(event, 'key', { value });
      document.dispatchEvent(event);
    }
  }

  return {
    node,
    click,
    key,
    button: (name, value) => buttons.find(element => element.dataset[name] === value),
    status: () => node('status').textContent,
  };
}

test('Dead End collects every clapper over bridges and resets the route', () => {
  const game = loadFixture('dead-end-rooftops.html');
  const player = game.node('player');
  const start = player.getAttribute('transform');
  game.key('ArrowUp');
  assert.match(game.status(), /The roof ends here/);
  assert.equal(player.getAttribute('transform'), start);

  game.click(game.button('move', '1,0'));
  assert.match(game.status(), /1\/3 clappers/);
  game.key('w', 'ArrowUp', 'ArrowRight');
  assert.match(game.status(), /2\/3 clappers/);
  game.key('d', 'w', 'd', 'ArrowRight');
  assert.match(game.status(), /bell still needs/);
  game.key('a', 'a', 's', 's');
  game.click(game.button('move', '1,0'));
  assert.match(game.status(), /3\/3 clappers/);
  game.key('a', 'w', 'w', 'd', 'd');
  assert.match(game.status(), /Route complete/);

  game.click('reset');
  assert.equal(player.getAttribute('transform'), start);
  assert.match(game.status(), /0\/3 clappers/);
  assert.equal(game.node('clapper-4-2').getAttribute('visibility'), null);
});

test('Necropolis rejects disconnected stops and supports successful and missed shifts', () => {
  const game = loadFixture('necropolis-night-post.html');
  const goal = game.node('goal');
  const car = game.node('car');
  const start = car.getAttribute('transform');
  const crypt = game.button('stop', '2');
  assert.equal(crypt.getAttribute('aria-disabled'), 'true');
  game.key('3');
  assert.match(game.status(), /lit tracks/);
  assert.equal(car.getAttribute('transform'), start);
  assert.match(goal.textContent, /0\/6 hops/);

  game.click(game.button('stop', '1'));
  assert.equal(crypt.getAttribute('aria-disabled'), 'false');
  game.click(crypt);
  assert.match(goal.textContent, /1\/2 delivered/);
  game.key('4', '5', '1');
  assert.match(game.status(), /Shift complete/);
  assert.match(goal.textContent, /2\/2 delivered · 5\/6 hops/);

  game.key('r', '2', '1', '2', '1', '2', '1');
  assert.match(game.status(), /Out of hops/);
  game.click('reset');
  assert.match(goal.textContent, /0\/2 delivered · 0\/6 hops/);
  assert.equal(car.getAttribute('transform'), start);
});

test('Mourning Wood grows a crossing when the seed and water reach the bed', () => {
  const game = loadFixture('mourning-wood-tributary.html');
  const player = game.node('player');
  const start = player.getAttribute('transform');
  game.click('heart');
  assert.match(game.status(), /Nothing here responds/);
  game.key('d', 'ArrowRight', 'd', 'd');
  const bank = player.getAttribute('transform');
  game.click('right');
  assert.match(game.status(), /creek is too wide/);
  assert.equal(player.getAttribute('transform'), bank);

  game.key('a', 'a', 'a', ' ');
  assert.equal(game.node('seed').getAttribute('visibility'), 'hidden');
  game.key('d');
  game.click('heart');
  assert.equal(game.node('sprout').getAttribute('visibility'), 'visible');
  assert.equal(game.node('bridge').getAttribute('visibility'), 'hidden');
  game.click('right');
  game.key(' ');
  assert.equal(game.node('flow').getAttribute('visibility'), 'visible');
  assert.equal(game.node('bridge').getAttribute('visibility'), 'visible');
  game.key('d', 'd');
  assert.match(game.status(), /Trail complete/);

  game.click('reset');
  assert.equal(player.getAttribute('transform'), start);
  assert.equal(game.node('seed').getAttribute('visibility'), 'visible');
  assert.equal(game.node('bridge').getAttribute('visibility'), 'hidden');
});

test('Pillar Course retracts the camera and completes via two beacons', () => {
  const game = loadFixture('camera-pillar-course.html');
  const mode = game.node('mode');
  const camera = game.node('camera');
  const readout = game.node('readout');
  game.click('light');
  assert.match(game.status(), /Move alongside a beacon/);
  game.key('d', 'ArrowRight', 'd');
  game.click('right');
  assert.match(readout.textContent, /Pillar blocks the view/);
  assert.equal(mode.getAttribute('aria-pressed'), 'false');
  assert.ok(game.node('pillars').children.length > 0);
  const fixedPosition = Number(camera.getAttribute('cx'));

  game.click('mode');
  assert.match(readout.textContent, /Camera retracted/);
  assert.equal(mode.getAttribute('aria-pressed'), 'true');
  assert.ok(Number(camera.getAttribute('cx')) > fixedPosition);
  assert.equal(game.node('pillars').children.length, 0);
  game.key('c', 'e');
  assert.match(readout.textContent, /1\/2 lit.*Fixed camera/);

  game.key('d', 'd', 'd');
  game.click('light');
  game.key('d', 'd', 'd');
  assert.match(game.status(), /Course complete/);
  game.key('r');
  assert.match(readout.textContent, /0\/2 lit.*View clear/);
});
