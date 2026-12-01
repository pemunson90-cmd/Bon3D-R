import assert from 'node:assert/strict';
import test from 'node:test';
import { launchCandidate } from '../src/launcher.mjs';

const candidate = {
  title: '<em>Rooftops & windows</em>',
  build: '<b>Preview 1</b>',
  sha256: '1234567890abcdef'.repeat(4),
  html: '<!doctype html><script>window.candidateStarted = true</script>',
};

function fakeHost({ blocked = false, failSrcdoc = false } = {}) {
  const events = [];
  const record = (target, action, ...values) => events.push({ target, action, values });

  function tracked(name, object) {
    return new Proxy(object, {
      set(target, key, value) {
        record(name, 'set', key, value);
        if (failSrcdoc && name === 'iframe' && key === 'srcdoc') {
          throw new Error('Could not set frame source');
        }
        target[key] = value;
        return true;
      },
    });
  }

  function element(name) {
    return tracked(name, {
      tag: name,
      append: (...children) => record(name, 'append', ...children),
      setAttribute: (key, value) => record(name, 'attribute', key, value),
      addEventListener: (type, listener) => record(name, 'listener', type, listener),
      insertAdjacentHTML: (...values) => record(name, 'insertAdjacentHTML', ...values),
    });
  }

  const host = {
    open(...args) {
      record('host', 'open', ...args);
      if (blocked) return null;
      const doc = tracked('document', {
        head: element('head'),
        body: element('body'),
        createElement(name) {
          record('document', 'create', name);
          return element(name);
        },
        write: (...values) => record('document', 'write', ...values),
        writeln: (...values) => record('document', 'writeln', ...values),
      });
      return tracked('popup', {
        opener: host,
        get document() {
          record('popup', 'read document');
          return doc;
        },
        close: () => record('popup', 'close'),
        focus: () => record('popup', 'focus'),
      });
    },
  };
  return { host, events };
}

test('importing the launcher is inert', async () => {
  const { host, events } = fakeHost();
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: host });
  try {
    await import('../src/launcher.mjs?inert-import');
    assert.deepEqual(events, []);
  } finally {
    if (previousWindow) Object.defineProperty(globalThis, 'window', previousWindow);
    else delete globalThis.window;
  }
});

test('each explicit launch requests a fresh blank window', () => {
  const { host, events } = fakeHost();
  const first = launchCandidate(candidate, host);
  const second = launchCandidate(candidate, host);

  assert.equal(first.opened, true);
  assert.equal(second.opened, true);
  assert.notEqual(first.window, second.window);
  const opens = events.filter(({ target, action }) => target === 'host' && action === 'open');
  assert.deepEqual(opens.map(({ values }) => values.slice(0, 2)), [['', '_blank'], ['', '_blank']]);
});

