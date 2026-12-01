import { Game, emptyInput, BONES, SKILLS, ZONE_NAMES } from './runtime.mjs';
import { MemoryKV, SAVE_KEY, BACKUP_KEY, loadSave, writeSave, validate } from './baseline.mjs';
import { loadCandidate, writeCandidate, restoreCandidate, rollbackCandidate, encodeEnvelope } from './engine.mjs';
import { LabKV, MapStore, RUN_PATTERN } from './storage.mjs';
import { fixtureNames, makeFixture } from './contracts.mjs';
import { FailureTimeline } from './timeline.mjs';
import { caseDefinitions, buildJourney } from './journey.mjs';
import { renderTimeline } from './timeline-view.mjs';

const $ = id => document.getElementById(id);
const clone = value => JSON.parse(JSON.stringify(value));
const descriptions = {
  interrupt: 'Commit one additional ordinary fragment and 30 seconds. Cut before or after a numbered storage write, then restart to see which complete snapshot survived.',
  invalid: 'Submit maxHealth 4.5. The baseline accepts fractional health; the candidate rejects this write before touching storage.',
  corrupt: 'Main is broken JSON; backup holds your selected progression. Continue is read-only in the candidate. Restore explicitly retains damaged bytes before committing.',
  future: 'Main claims payload schema 99; backup is older. The baseline falls back. The candidate protects the unknown save and refuses to downgrade it.',
  upgrade: 'Main is an older schema-1 save without playTime. The candidate supplies zero on load and upgrades its storage envelope only when you write.',
  reward: 'A recorded Bat victory lacks its legs, Wing and skills. Both lanes call the real Continue path, which reconstructs the earned rewards.',
  read: 'Storage reads are denied. Baseline reports none; candidate reports unavailable. Restart restores storage access without erasing a slot.',
  checksum: 'Change playTime in valid JSON. Baseline cannot detect that change. The candidate checksum rejects damaged main and recovers the untouched backup.',
};
let backend, persistent = true, run, lanes = [], playing = false, active = 'both', last = 0, accumulator = 0, elapsedHUD = 0, renderDirty = false;
let timeline = new FailureTimeline(), operationCount = 0, selectedOperation = null, timelineDirty = true, journey = null, simulationTick = 0;
const held = new Set(), pressed = new Set(), touch = new Map();
let padBefore = [];
try { backend = window.localStorage; } catch { backend = new MapStore(); persistent = false; }

