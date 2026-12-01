export const GALLERY_VERSION = '0.1.0';

export const LIMITS = Object.freeze({
  inputBytes: 16 * 1024 * 1024,
  candidateBytes: 8 * 1024 * 1024,
  candidateCount: 32,
  filename: 255,
  id: 120,
  title: 160,
  world: 100,
  system: 100,
  build: 120,
  summary: 2000,
  objective: 2000,
  controls: 2000,
  branch: 200,
  commit: 80,
  builtAt: 80,
});

const utf8 = new TextEncoder();
const sourceFields = ['branch', 'commit', 'builtAt'];
const candidateFields = ['title', 'world', 'system', 'build', 'summary', 'objective', 'controls'];
const initialHash = [
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
  0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
];
const roundConstants = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function rotateRight(value, count) {
  return (value >>> count) | (value << (32 - count));
}

function hashBytes(bytes) {
  const padded = new Uint8Array(Math.ceil((bytes.length + 9) / 64) * 64);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const blocks = new DataView(padded.buffer);
  const bitLength = bytes.length * 8;
  blocks.setUint32(padded.length - 8, Math.floor(bitLength / 0x100000000));
  blocks.setUint32(padded.length - 4, bitLength);

  const hash = new Uint32Array(initialHash);
  const words = new Uint32Array(64);
  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let i = 0; i < 16; i++) words[i] = blocks.getUint32(offset + i * 4);
    for (let i = 16; i < 64; i++) {
      const first = words[i - 15];
      const second = words[i - 2];
      const sigma0 = rotateRight(first, 7) ^ rotateRight(first, 18) ^ (first >>> 3);
      const sigma1 = rotateRight(second, 17) ^ rotateRight(second, 19) ^ (second >>> 10);
      words[i] = words[i - 16] + sigma0 + words[i - 7] + sigma1;
    }

    let [a, b, c, d, e, f, g, h] = hash;
    for (let i = 0; i < 64; i++) {
      const sum1 = rotateRight(e, 6) ^ rotateRight(e, 11) ^ rotateRight(e, 25);
      const choose = (e & f) ^ (~e & g);
      const temp1 = (h + sum1 + choose + roundConstants[i] + words[i]) | 0;
      const sum0 = rotateRight(a, 2) ^ rotateRight(a, 13) ^ rotateRight(a, 22);
      const majority = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (sum0 + majority) | 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }

    const working = [a, b, c, d, e, f, g, h];
    for (let i = 0; i < hash.length; i++) hash[i] += working[i];
  }
  return Array.from(hash, word => word.toString(16).padStart(8, '0')).join('');
}

export function sha256(text) {
  if (typeof text !== 'string') throw new TypeError('SHA-256 input must be text.');
  return hashBytes(utf8.encode(text));
}

