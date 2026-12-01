import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { setImmediate } from 'node:timers/promises';
import test from 'node:test';
import { Script, createContext } from 'node:vm';
import { LIMITS, parseImport } from '../src/core.mjs';

const [artifact, shell] = await Promise.all([
  readFile(new URL('../dist/Bon3DR-Playtest-Gallery.html', import.meta.url), 'utf8'),
  readFile(new URL('../src/shell.html', import.meta.url), 'utf8'),
]);
const demoText = artifact.match(/<script id="demo-data" type="application\/json">([\s\S]*?)<\/script>/)[1];
const demo = JSON.parse(demoText).candidates;
const galleryScript = new Script(artifact.match(/<script>([\s\S]*?)<\/script>/)[1], { filename: 'gallery-inline.js' });

class Node {
  constructor(tagName, text = '') {
    this.tagName = tagName;
    this.text = text;
    this.children = [];
    this.attributes = new Map();
    this.listeners = new Map();
    this.classes = new Set();
    this.classList = { toggle: (name, active) => active ? this.classes.add(name) : this.classes.delete(name) };
    this.value = '';
  }

  set textContent(text) { this.replaceChildren(); this.text = text; }
  get textContent() { return this.text + this.children.map(child => child.textContent).join(''); }
  get options() { return this.children.filter(child => child.tagName === 'option'); }

  append(...children) {
    for (const child of children) child.parent = this;
    this.children.push(...children);
  }

  replaceChildren(...children) {
    for (const child of this.children) child.parent = undefined;
    this.children = [];
    this.text = '';
    this.append(...children);
  }

  remove() { this.parent.children = this.parent.children.filter(child => child !== this); }
  setAttribute(name, value) { this.attributes.set(name, value); }
  focus() {}
  scrollIntoView() {}

  addEventListener(type, action) {
    const actions = this.listeners.get(type) ?? [];
    this.listeners.set(type, [...actions, action]);
  }

  emit(type) {
    return Promise.all((this.listeners.get(type) ?? []).map(action => action({ target: this })));
  }

  click() {
    if (!this.disabled) return this.emit('click');
  }
}

function setup() {
  const ids = new Map();
  const created = [];
  const downloads = [];
  const blobs = new Map();
  const popupAttempts = [];
  const popups = [];
  let blocked = false;

  function makeDocument() {
    return {
      head: new Node('head'),
      body: new Node('body'),
      getElementById: id => ids.get(id),
      createTextNode: text => new Node('#text', text),
      createElement(tag) {
        const node = new Node(tag);
        created.push(node);
        if (tag === 'a') node.addEventListener('click', () => downloads.push({ filename: node.download, blob: blobs.get(node.href) }));
        return node;
      },
    };
  }

  for (const match of shell.matchAll(/<([a-z]+)\b[^>]*\sid="([^"]+)"([^>]*)>/g)) {
    const [, tag, id, attributes] = match;
    const node = new Node(tag);
    node.hidden = /\bhidden\b/.test(attributes);
    node.disabled = /\bdisabled\b/.test(attributes);
    node.value = attributes.match(/\bvalue="([^"]+)"/)?.[1] ?? '';
    ids.set(id, node);
  }
  const at = id => {
    assert.ok(ids.has(id), `Missing gallery element ${id}`);
    return ids.get(id);
  };
  at('demo-data').textContent = demoText;
  at('status-filter').value = 'all';

  const window = new Node('#window');
  window.open = (...args) => {
    popupAttempts.push(args);
    if (blocked) return null;
    const popup = { document: makeDocument(), closed: false, close() { this.closed = true; }, focus() {} };
    popups.push(popup);
    return popup;
  };
  const context = createContext({
    document: makeDocument(), window, TextEncoder, TextDecoder, Blob,
    URL: {
      createObjectURL(blob) {
        const url = `blob:synthetic-${blobs.size + 1}`;
        blobs.set(url, blob);
        return url;
      },
      revokeObjectURL: url => blobs.delete(url),
    },
    setInterval: () => 1,
    setTimeout: () => 1,
  });
  galleryScript.runInContext(context, { timeout: 1000 });
  return { at, created, downloads, popupAttempts, popups, blockPopups: () => { blocked = true; } };
}

function descendants(node) {
  return node.children.flatMap(child => [child, ...descendants(child)]);
}

function find(node, predicate) {
  const found = descendants(node).find(predicate);
  assert.ok(found, `Missing descendant of ${node.tagName}`);
  return found;
}