function message(text) { $('message').textContent = text; }
function uniqueRun() {
  if (globalThis.crypto?.randomUUID) return `save-lab-${crypto.randomUUID()}`;
  return `save-lab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}
function setRun(id) {
  run = id;
  timeline = new FailureTimeline(); operationCount = 0; selectedOperation = null; timelineDirty = true; journey = null;
  try { history.replaceState(null, '', `#${id}`); } catch { location.hash = id; }
  lanes = ['baseline', 'candidate'].map(name => ({name, kv: new LabKV(backend, id, name), game: null, result: null, feedback: '', frames: 0}));
  $('namespace').textContent = `bon3dr.prototype.${id}.{baseline|candidate}.{bon3dr.save.v1|bon3dr.save.bak|bon3dr.save.corrupt|bon3dr.save.corrupt.bak}`;
  $('storage-mode').textContent = persistent ? 'Isolated browser storage. This file URL + hash resumes this run.' : 'Isolated memory storage. Export before closing; this browser blocks file storage.';
}
function operation(label, detail = '') { return {id: `operation-${++operationCount}`, label, detail}; }
function record(lane, meta, action) {
  try { return timeline.run(lane, meta, action); }
  finally { timelineDirty = true; renderDirty = true; }
}
function nativeResult(lane, data) {
  const ok = writeSave(lane.kv, data);
  return {ok, status: ok ? 'saved' : 'failed', data: ok ? data : null, detail: 'Unchanged baseline writeSave return value.'};
}
function hydrate(lane, data) {
  lane.game = null;
  const repairs = [];
  if (data) {
    // Continue uses its actual baseline contract against a private, normal schema-1 payload.
    // Autosaves are routed through the lane writer only after hydration completes.
    const transient = new MemoryKV(); transient.setItem(SAVE_KEY, JSON.stringify(data));
    const game = new Game(transient);
    if (game.continueGame()) {
      lane.game = game;
      const restored = game.serialize();
      for (const field of Object.keys(restored)) if (JSON.stringify(data[field]) !== JSON.stringify(restored[field])) {
        repairs.push({field, before: data[field] ?? null, after: restored[field]});
      }
      game.save = () => {
        if (lane.saveTick !== simulationTick) { lane.saveTick = simulationTick; lane.tickSaves = 0; }
        const meta = {id: `play-${simulationTick}-${++lane.tickSaves}`, label: 'Gameplay autosave', detail: `Actual simulation save callback at input tick ${simulationTick}.`};
        lane.result = record(lane, meta, () => lane.name === 'candidate' ? writeCandidate(lane.kv, game.serialize()) : nativeResult(lane, game.serialize()));
        renderDirty = true;
        game.saveFailed = !lane.result.ok;
        if (!lane.result.ok) game.emit({t: 'toast', text: `Lab save: ${lane.result.status}`});
        return lane.result.ok;
      };
    }
  }
  return repairs;
}
function load(lane, meta = operation('Continue from stored slots')) {
  return record(lane, meta, () => {
    const result = lane.name === 'candidate' ? loadCandidate(lane.kv) : loadSave(lane.kv);
    lane.result = {...result, ok: !!result.data, detail: result.detail ?? 'Unchanged baseline loadSave status.'};
    lane.result.repairs = hydrate(lane, result.data);
    return lane.result;
  });
}
function prepare() {
  playing = false; clearInput(); setRun(uniqueRun());
  const scenario = $('scenario').value;
  const selected = makeFixture(Game, $('fixture').value);
  const start = makeFixture(Game, 'fresh');
  let main = clone(selected), backup = clone(start), pending = clone(selected);
  pending.playTime += 30;
  const probe = new Game(new MemoryKV());
  const nextFragment = probe.level.collectibles.find(c => c.type === 'fragment' && !pending.collectedIds.includes(c.id));
  if (nextFragment) pending.collectedIds.push(nextFragment.id);
  if (scenario === 'invalid') pending.maxHealth = 4.5;
  if (['corrupt', 'checksum'].includes(scenario)) backup = clone(selected);
  if (scenario === 'future') main.schemaVersion = 99;
  if (scenario === 'upgrade') { delete main.playTime; pending = clone(main); }
  if (scenario === 'reward') {
    main = makeFixture(Game, 'wing'); main.boneIds = ['ribcage', 'pelvis', 'lumbar', 'sword']; main.skillIds = []; pending = clone(main);
  }
  try {
    const seedOperation = operation('Prepare experiment slots', 'Synthetic normal-ID main and backup are created only in this new run.');
    const continueOperation = operation('Initial Continue', 'Read prepared slots and apply the actual Game restore rules.');
    for (const lane of lanes) {
      record(lane, seedOperation, () => {
        lane.kv.setItem(BACKUP_KEY, JSON.stringify(backup));
      let raw = JSON.stringify(main);
      if (scenario === 'corrupt') raw = '{"schemaVersion":1,"checkpointId":';
      if (scenario === 'checksum') {
        if (lane.name === 'candidate') {
          const envelope = JSON.parse(encodeEnvelope(main, 3)); envelope.payload.playTime += 1000; raw = JSON.stringify(envelope);
        } else { const altered = clone(main); altered.playTime += 1000; raw = JSON.stringify(altered); }
      }
        lane.kv.setItem(SAVE_KEY, raw);
        return {ok: true, status: 'prepared', detail: 'Synthetic slots prepared in the new namespace.'};
      });
      lane.kv.arm();
      if (scenario === 'read') lane.kv.denyReads = true;
      load(lane, continueOperation);
    }
  } catch (error) {
    if (persistent) {
      backend = new MapStore(); persistent = false; prepare();
      message('Browser storage is unavailable. This run uses isolated memory; export to retain evidence.'); return;
    }
    message(error.message); return;
  }
  $('payload').value = JSON.stringify(pending, null, 2);
  $('fault').value = scenario === 'interrupt' ? 'before' : 'none'; $('write-number').value = '2';
  $('scenario-help').textContent = descriptions[scenario];
  message('Prepared a new isolated run. Inspect Continue, or write the payload and restart.'); render();
}
function arm(lane) { lane.kv.arm($('fault').value, Number($('write-number').value)); }
function saveBoth() {
  playing = false;
  let data;
  try { data = JSON.parse($('payload').value); } catch { message('The draft is not JSON. Use Damage main to inject broken bytes into a slot.'); return; }
  try {
    const meta = operation('Write draft payload', `Requested ${$('fault').value} at write ${$('write-number').value}.`);
    for (const lane of lanes) { arm(lane); lane.result = record(lane, meta, () => lane.name === 'candidate' ? writeCandidate(lane.kv, data) : nativeResult(lane, data)); }
    message('Write attempt complete. Restart + Continue reads only the bytes that survived.');
  } catch (error) { message(error.message); }
  render();
}
function restart(which = 'both') {
  playing = false; clearInput();
  const meta = operation('Restart + Continue', 'Restore storage access, then read durable slots. Any progression repair is performed by the actual Game.');
  for (const lane of lanes.filter(l => which === 'both' || l.name === which)) { lane.kv.restart(); load(lane, meta); }
  message('Restarted from durable slots. Live state now comes from the actual Continue path.'); render();
}
function laneAction(name, action) {
  const lane = lanes.find(l => l.name === name);
  if (action === 'play') { active = name; playing = true; $('map-' + name).focus(); message(`Playing ${name}. Save triggers write only inside this run.`); return; }
  if (action === 'restart') { restart(name); return; }
  playing = false;
  try {
    if (action === 'damage') {
      lane.kv.restart();
      record(lane, operation('Damage main', 'Explicit laboratory corruption, not a natural atomic-write failure.'), () => {
        lane.kv.setItem(SAVE_KEY, '{damaged by lab'); return {ok: true, status: 'damaged'};
      });
      load(lane);
    }
    if (action === 'restore' || action === 'rollback') {
      arm(lane);
      lane.result = record(lane, operation(action === 'restore' ? 'Explicit restore' : 'Explicit rollback'), () => repair(lane, action));
    }
    message(`${name}: ${lane.result?.status}. Restart this lane to hydrate the durable result.`);
  } catch (error) { message(error.message); }
  render();
}
function repair(lane, action) {
  if (lane.name === 'candidate') return action === 'restore' ? restoreCandidate(lane.kv) : rollbackCandidate(lane.kv);
  let data;
  if (action === 'restore') data = loadSave(lane.kv).data;
  else { try { data = JSON.parse(lane.kv.getItem(BACKUP_KEY)); } catch { data = null; } }
  const result = data && validate(data) ? nativeResult(lane, data) : {ok: false, status: 'no-backup', detail: 'No valid v1 payload available.'};
  result.detail += ' Lab replays a payload through baseline writeSave; baseline has no dedicated restore or rollback API.';
  return result;
}
function startJourney() {
  playing = false; clearInput();
  const id = $('journey-case').value;
  setRun(uniqueRun());
  journey = {id, steps: buildJourney(Game, id), next: 0, stopped: false};
  $('scenario-help').textContent = 'Journey mode: cumulative saves in this new namespace. No slot is reseeded between steps.';
  message('Journey ready. Step through each save, or run to the interruption. Recovery remains an explicit next step.');
  render();
}
function advanceJourney(runToFailure = false) {
  if (!journey) { message('Start a new journey first.'); return; }
  playing = false; clearInput();
  do {
    const step = journey.steps[journey.next];
    if (!step) break;
    if (step.action !== 'restart' && lanes.some(l => l.kv.crashed)) { message('Storage power is off. Use Restart + Continue before this step.'); break; }
    const meta = {id: `journey-${journey.next + 1}-${step.id}`, label: step.label, detail: step.detail};
    let failed = false;
    for (const lane of lanes) {
      if (step.action === 'restart') { lane.kv.restart(); load(lane, meta); }
      else {
        lane.kv.arm(step.fault?.kind ?? 'none', step.fault?.at ?? 1);
        lane.result = record(lane, meta, () => {
          const result = step.action === 'write'
            ? (lane.name === 'candidate' ? writeCandidate(lane.kv, step.data) : nativeResult(lane, step.data))
            : repair(lane, step.action);
          if (result.ok && step.action === 'write') result.repairs = hydrate(lane, result.data ?? step.data);
          return result;
        });
        if (step.data) $('payload').value = JSON.stringify(step.data, null, 2);
      }
      failed ||= lane.kv.crashed || !lane.result?.ok;
    }
    journey.next++; journey.stopped = failed;
    message(failed ? 'Interrupted. Compare both timelines, then use Next step for the explicit restart or retry.' : journey.next === journey.steps.length ? 'Journey complete. Inspect the final slots and reversible rollback, or play the restored state.' : 'Step recorded. The next action is shown in the journey controls.');
    if (!runToFailure || failed || step.action === 'restart') break;
  } while (journey.next < journey.steps.length);
  render();
}
function renderJourney() {
  const definition = caseDefinitions.find(c => c.id === (journey?.id ?? $('journey-case').value));
  const next = journey?.steps[journey.next];
  $('journey-description').textContent = `${journey ? 'Active case: ' + definition.label + '. ' : ''}${definition?.description ?? ''}${journey && journey.id !== $('journey-case').value ? ' The selector is a pending choice; Start new journey applies it in a separate namespace.' : ''}`;
  $('journey-progress').textContent = journey ? `${journey.next} / ${journey.steps.length} actions recorded. ${next ? 'Next: ' + next.label + '. ' + next.detail : 'Finished. Rollback and reversal are preserved in the timeline.'}` : 'Start a journey to build history across repeated main, backup and journal writes.';
  $('journey-next').disabled = !next;
  $('journey-run').disabled = !next;
  $('journey-run').textContent = journey?.stopped ? 'Run next recovery segment' : 'Run to next stop';
}
function guidedRecovery(name, action) {
  if (action === 'prepare') { prepare(); return; }
  if (action === 'restart') { restart(name); return; }
  const lane = lanes.find(l => l.name === name);
  playing = false; clearInput();
  if (lane.kv.crashed) { message('Restart + Continue before attempting repair.'); return; }
  lane.kv.arm('none');
  if (action === 'restore') lane.result = record(lane, operation('Guided repair of main', 'Explicit restore with no newly injected fault.'), () => repair(lane, 'restore'));
  else if (lane.game) lane.result = record(lane, operation('Persist reconstructed live state', 'Write the actual Game state with no newly injected fault. Restart afterward verifies it.'), () => lane.name === 'candidate' ? writeCandidate(lane.kv, lane.game.serialize()) : nativeResult(lane, lane.game.serialize()));
  else { message('No live state is available. Continue first.'); return; }
  message(`${name}: ${lane.result.status}. The operation is recorded; Restart verifies the saved result.`); render();
}
const buttons = [['left','Left'],['up','Forward'],['down','Back'],['right','Right'],['jump','Jump'],['interact','Use'],['form','Form'],['attack','Poke'],['charge','Rev'],['ability','Heart'],['next','Next']];
function createPanels() {
  $('lanes').innerHTML = ['baseline','candidate'].map(name => `<article class="panel ${name}"><header><h2>${name === 'baseline' ? 'Current save contract' : 'Resilience candidate'}</h2><span class="badge">${name === 'baseline' ? 'UNCHANGED SOURCE' : 'LAB FORMAT v2'}</span></header><div class="status" id="status-${name}" aria-live="polite"></div><div class="viewport"><canvas id="map-${name}" width="720" height="435" tabindex="0" aria-label="${name} playable diagnostic map"></canvas><div class="hud" id="hud-${name}"></div></div><div class="stats" id="stats-${name}"></div><div class="controls">${buttons.map(([action,label])=>`<button data-control="${action}" data-lane="${name}" aria-label="${label} in ${name}">${label}</button>`).join('')}</div><div class="bar"><button data-action="play" data-lane="${name}">Play this</button><button data-action="restart" data-lane="${name}">Restart</button><button data-action="restore" data-lane="${name}">Restore</button><button data-action="rollback" data-lane="${name}">Rollback</button><button data-action="damage" data-lane="${name}">Damage main</button></div><details open><summary>Current recovery steps</summary><div id="recovery-${name}"></div></details><details><summary>Write trace + stored bytes</summary><pre id="trace-${name}"></pre><pre id="slots-${name}"></pre></details><details><summary>Restored identifiers and capabilities</summary><pre id="state-${name}"></pre></details></article>`).join('');
  document.querySelectorAll('[data-action]').forEach(b => b.addEventListener('click', () => laneAction(b.dataset.lane, b.dataset.action)));
  document.querySelectorAll('[data-control]').forEach(b => {
    b.addEventListener('pointerdown', e => {
      e.preventDefault(); b.setPointerCapture(e.pointerId); active = b.dataset.lane; playing = true;
      touch.set(e.pointerId, {lane: active, control: b.dataset.control, fresh: true});
    });
    const release = e => touch.delete(e.pointerId);
    b.addEventListener('pointerup', release); b.addEventListener('pointercancel', release); b.addEventListener('lostpointercapture', release);
  });
  for (const name of ['baseline','candidate']) $('map-' + name).addEventListener('pointerdown', () => laneAction(name, 'play'));
}
function renderHUD(lane) {
  const g = lane.game;
  const hud = $('hud-' + lane.name); hud.textContent = '';
  if (!g) { hud.textContent = 'No playable state loaded. Check the status and stored bytes; Restore or prepare a new run.'; return; }
  let prompt = g.prompt?.label ?? g.objective();
  if (g.mode === 'dialogue') { const line = g.dialogue.lines[g.dialogue.i]; prompt = line ? `${line.who}: ${line.text} [Next / Enter]` : 'Next / Enter'; }
  if (g.mode === 'card') prompt = `${g.card.title}: ${g.card.boneName} [Next / Enter]`;
  if (g.mode === 'choice') prompt = `${g.choice.title}: ${g.choice.options.map((s,i) => (g.choice.i === i ? '> ' : '') + s).join(' | ')} [Forward / Back / Use]`;
  if (g.mode === 'complete') prompt = 'Opening complete. Press Next to continue exploring.';
  hud.textContent = `${ZONE_NAMES[g.zone] ?? g.zone} | ${g.checkpointId} | ${g.player.form} | ${g.player.health}/${g.player.maxHealth} ribs | ${Math.round(g.playTime)}s\n${prompt}${lane.feedback ? '\n' + lane.feedback : ''}`;
  hud.style.whiteSpace = 'pre-line';
  const stats = g.stats();
  $('stats-' + lane.name).textContent = `${stats.bosses}/3 friends | ${stats.fragments}/${stats.fragmentsTotal} fragments | ${stats.funny}/3 Funny Bones | ${stats.memos}/2 memorabilia | ${stats.skills} skills`;
}
function render() {
  for (const lane of lanes) {
    const r = lane.result;
    const status = $('status-' + lane.name); status.textContent = '';
    const strong = document.createElement('strong'); strong.textContent = `${r?.status ?? 'none'}${lane.kv.crashed ? ' / POWER OFF' : ''}`;
    status.append(strong, document.createElement('br'), document.createTextNode(r?.detail ?? 'No stored save.'));
    renderHUD(lane);
    if (!lane.game) $('stats-' + lane.name).textContent = 'No live progression';
    $('trace-' + lane.name).textContent = lane.kv.trace.map(e => `${e.op === 'set' ? '#' + e.write + ' WRITE' : 'READ'} ${e.key}: ${e.outcome}${e.persisted ? ' [bytes landed]' : ''}`).join('\n') || 'No storage operations yet.';
    $('slots-' + lane.name).textContent = JSON.stringify(lane.kv.inspect(), null, 2);
    $('state-' + lane.name).textContent = lane.game ? JSON.stringify({save: lane.game.serialize(), capabilities: [...lane.game.player.caps], usableSkills: [...lane.game.effectiveCaps()], friendStates: lane.game.bossList.map(b=>({id:b.id,state:b.state})), activeFlags: [...lane.game.flags]}, null, 2) : 'No state hydrated.';
  }
  renderJourney();
  if (timelineDirty) {
    timelineDirty = false;
    renderTimeline(timeline, lanes, selectedOperation, id => { selectedOperation = id; timelineDirty = true; $('timeline-inspector').open = true; render(); }, guidedRecovery);
  }
}
function draw(lane) {
  const canvas = $('map-' + lane.name), ctx = canvas.getContext('2d'), g = lane.game;
  if (!ctx) return;
  const W = canvas.width, H = canvas.height; ctx.fillStyle = '#0b1318'; ctx.fillRect(0,0,W,H);
  if (!g) { ctx.fillStyle = '#a3b6bd'; ctx.font = '18px system-ui'; ctx.fillText('No snapshot resumed', 25, H / 2); return; }
  const p = g.player, scale = 17;
  const x = value => W / 2 + (value - p.pos.x) * scale;
  const y = value => H / 2 + (value - p.pos.z) * scale;
  ctx.strokeStyle = '#1b2a32'; ctx.lineWidth = 1;
  for (let n=-24;n<=24;n+=2) { const gx = x(Math.floor(p.pos.x/2)*2+n), gz = y(Math.floor(p.pos.z/2)*2+n); ctx.beginPath(); ctx.moveTo(gx,0); ctx.lineTo(gx,H); ctx.moveTo(0,gz); ctx.lineTo(W,gz); ctx.stroke(); }
  for (const c of [...g.cols].sort((a,b) => a.c.y - b.c.y)) {
    if (!c.on || Math.abs(c.c.x-p.pos.x)>30+c.h.x || Math.abs(c.c.z-p.pos.z)>22+c.h.z) continue;
    ctx.save(); ctx.translate(x(c.c.x),y(c.c.z)); ctx.rotate(-c.yaw);
    const above = c.c.y-c.h.y > p.pos.y+1.5;
    ctx.globalAlpha = above ? .18 : .85;
    ctx.fillStyle = c.tag === 'gate' ? '#8c6377' : c.tag === 'crate' ? '#7d643d' : c.tag === 'bramble' ? '#845e50' : `hsl(178 15% ${Math.max(18,Math.min(42,22+c.c.y))}%)`;
    ctx.strokeStyle = '#537079'; ctx.lineWidth = 1;
    if (c.kind === 'cyl') { ctx.beginPath(); ctx.arc(0,0,c.h.x*scale,0,Math.PI*2); ctx.fill(); ctx.stroke(); }
    else { ctx.fillRect(-c.h.x*scale,-c.h.z*scale,c.h.x*2*scale,c.h.z*2*scale); ctx.strokeRect(-c.h.x*scale,-c.h.z*scale,c.h.x*2*scale,c.h.z*2*scale); }
    ctx.restore();
  }
  ctx.strokeStyle = '#a6926f'; ctx.lineWidth = 2;
  for (const seg of Object.values(g.level.rail.segs)) { ctx.beginPath(); seg.samples.forEach((q,i) => i ? ctx.lineTo(x(q.x),y(q.z)) : ctx.moveTo(x(q.x),y(q.z))); ctx.stroke(); }
  const dot = (pos,color,r) => {ctx.fillStyle=color;ctx.beginPath();ctx.arc(x(pos.x),y(pos.z),r,0,Math.PI*2);ctx.fill();};
  const label = (pos,text,color) => {ctx.fillStyle=color;ctx.font='11px system-ui';ctx.fillText(text,x(pos.x)+9,y(pos.z)-8);};
  for (const cp of g.level.checkpoints) { dot(cp.pos,cp.id===g.checkpointId?'#c7ec86':'#70b5ad',6); label(cp.pos,cp.name,'#c3d7d7'); }
  for (const pickup of g.pickups) if (pickup.visible) dot(pickup.pos,pickup.def.type==='fragment'?'#ecd29a':'#ee95b6',4);
  for (const e of g.enemies) if (e.alive) dot(e.pos,'#da7974',5);
  for (const npc of g.level.npcs) { dot(npc.pos,'#aaa1db',6); label(npc.pos,npc.name,'#bfb7e2'); }
  for (const b of g.bossList) { dot(b.pos,g.defeated.has(b.id)?'#79bca8':'#ef927d',10); label(b.pos,b.id,'#e5bfb2'); }
  for (const d of g.level.doors) { dot(d.at,'#75bfea',6); label(d.at,d.label,'#a4cbdf'); }
  dot(g.cart.pos,'#bc9f70',7);
  const cx=x(p.pos.x),cy=y(p.pos.z);
  ctx.fillStyle='#050b0e';ctx.beginPath();ctx.ellipse(cx,cy+4,12,7,0,0,7);ctx.fill();
  ctx.save();ctx.translate(cx,cy);ctx.rotate(-p.yaw);
  ctx.fillStyle=lane.name==='candidate'?'#d5f09e':'#f6c697';ctx.strokeStyle='#fff7df';ctx.lineWidth=2;
  if(p.form==='upright'){ctx.fillRect(-7,-5,14,17);ctx.fillRect(-7,-17,4,9);ctx.fillRect(3,-17,4,9);}else{ctx.save();ctx.rotate(p.rollPhase);ctx.strokeRect(-8,-8,16,16);ctx.restore();}
  for(let j=-5;j<6;j+=4){ctx.beginPath();ctx.moveTo(-7,j);ctx.lineTo(7,j);ctx.stroke();}
  ctx.beginPath();ctx.moveTo(0,7);ctx.lineTo(0,21);ctx.stroke();
  if(p.thrustT>0){ctx.strokeStyle='#ffe4a1';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,38);ctx.stroke();}
  if(p.gliding){ctx.strokeStyle='#e2c6ff';ctx.beginPath();ctx.moveTo(-25,4);ctx.lineTo(0,-8);ctx.lineTo(25,4);ctx.stroke();}
  ctx.restore();ctx.fillStyle='#d3e1e3';ctx.font='12px system-ui';
  ctx.fillText(`${playing&&(active==='both'||active===lane.name)?'LIVE':'PAUSED'}  |  height ${p.pos.y.toFixed(1)}  |  ${g.mode}`,12,20);
  if(lane.kv.crashed){ctx.fillStyle='rgba(9,13,15,.7)';ctx.fillRect(0,0,W,H);ctx.fillStyle='#f3bb81';ctx.font='22px system-ui';ctx.fillText('POWER OFF - Restart to Continue',28,H/2);}
}
const keyMap = {Space:'jump',KeyE:'interact',KeyC:'form',KeyX:'attack',KeyR:'charge',KeyQ:'ability',Enter:'interact'};
const movementKeys = ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'];
function isTyping(event) { return ['INPUT','TEXTAREA','SELECT','BUTTON'].includes(event.target.tagName); }
window.addEventListener('keydown', e => {
  if (isTyping(e) || !(keyMap[e.code] || movementKeys.includes(e.code))) return;
  e.preventDefault(); if(!held.has(e.code))pressed.add(e.code); held.add(e.code);
});
window.addEventListener('keyup', e=>held.delete(e.code));
function clearInput() { held.clear(); pressed.clear(); touch.clear(); padBefore=[]; }
window.addEventListener('blur',()=>{clearInput();playing=false;});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();playing=false;}});
function input(lane, pad) {
  const i=emptyInput(), enabled=active==='both'||active===lane.name;
  if(enabled) {
    i.mx=Number(held.has('KeyD')||held.has('ArrowRight'))-Number(held.has('KeyA')||held.has('ArrowLeft'));
    i.mz=Number(held.has('KeyS')||held.has('ArrowDown'))-Number(held.has('KeyW')||held.has('ArrowUp'));
    for(const [key,action] of Object.entries(keyMap))i[action] ||= (action==='charge'?held:pressed).has(key);
    i.jumpHeld=held.has('Space');
    if(pad) {
      const axis=n=>Math.abs(pad.axes[n]??0)>.18?pad.axes[n]:0;
      i.mx+=axis(0);i.mz+=axis(1);
      for(const [n,action] of [[0,'jump'],[1,'interact'],[2,'attack'],[3,'ability'],[4,'form'],[9,'skip']])i[action] ||= !!pad.buttons[n]?.pressed&&!padBefore[n];
      i.jumpHeld ||= !!pad.buttons[0]?.pressed;i.charge ||= !!pad.buttons[7]?.pressed;
    }
  }
  for(const t of touch.values()) if(t.lane===lane.name) {
    if(t.control==='left')i.mx-=1;else if(t.control==='right')i.mx+=1;else if(t.control==='up')i.mz-=1;else if(t.control==='down')i.mz+=1;
    else if(t.control==='charge')i.charge=true;else if(t.control==='next')i.interact ||= t.fresh;else i[t.control] ||= t.fresh;
    if(t.control==='jump')i.jumpHeld=true;
  }
  const size=Math.hypot(i.mx,i.mz);if(size>1){i.mx/=size;i.mz/=size;}
  i.railX=i.mx;i.menuY=i.mz;
  return i;
}
function frame(now) {
  accumulator+=Math.min((now-last)/1000||0,.1);last=now;elapsedHUD+=1;
  let pad=null;try{pad=[...(navigator.getGamepads?.()??[])].find(p=>p?.connected)??null;}catch{}
  while(accumulator>=1/60) {
    if(playing)simulationTick++;
    if(playing)for(const lane of lanes)if(lane.game&&!lane.kv.crashed&&(active==='both'||active===lane.name)) {
      const i=input(lane,pad);
      if(lane.game.mode==='complete'&&(i.skip||i.interact))lane.game.continueExploring();
      lane.game.step(1/60,i);lane.frames++;
      for(const e of lane.game.events)if(e.t==='toast'||e.t==='hint')lane.feedback=e.text??e.id??'';
      lane.game.events.length=0;
    }
    pressed.clear();for(const t of touch.values())t.fresh=false;
    if(pad)padBefore=pad.buttons.map(b=>b.pressed);
    accumulator-=1/60;
  }
  for(const lane of lanes)draw(lane);
  if(elapsedHUD>=15){elapsedHUD=0;if(renderDirty){renderDirty=false;render();}else for(const lane of lanes)renderHUD(lane);}
  requestAnimationFrame(frame);
}
function exportRun() {
  const report={build:'save-lab 0.2',run,scenario:$('scenario').value,journey:journey?{id:journey.id,next:journey.next,total:journey.steps.length}:null,timeline:{rows:timeline.rows,dropped:timeline.dropped},persistent,generatedAt:new Date().toISOString(),draft:$('payload').value,lanes:lanes.map(l=>({name:l.name,status:l.result,frames:l.frames,slots:l.kv.inspect(),trace:l.kv.trace,state:l.game?.serialize()})),observations:'Interactive user-generated report. Synthetic cumulative journey, not a campaign playthrough. No automatic renderer, audio or physical device acceptance inferred.'};
  const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`${run}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);message('Exported this run, including exact stored bytes and write trace.');
}
function boot() {
  $('journey-case').replaceChildren(...caseDefinitions.map(c=>new Option(c.label,c.id)));
  $('fixture').replaceChildren(...fixtureNames.map(f=>new Option(f.label,f.id)));$('fixture').value='wing';createPanels();
  $('prepare').onclick=prepare;$('save-both').onclick=saveBoth;$('restart-both').onclick=()=>restart();
  $('pause').onclick=()=>{playing=false;clearInput();render();message('Paused. Inspect slots, restore or roll back.');};
  $('play-both').onclick=()=>{playing=true;active='both';$('map-candidate').focus();message('Playing both with the same inputs. Autosaves use each lane writer.');};
  $('arm-live').onclick=()=>{
    if(lanes.some(l=>l.kv.crashed)){message('Power is off. Restart + Continue before arming live play.');return;}
    try{for(const lane of lanes)arm(lane);playing=true;active='both';$('map-candidate').focus();render();message('Fault armed for the next gameplay writes. Collect an item or activate a checkpoint; the actual game triggers the save.');}
    catch(error){message(error.message);}
  };
  $('scenario').onchange=()=>{$('scenario-help').textContent=descriptions[$('scenario').value];message('Scenario selected. Prepare new run to apply it.');};
  $('new-run').onclick=()=>{playing=false;clearInput();setRun(uniqueRun());const meta=operation('Inspect new empty namespace');for(const l of lanes)load(l,meta);render();message('New empty namespace. Previous runs are retained. Prepare a scenario to seed playable state.');};
  $('use-live').onclick=()=>{const g=lanes.find(l=>l.name==='candidate').game;if(g){$('payload').value=JSON.stringify(g.serialize(),null,2);message('Draft copied from the live candidate simulation.');}else message('Candidate has no live state.');};
  $('export').onclick=exportRun;
  $('journey-start').onclick=startJourney;
  $('journey-next').onclick=()=>advanceJourney(false);
  $('journey-run').onclick=()=>advanceJourney(true);
  $('journey-case').onchange=()=>{renderJourney();message('Case selected. Start a new journey to apply it.');};
  $('timeline-latest').onclick=()=>{selectedOperation=null;timelineDirty=true;render();};
  const resume=location.hash.slice(1);
  if(RUN_PATTERN.test(resume)) {
    setRun(resume);const meta=operation('Resume namespace + Continue');for(const lane of lanes)load(lane,meta);
    $('payload').value=JSON.stringify(lanes.find(l=>l.name==='candidate').game?.serialize()??makeFixture(Game,'fresh'),null,2);
    $('scenario-help').textContent='Resumed the namespace in this URL. Stored slots have not been reseeded.';message('Resumed this run. No original save was accessed.');render();
  } else prepare();
  requestAnimationFrame(frame);
}
boot();
