import { GALLERY_VERSION, LIMITS, parseImport, filterCandidates, exportFeedback } from './core.mjs';
import { launchCandidate } from './launcher.mjs';

const byId = id => document.getElementById(id);
const now = () => new Date().toISOString();
const uniqueId = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
const session = { id: uniqueId(), title: 'Loose bones playtest', tester: '', device: '', input: 'Keyboard + mouse', startedAt: now(), updatedAt: now(), queue: [] };
const candidates = parseImport({ name: 'representative-fixtures.json', text: byId('demo-data').textContent });
const feedback = Object.create(null);
const archivedCandidates = new Map();
const launches = new Map();
let selectedId = candidates[0]?.id;
let staged = [];
let readToken = 0;
let restoreToken = 0;
let dirty = false;
let exportSequence = 0;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function button(text, action, className) {
  const node = element('button', text, className);
  node.type = 'button';
  node.addEventListener('click', action);
  return node;
}
function notify(message, error = false) {
  byId('notice').textContent = message;
  byId('notice').classList.toggle('error', error);
}
function touch() {
  session.updatedAt = now();
  dirty = true;
  byId('note-state').textContent = 'Changes are in memory. Export notes to keep them.';
}
function record(id) {
  return feedback[id] ||= { notes: '', rating: 'unrated', status: 'unplayed', launches: [], tags: [] };
}
function successful(id) { return feedback[id]?.launches?.some(item => item.outcome !== 'blocked'); }
function filters() {
  return { query: byId('search').value, world: byId('world-filter').value, system: byId('system-filter').value, status: byId('status-filter').value };
}
function refreshOptions() {
  for (const [id, field, label] of [['world-filter', 'world', 'All worlds'], ['system-filter', 'system', 'All systems']]) {
    const select = byId(id), previous = select.value;
    const first = element('option', label); first.value = 'all';
    select.replaceChildren(first);
    for (const value of [...new Set(candidates.map(item => item[field]))].sort()) {
      const option = element('option', value); option.value = value; select.append(option);
    }
    select.value = [...select.options].some(option => option.value === previous) ? previous : 'all';
  }
}
function updateProgress() {
  const tried = candidates.filter(item => successful(item.id)).length;
  byId('progress').textContent = tried + ' / ' + candidates.length + ' launched';
  const remaining = session.queue.filter(id => candidates.some(item => item.id === id) && !successful(id));
  byId('queue-summary').textContent = remaining.length ? remaining.length + ' queued. Next: ' + candidates.find(item => item.id === remaining[0]).title : session.queue.length ? 'Queue tried. Relaunch any candidate below.' : 'Queue candidates in the order you want to try them.';
  byId('next-candidate').disabled = !remaining.length;
  byId('close-launches').disabled = !launches.size;
}
function renderLibrary() {
  const visible = filterCandidates(candidates, filters(), feedback);
  byId('candidate-count').textContent = visible.length + ' of ' + candidates.length;
  byId('empty').hidden = visible.length !== 0;
  const grid = byId('candidate-grid'); grid.replaceChildren();
  for (const candidate of visible) {
    const card = element('article', undefined, 'card' + (candidate.id === selectedId ? ' selected' : ''));
    const color = candidate.world.includes('Necropolis') ? 'city' : candidate.world.includes('Wood') ? 'wood' : candidate.system.toLowerCase().includes('encounter') ? 'system' : '';
    const art = element('div', undefined, 'card-art ' + color);
    art.append(element('span', candidate.world, 'world-label'), element('span', String(candidates.indexOf(candidate) + 1).padStart(2, '0'), 'card-number'));
    const body = element('div', undefined, 'card-body');
    const top = element('div', undefined, 'card-top');
    const state = launches.has(candidate.id) ? 'Window open' : feedback[candidate.id]?.rating === 'blocked' ? 'Marked blocked' : successful(candidate.id) ? 'Launched' : 'Not launched';
    top.append(element('span', candidate.system, 'pill'), element('span', state, 'state-pill'));
    body.append(top, element('h3', candidate.title), element('p', candidate.summary || 'Imported local candidate. Read the build details, then launch when ready.'));
    body.append(element('div', candidate.build + ' · ' + (candidate.bytes / 1024).toFixed(1) + ' KiB\nSHA-256 ' + candidate.sha256.slice(0, 12), 'card-build'));
    const details = element('details'); details.append(element('summary', 'Brief & build details'));
    for (const [label, value] of [['Try', candidate.objective], ['Controls', candidate.controls], ['Source file', candidate.filename], ['Source ID', candidate.sourceId], ['Claimed branch', candidate.source.branch], ['Claimed commit', candidate.source.commit], ['Claimed built at', candidate.source.builtAt]]) {
      if (value) { const line = element('p'); line.append(element('strong', label + ': '), document.createTextNode(value)); details.append(line); }
    }
    details.append(element('p', 'Computed HTML SHA-256'), element('div', candidate.sha256, 'fingerprint'));
    body.append(details);
    const queue = element('label', undefined, 'queue-toggle'), check = element('input');
    check.type = 'checkbox'; check.checked = session.queue.includes(candidate.id);
    check.addEventListener('change', () => {
      session.queue = check.checked ? [...session.queue, candidate.id] : session.queue.filter(id => id !== candidate.id);
      touch(); updateProgress();
    });
    queue.append(check, document.createTextNode('Add to play queue')); body.append(queue);
    const actions = element('div', undefined, 'card-actions');
    actions.append(button(launches.has(candidate.id) ? 'Restart isolated' : 'Launch isolated', () => start(candidate), 'primary'), button('Write notes' + (feedback[candidate.id]?.notes?.trim() ? ' •' : ''), () => select(candidate.id, true)));
    body.append(actions); card.append(art, body); grid.append(card);
  }
  updateProgress();
}
function select(id, focus = false) {
  selectedId = id;
  const candidate = candidates.find(item => item.id === id);
  const summary = byId('selected-summary'); summary.replaceChildren();
  if (!candidate) return;
  const data = record(id);
  summary.append(element('span', 'NOTES FOR'), element('strong', candidate.title), element('small', candidate.build + ' · ' + candidate.sha256.slice(0, 12)));
  byId('notes').value = data.notes;
  byId('verdict').value = data.rating || 'unrated';
  renderLibrary();
  if (focus) { byId('notes').focus(); byId('selected-summary').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
}
function endLaunch(id) {
  const active = launches.get(id);
  if (!active) return;
  try { active.window.close(); } catch { /* A closed window needs no cleanup. */ }
  active.log.endedAt = now();
  active.log.durationSeconds = Math.max(0, Math.round((Date.now() - Date.parse(active.log.startedAt)) / 1000));
  active.log.outcome = 'closed';
  launches.delete(id); touch();
}
function start(candidate) {
  // This synchronous call is reached only by an explicit launch button click.
  const outcome = launchCandidate(candidate);
  const data = record(candidate.id);
  const log = { id: uniqueId(), startedAt: now(), endedAt: '', outcome: outcome.opened ? 'opened' : 'blocked', durationSeconds: null };
  if (outcome.opened) {
    endLaunch(candidate.id);
    launches.set(candidate.id, { window: outcome.window, log }); data.status = 'played';
    notify('Opened ' + candidate.title + ' in its own isolated window. Return here for notes; opening does not verify successful play.');
  } else {
    log.endedAt = log.startedAt; log.durationSeconds = 0;
    notify(outcome.reason, true);
  }
  data.launches.push(log); touch(); select(candidate.id);
}
function readLocalFile(file, maximum = LIMITS.inputBytes) {
  if (!file || !Number.isFinite(file.size) || file.size > maximum) throw new Error('The local file exceeds the ' + Math.floor(maximum / 1024 / 1024) + ' MiB limit.');
  return file.arrayBuffer().then(buffer => new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buffer));
}
function renderReview() {
  const root = byId('import-review'); root.replaceChildren();
  for (const entry of staged) {
    const row = element('div', undefined, 'review-row'), label = element('label'), check = element('input');
    check.type = 'checkbox'; check.checked = entry.selected;
    check.addEventListener('change', () => { entry.selected = check.checked; byId('commit-import').disabled = !staged.some(item => item.selected); });
    label.append(check, document.createTextNode(entry.candidate.title)); row.append(label);
    row.append(element('p', entry.candidate.filename + ' · ' + entry.candidate.bytes + ' bytes · ' + entry.candidate.build));
    const edit = element('div', undefined, 'metadata-edit');
    for (const key of ['title', 'world', 'system']) {
      const field = element('label', key[0].toUpperCase() + key.slice(1)), input = element('input');
      input.value = entry.candidate[key]; input.maxLength = LIMITS[key];
      input.addEventListener('input', () => { entry.edits[key] = input.value; });
      field.append(input); edit.append(field);
    }
    row.append(edit, element('div', 'SHA-256 ' + entry.candidate.sha256, 'fingerprint'));
    if (candidates.some(candidate => candidate.id === entry.candidate.id)) row.append(element('p', 'Already in this session. Matching HTML is kept as one candidate.'));
    root.append(row);
  }
  byId('commit-import').disabled = !staged.some(item => item.selected);
}
async function prepareImports(files) {
  const token = ++readToken;
  staged = []; renderReview();
  if (!files.length) return;
  try {
    if (files.length > 32 || files.reduce((sum, file) => sum + file.size, 0) > 64 * 1024 * 1024) throw new Error('Choose at most 32 files totaling 64 MiB.');
    notify('Reading selected files as text. No candidate is running.');
    const pending = [];
    for (const file of files) {
      const text = await readLocalFile(file);
      if (token !== readToken) return;
      const parsed = parseImport({ name: file.name, text, bytes: file.size });
      pending.push(...parsed.map(candidate => ({ candidate, selected: true, edits: {} })));
      if (pending.length > 64) throw new Error('One import review supports up to 64 candidates.');
    }
    staged = pending; renderReview();
    notify(staged.length + ' candidate(s) ready for text review. Nothing has been added or launched.');
  } catch (error) {
    if (token !== readToken) return;
    staged = []; renderReview(); notify('Import not added: ' + error.message, true);
  }
}
function bundleRecord(candidate) {
  return { id: candidate.sourceId, title: candidate.title, world: candidate.world, system: candidate.system, build: candidate.build, summary: candidate.summary, objective: candidate.objective, controls: candidate.controls, source: candidate.source, html: candidate.html, expectedSha256: candidate.sha256 };
}
function commitImports() {
  try {
    const additions = [], seen = new Set(candidates.map(candidate => candidate.id));
    let duplicates = 0;
    for (const entry of staged.filter(item => item.selected)) {
      if (seen.has(entry.candidate.id)) { duplicates++; continue; }
      const edits = {};
      for (const key of ['title', 'world', 'system']) {
        const value = entry.edits[key] ?? entry.candidate[key];
        if (typeof value !== 'string' || value.length > LIMITS[key]) throw new Error(key + ' is too long.');
        edits[key] = value.trim() ? value : entry.candidate[key];
      }
      const candidate = Object.freeze({ ...entry.candidate, ...edits });
      additions.push(candidate); seen.add(candidate.id);
    }
    if (candidates.length + additions.length > 64 || [...candidates, ...additions].reduce((sum, candidate) => sum + candidate.bytes, 0) > 64 * 1024 * 1024) throw new Error('A session supports 64 candidates and 64 MiB of HTML. Start another gallery copy for a larger collection.');
    if (new Set([...candidates, ...additions].map(candidate => candidate.id).concat([...archivedCandidates.keys()])).size > 128) throw new Error('This session already holds the maximum 128 candidate identities including archived notes. Export and start another session.');
    candidates.push(...additions);
    for (const item of additions) archivedCandidates.delete(item.id);
    staged = []; renderReview(); refreshOptions(); touch();
    if (additions.length) { byId('search').value = ''; byId('world-filter').value = 'all'; byId('system-filter').value = 'all'; byId('status-filter').value = 'all'; select(additions[0].id); }
    else renderLibrary();
    notify('Added ' + additions.length + ' candidate(s); ' + duplicates + ' matching fingerprint(s) kept once. Press Launch when ready.');
  } catch (error) { notify('Import not added: ' + error.message, true); }
}
function download(content, extension, type, prefix) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = element('a');
  link.href = url;
  link.download = (prefix || 'bon3dr-playtest') + '-' + new Date().toISOString().replace(/[:.]/g, '-') + '-' + (++exportSequence) + '.' + extension;
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
function exportNotes(format) {
  try {
    const content = exportFeedback({ session, candidates: [...candidates, ...archivedCandidates.values()], feedback }, format);
    const oversizedReport = new TextEncoder().encode(content).length > 4 * 1024 * 1024 || Object.values(feedback).some(item => item.launches.length > 1000);
    download(content, format === 'json' ? 'json' : 'md', format === 'json' ? 'application/json' : 'text/markdown');
    // A download click cannot prove the user saved the file. Keep the unload reminder active.
    byId('note-state').textContent = 'Export requested. Confirm the file was saved before closing.';
    notify(oversizedReport ? 'Full notes report export requested. This large report exceeds automatic restore limits; keep it as a report and start a fresh session. Confirm the download was saved.' : 'Notes export requested, including fingerprints and launch records. Confirm the download was saved.');
  } catch (error) { notify('Notes were not exported: ' + error.message, true); }
}
function bind() {
  byId('open-import').addEventListener('click', () => { byId('import-panel').hidden = false; byId('candidate-files').focus(); });
  byId('close-import').addEventListener('click', () => { byId('import-panel').hidden = true; byId('open-import').focus(); });
  byId('candidate-files').addEventListener('change', event => { prepareImports([...event.target.files]); event.target.value = ''; });
  byId('commit-import').addEventListener('click', commitImports);
  for (const id of ['search', 'world-filter', 'system-filter', 'status-filter']) byId(id).addEventListener(id === 'search' ? 'input' : 'change', renderLibrary);
  byId('clear-filters').addEventListener('click', () => { byId('search').value = ''; for (const id of ['world-filter', 'system-filter', 'status-filter']) byId(id).value = 'all'; renderLibrary(); });
  for (const [id, field] of [['session-title', 'title'], ['tester', 'tester'], ['device', 'device'], ['input-mode', 'input']]) byId(id).addEventListener('input', event => { session[field] = event.target.value; touch(); });
  byId('notes').addEventListener('input', event => { if (selectedId) { record(selectedId).notes = event.target.value; touch(); renderLibrary(); } });
  byId('verdict').addEventListener('change', event => { if (selectedId) { record(selectedId).rating = event.target.value; touch(); renderLibrary(); } });
  byId('export-json').addEventListener('click', () => exportNotes('json'));
  byId('export-md').addEventListener('click', () => exportNotes('markdown'));
  byId('next-candidate').addEventListener('click', () => { const candidate = session.queue.map(id => candidates.find(item => item.id === id)).find(item => item && !successful(item.id)); if (candidate) start(candidate); });
  byId('close-launches').addEventListener('click', () => { for (const id of [...launches.keys()]) endLaunch(id); renderLibrary(); notify('Tracked play windows were asked to close. Your notes are still here.'); });
  byId('export-bundle').addEventListener('click', () => {
    try {
      // Split portable exports to obey the same per-input and candidate-count limits on reimport.
      const batches = []; let batch = [];
      const encode = values => JSON.stringify({ format: 'bon3d-gallery-bundle', version: 1, candidates: values }, null, 2);
      for (const candidate of candidates) {
        const item = bundleRecord(candidate);
        if (batch.length && (batch.length >= LIMITS.candidateCount || new TextEncoder().encode(encode([...batch, item])).length > LIMITS.inputBytes)) { batches.push(batch); batch = []; }
        if (new TextEncoder().encode(encode([item])).length > LIMITS.inputBytes) throw new Error('One HTML payload expands beyond the JSON bundle limit. Keep its original HTML file and export notes separately.');
        batch.push(item);
      }
      if (batch.length) batches.push(batch);
      byId('bundle-downloads').replaceChildren();
      if (batches.length === 1) {
        download(encode(batches[0]), 'bon3d-gallery.json', 'application/json', 'bon3dr-candidates');
        notify('Candidate bundle export requested. Export notes separately to retain your feedback.');
      } else {
        batches.forEach((part, index) => byId('bundle-downloads').append(button('Save bundle ' + (index + 1) + ' of ' + batches.length, () => download(encode(part), 'bon3d-gallery.json', 'application/json', 'bon3dr-candidates-part-' + (index + 1)))));
        notify('Prepared ' + batches.length + ' portable bundles. Use each Save bundle button, then export your notes.');
      }
    } catch (error) { notify('Bundle export not requested: ' + error.message, true); }
  });
  byId('restore-notes').addEventListener('change', async event => {
    const file = event.target.files[0]; event.target.value = '';
    if (file) await restoreNotes(file);
  });
  setInterval(() => { let changed = false; for (const [id, active] of launches) { if (active.window.closed) { endLaunch(id); changed = true; } } if (changed) renderLibrary(); }, 1000);
  window.addEventListener('beforeunload', event => { if (dirty || launches.size) { event.preventDefault(); event.returnValue = ''; } });
  window.addEventListener('pagehide', () => { for (const active of launches.values()) { try { active.window.close(); } catch { /* Best-effort shutdown. */ } } });
}

