import './style.css';
import { EncounterLab } from './lab';
import { LabView } from './view';
import { Input } from './input';
import { LabAudio } from './audio';
import { MenuNavigation } from './menu';
import { TUNE } from './motor/player';
import { branchAt } from './gauntlet';

const BUILD = 'Encounter gauntlet / candidate 0.2 / 2026-12-01';
const SAVE_KEY = 'bon3dr.encounter-lab.candidate.v1';
const element = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = element<HTMLCanvasElement>('world');
const lab = new EncounterLab();
const input = new Input(canvas, element('touch'));
const audio = new LabAudio();
let view: LabView;
let playing = false, started = false, hasSaved = false, storeOK = true;
let previous = performance.now(), accumulator = 0, saveTime = 0, displayTime = 0;
let mouseLook = false, mouseX = 0, mouseY = 0, extraLookX = 0, extraLookY = 0;
let previousPhase = '', previousRecoveries = 0, wasFinished = false;
const startButton = element<HTMLButtonElement>('start');
const resumeButton = element<HTMLButtonElement>('resume');
const menu = new MenuNavigation(element('overlay'), () => {
  if (started || hasSaved) { started = true; setMenu(false); }
});

input.setTouchVisible({ ability: false, pause: false, interact: true, form: true, lock: true, recenter: true });
input.onDevice = device => { document.body.classList.toggle('touch', device === 'touch'); };
input.onGesture = () => audio.unlock();
document.body.classList.add('menu-open');
try { const saved = localStorage.getItem(SAVE_KEY); if (saved) hasSaved = lab.restoreProgress(JSON.parse(saved)); }
catch { storeOK = false; }
resumeButton.hidden = !hasSaved;

function save() {
  if (!started) return;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(lab.exportProgress())); storeOK = true; }
  catch { storeOK = false; }
}
function setMenu(open: boolean) {
  playing = !open;
  element('overlay').classList.toggle('visible', open);
  document.body.classList.toggle('menu-open', open);
  input.releaseAll(); input.clearPresses(); accumulator = 0; mouseLook = false;
  if (open) {
    save();
    element('menu-title').innerHTML = lab.finished ? 'Point<br><em>made.</em>' : started ? 'Take a<br><em>breather.</em>' : 'Make your<br><em>point.</em>';
    element('menu-description').textContent = lab.finished ? `All three courts cleared. ${lab.routes.filter(r => r.complete).length}/2 optional works repaired. ${lab.recoveries} recoveries. Explore the other route or replay an exercise.` : started ? `Retry point: ${lab.retryPoint.label}. Progress stays latched. Resume, rescue, or choose a practice.` : 'Three courts, two forks. Take the quick bridges or repair the outer works for an easier return. Read the warning, find the opening, then Poke.';
    startButton.textContent = started ? 'Start a fresh gauntlet' : 'Start connected gauntlet';
    resumeButton.textContent = started ? 'Return to play' : 'Continue saved run';
    resumeButton.hidden = !started && !hasSaved;
    element('retry').hidden = !started; element('leave').hidden = !started;
    if (started) resumeButton.focus(); else menu.focusFirst();
  } else audio.unlock();
}
function begin(index: number, reset: boolean) {
  if (reset) lab.resetRun();
  lab.start(index); started = true; wasFinished = lab.finished;
  previousRecoveries = lab.recoveries; previousPhase = ''; setMenu(false); save();
}
startButton.onclick = () => begin(0, true);
resumeButton.onclick = () => { started = true; previousRecoveries = lab.recoveries; setMenu(false); };
element('practice-go').onclick = () => begin(Number(element<HTMLSelectElement>('practice-select').value), false);
element('retry').onclick = () => { lab.retry(); setMenu(false); save(); };
element('leave').onclick = () => { lab.leave(); setMenu(false); save(); };
element('pause').onclick = () => setMenu(true);
element('sound').onclick = () => {
  audio.enabled = !audio.enabled; element('sound').textContent = audio.enabled ? 'SOUND ON' : 'SOUND OFF';
  element('sound').setAttribute('aria-pressed', String(audio.enabled)); audio.unlock();
};
canvas.addEventListener('pointerdown', event => {
  audio.unlock();
  if (event.pointerType === 'mouse' && event.button === 2) { mouseLook = true; mouseX = event.clientX; mouseY = event.clientY; canvas.setPointerCapture(event.pointerId); }
});
canvas.addEventListener('pointermove', event => {
  if (!mouseLook) return;
  extraLookX += (event.clientX - mouseX) * .006; extraLookY += (event.clientY - mouseY) * .004;
  mouseX = event.clientX; mouseY = event.clientY;
});
canvas.addEventListener('pointerup', event => { if (event.button === 2) mouseLook = false; });
canvas.addEventListener('pointercancel', () => { mouseLook = false; });
canvas.addEventListener('lostpointercapture', () => { mouseLook = false; });
document.addEventListener('keydown', event => {
  if (playing && !event.repeat && event.code === 'KeyR') { lab.retry(); save(); }
  if (!playing && view && event.code === 'Enter' && event.target === document.body) { if (started || hasSaved) resumeButton.click(); else startButton.click(); }
});
window.addEventListener('blur', () => { if (playing) setMenu(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) setMenu(true); });
window.addEventListener('pagehide', save);
window.addEventListener('resize', () => view?.resize());

