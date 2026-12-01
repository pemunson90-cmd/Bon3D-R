import { REGIONS, MOTIFS, STATES, degreeToMidi, getRegion, getState } from './motifs.mjs';
import { CUE_SEQUENCE } from './arrangement.mjs';
import { ScoreTransport, BUILD_ID, LAYERS, DEFAULT_SETTINGS, TOUR_BARS, buildCueScore, encodeMidi, midiName } from './transport.mjs';
import { Synth, renderWav } from './synth.mjs';

const byId = id => document.getElementById(id);
const instrument = new Synth();
const transport = new ScoreTransport();
let selectedRegion = REGIONS[0].id, selectedState = 'rest';
let enabledLayers = new Set(LAYERS);
let ticker = null, nextTime = 0, audible = null, scheduled = [], unlockToken = 0, renderBusy = false;
let lastUIBar = -1, lastUIBeat = -1;
const beatLamps = [...document.querySelectorAll('.beats span')];
const svgNS = 'http://www.w3.org/2000/svg';
const writeStatus = message => { byId('status').textContent = message; };
const settingsNow = () => transport.pendingSettings || transport.settings;
const regionButtons = new Map(), stateButtons = new Map(), cueButtons = [], padButtons = [];

function makeButton(text, fn) {
  const button = document.createElement('button');
  button.type = 'button'; button.textContent = text; button.addEventListener('click', fn); return button;
}
function addText(parent, tag, value) { const node = document.createElement(tag); node.textContent = value; parent.append(node); return node; }
function setPending() {
  const prefix = transport.running ? 'Next bar' : 'Ready to play';
  const s = settingsNow();
  byId('pending').textContent = `${prefix}: ${getRegion(selectedRegion).name} / ${getState(selectedState).name} / ${s.bpm} BPM. ${transport.mode === 'tour' && transport.running ? 'A manual choice leaves the tour at the next bar.' : 'Latest choice replaces any queued change.'}`;
}
function selectScene(patch) {
  if (patch.regionId) selectedRegion = patch.regionId;
  if (patch.stateId) selectedState = patch.stateId;
  transport.requestScene({ regionId: selectedRegion, stateId: selectedState });
  if (transport.running && transport.mode === 'tour') transport.mode = 'manual';
  renderSelection(); setPending();
}
function renderSelection() {
  const r = getRegion(selectedRegion), state = getState(selectedState), m = MOTIFS[r.motifId], s = settingsNow();
  document.documentElement.style.setProperty('--accent', r.color);
  for (const [id, button] of regionButtons) button.setAttribute('aria-pressed', String(id === selectedRegion));
  for (const [id, button] of stateButtons) button.setAttribute('aria-pressed', String(id === selectedState));
  byId('region-subtitle').textContent = r.subtitle.toUpperCase();
  byId('region-title').textContent = r.name;
  byId('character').textContent = r.character;
  byId('motif-name').textContent = m.name;
  byId('motif-tagline').textContent = m.tagline;
  byId('signature').textContent = m.signature;
  byId('story').textContent = m.story;
  byId('key-label').textContent = `${midiName(r.root + s.transpose)} / ${r.instruments.lead}`;
  byId('state-description').textContent = state.description;
  byId('mapping').textContent = `${state.gesture} -> ${state.strategy}.`;
  byId('note-transcript').textContent = m.notes.map(n => `${midiName(degreeToMidi(r.root + s.transpose, r.mode, n.degree, n.octave || 0))} (${n.duration}b)`).join('  ');
  byId('roll-title').textContent = `${r.name}: ${m.name}, original four-bar motif reference`;
  byId('roll-desc').textContent = `${m.signature}. ${m.tagline} The line indicates phrase position; current-state transformations are described below. Read the original note transcript immediately below.`;
  drawMotif(r, m, s);
  for (let i = 0; i < padButtons.length; i++) {
    padButtons[i].replaceChildren();
    addText(padButtons[i], 'span', midiName(degreeToMidi(r.root + s.transpose, r.mode, i)));
    addText(padButtons[i], 'small', ['A','S','D','F','G','H','J','K'][i]);
    padButtons[i].setAttribute('aria-label', `Play ${midiName(degreeToMidi(r.root + s.transpose, r.mode, i))}, ${r.instruments.lead}`);
  }
}
function svgElement(name, attrs) { const node = document.createElementNS(svgNS, name); for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value); return node; }
function drawMotif(r, m, s) {
  const grid = byId('roll-grid'), notes = byId('roll-notes'); grid.replaceChildren(); notes.replaceChildren();
  for (let beat = 0; beat <= 16; beat++) grid.append(svgElement('line', { x1: 12 + beat * 48.5, x2: 12 + beat * 48.5, y1: 12, y2: 164, stroke: beat % 4 === 0 ? '#637477' : '#2c3c40', 'stroke-width': 1 }));
  const pitches = m.notes.map(n => degreeToMidi(r.root + s.transpose, r.mode, n.degree, n.octave || 0));
  const low = Math.min(...pitches) - 2, high = Math.max(...pitches) + 2;
  for (const [index, n] of m.notes.entries()) {
    const rect = svgElement('rect', { x: 12 + n.beat * 48.5, y: 148 - ((pitches[index] - low) / (high - low)) * 124, width: Math.max(5, n.duration * 48.5 - 3), height: 8, rx: 3, fill: r.color });
    const title = svgElement('title', {}); title.textContent = `${midiName(pitches[index])}, beat ${n.beat + 1}, duration ${n.duration}`; rect.append(title); notes.append(rect);
  }
}
function updateSettings(key, value) {
  transport.requestSettings({ [key]: value });
  const settings = settingsNow();
  byId('tempo-value').textContent = `${settings.bpm} BPM`;
  byId('transpose-value').textContent = `${settings.transpose > 0 ? '+' : ''}${settings.transpose} semitones`;
  byId('density-value').textContent = settings.density < .26 ? 'Bare' : settings.density < .56 ? 'Open' : 'Full';
  byId('tour-length').textContent = `${TOUR_BARS} bars / ${(TOUR_BARS * 240 / settings.bpm).toFixed(0)} seconds at ${settings.bpm} BPM / ${CUE_SEQUENCE.length} cues`;
  renderSelection(); setPending();
}
function updateLayerUI() { for (const layer of LAYERS) byId(`layer-${layer}`).checked = enabledLayers.has(layer); }
function stopPlayback(message = 'Stopped and rewound. Your selection and arrangement are retained.') {
  unlockToken++; clearInterval(ticker); ticker = null; transport.pause(); transport.restart(); instrument.stop();
  audible = null; scheduled = []; lastUIBar = -1; lastUIBeat = -1;
  byId('bar-number').textContent = '01'; byId('playhead').setAttribute('visibility', 'hidden');
  beatLamps.forEach(lamp => lamp.classList.remove('on')); cueButtons.forEach(button => button.removeAttribute('aria-current'));
  byId('cue-position').textContent = 'Ready at cue 1'; writeStatus(message); setPending();
}
async function startPlayback(mode, startBar = 0) {
  if (renderBusy) return;
  stopPlayback('Starting sound...');
  const token = unlockToken;
  if (!await instrument.unlock()) { if (token === unlockToken) writeStatus('Sound could not start. Use a browser with Web Audio, then press Play again. The cue book and exports remain available.'); return; }
  if (token !== unlockToken) return;
  if (document.hidden) { instrument.stop(); return; }
  transport.start(mode, true); transport.bar = startBar;
  if (mode === 'manual') transport.requestScene({ regionId: selectedRegion, stateId: selectedState });
  nextTime = instrument.now + .09; ticker = setInterval(pump, 25); pump();
  writeStatus(mode === 'tour' ? 'Cue tour starting. Each scene change lands on a bar.' : 'Selection starting. Movement changes land on the next bar.');
}
function activate(item) {
  audible = item;
  const row = item.row;
  if (!transport.pending) { selectedRegion = row.regionId; selectedState = row.stateId; renderSelection(); }
  byId('bar-number').textContent = String(row.bar + 1).padStart(2, '0');
  if (row.cue) {
    cueButtons.forEach((button, i) => i === row.cue.index ? button.setAttribute('aria-current', 'true') : button.removeAttribute('aria-current'));
    byId('cue-position').textContent = `Cue ${row.cue.index + 1} / ${CUE_SEQUENCE.length}: ${row.cue.label}`;
    byId('cue-reason').textContent = row.cue.reason;
  } else { cueButtons.forEach(button => button.removeAttribute('aria-current')); byId('cue-position').textContent = 'Manual arrangement'; }
  if (lastUIBar < 0 || row.changed || row.cue?.localBar === 0) writeStatus(`Playing ${getRegion(row.regionId).name} / ${getState(row.stateId).name}. ${row.bpm} BPM.${row.changed ? ' Linking figure on the downbeat.' : ''}`);
  lastUIBar = row.bar;
  if (!transport.pending && !transport.pendingSettings) byId('pending').textContent = `Playing bar ${row.bar + 1}. Region, movement, tempo and part changes enter on the next bar.`;
}
function pump() {
  if (!transport.running && scheduled.length === 0 && audible && instrument.now >= audible.end) { stopPlayback('Cue tour finished. Press Play cue tour to repeat the same sequence.'); return; }
  if (instrument.state !== 'running') { stopPlayback('Audio was suspended. Press Play to restart safely.'); return; }
  const now = instrument.now;
  if (transport.running && nextTime < now - .25) { stopPlayback('Playback stopped after a timing interruption. Press Play to restart without skipped cues.'); return; }
  if (transport.running && nextTime <= now + .10) {
    const row = transport.nextBar();
    if (row) {
      const secondsPerBeat = 60 / row.bpm;
      const end = nextTime + 4 * secondsPerBeat;
      instrument.schedule(row.events, nextTime, secondsPerBeat, { layers: [...enabledLayers] });
      scheduled.push({ row, start: nextTime, end }); nextTime = end;
    }
  }
  while (scheduled.length && scheduled[0].start <= now) activate(scheduled.shift());
  if (audible) {
    const beat = Math.max(0, Math.min(3.999, (now - audible.start) * audible.row.bpm / 60));
    const integer = Math.floor(beat);
    if (integer !== lastUIBeat) { beatLamps.forEach((lamp, i) => lamp.classList.toggle('on', i === integer)); lastUIBeat = integer; }
    if (!byId('motion').checked) {
      const x = 12 + ((audible.row.phraseBar % 4) * 4 + beat) * 48.5;
      byId('playhead').setAttribute('x1', x); byId('playhead').setAttribute('x2', x); byId('playhead').setAttribute('visibility', 'visible');
    }
  }
}
async function playPad(degree) {
  if (renderBusy) return;
  const token = unlockToken, r = getRegion(selectedRegion), settings = settingsNow();
  if (!await instrument.unlock()) { writeStatus('Sound is unavailable. Note pads need Web Audio and a direct click or key press.'); return; }
  if (token !== unlockToken || document.hidden) return;
  const midi = degreeToMidi(r.root + settings.transpose, r.mode, degree);
  instrument.audition(midi, r.instruments.lead, .45);
  byId('pad-caption').textContent = `${midiName(midi)} / ${r.instruments.lead} / scale degree ${degree + 1}.`;
}
function download(data, type, filename) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const link = document.createElement('a'); link.href = url; link.download = filename; document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
async function exportScore(format) {
  if (renderBusy) return;
  const settings = { ...settingsNow() }, score = buildCueScore(settings), layers = [...enabledLayers];
  if (format !== 'json' && layers.length === 0) { writeStatus('Select at least one part before exporting audio or MIDI.'); return; }
  const filename = `bon3dr-atlas-${settings.bpm}bpm`;
  if (format === 'json') { download(JSON.stringify({ ...score, regions: REGIONS, motifs: MOTIFS, states: STATES, selectedLayers: layers }, null, 2), 'application/json', filename + '.json'); writeStatus('Score JSON exported with reusable motifs, states, cues and note events.'); }
  if (format === 'midi') { download(encodeMidi(score, layers), 'audio/midi', filename + '.mid'); writeStatus('MIDI exported with separate part tracks. Instrument sounds depend on the receiving player.'); }
  if (format === 'wav') {
    stopPlayback('Rendering the cue tour to WAV. Playback is stopped during export.'); renderBusy = true;
    byId('export-wav').disabled = true; byId('play-tour').disabled = true; byId('play-manual').disabled = true;
    await new Promise(resolve => setTimeout(resolve, 30));
    try {
      const wav = renderWav(score.events.filter(e => layers.includes(e.layer)), { bpm: score.bpm, sampleRate: 22050, maxSeconds: 240 });
      download(wav, 'audio/wav', filename + '.wav'); writeStatus('WAV exported. This is a synthetic mono audition render of the selected parts.');
    } catch (error) { writeStatus('WAV export failed: ' + error.message); }
    finally { renderBusy = false; byId('export-wav').disabled = false; byId('play-tour').disabled = false; byId('play-manual').disabled = false; }
  }
}

