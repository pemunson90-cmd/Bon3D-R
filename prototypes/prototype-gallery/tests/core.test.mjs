import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { exportFeedback, filterCandidates, GALLERY_VERSION, LIMITS, parseImport, sha256 } from '../src/core.mjs';

function parseBundle(candidates, fields = {}) {
  return parseImport({
    name: 'playtest.json',
    text: JSON.stringify({ format: 'bon3d-gallery-bundle', version: 1, candidates, ...fields }),
  });
}

test('SHA-256 matches Node for UTF-8 and block padding boundaries', () => {
  for (const text of ['', 'abc', 'é雪💀', 'a'.repeat(55), 'a'.repeat(56), 'a'.repeat(64), 'b'.repeat(8193)]) {
    assert.equal(sha256(text), createHash('sha256').update(text, 'utf8').digest('hex'));
  }
});

test('inert HTML and the same bundled HTML share a content identity', () => {
  const html = '\ufeff<!doctype html>\r\n<h1>é雪💀</h1><script>throw new Error("inert")</script>\n';
  const [raw] = parseImport({ name: 'Prototype.HTM', text: html });
  const [bundled] = parseBundle([{
    html,
    id: 'evening-build',
    title: 'Evening run',
    world: 'Dead End',
    source: { branch: 'gallery/test', commit: 'abc123' },
    expectedSha256: raw.sha256.toUpperCase(),
  }]);

  assert.equal(raw.title, 'Prototype');
  assert.equal(raw.filename, 'Prototype.HTM');
  assert.equal(raw.html, html);
  assert.equal(raw.bytes, Buffer.byteLength(html));
  assert.equal(raw.id, raw.sha256);
  assert.equal(raw.id, bundled.id);
  assert.equal(bundled.sourceId, 'evening-build');
  assert.equal(bundled.title, 'Evening run');
  assert.deepEqual(bundled.source, { branch: 'gallery/test', commit: 'abc123', builtAt: '' });
  assert.throws(() => { bundled.source.commit = 'edited'; }, TypeError);
});

test('bundles reject unsupported forms, mistyped metadata, and mismatched checksums', () => {
  const html = '<h1>Build</h1>';
  assert.throws(() => parseImport({ name: 'candidate.txt', text: html }), /\.html/);
  assert.throws(() => parseImport({ name: 'candidate.json', text: '{' }), /valid JSON/);
  assert.throws(() => parseImport({ name: 'candidate.html', text: ' \t ' }), /embedded HTML/);
  assert.throws(() => parseBundle([{ html }], { version: '1' }), /version 1/);
  assert.throws(() => parseBundle([{ html, path: 'build.html' }]), /unsupported field/);
  assert.throws(() => parseBundle([{ html }, { url: 'https://example.invalid/build.html' }]), /Candidate 2/);
  assert.throws(() => parseBundle([{ html: { text: html } }]), /embedded HTML/);
  assert.throws(() => parseBundle([{ html, build: 1 }]), /build must be text/);
  assert.throws(() => parseBundle([{ html, source: { commit: false } }]), /commit must be text/);
  assert.throws(() => parseBundle([{ html, title: 'x'.repeat(LIMITS.title + 1) }]), /title must be text/);
  assert.throws(() => parseBundle([{ html, expectedSha256: 123 }]), /hexadecimal/);
  assert.throws(() => parseBundle([{ html }, { html, expectedSha256: '0'.repeat(64) }]), /Candidate 2 SHA-256 does not match/);
});

test('malformed Unicode HTML cannot share a fingerprint with a real replacement character', () => {
  assert.throws(() => parseBundle([{ html: '<p>\ud800</p>' }]), /surrogate|Unicode|UTF-8/i);
  const html = '<p>\ufffd</p>';
  const [candidate] = parseBundle([{ html }]);
  assert.equal(candidate.html, html);
  assert.equal(candidate.sha256, createHash('sha256').update(html, 'utf8').digest('hex'));
});