function drawHud() {
  const index = lab.active;
  const def = lab.encounters[index];
  const state = lab.states[index];
  const branch = lab.routes.find(route => route.id === branchAt(lab.player.pos));
  const branchHazard = lab.hazards.find(hazard => hazard.encounter < 0);
  const objective = lab.objective();
  const prompts = (text: string) => input.device === 'touch' ? text : text.replace(/\b(ACT|FORM|POKE|REV)\b/g, word => `${word} [${input.label(({ ACT: 'interact', FORM: 'form', POKE: 'attack', REV: 'charge' } as const)[word as 'ACT' | 'FORM' | 'POKE' | 'REV'])}]`);
  element('eyebrow').textContent = branch ? 'OUTER WORKS / OPTIONAL' : lab.finished ? 'GAUNTLET / ALL COURTS CLEAR' : index >= 0 ? `COURT ${String(index + 1).padStart(2, '0')} / 03` : 'GAUNTLET / CHOOSE YOUR ROUTE';
  element('encounter-title').textContent = branch?.title || (lab.finished ? 'Point made.' : def?.title || 'The recovery lane');
  element('instruction').textContent = prompts(branch ? `${branch.detail} ${branch.reward}.` : def?.instructions || 'Follow the numbered markers. ACT at a safe pad to begin. All encounters remain available from Pause.');
  element('phase').textContent = branch ? branch.complete ? 'REPAIRED' : branchHazard ? branchHazard.state === 'warning' ? 'PISTON WARNING' : 'PRESSURE' : 'CLEAR PATH' : state?.complete ? 'CLEAR' : state?.phase.replaceAll('-', ' ') || 'SAFE';
  element('phase-time').textContent = branch ? branchHazard ? 'WAIT FOR CLEAR' : 'TRAVERSE' : state && state.duration > 0 && !state.complete ? `${Math.max(0, state.duration - state.phaseTime).toFixed(1)}s` : '';
  const fraction = branch ? branchHazard?.progress ?? 1 : state && state.duration > 0 ? Math.min(1, state.phaseTime / state.duration) : 1;
  element('phase-fill').style.transform = `scaleX(${fraction})`;
  element('phase-fill').style.background = branch ? branchHazard ? branchHazard.state === 'active' ? '#ff806c' : '#ffce7b' : '#a8f0c9' : /recover|open|vulnerable/.test(state?.phase || '') ? '#a8f0c9' : /slam|wave|active/.test(state?.phase || '') ? '#ff806c' : '#ffce7b';
  element('objective-title').textContent = prompts(objective.title);
  element('objective-detail').textContent = prompts(objective.detail);
  const dx = objective.pos.x - lab.player.pos.x, dz = objective.pos.z - lab.player.pos.z;
  const bearing = Math.atan2(-Math.cos(view.yaw) * dx + Math.sin(view.yaw) * dz, Math.sin(view.yaw) * dx + Math.cos(view.yaw) * dz);
  element('objective-arrow').style.transform = `rotate(${bearing}rad)`;
  element('objective-distance').textContent = `${Math.round(Math.hypot(dx, dz))} m to marker`;
  element('toast').textContent = lab.message;
  element('toast').classList.toggle('on', lab.messageTime > 0);
  const ready = 1 - Math.max(0, lab.player.thrustCd) / TUNE.thrustCooldown;
  input.setAttackReady(ready);
  element('poke-fill').style.transform = `scaleX(${ready})`;
  element('poke-state').textContent = ready >= 1 ? 'POKE READY' : `POKE ${Math.max(0, lab.player.thrustCd).toFixed(1)}s`;
  element('form-state').textContent = lab.player.gliding ? 'GLIDING' : lab.player.form === 'torso' ? lab.player.charging ? `REV ${Math.round(lab.player.charge * 100)}%` : 'TORSO / ROLL' : 'STANDING';
  element('grace').textContent = lab.player.invuln > 0 ? `Safe recovery grace: ${lab.player.invuln.toFixed(1)}s` : `Retry: ${lab.retryPoint.label}`;
  lab.routes.forEach((route, i) => {
    const badge = element(`route-badge-${i}`);
    badge.classList.toggle('earned', route.complete);
    badge.textContent = `${route.complete ? '✓' : '↗'} ${route.title}`;
    badge.title = route.complete ? route.reward : `${route.detail} ${route.reward}`;
    element(`route-detail-${i}`).textContent = `${route.complete ? 'REPAIRED. ' : ''}${route.detail} ${route.reward}`;
  });
  element('retry-label').textContent = `${lab.retryPoint.activated ? 'Saved' : 'Available'} retry: ${lab.retryPoint.label}`;
  const dot = element('map-player');
  dot.setAttribute('cx', String(24 + (lab.player.pos.x + 11) * 3.4));
  dot.setAttribute('cy', String(18 + (lab.player.pos.z + 11) * 2.5));
  element('stats').textContent = `${Math.floor(lab.elapsed / 60)}:${String(Math.floor(lab.elapsed % 60)).padStart(2, '0')} / ${lab.recoveries} recoveries / ${lab.states.filter(s => s.complete).length}/3 clear`;
  element('storage').textContent = storeOK ? 'Separate local lab save' : 'Storage unavailable: session play still works';
  element('controls').innerHTML = input.device === 'pad' ? '<b>A</b> jump / glide &nbsp; <b>X</b> Poke &nbsp; <b>LB</b> form &nbsp; <b>RT</b> rev &nbsp; <b>B</b> interact &nbsp; <b>Menu</b> rescue / leave' : '<b>WASD</b> move &nbsp; <b>Space</b> jump / glide &nbsp; <b>F</b> Poke &nbsp; <b>C</b> form &nbsp; <b>Shift</b> rev &nbsp; <b>E</b> interact &nbsp; <b>R</b> rescue &nbsp; <b>RMB drag</b> camera';
  lab.states.forEach((s, i) => {
    const el = element(`step-${i}`); el.classList.toggle('done', s.complete); el.classList.toggle('current', i === lab.active);
    el.querySelector('b')!.textContent = s.complete ? '✓' : String(i + 1);
  });
}

