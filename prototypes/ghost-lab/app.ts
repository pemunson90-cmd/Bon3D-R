import { BUILD, Trial, FixedClock, HZ, COURSES, courseById, timeText, deltaText, describeDelta, splitComparison, exportTape, importTape, type Attempt } from './core';
import { LabInput, type Command } from './input';
import { createView } from './render';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const trial = new Trial(), clock = new FixedClock();
let overview = false, audio: AudioContext | null = null, ready = false;
let historyRef: Attempt | undefined;
let lastNotice = '', lastSplitKey = '', previousGate = 0, previousCountdown = 3;
const quiet = () => { input.release(); clock.remainder = 0; };
const cue = (frequency: number, duration = .12) => {
  if (!$<HTMLInputElement>('sound').checked) return;
  try {
    audio ??= new AudioContext(); void audio.resume();
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(frequency, audio.currentTime);
    gain.gain.setValueAtTime(.0001, audio.currentTime); gain.gain.exponentialRampToValueAtTime(.07, audio.currentTime + .015); gain.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + duration);
    osc.connect(gain); gain.connect(audio.destination); osc.start(); osc.stop(audio.currentTime + duration);
  } catch { trial.notice = 'Sound is unavailable. Visual cues remain active.'; }
};
function command(action: Command) {
  if (!ready) return;
  if (action === 'start') {
    if (trial.mode === 'ready' || trial.mode === 'finished' || trial.mode === 'replay') { quiet(); trial.start(); cue(330); }
    else if (trial.mode === 'paused') { quiet(); trial.pause(); }
  }
  if (action === 'pause') { quiet(); trial.pause(); }
  if (action === 'reset') { quiet(); trial.reset(); }
  if (action === 'retry') { quiet(); trial.retry(); cue(330); }
  if (action === 'camera') { overview = !overview; $<HTMLSelectElement>('camera').value = overview ? 'overview' : 'chase'; }
  if (action === 'ghost') {
    if (['running', 'countdown', 'paused'].includes(trial.mode)) { trial.notice = 'Choose a rival before starting the next attempt.'; return; }
    trial.ghostChoice = trial.ghostChoice === 'best' ? 'last' : trial.ghostChoice === 'last' ? 'off' : 'best';
    $<HTMLSelectElement>('ghost').value = trial.ghostChoice;
  }
  if (action === 'back' && trial.mode === 'replay') trial.seek(trial.replayTick - 1);
  if (action === 'forward' && trial.mode === 'replay') trial.seek(trial.replayTick + 1);
  update();
}
const input = new LabInput(command, () => {
  if (trial.mode === 'running' || trial.mode === 'countdown') { trial.pause(); trial.notice = 'Paused when focus or controller was lost.'; }
  if (trial.mode === 'replay') trial.replayPlaying = false;
  clock.remainder = 0;
});
$('start').addEventListener('click', () => command('start'));
$('pause').addEventListener('click', () => command('pause'));
$('reset').addEventListener('click', () => command('reset'));
$('retry').addEventListener('click', () => command('retry'));
$('route').addEventListener('change', () => { quiet(); trial.setCourse($<HTMLSelectElement>('route').value); update(); });
$('camera').addEventListener('change', () => { overview = $<HTMLSelectElement>('camera').value === 'overview'; });
$('ghost').addEventListener('change', () => { trial.ghostChoice = $<HTMLSelectElement>('ghost').value as Trial['ghostChoice']; update(); });
$('sound').addEventListener('change', () => cue(600));
$('replay-play').addEventListener('click', () => { if (trial.replay && trial.replayTick >= trial.replay.ticks) trial.replayTick = 0; trial.replayPlaying = !trial.replayPlaying; });
$('step-back').addEventListener('click', () => command('back'));
$('step-forward').addEventListener('click', () => command('forward'));
$('scrub').addEventListener('input', () => trial.seek(Number($<HTMLInputElement>('scrub').value)));
$('replay-speed').addEventListener('change', () => { trial.replaySpeed = Number($<HTMLSelectElement>('replay-speed').value); });
$('replay-exit').addEventListener('click', () => command('reset'));
const selectedAttempt = () => trial.replay ?? trial.result ?? trial.best ?? trial.last;
$('export').addEventListener('click', () => {
  const a = selectedAttempt(); if (!a) return;
  const url = URL.createObjectURL(new Blob([exportTape(a)], { type: 'application/json' }));
  const link = document.createElement('a'); link.href = url; link.download = `bon3dr-ghost-${a.finished ? a.ticks : 'partial'}-ticks.json`;
  link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  trial.notice = 'Tape exported. Import it here later to reconstruct the run.';
});
$('import').addEventListener('click', () => $<HTMLInputElement>('file').click());
$('file').addEventListener('change', async () => {
  const el = $<HTMLInputElement>('file'), file = el.files?.[0]; if (!file) return;
  try {
    if (file.size > 1_000_000) throw new Error('Tape is too large (1 MB limit).');
    const a = importTape(await file.text());
    if (['running', 'countdown', 'paused'].includes(trial.mode)) throw new Error('Finish or reset this attempt before importing.');
    trial.setCourse(a.course);
    trial.last = a; trial.history.unshift(a); trial.history.length = Math.min(6, trial.history.length);
    if (a.finished && (!trial.best || a.ticks < trial.best.ticks)) trial.best = a;
    trial.watch(a); quiet(); $<HTMLSelectElement>('replay-speed').value = '1';
    trial.notice = `Reconstructed ${a.frames.length} input frames. ${a.finished ? 'Valid lap: ' + timeText(a.ticks) : 'Partial attempt; no personal best awarded.'}`;
  } catch (e) { trial.notice = `Could not import: ${(e as Error).message}`; }
  el.value = ''; update();
});
function watch(a: Attempt) { quiet(); trial.watch(a); $<HTMLSelectElement>('replay-speed').value = '1'; update(); }
function drawHistory() {
  $('history').replaceChildren(); $('history-empty').hidden = !!trial.history.length;
  trial.history.forEach((a, i) => {
    const row = document.createElement('div'); row.className = 'attempt-row';
    const number = document.createElement('span'); number.textContent = String(i + 1).padStart(2, '0');
    const label = document.createElement('div'); label.textContent = a === trial.best ? 'Personal best' : a.finished ? 'Completed lap' : 'Incomplete attempt';
    const sub = document.createElement('small'); sub.textContent = `${a.splits.length} / ${courseById(a.course).gates.length} rings${a.finished ? '' : ' / ' + a.reason}`; label.append(sub);
    const duration = document.createElement('strong'); duration.textContent = timeText(a.ticks);
    const btn = document.createElement('button'); btn.textContent = 'Watch'; btn.dataset.watch = 'true'; btn.addEventListener('click', () => watch(a));
    row.append(number, label, duration, btn); $('history').append(row);
  });
}
function visibleSplits() {
  return trial.mode === 'replay' ? trial.replay!.splits.filter(t => t <= trial.replayTick) : trial.splits;
}
function splitReference() { return trial.mode === 'replay' ? trial.replay!.reference : trial.reference(); }
function drawSplits() {
  $('splits').replaceChildren(); const splits = visibleSplits(); if (!splits.length) return;
  const table = document.createElement('table'); table.className = 'split-table';
  const heading = document.createElement('tr');
  for (const label of ['Ring', 'Sector', 'Sector change', 'Lap split', 'Lap delta']) { const th = document.createElement('th'); th.scope = 'col'; th.textContent = label; heading.append(th); }
  const head = document.createElement('thead'); head.append(heading); table.append(head);
  const body = document.createElement('tbody');
  splits.forEach((tick, index) => {
    const row = document.createElement('tr'), stats = splitComparison(splits, splitReference(), index);
    const labels = [`${String(index + 1).padStart(2, '0')} / ${trial.course.gates[index].name}`, timeText(stats.sector!), stats.sectorDelta === null ? '--' : describeDelta(stats.sectorDelta, true), timeText(tick), stats.cumulativeDelta === null ? '--' : deltaText(stats.cumulativeDelta)];
    labels.forEach((label, column) => {
      const cell = document.createElement('td'); cell.textContent = label;
      const delta = column === 2 ? stats.sectorDelta : column === 4 ? stats.cumulativeDelta : null;
      if (delta !== null) cell.className = delta > 0 ? 'behind' : 'ahead';
      row.append(cell);
    }); body.append(row);
  }); table.append(body); $('splits').append(table);
}
function update() {
  const mode = trial.mode, replay = mode === 'replay';
  const tick = replay ? Math.floor(trial.replayTick) : trial.ticks;
  const splits = visibleSplits(), reference = splitReference();
  const cleared = splits.length, gates = trial.course.gates;
  const routeSelect = $<HTMLSelectElement>('route'); routeSelect.value = trial.course.id;
  $('course-name').textContent = trial.course.name.toUpperCase(); $('course-tagline').textContent = trial.course.tagline;
  $('route-details').textContent = `${gates.length} rings / ${Math.round(trial.course.length)} m gate-to-gate${trial.course.id !== COURSES[0].id ? ' / ' + (trial.course.length / COURSES[0].length).toFixed(1) + 'x the original route' : ' / original route'}`;
  $('intro').textContent = trial.course.id === COURSES[0].id ? 'Eight rings around Marrow Circuit. Roll, rev, squeeze and hop. Leave a ghost worth chasing.' : 'Nineteen rings around the outer island. Two squeezes, three hop bars and long straights to carry your speed.';
  $('timer').textContent = timeText(tick); $('best').textContent = trial.best ? timeText(trial.best.ticks) : '--:--.--';
  $('best-note').textContent = trial.best ? `${trial.course.name} / ${trial.best.ticks} active ticks` : 'Finish this course to set its first ghost.';
  $('progress').textContent = `${cleared} / ${gates.length}`;
  const delta = splitComparison(splits, reference, cleared - 1);
  $('delta').textContent = delta.cumulativeDelta === null ? '--' : describeDelta(delta.cumulativeDelta);
  $('delta').style.color = delta.cumulativeDelta !== null && delta.cumulativeDelta > 0 ? '#f3b09b' : '#83dcc8';
  $('split-label').textContent = reference ? `RING ${cleared || 1} TO GHOST` : 'NO GHOST THIS RUN';
  $('delta-context').textContent = delta.sectorDelta !== null ? `Last sector: ${describeDelta(delta.sectorDelta, true).toLowerCase()}` : reference ? cleared ? `Ghost has no split for ring ${cleared}. Keep going.` : 'First comparison at ring 1.' : 'Finish a lap or retry to compare splits.';
  const ghost = trial.mode === 'ready' ? trial.ghost : trial.raceGhost;
  $('rival-status').textContent = replay ? reference ? `Recorded comparison: ${reference.label} / ${timeText(reference.ticks)}` : 'Replay has no recorded comparison.' : ghost ? tick > ghost.ticks ? `Ghost ${ghost.finished ? 'finished' : 'ended'} at ${timeText(ghost.ticks)} / ${ghost.splits.length} of ${gates.length} rings. ${ghost.finished ? 'Complete your lap to compare.' : 'Unreached rings have no reference split.'}` : `${trial.mode === 'ready' ? 'Next rival' : trial.rivalLabel}: ${ghost.finished ? 'complete lap' : 'partial attempt'} / ${timeText(ghost.ticks)} / ${ghost.splits.length} of ${gates.length} rings.` : 'No rival selected yet. Your first attempt will leave a ghost.';
  $('route-hint').textContent = cleared < gates.length ? `${String(cleared + 1).padStart(2, '0')} / ${gates[cleared].name.toUpperCase()}` : `ALL ${gates.length} RINGS / LAP COMPLETE`;
  const active = ['countdown', 'running', 'paused'].includes(mode);
  $<HTMLButtonElement>('start').disabled = !ready || mode === 'countdown' || mode === 'running';
  $('start').textContent = mode === 'finished' ? 'Repeat trial / Enter' : mode === 'paused' ? 'Resume / Enter' : replay ? 'Race again / Enter' : 'Start trial / Enter';
  $<HTMLButtonElement>('pause').disabled = !active && !replay; $('pause').textContent = mode === 'paused' ? 'Resume / P' : 'Pause / P';
  $<HTMLSelectElement>('ghost').disabled = active; $<HTMLButtonElement>('import').disabled = active;
  $<HTMLSelectElement>('ghost').value = trial.ghostChoice;
  routeSelect.disabled = active;
  $<HTMLButtonElement>('retry').disabled = !ready || (!trial.ticks && !trial.last && !trial.replay);
  $<HTMLButtonElement>('export').disabled = !selectedAttempt() || active;
  const p = trial.displayPose(); $('form').textContent = p.gliding ? 'GLIDING' : p.form.toUpperCase();
  $('rev-label').textContent = p.form === 'torso' ? 'REV / BRAKE' : 'BRAKE';
  $('speed').textContent = replay ? replaySpeed() : trial.player.speedH().toFixed(1);
  $<HTMLProgressElement>('charge').value = p.charge; $('device').textContent = input.device;
  $('banner').hidden = mode === 'running' || replay; $('banner').classList.toggle('countdown', mode === 'countdown');
  if (mode === 'ready') { $('state').textContent = 'READY WHEN YOU ARE'; $('headline').textContent = 'Your next rival starts here.'; $('message').textContent = 'Start the trial, then pass the gold rings in order. The cyan ghost never collides with you.'; }
  if (mode === 'countdown') { $('state').textContent = 'GET READY'; $('headline').textContent = String(Math.ceil(trial.countdown / HZ)); $('message').textContent = 'Timer starts at GO. Roll toward the first gold ring.'; }
  if (mode === 'paused') { $('state').textContent = 'PAUSED'; $('headline').textContent = 'Take a breather.'; $('message').textContent = 'Time and ghost are frozen. Resume with P, Menu or the button.'; }
  if (mode === 'finished') { $('state').textContent = trial.result!.finished ? (trial.newBest ? 'NEW PERSONAL BEST' : 'LAP COMPLETE') : 'ATTEMPT ENDED'; $('headline').textContent = trial.result!.finished ? timeText(trial.ticks) : 'Another life. Another lap.'; $('message').textContent = trial.result!.finished ? 'Retry with prior ghost (T / X), watch the replay, or start against your selected rival.' : trial.result!.reason; }
  $('replay-panel').hidden = !replay;
  if (replay) { const slider = $<HTMLInputElement>('scrub'); slider.max = String(trial.replay!.ticks); slider.value = String(tick); $('replay-time').textContent = `${timeText(tick)} / ${timeText(trial.replay!.ticks)} / frame ${tick}`; $('replay-play').textContent = trial.replayPlaying ? 'Pause replay' : tick === trial.replay!.ticks ? 'Replay again' : 'Play replay'; }
  if (historyRef !== trial.history[0]) { historyRef = trial.history[0]; drawHistory(); }
  document.querySelectorAll<HTMLButtonElement>('[data-watch]').forEach(b => { b.disabled = active; });
  const splitKey = `${trial.course.id}:${mode}:${cleared}:${reference?.ticks}:${reference?.splits.join(',')}`;
  if (lastSplitKey !== splitKey) { lastSplitKey = splitKey; drawSplits(); }
  if (lastNotice !== trial.notice) { $('notice').textContent = trial.notice; lastNotice = trial.notice; }
}
function replaySpeed() {
  const tick = Math.floor(trial.replayTick), a = trial.replay!.poses[Math.max(0, tick - 1)], b = trial.replay!.poses[tick];
  return (Math.hypot(b.x - a.x, b.z - a.z) * HZ).toFixed(1);
}