test('launch isolates the candidate before assigning or attaching its HTML', () => {
  const { host, events } = fakeHost();
  const result = launchCandidate(candidate, host);
  assert.equal(result.opened, true);
  assert.equal(result.window.opener, null);

  const openerSet = events.findIndex(({ target, action, values }) =>
    target === 'popup' && action === 'set' && values[0] === 'opener' && values[1] === null);
  const documentRead = events.findIndex(({ action }) => action === 'read document');
  const frameCreated = events.findIndex(({ action, values }) => action === 'create' && values[0] === 'iframe');
  const frameAttached = events.findIndex(({ target, action, values }) =>
    target === 'body' && action === 'append' && values.some(child => child.tag === 'iframe'));
  const policyAttached = events.findIndex(({ target, action, values }) =>
    target === 'head' && action === 'append' && values[0].httpEquiv === 'Content-Security-Policy');
  const sandboxSet = events.findIndex(({ target, action, values }) =>
    target === 'iframe' && action === 'attribute' && values[0] === 'sandbox');
  const sourceSet = events.findIndex(({ target, action, values }) =>
    target === 'iframe' && action === 'set' && values[0] === 'srcdoc');

  assert.ok(openerSet >= 0 && openerSet < documentRead, 'opener clears before accessing the new document');
  assert.ok(policyAttached > openerSet && policyAttached < frameCreated, 'policy is attached before the frame exists');
  assert.ok(frameCreated < sandboxSet && sandboxSet < sourceSet && sourceSet < frameAttached,
    'sandbox is set before the source and frame attachment');
  const policy = events[policyAttached].values[0].content;
  const policySetup = events.slice(0, policyAttached).filter(({ target, action }) => target === 'meta' && action === 'set');
  assert.ok(policySetup.some(({ values }) => values[0] === 'httpEquiv' && values[1] === 'Content-Security-Policy'));
  assert.ok(policySetup.some(({ values }) => values[0] === 'content' && values[1] === policy));
  const directives = policy.split(';').map(part => part.trim());
  for (const directive of ['default-src', 'connect-src', 'object-src', 'base-uri', 'form-action']) {
    assert.ok(directives.includes(`${directive} 'none'`), directive);
  }
  const sandbox = events.filter(({ target, action, values }) =>
    target === 'iframe' && action === 'attribute' && values[0] === 'sandbox');
  assert.deepEqual(sandbox.map(({ values }) => values[1]), ['allow-scripts allow-pointer-lock']);

  const framePermissions = events.filter(({ target, action, values }) =>
    target === 'iframe' && action === 'attribute' && values[0] === 'allow');
  assert.equal(framePermissions.length, 1);
  const permissionRules = framePermissions[0].values[1].split(';').map(rule => rule.trim()).sort();
  assert.deepEqual(permissionRules, [
    "camera 'none'", "clipboard-read 'none'", "clipboard-write 'none'", 'fullscreen *',
    'gamepad *', "geolocation 'none'", "microphone 'none'",
  ]);
});

test('metadata stays literal and the candidate source goes only to iframe.srcdoc', () => {
  const { host, events } = fakeHost();
  assert.equal(launchCandidate(candidate, host).opened, true);

  assert.ok(events.some(({ target, action, values }) =>
    target === 'document' && action === 'set' && values[0] === 'title' && values[1] === `Playtest | ${candidate.title}`));
  assert.ok(events.some(({ target, action, values }) =>
    target === 'strong' && action === 'set' && values[0] === 'textContent' && values[1] === candidate.title));
  assert.ok(events.some(({ target, action, values }) =>
    target === 'span' && action === 'set' && values[0] === 'textContent' &&
      values[1] === `${candidate.build} | SHA-256 1234567890ab`));

  assert.deepEqual(events.filter(({ values }) =>
    values.some(value => typeof value === 'string' && value.includes(candidate.html))), [
    { target: 'iframe', action: 'set', values: ['srcdoc', candidate.html] },
  ]);
  assert.ok(!events.some(({ action, values }) =>
    ['write', 'writeln', 'insertAdjacentHTML'].includes(action) ||
      (action === 'set' && ['innerHTML', 'outerHTML'].includes(values[0]))));
});

test('a blocked popup returns an error without preparing a document', () => {
  const { host, events } = fakeHost({ blocked: true });
  const result = launchCandidate(candidate, host);
  assert.equal(result.opened, false);
  assert.match(result.reason, /launch window was blocked/i);
  assert.deepEqual(events.map(({ target, action }) => [target, action]), [['host', 'open']]);
});

test('a synchronous setup failure closes the blank popup', () => {
  const { host, events } = fakeHost({ failSrcdoc: true });
  const result = launchCandidate(candidate, host);
  assert.equal(result.opened, false);
  assert.match(result.reason, /Could not set frame source/);
  assert.ok(!events.some(({ target, action, values }) =>
    target === 'body' && action === 'append' && values.some(child => child.tag === 'iframe')));
  assert.deepEqual(events.at(-1), { target: 'popup', action: 'close', values: [] });
});