function frame(now: number) {
  requestAnimationFrame(frame);
  const dt = Math.min(.08, Math.max(0, (now - previous) / 1000)); previous = now;
  input.poll(dt, 1);
  const ui = input.takeUi();
  const pause = input.take('pause');
  if (pause && (started || hasSaved)) { started = true; setMenu(playing); }
  else if (!playing) menu.step(ui);
  if (playing) {
    // Right mouse belongs to camera drag; Tab and LT retain objective framing.
    const locked = input.isHeld('lock') || input.lockToggle;
    view.aim(dt, input.lookX + extraLookX, input.lookY + extraLookY, locked, input.take('recenter'));
    extraLookX = extraLookY = 0;
    accumulator += dt;
    while (accumulator >= 1 / 60) {
      lab.step(1 / 60, input.sim(Math.sin(view.yaw), Math.cos(view.yaw)));
      accumulator -= 1 / 60;
      for (const event of lab.events.splice(0)) { audio.cue(event); if (/hit|latch|recover|rescue|complete|reward|checkpoint/.test(event)) input.rumble(.3, 110); }
    }
    // Synchronize geometry after the latest motor step, before submitting this frame.
    view.update(dt, 0, 0, false, false);
    const phase = `${lab.active}:${lab.states[lab.active]?.phase || ''}`;
    if (phase !== previousPhase) { audio.cue(phase); previousPhase = phase; }
    if (lab.recoveries !== previousRecoveries) {
      previousRecoveries = lab.recoveries; element('damage-flash').classList.add('on'); setTimeout(() => element('damage-flash').classList.remove('on'), 160); save();
    }
    if (lab.finished && !wasFinished) { audio.cue('complete'); save(); }
    wasFinished = lab.finished;
    saveTime += dt; if (saveTime > 1) { saveTime = 0; save(); }
  }
  displayTime += dt;
  if (displayTime > .08) { displayTime = 0; drawHud(); }
  try { view.render(); } catch (error) {
    playing = false; element('overlay').classList.add('visible'); document.body.classList.add('menu-open');
    element('boot-error').textContent = `Graphics stopped: ${String(error)}. Your last safe lab progress was saved. Reload this local file to retry.`;
  }
}