const byTag = tag => node => node.tagName === tag;
const labeledButton = prefix => node => node.tagName === 'button' && node.textContent.startsWith(prefix);
const checkbox = node => node.tagName === 'input' && node.type === 'checkbox';
const listing = gallery => gallery.at('candidate-grid');
const titles = gallery => descendants(listing(gallery)).filter(byTag('h3')).map(node => node.textContent);
const card = (gallery, title) => find(listing(gallery), node => node.tagName === 'article' && descendants(node).some(child => child.tagName === 'h3' && child.textContent === title));

function localFile(name, content) {
  const bytes = new TextEncoder().encode(content);
  return { name, size: bytes.length, arrayBuffer: async () => bytes.buffer };
}

async function choose(input, files) {
  input.files = files;
  await input.emit('change');
  await setImmediate();
}

async function setValue(input, value, event = 'input') {
  input.value = value;
  await input.emit(event);
}

async function exportNotes(gallery) {
  await gallery.at('export-json').click();
  const download = gallery.downloads.at(-1);
  assert.match(download.filename, /\.json$/);
  const content = await download.blob.text();
  return { content, data: JSON.parse(content) };
}

test('generated gallery filters and commits reviewed local files without opening a launch', async () => {
  const gallery = setup();
  const { at } = gallery;
  assert.deepEqual(titles(gallery), demo.map(item => item.title));
  assert.equal(gallery.popupAttempts.length, 0);
  assert.ok(!gallery.created.some(byTag('iframe')));

  await setValue(at('world-filter'), 'Dead End', 'change');
  assert.deepEqual(titles(gallery), demo.filter(item => item.world === 'Dead End').map(item => item.title));
  await setValue(at('system-filter'), 'Camera', 'change');
  assert.deepEqual(titles(gallery), ['Pillar Camera Course']);
  await setValue(at('search'), 'no candidate has this text');
  assert.equal(at('empty').hidden, false);
  await at('clear-filters').click();
  assert.deepEqual(titles(gallery), demo.map(item => item.title));

  await at('open-import').click();
  assert.equal(at('import-panel').hidden, false);
  const html = '<h1>Local build</h1><script>throw new Error("candidate must stay inert")</script>';
  const valid = localFile('local.html', html);
  const badBundle = { format: 'bon3d-gallery-bundle', version: 1, candidates: [{ html }, { title: false, html }] };
  await choose(at('candidate-files'), [valid, localFile('invalid.json', JSON.stringify(badBundle))]);
  assert.equal(at('import-review').children.length, 0);
  assert.ok(at('commit-import').disabled);
  assert.match(at('notice').textContent, /Import not added/);
  assert.equal(titles(gallery).length, demo.length);

  await choose(at('candidate-files'), [valid, localFile('duplicate.htm', html), localFile('skipped.html', '<p>Skip</p>')]);
  const rows = at('import-review').children;
  assert.equal(rows.length, 3);
  assert.equal(titles(gallery).length, demo.length);
  assert.ok(!gallery.created.some(byTag('iframe')));
  assert.equal(gallery.popupAttempts.length, 0);
  const skip = find(rows[2], checkbox);
  skip.checked = false;
  await skip.emit('change');
  const title = find(find(rows[0], node => node.tagName === 'label' && node.textContent === 'Title'), byTag('input'));
  await setValue(title, 'Reviewed Local Build');
  await at('commit-import').click();

  assert.deepEqual(titles(gallery), [...demo.map(item => item.title), 'Reviewed Local Build']);
  assert.equal(at('import-review').children.length, 0);
  assert.match(at('notice').textContent, /1 matching fingerprint/);
  assert.equal(gallery.popupAttempts.length, 0);
  assert.ok(!gallery.created.some(byTag('iframe')));
});

test('review can commit valid raw HTML whose escaped JSON would exceed the bundle limit', async () => {
  const gallery = setup();
  const { at } = gallery;
  const html = `<pre>${'\\'.repeat(LIMITS.candidateBytes - '<pre></pre>'.length)}</pre>`;
  await choose(at('candidate-files'), [localFile('large.html', html)]);
  assert.equal(at('import-review').children.length, 1);
  await at('commit-import').click();

  assert.equal(titles(gallery).at(-1), 'large');
  assert.match(at('notice').textContent, /Added 1 candidate/);
  assert.equal(gallery.popupAttempts.length, 0);
  assert.ok(!gallery.created.some(byTag('iframe')));
});