for (const [index, r] of REGIONS.entries()) {
  const button = makeButton('', () => selectScene({ regionId: r.id }));
  addText(button, 'b', String(index + 1).padStart(2, '0')); addText(button, 'strong', r.name); addText(button, 'small', r.subtitle);
  regionButtons.set(r.id, button); byId('regions').append(button);
}
for (const [index, state] of STATES.entries()) {
  const button = makeButton('', () => selectScene({ stateId: state.id }));
  addText(button, 'small', `${index + 1} / ${state.strategy}`); addText(button, 'span', state.name);
  stateButtons.set(state.id, button); byId('states').append(button);
}
let cueStart = 0;
for (const [index, cue] of CUE_SEQUENCE.entries()) {
  const start = cueStart; cueStart += cue.bars;
  const button = makeButton('', () => startPlayback('tour', start));
  addText(button, 'span', `${String(index + 1).padStart(2, '0')} / BARS ${start + 1}-${cueStart}`);
  addText(button, 'strong', cue.label); addText(button, 'small', getState(cue.stateId).name);
  button.setAttribute('aria-label', `Start cue ${index + 1}: ${cue.label}, ${cue.bars} bars`);
  cueButtons.push(button); byId('cues').append(button);
}
for (const layer of LAYERS) {
  const label = document.createElement('label'); label.className = 'check';
  const input = document.createElement('input'); input.type = 'checkbox'; input.id = `layer-${layer}`; input.checked = true;
  input.addEventListener('change', () => { input.checked ? enabledLayers.add(layer) : enabledLayers.delete(layer); byId('pending').textContent = enabledLayers.size ? 'Part selection applies to the next bar.' : 'All parts are off. Re-enable a part to hear the score.'; });
  label.append(input); addText(label, 'span', layer.charAt(0).toUpperCase() + layer.slice(1)); byId('layers').append(label);
}
for (let degree = 0; degree < 8; degree++) { const button = makeButton('', () => playPad(degree)); padButtons.push(button); byId('note-pads').append(button); }
byId('play-tour').addEventListener('click', () => { if (!renderBusy) startPlayback('tour'); });
byId('play-manual').addEventListener('click', () => { if (!renderBusy) startPlayback('manual'); });
byId('stop').addEventListener('click', () => stopPlayback());
byId('tempo').addEventListener('input', e => updateSettings('bpm', Number(e.target.value)));
byId('transpose').addEventListener('input', e => updateSettings('transpose', Number(e.target.value)));
byId('density').addEventListener('input', e => updateSettings('density', Number(e.target.value) / 100));
byId('volume').addEventListener('input', e => { instrument.setVolume(Number(e.target.value) / 100); byId('volume-value').textContent = `${e.target.value}%`; });
byId('loop-tour').addEventListener('change', e => { transport.loopTour = e.target.checked; });
byId('motif-only').addEventListener('click', () => { enabledLayers = new Set(['lead']); updateLayerUI(); byId('pending').textContent = 'Next bar: lead melody alone. Turn on Answer to hear the counterline.'; });
byId('all-parts').addEventListener('click', () => { enabledLayers = new Set(LAYERS); updateLayerUI(); byId('pending').textContent = 'Next bar: all six parts enabled.'; });
byId('reset').addEventListener('click', () => {
  transport.requestSettings(DEFAULT_SETTINGS); byId('tempo').value = 104; byId('transpose').value = 0; byId('density').value = 100;
  enabledLayers = new Set(LAYERS); updateLayerUI(); updateSettings('bpm', 104);
});
byId('motion').checked = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
byId('motion').addEventListener('change', e => { document.body.classList.toggle('reduced', e.target.checked); if (e.target.checked) byId('playhead').setAttribute('visibility', 'hidden'); });
for (const format of ['json', 'midi', 'wav']) byId(`export-${format}`).addEventListener('click', () => exportScore(format));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { stopPlayback(); return; }
  if (!byId('shortcuts').checked || e.repeat || e.ctrlKey || e.altKey || e.metaKey || renderBusy) return;
  if (e.target.closest?.('input,select,textarea,button,a,summary,[contenteditable="true"]')) return;
  if (e.key === ' ') { e.preventDefault(); transport.running || ticker ? stopPlayback() : startPlayback('manual'); }
  else if (e.key.toLowerCase() === 'r') { e.preventDefault(); startPlayback('tour'); }
  else if (/^[1-8]$/.test(e.key)) { e.preventDefault(); selectScene({ stateId: STATES[Number(e.key) - 1].id }); }
  else { const index = ['a','s','d','f','g','h','j','k'].indexOf(e.key.toLowerCase()); if (index >= 0) { e.preventDefault(); playPad(index); } }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) stopPlayback('Hidden tab: stopped and rewound. Press Play when you return.'); });
window.addEventListener('pagehide', () => stopPlayback());
instrument.setVolume(.5);
byId('build-identity').textContent = BUILD_ID;
updateSettings('bpm', DEFAULT_SETTINGS.bpm);