async function restoreNotes(file) {
  const token = ++restoreToken;
  try {
    const text = await readLocalFile(file, 4 * 1024 * 1024);
    if (token !== restoreToken) return;
    const data = JSON.parse(text.replace(/^\uFEFF/, ''));
    if (data?.format !== 'bon3d-gallery-feedback' || data.version !== 1 || !Array.isArray(data.candidates) || data.candidates.length > 128 || !data.feedback || typeof data.feedback !== 'object' || Array.isArray(data.feedback)) throw new Error('Choose a gallery feedback JSON export.');
    const pending = [], incomingIds = new Set();
    const safeString = (value, max) => { if (typeof value !== 'string' || value.length > max) throw new Error('Invalid or oversized notes metadata.'); return value; };
    const restoredSession = {};
    if (!data.session || typeof data.session !== 'object') throw new Error('Missing session metadata.');
    for (const [key, max] of [['id', 160], ['title', 120], ['tester', 80], ['device', 160], ['input', 80], ['startedAt', 80], ['updatedAt', 80]]) restoredSession[key] = safeString(data.session[key], max);
    if (!restoredSession.id || !['Keyboard + mouse', 'Touch', 'Controller', 'Mixed'].includes(restoredSession.input)) throw new Error('Invalid session identity or input mode.');
    if (!Array.isArray(data.session.queue) || data.session.queue.length > 64 || data.session.queue.some(id => typeof id !== 'string' || !/^[a-f0-9]{64}$/.test(id))) throw new Error('Invalid session queue.');
    restoredSession.queue = [...new Set(data.session.queue)];
    const hasActivity = Object.values(feedback).some(item => item.notes?.trim() || item.launches?.length || (item.rating && item.rating !== 'unrated'));
    if (hasActivity && restoredSession.id !== session.id) throw new Error('These notes belong to another session. Export this session, then restore into a fresh gallery copy to preserve tester and device attribution.');
    for (const candidate of data.candidates) {
      if (!candidate || typeof candidate.id !== 'string' || !/^[a-f0-9]{64}$/.test(candidate.id) || candidate.id !== candidate.sha256 || typeof candidate.bytes !== 'number' || candidate.bytes < 0 || !Number.isSafeInteger(candidate.bytes) || !candidate.source || incomingIds.has(candidate.id)) throw new Error('Invalid or duplicate candidate identity in notes.');
      incomingIds.add(candidate.id);
      const metadata = { id: candidate.id, sha256: candidate.id, bytes: candidate.bytes, source: {} };
      for (const key of ['sourceId', 'title', 'world', 'system', 'build', 'summary', 'objective', 'controls', 'filename']) metadata[key] = safeString(candidate[key], LIMITS[key === 'sourceId' ? 'id' : key]);
      for (const key of ['branch', 'commit', 'builtAt']) metadata.source[key] = safeString(candidate.source[key], LIMITS[key]);
      const incoming = data.feedback[candidate.id];
      if (!incoming) continue;
      if (!['unrated', 'ready', 'promising', 'needs-work', 'blocked', ''].includes(incoming.rating) || !['unplayed', 'played', 'blocked', ''].includes(incoming.status) || !Array.isArray(incoming.launches) || incoming.launches.length > 1000) throw new Error('Invalid feedback record.');
      const notes = safeString(incoming.notes, 16000);
      if (!Array.isArray(incoming.tags) || incoming.tags.length > 64) throw new Error('Invalid feedback tags.');
      const tags = incoming.tags.map(tag => safeString(tag, 120));
      const logs = incoming.launches.map(item => {
        if (!item || !['opened', 'closed', 'blocked'].includes(item.outcome) || (item.durationSeconds !== null && (!Number.isFinite(item.durationSeconds) || item.durationSeconds < 0))) throw new Error('Invalid launch record.');
        return { id: safeString(item.id, 160), startedAt: safeString(item.startedAt, 80), endedAt: safeString(item.endedAt, 80), outcome: item.outcome, durationSeconds: item.durationSeconds };
      });
      const current = feedback[candidate.id];
      const marker = '\n\n[Restored note]\n';
      const alreadyRetained = current?.notes === notes || current?.notes?.split(marker).includes(notes);
      const mergedNotes = current?.notes && notes && !alreadyRetained ? current.notes + marker + notes : current?.notes || notes;
      if (mergedNotes.length > 16000) throw new Error('Merging these notes would exceed 16,000 characters. Export the current notes first and restore into a fresh gallery.');
      const mergedLogs = [...new Map([...logs, ...(current?.launches || [])].map(log => [log.id, log])).values()];
      if (mergedLogs.length > 1000) throw new Error('Too many launch records for one candidate.');
      const mergedTags = [...new Set([...(current?.tags || []), ...tags])];
      if (mergedTags.length > 64) throw new Error('Too many feedback tags for one candidate.');
      pending.push({ metadata, value: { notes: mergedNotes, rating: current?.rating && current.rating !== 'unrated' ? current.rating : incoming.rating || 'unrated', status: current?.status === 'played' ? 'played' : incoming.status || 'unplayed', launches: mergedLogs, tags: mergedTags } });
    }
    if (Object.keys(data.feedback).some(id => !incomingIds.has(id))) throw new Error('Feedback references a missing candidate identity.');
    const retainedIds = new Set([...candidates.map(item => item.id), ...pending.map(item => item.metadata.id), ...archivedCandidates.keys()]);
    if (retainedIds.size > 128) throw new Error('Too many candidate identities including archived notes. Restore into a fresh gallery.');
    if (restoredSession.queue.some(id => !retainedIds.has(id))) throw new Error('The restored queue references an unknown candidate.');
    for (const item of pending) { feedback[item.metadata.id] = item.value; if (!candidates.some(candidate => candidate.id === item.metadata.id)) archivedCandidates.set(item.metadata.id, item.metadata); }
    Object.assign(session, restoredSession);
    for (const [id, field] of [['session-title', 'title'], ['tester', 'tester'], ['device', 'device'], ['input-mode', 'input']]) byId(id).value = session[field];
    touch(); select(selectedId);
    notify('Restored session and ' + pending.length + ' note record(s), matched by HTML fingerprint. ' + archivedCandidates.size + ' unmatched record(s) retained for export; import their candidates to edit them.');
  } catch (error) { if (token === restoreToken) notify('Notes not restored: ' + error.message, true); }
}

byId('gallery-version').textContent = GALLERY_VERSION;
byId('build-identity').textContent = 'Source ' + BUILD_ID;
refreshOptions(); bind(); select(selectedId);