test('candidate bundle downloads reimport with the same fingerprints, including split parts', async () => {
  const gallery = setup();
  const { at, downloads } = gallery;
  const importDownload = async ({ filename, blob }) => parseImport({ name: filename, text: await blob.text(), bytes: blob.size });
  const demoHashes = demo.map(item => item.expectedSha256);

  await at('export-bundle').click();
  assert.equal(downloads.length, 1);
  assert.deepEqual((await importDownload(downloads[0])).map(item => item.sha256), demoHashes);

  const extra = Array.from({ length: LIMITS.candidateCount - demo.length + 1 }, (_, index) => ({
    html: `<h1>Additional local candidate ${index + 1}</h1>`,
  }));
  const bundle = { format: 'bon3d-gallery-bundle', version: 1, candidates: extra };
  await choose(at('candidate-files'), [localFile('extra.json', JSON.stringify(bundle))]);
  await at('commit-import').click();
  assert.equal(titles(gallery).length, LIMITS.candidateCount + 1);

  await at('export-bundle').click();
  assert.equal(downloads.length, 1, 'Preparing parts must leave downloads to explicit part buttons');
  const partButtons = descendants(at('bundle-downloads')).filter(labeledButton('Save bundle'));
  assert.equal(partButtons.length, 2);
  for (const button of partButtons) await button.click();
  assert.equal(downloads.length, 3);
  const parts = await Promise.all(downloads.slice(1).map(importDownload));
  assert.deepEqual(parts.map(part => part.length), [LIMITS.candidateCount, 1]);
  const extraHashes = extra.map(item => createHash('sha256').update(item.html).digest('hex'));
  assert.deepEqual(parts.flat().map(item => item.sha256), [...demoHashes, ...extraHashes]);
});

test('explicit launch and queue clicks record opens, blocks, closures, and per-candidate notes', async () => {
  const gallery = setup();
  const { at } = gallery;
  const [first, second] = demo;
  const secondQueue = find(card(gallery, second.title), checkbox);
  secondQueue.checked = true;
  await secondQueue.emit('change');
  assert.equal(gallery.popupAttempts.length, 0);
  await find(card(gallery, first.title), labeledButton('Launch isolated')).click();
  assert.equal(gallery.popupAttempts.length, 1);
  assert.equal(find(gallery.popups[0].document.body, byTag('iframe')).srcdoc, first.html);
  await setValue(at('notes'), 'First candidate camera note');
  await setValue(at('verdict'), 'promising', 'change');

  await at('next-candidate').click();
  assert.equal(gallery.popupAttempts.length, 2);
  assert.equal(find(gallery.popups[1].document.body, byTag('iframe')).srcdoc, second.html);
  assert.equal(at('notes').value, '');
  await setValue(at('notes'), 'Second candidate route note');
  await find(card(gallery, first.title), labeledButton('Write notes')).click();
  assert.equal(at('notes').value, 'First candidate camera note');
  assert.equal(at('verdict').value, 'promising');
  assert.equal(gallery.popupAttempts.length, 2);
  assert.ok(at('next-candidate').disabled);

  await at('close-launches').click();
  assert.ok(gallery.popups.every(popup => popup.closed));
  gallery.blockPopups();
  await find(card(gallery, demo[2].title), labeledButton('Launch isolated')).click();
  assert.equal(gallery.popupAttempts.length, 3);
  assert.match(at('notice').textContent, /launch window was blocked/);
  assert.equal(at('progress').textContent, `2 / ${demo.length} launched`);

  const { data } = await exportNotes(gallery);
  assert.deepEqual(data.session.queue, [second.expectedSha256]);
  assert.equal(data.feedback[first.expectedSha256].notes, 'First candidate camera note');
  assert.equal(data.feedback[second.expectedSha256].notes, 'Second candidate route note');
  assert.deepEqual(data.feedback[first.expectedSha256].launches.map(item => item.outcome), ['closed']);
  assert.deepEqual(data.feedback[second.expectedSha256].launches.map(item => item.outcome), ['closed']);
  assert.deepEqual(data.feedback[demo[2].expectedSha256].launches.map(item => item.outcome), ['blocked']);
  assert.ok(data.candidates.every(candidate => !Object.hasOwn(candidate, 'html')));
});