async function boot() {
  $('build').textContent = BUILD.replace('Ghost Lab ', ''); update();
  const view = await createView($<HTMLCanvasElement>('course'));
  $('backend').textContent = view.backend; ready = true; update();
  window.addEventListener('resize', () => view.resize());
  let last = performance.now(), uiTime = 0;
  let trailSource: Attempt | null = null, trail: Attempt['poses'] = [];
  function frame(now: number) {
    const seconds = (now - last) / 1000; last = now;
    input.pollPad(); clock.advance(seconds, trial, () => input.read());
    if (trial.mode === 'ready' || trial.mode === 'finished' || trial.mode === 'paused') input.edges.clear();
    const countdown = Math.ceil(trial.countdown / HZ);
    if (trial.mode === 'countdown' && countdown !== previousCountdown) cue(330);
    if (trial.mode === 'running' && previousCountdown !== 0) cue(660, .22);
    previousCountdown = countdown;
    if (trial.nextGate > previousGate) cue(trial.nextGate === trial.course.gates.length ? 1040 : 780, .22);
    previousGate = trial.nextGate;
    const source = trial.mode === 'replay' ? trial.replay : trial.mode === 'ready' ? trial.ghost : trial.raceGhost;
    if (trailSource !== source) { trailSource = source; trail = source?.poses.filter((_, i) => i % 12 === 0) ?? []; }
    const gate = trial.mode === 'replay' ? trial.replay!.splits.filter(t => t <= trial.replayTick).length : trial.nextGate;
    view.render(trial.displayPose(), trial.ghostPose(), gate, trail, overview, Math.min(seconds, .1), trial.course);
    uiTime += seconds; if (uiTime >= .08) { update(); uiTime = 0; }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
void boot().catch((error: Error) => {
  ready = false; $('backend').textContent = 'Renderer unavailable'; $('error').hidden = false;
  $('error').textContent = `The 3D view could not start: ${error.message}. This artifact needs a browser with WebGPU or WebGL2. No attempt has started.`;
  update();
});
