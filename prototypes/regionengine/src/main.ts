import './style.css';
import { BUILD_ID, FIXED_DT, CHUNK_SIZE, type Controls } from './contracts.ts';
import { RegionEngine, idleControls, RESIDENT_LIMIT, type Policy } from './engine.ts';
import { REGIONS } from './regions.ts';
import { loadSave, writeSave, migrateSave, freshSave, type KV, type CandidateSave } from './save.ts';
import { WorldView } from './view.ts';
import { RollingTimings, paintDebug } from './debug.ts';
import { SurveyDriver } from './survey.ts';

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = el<HTMLCanvasElement>('world');
const params = new URLSearchParams(location.search);
const policy: Policy = params.get('policy') === 'eager' ? 'eager' : 'streamed';
const forceGL = params.get('gl') === '1';
const lifecycle = new AbortController();
const listen = (target: EventTarget, type: string, handler: EventListener) => target.addEventListener(type, handler, { signal: lifecycle.signal });
const storage: KV = { getItem: key => localStorage.getItem(key), setItem: (key, v) => localStorage.setItem(key, v), removeItem: key => localStorage.removeItem(key) };
let view: WorldView | null = null, engine: RegionEngine | null = null;
let stopped = false, raf = 0, last = 0, accumulator = 0, toastUntil = 0, hudAt = 0, saveAt = 0;
let yaw = 0, userPaused = false, audio: AudioContext | null = null, sound = false;
let droppedSeconds = 0, saveMessage = '', regionShown = '', routesShown = '';
let saveOK = false, padStart = false;
const surveyIds = new Set(REGIONS.flatMap(region => region.pickups.map(pickup => pickup.id)));
const totalChunks = REGIONS.reduce((sum, region) => sum + (region.radius * 2 + 1) ** 2, 0);
const timings = new RollingTimings();
let tour: SurveyDriver | null = null;
let tourMessage = 'The guide uses ordinary movement and travel. Any movement or action input returns control to you.';
let streamingProfile = { buildsPerTick: 2, serviceInterval: 1 };
const keys = new Set<string>(), held = new Map<number, { x: number; z: number }>(), taps = new Set<string>();
let padButtons: boolean[] = [], drag: { id: number; x: number; y: number } | null = null;
const toast = (message: string) => { el('toast').textContent = message; toastUntil = performance.now() + 4200; };
const clearInput = () => { keys.clear(); held.clear(); taps.clear(); padButtons = []; drag = null; };
function paused() { return userPaused || document.hidden; }
function showPause(fatal = '') {
  el('veil').hidden = !userPaused && !fatal;
  el('veil-title').textContent = fatal ? 'Graphics stopped' : 'Paused';
  el('veil-text').textContent = fatal || `World time is frozen.\n${saveOK ? 'Your candidate checkpoint is saved.' : saveMessage || 'Checkpoint not saved.'}\nResume to continue the region survey.`;
  el<HTMLButtonElement>('resume').disabled = !!fatal;
  el('pause').textContent = userPaused ? 'Resume' : 'Pause';
}
function togglePause() { userPaused = !userPaused; clearInput(); persist(); showPause(); }
function showDebug(open: boolean) {
  el('debug-panel').hidden = !open; el('debug-open').setAttribute('aria-expanded', String(open));
  if (open) { hud(performance.now()); el('debug-close').focus(); }
  else el('debug-open').focus();
}
function stopTour(message = 'Guided survey stopped. You have control.') {
  tour = null; tourMessage = message;
  el('tour').textContent = 'Start guided survey'; el('debug-tour').textContent = 'Start guided survey';
}
function toggleTour() {
  if (!engine) return;
  if (tour) { stopTour(); toast(tourMessage); return; }
  clearInput(); tour = new SurveyDriver({ cycles: 1, excursions: true });
  tourMessage = 'Guided survey starting from your current checkpoint. Progress will be saved normally.';
  el('tour').textContent = 'Stop guided survey'; el('debug-tour').textContent = 'Stop guided survey'; toast(tourMessage);
}
function cancelTravel() { if (tour) stopTour('Guided survey stopped. Pending travel cancelled.'); engine?.cancelTransition(); }
function persist() {
  if (!engine || engine.disposed) return false;
  const result = writeSave(storage, engine.snapshot()); saveOK = result.ok; saveMessage = result.message; el('save-status').textContent = saveMessage;
  return result.ok;
}
function cue() {
  if (!audio || !sound || audio.state !== 'running') return;
  const osc = audio.createOscillator(), gain = audio.createGain();
  osc.type = 'sine'; osc.frequency.setValueAtTime(440, audio.currentTime); osc.frequency.exponentialRampToValueAtTime(740, audio.currentTime + .14);
  gain.gain.setValueAtTime(.035, audio.currentTime); gain.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + .2);
  osc.connect(gain); gain.connect(audio.destination); osc.start(); osc.stop(audio.currentTime + .22);
  osc.onended = () => { osc.disconnect(); gain.disconnect(); };
}
function setEngine(save: CandidateSave) {
  stopTour();
  const previous = engine?.snapshot();
  engine?.dispose();
  try { engine = new RegionEngine(view!, policy, save); }
  catch (error) {
    try { engine = previous ? new RegionEngine(view!, policy, previous) : null; engine?.configureStreaming(streamingProfile); }
    catch (restoreError) { stop(); showPause('Import and restoration failed: ' + String(restoreError)); }
    regionShown = ''; throw error;
  }
  engine.configureStreaming(streamingProfile);
  regionShown = ''; view!.setRegion(engine.region); accumulator = 0; clearInput(); timings.reset();
}
function controls(dt: number): Controls {
  let x = +(keys.has('KeyD') || keys.has('ArrowRight')) - +(keys.has('KeyA') || keys.has('ArrowLeft'));
  let z = +(keys.has('KeyS') || keys.has('ArrowDown')) - +(keys.has('KeyW') || keys.has('ArrowUp'));
  for (const h of held.values()) { x += h.x; z += h.z; }
  const input = idleControls();
  const pad = navigator.getGamepads?.().find(p => p?.connected);
  if (pad) {
    const dead = (n: number) => Math.abs(n) < .18 ? 0 : n;
    x += dead(pad.axes[0] || 0); z += dead(pad.axes[1] || 0);
    const look = dead(pad.axes[2] || 0) * dt * 2;
    yaw += look; view?.orbit(look, dead(pad.axes[3] || 0) * dt);
    const edge = (n: number) => !!pad.buttons[n]?.pressed && !padButtons[n];
    input.jump = edge(0); input.interact = edge(1); input.form = edge(4); input.sprint = !!pad.buttons[7]?.pressed;
    if (edge(11)) { view?.recenter(); yaw = 0; }
    padButtons = pad.buttons.map(b => b.pressed);
  } else padButtons = [];
  input.x = x * Math.cos(yaw) + z * Math.sin(yaw); input.z = z * Math.cos(yaw) - x * Math.sin(yaw);
  input.jump ||= taps.has('jump'); input.form ||= taps.has('form'); input.interact ||= taps.has('interact');
  input.sprint ||= keys.has('ShiftLeft') || keys.has('ShiftRight'); taps.clear(); return input;
}
function map() {
  if (!engine) return;
  const ctx = el<HTMLCanvasElement>('map').getContext('2d')!; const e = engine, scale = 184 / ((e.region.radius * 2 + 1) * CHUNK_SIZE), center = 105;
  ctx.clearRect(0, 0, 210, 210);
  for (const r of e.resident.values()) if (r.data.region === e.region.id) {
    ctx.fillStyle = '#344b51'; ctx.strokeStyle = '#607a75';
    const x = center + (r.data.cx * CHUNK_SIZE - 12) * scale, z = center + (r.data.cz * CHUNK_SIZE - 12) * scale;
    ctx.fillRect(x, z, CHUNK_SIZE * scale, CHUNK_SIZE * scale); ctx.strokeRect(x, z, CHUNK_SIZE * scale, CHUNK_SIZE * scale);
  }
  const dot = (x: number, z: number, color: string, radius: number) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(center + x * scale, center + z * scale, radius, 0, Math.PI * 2); ctx.fill(); };
  for (const p of e.region.portals) dot(p.x, p.z, '#aa94ff', 4);
  for (const p of e.region.pickups) if (!e.collected.has(p.id)) dot(p.x, p.z, '#f6d16f', 3);
  const task = e.taskStatus(); if (task?.target) dot(task.target.x, task.target.z, task.target.form === 'torso' ? '#ffba64' : '#72e7d1', 4);
  dot(e.player.x, e.player.z, '#ffffff', 4);
  ctx.fillStyle = '#d9e8df'; ctx.font = '9px system-ui'; ctx.fillText('N ↑ Purple: travel / gold: seals / ring: task', 6, 13, 198);
}
function hud(now: number) {
  if (!engine || !view) return; const e = engine;
  if (regionShown !== e.region.id) {
    regionShown = e.region.id; view.setRegion(e.region); el('region').textContent = e.region.name; el('subtitle').textContent = e.region.subtitle;
    el('description').textContent = e.region.description;
  }
  const routes = e.region.id + e.region.portals.map(p => p.requires ? String(e.flags.has(p.requires)) : '').join('/');
  if (routes !== routesShown) {
    routesShown = routes;
    el('destinations').replaceChildren(...e.region.portals.map(p => {
      const li = document.createElement('li'); li.textContent = p.label + (p.requires ? e.flags.has(p.requires) ? ' · shortcut open' : ' · complete the local route to open' : ''); return li;
    }));
  }
  const sealCount = [...e.collected].filter(id => surveyIds.has(id)).length;
  el('seals').textContent = `${sealCount} / ${surveyIds.size}`; el('resident').textContent = `${e.resident.size} / ${policy === 'eager' ? totalChunks : RESIDENT_LIMIT}`;
  el('backend').textContent = view.backend; el('policy').textContent = policy; el('visited').textContent = `${REGIONS.filter(region => e.visited.has(region.id)).length} / ${REGIONS.length} regions visited. ${e.player.form} form.`;
  el('prompt').textContent = e.transition ? 'Preparing destination... (Cancel in engine bench)' : e.prompt ? 'E / B / Travel: ' + e.prompt : sealCount >= surveyIds.size ? 'Survey complete. Revisit any region to prove persistence.' : '';
  const m = view.metrics();
  el('metrics').textContent = `${BUILD_ID}\nActive ${e.activeChunks} | queued ${e.queued}\nBuilds ${e.stats.builds} / disposals ${e.stats.disposals}\nPeak chunks ${e.stats.peakResidents}\nTerrain arrays ${(e.stats.bytes / 1024).toFixed(1)} KiB\nScene arrays ${(m.geometryBytes / 1024).toFixed(1)} KiB\nGeometries ${m.geometries} / materials ${m.materials}\nTransitions ${e.stats.transitions} / cancelled ${e.stats.cancellations}\nFixed ticks ${e.ticks} | dropped catch-up ${droppedSeconds.toFixed(2)}s\nArray bytes are owned CPU buffers, not GPU memory.\n${e.error}`;
  const task = e.taskStatus(); el('task-card').hidden = !task;
  if (task) {
    el('task-title').textContent = task.title; el('task-description').textContent = task.instruction;
    el('task-progress').textContent = task.complete ? 'Route complete. Local shortcuts are open.'
      : `Stage ${task.stage + 1} / ${task.total}${task.target?.form ? ' · use ' + task.target.form + ' form' : ''} · follow the ${task.target?.form === 'torso' ? 'amber' : 'mint'} marker`;
  }
  view.setTask(task?.target ?? null);
  el('tour-status').textContent = tour?.status || tourMessage;
  if (!el('debug-panel').hidden) paintDebug(e.debugSnapshot(), e.player, timings, tour?.status || tourMessage, policy);
  if (now > toastUntil) el('toast').textContent = ''; map();
}
function frame(now: number) {
  if (stopped || !engine || !view) return;
  const elapsed = last ? Math.max(0, (now - last) / 1000) : 0; last = now;
  if (!document.hidden && elapsed > 0) timings.record('raf', elapsed * 1000);
  try {
    // Poll Start even while paused; gameplay controls remain frozen until resumed.
    const pad = navigator.getGamepads?.().find(p => p?.connected);
    const start = !!pad?.buttons[9]?.pressed;
    if (start && !padStart) togglePause();
    padStart = start;
    if (!paused()) {
      const capped = Math.min(elapsed, .1); droppedSeconds += elapsed - capped; accumulator += capped;
      let count = 0;
      while (accumulator >= FIXED_DT && count < 6) {
        let input = controls(FIXED_DT); if (paused()) break;
        if (tour) {
          if (Math.hypot(input.x, input.z) > .01 || input.jump || input.interact || input.form) stopTour('Manual input resumed control.');
          else {
            input = tour.next(engine);
            if (tour.done) { const message = tour.error || tour.status; stopTour(message); toast(message); }
          }
        }
        const priorError = engine.error, stepStart = performance.now(); engine.step(input); timings.record('step', performance.now() - stepStart);
        if (engine.error && engine.error !== priorError && tour) { stopTour('Guide stopped after a streaming failure. Restore service, then start again.'); }
        accumulator -= FIXED_DT; count++;
      }
      const events = engine.drainEvents();
      if (events.length) { toast(events.at(-1)!); cue(); persist(); }
    } else { accumulator = 0; }
    if (regionShown !== engine.region.id) hud(now);
    if (!document.hidden) {
      const renderStart = performance.now(); view.frame(engine.player, engine.collected, engine.ticks * FIXED_DT, Math.min(elapsed, .1));
      timings.record('render', performance.now() - renderStart);
    }
    if (now > hudAt) { hud(now); hudAt = now + 150; }
    if (now > saveAt) { persist(); saveAt = now + 10000; }
    raf = requestAnimationFrame(frame);
  } catch (e) { persist(); stop(); showPause(String(e)); }
}
function stop() {
  if (stopped) return; stopped = true; stopTour('Session stopped.'); cancelAnimationFrame(raf); lifecycle.abort(); clearInput(); engine?.dispose(); view?.dispose(); void audio?.close();
}
listen(window, 'keydown', event => {
  const e = event as KeyboardEvent;
  if ((e.target as HTMLElement)?.matches('input,select,textarea')) return;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  keys.add(e.code); if (e.repeat) return;
  if (e.code === 'F2') { e.preventDefault(); showDebug(!!el('debug-panel').hidden); }
  const action: Record<string, string> = { Space: 'jump', KeyE: 'interact', KeyF: 'form' }; if (action[e.code]) taps.add(action[e.code]);
  if (e.code === 'Escape') togglePause(); if (e.code === 'KeyR') { view?.recenter(); yaw = 0; }
});
listen(window, 'keyup', e => keys.delete((e as KeyboardEvent).code));
listen(window, 'blur', () => { clearInput(); userPaused = true; persist(); showPause(); });
listen(document, 'visibilitychange', () => { clearInput(); accumulator = 0; last = 0; if (document.hidden) persist(); });
listen(window, 'resize', () => view?.resize());
listen(window, 'pagehide', event => { persist(); if (!(event as PageTransitionEvent).persisted) stop(); });
listen(window, 'pageshow', () => { last = 0; accumulator = 0; });
listen(canvas, 'pointerdown', event => { const e = event as PointerEvent; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId); });
listen(canvas, 'pointermove', event => { const e = event as PointerEvent; if (drag?.id !== e.pointerId) return; const dx = (e.clientX - drag.x) * -.006; yaw += dx; view?.orbit(dx, (e.clientY - drag.y) * .004); drag.x = e.clientX; drag.y = e.clientY; });
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(canvas, type, () => { drag = null; });
for (const button of document.querySelectorAll<HTMLButtonElement>('#touch button')) {
  listen(button, 'pointerdown', event => { const e = event as PointerEvent; e.preventDefault(); button.setPointerCapture(e.pointerId); if (button.dataset.move) { const [x, z] = button.dataset.move.split(',').map(Number); held.set(e.pointerId, { x, z }); } else taps.add(button.dataset.action!); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(button, type, event => held.delete((event as PointerEvent).pointerId));
}
listen(el('pause'), 'click', togglePause); listen(el('resume'), 'click', togglePause);
listen(el('debug-open'), 'click', () => showDebug(true)); listen(el('debug-open-bench'), 'click', () => showDebug(true));
listen(el('debug-close'), 'click', () => showDebug(false));
listen(el('streaming-profile'), 'change', () => {
  const profile = el<HTMLSelectElement>('streaming-profile').value;
  streamingProfile = profile === 'stalled' ? { buildsPerTick: 0, serviceInterval: 1 }
    : profile === 'constrained' ? { buildsPerTick: 1, serviceInterval: 6 } : { buildsPerTick: 2, serviceInterval: 1 };
  engine?.configureStreaming(streamingProfile); hud(performance.now());
});
listen(el('debug-fail'), 'click', () => { engine?.failNextDestination(); toast('One destination construction failure is armed. Enter an unprepared region to exercise rollback.'); });
listen(el('debug-cancel'), 'click', cancelTravel); listen(el('tour'), 'click', toggleTour); listen(el('debug-tour'), 'click', toggleTour);
listen(el('debug-reset-timings'), 'click', () => { timings.reset(); hud(performance.now()); });
listen(el('debug-export-report'), 'click', () => {
  if (!engine || engine.disposed || !view || stopped) return;
  const report = {
    build: BUILD_ID, observedAt: new Date().toISOString(), backend: view.backend, policy,
    engine: engine.debugSnapshot(), task: engine.taskStatus(), view: view.metrics(),
    timings: { capacity: timings.capacity, step: timings.summary('step'), renderSubmission: timings.summary('render'), rafInterval: timings.summary('raf') },
    limitations: [
      'This report records only the live candidate session at export time.',
      'Render submission measures JavaScript CPU duration, not GPU completion time.',
      'RAF intervals include browser and operating-system scheduling.',
      'Geometry bytes describe owned CPU buffers, not browser heap or GPU memory.',
      'Timing windows are bounded to the most recent 240 samples each; no save payload is included.',
    ],
  };
  const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = 'regionengine-live-report.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000); toast('Live diagnostic report exported. CPU and renderer limits are included.');
});
listen(el('save'), 'click', () => { persist(); toast(saveMessage); });
listen(el('recenter'), 'click', () => { view?.recenter(); yaw = 0; });
listen(el('cancel'), 'click', cancelTravel);
listen(el('sound'), 'click', () => { audio ??= new AudioContext(); sound = !sound; void audio.resume(); el('sound').textContent = sound ? 'Mute sound cues' : 'Enable sound cues'; cue(); });
listen(el('export'), 'click', () => {
  if (!engine) return; const url = URL.createObjectURL(new Blob([JSON.stringify(engine.snapshot(), null, 2)], { type: 'application/json' }));
  const a = document.createElement('a'); a.href = url; a.download = 'regionengine-save-v3.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
});
listen(el('import'), 'change', async event => {
  const input = event.target as HTMLInputElement, file = input.files?.[0]; if (!file || !view || stopped) return;
  if (file.size > 262144) { toast('Import refused: file exceeds 256 KiB.'); return; }
  try { const result = migrateSave(JSON.parse(await file.text())); if (stopped) return; if (!result.data) { toast(result.notes.join(' ')); return; } setEngine(result.data); persist(); toast(result.notes.join(' ') || 'Candidate save imported.'); }
  catch (e) { toast('Import failed: ' + String(e)); } finally { input.value = ''; }
});
el<HTMLSelectElement>('renderer-mode').value = forceGL ? 'gl' : 'auto'; el<HTMLSelectElement>('allocation').value = policy;
el<HTMLButtonElement>('debug-fail').disabled = policy === 'eager'; el<HTMLSelectElement>('streaming-profile').disabled = policy === 'eager';
listen(el('reload-mode'), 'click', () => {
  if (!persist()) { toast('Restart stopped because the checkpoint could not be saved. Export your JSON first. ' + saveMessage); return; }
  const url = new URL(location.href); url.searchParams.set('gl', el<HTMLSelectElement>('renderer-mode').value === 'gl' ? '1' : '0'); url.searchParams.set('policy', el<HTMLSelectElement>('allocation').value); location.href = url.href;
});
try {
  view = await WorldView.create(canvas, forceGL);
  view.onLost = message => { persist(); stop(); showPause(message); };
  const saved = loadSave(storage); setEngine(saved.data ?? freshSave());
  saveMessage = [saved.status, ...saved.notes].join(': '); el('save-status').textContent = saveMessage;
  toast(`Find ${surveyIds.size} survey seals across ${REGIONS.length} regions. Complete local routes to open shortcuts.`);
  (window as unknown as { __regionengine: unknown }).__regionengine = { get engine() { return engine; }, get view() { return view; }, stop, build: BUILD_ID };
  raf = requestAnimationFrame(frame);
} catch (e) { stop(); showPause('Renderer initialization failed. Try forcing WebGL2 with ?gl=1.\n' + String(e)); }