function requireObject(value, allowedFields, label) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${label} must be an object.`);
  }
  for (const key of Object.keys(value)) {
    if (!allowedFields.includes(key)) throw new Error(`${label} contains an unsupported field.`);
  }
}

function optionalString(record, key, label) {
  if (!Object.hasOwn(record, key)) return '';
  const value = record[key];
  if (typeof value !== 'string' || value.length > LIMITS[key]) {
    throw new Error(`${label} ${key} must be text of at most ${LIMITS[key]} characters.`);
  }
  return value;
}

function normalizeCandidate(record, filename, defaultTitle, label) {
  requireObject(record, [...candidateFields, 'id', 'html', 'source', 'expectedSha256'], label);
  if (typeof record.html !== 'string' || !record.html.trim()) {
    throw new Error(`${label} must contain embedded HTML text.`);
  }
  // In Unicode mode, a valid surrogate pair is one code point outside this range.
  if (/[\uD800-\uDFFF]/u.test(record.html)) throw new Error(`${label} HTML must contain well-formed Unicode, without lone surrogates.`);

  const source = { branch: '', commit: '', builtAt: '' };
  if (Object.hasOwn(record, 'source')) {
    requireObject(record.source, sourceFields, `${label} source`);
    for (const key of sourceFields) source[key] = optionalString(record.source, key, `${label} source`);
  }
  const sourceId = optionalString(record, 'id', label);
  const metadata = Object.fromEntries(candidateFields.map(key => [key, optionalString(record, key, label)]));
  metadata.title = metadata.title.trim() ? metadata.title : defaultTitle;
  metadata.world = metadata.world.trim() ? metadata.world : 'Unassigned';
  metadata.system = metadata.system.trim() ? metadata.system : 'Unclassified';
  metadata.build = metadata.build.trim() ? metadata.build : 'Unlabeled build';

  if (record.html.length > LIMITS.candidateBytes) throw new Error(`${label} exceeds the 8 MiB HTML limit.`);
  const bytes = utf8.encode(record.html);
  if (bytes.length > LIMITS.candidateBytes) throw new Error(`${label} exceeds the 8 MiB HTML limit.`);
  const digest = hashBytes(bytes);
  if (Object.hasOwn(record, 'expectedSha256')) {
    if (typeof record.expectedSha256 !== 'string' || !/^[a-f\d]{64}$/i.test(record.expectedSha256)) {
      throw new Error(`${label} expected SHA-256 must contain 64 hexadecimal digits.`);
    }
    if (record.expectedSha256.toLowerCase() !== digest) throw new Error(`${label} SHA-256 does not match.`);
  }

  return Object.freeze({
    id: digest,
    sourceId,
    ...metadata,
    source: Object.freeze(source),
    html: record.html,
    sha256: digest,
    bytes: bytes.length,
    filename,
  });
}

export function parseImport({ name, text, bytes } = {}) {
  if (typeof name !== 'string' || typeof text !== 'string') throw new Error('A filename and file text are required.');
  const filename = name.split(/[\\/]/).at(-1);
  if (!filename || filename.length > LIMITS.filename) throw new Error('The filename is missing or too long.');
  const extension = filename.match(/\.(html?|json)$/i)?.[1].toLowerCase();
  if (!extension) throw new Error('Choose an .html, .htm, or .json file.');
  if (bytes !== undefined && (!Number.isSafeInteger(bytes) || bytes < 0)) {
    throw new Error('The file size must be a non-negative integer.');
  }
  if (bytes > LIMITS.inputBytes || text.length > LIMITS.inputBytes || utf8.encode(text).length > LIMITS.inputBytes) {
    throw new Error('The file exceeds the 16 MiB import limit.');
  }

  const defaultTitle = filename.slice(0, -extension.length - 1).trim().slice(0, LIMITS.title) || 'Untitled candidate';
  if (extension !== 'json') return [normalizeCandidate({ html: text }, filename, defaultTitle, 'The file')];

  let bundle;
  try {
    bundle = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('The bundle is not valid JSON.');
  }
  requireObject(bundle, ['format', 'version', 'candidates'], 'The bundle');
  if (bundle.format !== 'bon3d-gallery-bundle' || bundle.version !== 1) {
    throw new Error('Use a bon3d-gallery-bundle version 1 file.');
  }
  if (!Array.isArray(bundle.candidates) || bundle.candidates.length < 1 || bundle.candidates.length > LIMITS.candidateCount) {
    throw new Error(`The bundle must contain between 1 and ${LIMITS.candidateCount} candidates.`);
  }
  return bundle.candidates.map((record, index) =>
    normalizeCandidate(record, filename, `${defaultTitle} #${index + 1}`.slice(0, LIMITS.title), `Candidate ${index + 1}`),
  );
}

export function filterCandidates(candidates, { query = '', world = '', system = '', status = 'all' } = {}, feedback = {}) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const worldFilter = world.trim().toLowerCase();
  const systemFilter = system.trim().toLowerCase();
  return candidates.filter(candidate => {
    if (worldFilter && worldFilter !== 'all' && candidate.world.toLowerCase() !== worldFilter) return false;
    if (systemFilter && systemFilter !== 'all' && candidate.system.toLowerCase() !== systemFilter) return false;
    const record = feedback[candidate.id];
    const played = record?.status === 'played' || record?.launches?.some(launch => launch?.outcome !== 'blocked');
    if (status === 'unplayed' && played) return false;
    if (status === 'played' && !played) return false;
    if (status === 'noted' && !record?.notes?.trim()) return false;
    if (status === 'blocked' && record?.status !== 'blocked') return false;
    if (!terms.length) return true;

    const searchable = [
      ...candidateFields.map(key => candidate[key]),
      ...sourceFields.map(key => candidate.source[key]),
      candidate.sourceId, candidate.filename, candidate.sha256,
    ].join(' ').toLowerCase();
    return terms.every(term => searchable.includes(term));
  });
}