test('import limits cover stated size, actual UTF-8 size, and candidate count', () => {
  const html = '<h1>Build</h1>';
  assert.throws(() => parseImport({ name: 'build.html', text: html, bytes: '12' }), /integer/);
  assert.throws(() => parseImport({ name: 'build.html', text: html, bytes: LIMITS.inputBytes + 1 }), /16 MiB/);
  assert.throws(() => parseImport({ name: 'build.html', text: 'é'.repeat(LIMITS.inputBytes / 2 + 1) }), /16 MiB/);
  assert.throws(() => parseImport({ name: 'build.html', text: 'é'.repeat(LIMITS.candidateBytes / 2 + 1) }), /8 MiB/);
  assert.throws(() => parseBundle([]), /between 1 and 32/);
  assert.throws(() => parseBundle(Array.from({ length: LIMITS.candidateCount + 1 }, () => ({ html }))), /between 1 and 32/);
});

test('filters combine metadata search, world and system, and playback feedback', () => {
  const [rail, rooms, press] = parseBundle([
    { title: 'Rail test', world: 'Dead End', system: 'Travel', html: '<h1>Rail</h1>', source: { branch: 'turnout' } },
    { title: 'Rooms test', world: 'Dead End', system: 'Interiors', html: '<h1>Rooms</h1>' },
    { title: 'Press test', world: 'Necropolis', system: 'Travel', html: '<h1>Press</h1>' },
  ]);
  const candidates = [rail, rooms, press];
  const feedback = {
    [rail.id]: { notes: 'Camera clear', launches: [{ outcome: 'closed' }] },
    [rooms.id]: { notes: '  ', launches: [] },
    [press.id]: { status: 'blocked', launches: [{ outcome: 'blocked' }] },
  };

  assert.deepEqual(filterCandidates(candidates, { query: 'TURNOUT Rail', world: 'dead end', system: 'travel' }), [rail]);
  assert.deepEqual(filterCandidates(candidates, { status: 'played' }, feedback), [rail]);
  assert.deepEqual(filterCandidates(candidates, { status: 'unplayed' }, feedback), [rooms, press]);
  assert.deepEqual(filterCandidates(candidates, { status: 'noted' }, feedback), [rail]);
  assert.deepEqual(filterCandidates(candidates, { status: 'blocked' }, feedback), [press]);
  assert.deepEqual(filterCandidates(candidates), candidates);
});

test('feedback exports retain data and hashes without candidate HTML or active Markdown', () => {
  const [candidate] = parseBundle([{
    html: '<script>PAYLOAD_MARKER</script>',
    title: '# Candidate [click](https://example.invalid)',
    source: { branch: 'gallery/test', commit: 'abc123' },
  }]);
  const notes = '<script>user note</script>\n![image](https://example.invalid/file)\n> quote';
  const session = {
    id: 'session-1', title: '*Playtest*', tester: 'Pat', device: 'PC', input: 'Keyboard',
    startedAt: '2026-12-01T15:00Z', updatedAt: '2026-12-01T15:10Z', queue: [candidate.id],
  };
  const feedback = {
    [candidate.id]: {
      notes, rating: 'ready', status: 'played', tags: ['camera'],
      launches: [{ id: 'launch-1', startedAt: '2026-12-01T15:00Z', endedAt: '', outcome: 'opened', durationSeconds: null }],
    },
  };
  const dataset = { session, candidates: [candidate], feedback };
  const json = exportFeedback(dataset);
  const exported = JSON.parse(json);
  assert.equal(exported.format, 'bon3d-gallery-feedback');
  assert.equal(exported.version, 1);
  assert.equal(exported.galleryVersion, GALLERY_VERSION);
  assert.deepEqual(exported.session, session);
  assert.deepEqual(exported.feedback, feedback);
  assert.equal(exported.candidates[0].sha256, candidate.sha256);
  assert.deepEqual(exported.candidates[0].source, candidate.source);
  assert.ok(!Object.hasOwn(exported.candidates[0], 'html'));
  assert.doesNotMatch(json, /PAYLOAD_MARKER/);

  const markdown = exportFeedback(dataset, 'markdown');
  assert.match(markdown, /\\# Candidate \\\[click\\\]/);
  assert.match(markdown, /\\<script\\>/);
  assert.match(markdown, /\\> quote/);
  assert.match(markdown, new RegExp(candidate.sha256));
  assert.doesNotMatch(markdown, /<script>|https:\/\/|PAYLOAD_MARKER/);
});