test('restore is atomic and attaches notes by exact HTML fingerprint on later import', async () => {
  const gallery = setup();
  const { at } = gallery;
  const { data } = await exportNotes(gallery);
  const [first, second] = data.candidates;
  const archiveHtml = '<!doctype html><h1>Recovered candidate</h1>';
  const archiveId = createHash('sha256').update(archiveHtml).digest('hex');
  const archive = { ...first, id: archiveId, sha256: archiveId, bytes: Buffer.byteLength(archiveHtml) };
  const makeFeedback = notes => ({ notes, rating: 'promising', status: 'unplayed', launches: [], tags: [] });
  const malformed = {
    ...data,
    session: { ...data.session, title: 'Do not apply this session' },
    feedback: { [first.id]: makeFeedback('Do not apply this'), [second.id]: { ...makeFeedback('Invalid'), rating: 2 } },
  };

  await choose(at('restore-notes'), [localFile('malformed.json', JSON.stringify(malformed))]);
  assert.match(at('notice').textContent, /Notes not restored/);
  assert.equal(at('notes').value, '');
  assert.equal(at('session-title').value, data.session.title);
  const rejectedExport = await exportNotes(gallery);
  assert.equal(rejectedExport.data.feedback[first.id].notes, '');
  assert.equal(rejectedExport.data.session.title, data.session.title);

  const restored = {
    ...data,
    session: { ...data.session, title: 'Restored session', tester: 'Pat', device: 'Fold7', input: 'Touch', queue: [first.id, archiveId] },
    candidates: [first, archive],
    feedback: { [first.id]: makeFeedback('Known candidate'), [archiveId]: makeFeedback('Recovered by hash') },
  };
  await choose(at('restore-notes'), [localFile('valid.json', JSON.stringify(restored))]);
  assert.equal(at('notes').value, 'Known candidate');
  assert.equal(at('session-title').value, 'Restored session');
  assert.equal(at('tester').value, 'Pat');
  assert.equal(at('device').value, 'Fold7');
  assert.equal(at('input-mode').value, 'Touch');
  assert.match(at('notice').textContent, /1 unmatched record/);
  assert.equal(titles(gallery).length, demo.length);
  const archivedExport = await exportNotes(gallery);
  assert.equal(archivedExport.data.feedback[archiveId].notes, 'Recovered by hash');
  assert.deepEqual(archivedExport.data.session.queue, [first.id, archiveId]);

  const otherSession = {
    ...restored,
    session: { ...restored.session, id: restored.session.id + '-other', tester: 'Another tester' },
    feedback: { [first.id]: makeFeedback('A different playtest') },
  };
  await choose(at('restore-notes'), [localFile('other-session.json', JSON.stringify(otherSession))]);
  assert.match(at('notice').textContent, /belong to another session/);
  assert.equal(at('tester').value, 'Pat');
  assert.equal(at('notes').value, 'Known candidate');
  const preservedExport = await exportNotes(gallery);
  assert.equal(preservedExport.data.session.id, restored.session.id);
  assert.equal(preservedExport.data.session.tester, 'Pat');
  assert.equal(preservedExport.data.feedback[first.id].notes, 'Known candidate');

  await setValue(at('notes'), 'Separate local observation');
  const backup = localFile('backup.json', JSON.stringify(restored));
  await choose(at('restore-notes'), [backup]);
  const merged = at('notes').value;
  assert.match(merged, /Separate local observation/);
  assert.match(merged, /Known candidate/);
  await choose(at('restore-notes'), [backup]);
  assert.equal(at('notes').value, merged);

  await choose(at('candidate-files'), [localFile('renamed.html', archiveHtml)]);
  await at('commit-import').click();
  assert.equal(at('notes').value, 'Recovered by hash');
  assert.equal(titles(gallery).at(-1), 'renamed');
  const reattachedExport = await exportNotes(gallery);
  assert.equal(reattachedExport.data.candidates.filter(candidate => candidate.id === archiveId).length, 1);
  assert.ok(!reattachedExport.content.includes(archiveHtml));
  assert.equal(gallery.popupAttempts.length, 0);
});

test('a slower notes read cannot overwrite a newer restore', async () => {
  const gallery = setup();
  const { at } = gallery;
  const { data } = await exportNotes(gallery);
  const [first] = data.candidates;
  const backup = (tester, notes) => JSON.stringify({
    ...data,
    session: { ...data.session, tester },
    feedback: { [first.id]: { notes, rating: 'unrated', status: 'unplayed', launches: [], tags: [] } },
  });
  const older = localFile('older.json', backup('Older tester', 'Older observation'));
  let completeOlderRead;
  const olderRead = new Promise(resolve => { completeOlderRead = resolve; });
  const olderRestore = choose(at('restore-notes'), [{ ...older, arrayBuffer: () => olderRead }]);

  try {
    await choose(at('restore-notes'), [localFile('newer.json', backup('Newer tester', 'Newer observation'))]);
  } finally {
    completeOlderRead(await older.arrayBuffer());
    await olderRestore;
  }

  assert.equal(at('tester').value, 'Newer tester');
  assert.equal(at('notes').value, 'Newer observation');
  const restored = await exportNotes(gallery);
  assert.equal(restored.data.feedback[first.id].notes, 'Newer observation');
});