function stringFields(record, fields) {
  return Object.fromEntries(fields.map(key => [key, typeof record?.[key] === 'string' ? record[key] : '']));
}

function stringList(values) {
  return Array.isArray(values) ? values.filter(value => typeof value === 'string') : [];
}

function exportRecord(record) {
  return {
    ...stringFields(record, ['notes', 'rating', 'status']),
    launches: Array.isArray(record?.launches) ? record.launches.map(launch => ({
      ...stringFields(launch, ['id', 'startedAt', 'endedAt', 'outcome']),
      durationSeconds: Number.isFinite(launch?.durationSeconds) ? launch.durationSeconds : null,
    })) : [],
    tags: stringList(record?.tags),
  };
}

function escapeMarkdown(value) {
  return String(value).replace(/[\u0000-\u0020\u007f]+/g, ' ').trim()
    .replace(/[!"#$%&'()*+,\-./:;<=>?@[\]\\^_`{|}~]/g, '\\$&');
}

function addMarkdownFields(lines, record, labels) {
  for (const [key, label] of Object.entries(labels)) {
    const value = record[key];
    if (value !== '' && value !== null && value !== undefined) lines.push(`- **${label}** ${escapeMarkdown(value)}`);
  }
}

export function exportFeedback({ session, candidates, feedback }, format = 'json') {
  const dataset = {
    format: 'bon3d-gallery-feedback',
    version: 1,
    galleryVersion: GALLERY_VERSION,
    session: {
      ...stringFields(session, ['id', 'title', 'tester', 'device', 'input', 'startedAt', 'updatedAt']),
      queue: stringList(session?.queue),
    },
    candidates: candidates.map(({ id, sourceId, title, world, system, build, summary, objective, controls, source, sha256, bytes, filename }) => ({
      id, sourceId, title, world, system, build, summary, objective, controls,
      source: stringFields(source, sourceFields), sha256, bytes, filename,
    })),
    feedback: Object.fromEntries(Object.entries(feedback ?? {}).map(([id, record]) => [id, exportRecord(record)])),
  };
  if (format === 'json') return `${JSON.stringify(dataset, null, 2)}\n`;
  if (format !== 'markdown' && format !== 'md') throw new Error('Choose JSON or Markdown feedback.');

  const lines = ['# Bon3D/R Prototype Gallery feedback', '', '## Session', ''];
  addMarkdownFields(lines, dataset.session, {
    id: 'Session ID', title: 'Title', tester: 'Tester', device: 'Device', input: 'Input',
    startedAt: 'Started', updatedAt: 'Updated',
  });
  if (dataset.session.queue.length) lines.push(`- **Queue** ${dataset.session.queue.map(escapeMarkdown).join(', ')}`);

  for (const candidate of dataset.candidates) {
    const record = dataset.feedback[candidate.id];
    lines.push('', `## ${escapeMarkdown(candidate.title)}`, '');
    addMarkdownFields(lines, candidate, {
      id: 'Candidate ID', sourceId: 'Source ID', world: 'World', system: 'System', build: 'Build', summary: 'Summary',
      objective: 'Objective', controls: 'Controls', sha256: 'SHA-256', bytes: 'Bytes', filename: 'Import filename',
    });
    addMarkdownFields(lines, candidate.source, { branch: 'Claimed branch', commit: 'Claimed commit', builtAt: 'Claimed build time' });
    if (!record) continue;

    addMarkdownFields(lines, record, { status: 'Status', rating: 'Rating' });
    if (record.tags.length) lines.push(`- **Tags** ${record.tags.map(escapeMarkdown).join(', ')}`);
    for (const launch of record.launches) {
      const details = [launch.id, launch.startedAt, launch.endedAt, launch.outcome, launch.durationSeconds]
        .filter(value => value !== '' && value !== null).map(escapeMarkdown);
      lines.push(`- **Launch** ${details.join(' | ')}`);
    }
    if (record.notes) {
      lines.push('', '### Notes', '');
      lines.push(...record.notes.split(/\r\n?|\n/).map(escapeMarkdown));
    }
  }
  return `${lines.join('\n')}\n`;
}