async function boot() {
  try {
    view = await LabView.create(canvas, lab);
    element('backend').textContent = `${view.backend} / ${BUILD}`;
    element('run-track').innerHTML = lab.encounters.map((e, i) => `<div class="run-step" id="step-${i}"><b>${i + 1}</b><span>${e.title}</span></div>`).join('');
    const rows = document.querySelectorAll('.encounter-list strong');
    lab.encounters.forEach((e, i) => { rows[i].textContent = e.title; element<HTMLSelectElement>('practice-select').options[i].textContent = `0${i + 1} / ${e.title}`; });
    const pathPoints = (points: { x: number; z: number }[]) => points.map(p => `${24 + (p.x + 11) * 3.4},${18 + (p.z + 11) * 2.5}`).join(' ');
    lab.routes.forEach((route, i) => {
      element(`map-route-${i}`).setAttribute('points', pathPoints(route.points));
      const color = `#${route.color.toString(16).padStart(6, '0')}`;
      element(`map-route-${i}`).setAttribute('stroke', color);
      element(`route-title-${i}`).textContent = route.title;
      element(`route-title-${i}`).style.color = color;
      element(`route-title-${i}`).parentElement!.style.borderColor = color;
    });
    startButton.disabled = false; startButton.textContent = 'Start connected gauntlet'; element<HTMLButtonElement>('practice-go').disabled = false; resumeButton.disabled = false;
    menu.focusFirst();
    view.update(0, 0, 0, false, true); drawHud(); requestAnimationFrame(frame);
  } catch (error) {
    element('boot-error').textContent = `The 3D renderer could not start: ${String(error)}. Open the offline HTML in a browser with WebGL2 or WebGPU. The candidate also supports a local server via scripts/serve.mjs.`;
    element('backend').textContent = 'Renderer unavailable';
  }
}
void boot();
