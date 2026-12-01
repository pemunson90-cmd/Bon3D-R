(function (root) {
  'use strict';
  const BUILD = 'vfx-lab.0.3.0';
  const STYLES = [
    { id: 'marrow', name: 'Marrow Pop', tag: 'Chunky stars / cream ink', color: '#ffd788' },
    { id: 'spectral', name: 'Spectral Signal', tag: 'Nested rings / ghost light', color: '#96eedf' },
    { id: 'woodcut', name: 'Grave Print', tag: 'Hatched stamps / sharp cuts', color: '#f9a48d' }
  ];
  const STATIONS = [
    { id: 'bonk', x: 185, y: 170, name: '01 BONK', instruction: 'Get close to the bumper. Press B or Bonk.' },
    { id: 'poke', x: 425, y: 170, name: '02 POKE', instruction: 'Face the target within reach. Press J or Poke.' },
    { id: 'ready', x: 710, y: 170, name: '03 READY', instruction: 'Approach the lever. Press E or Interact when READY.' },
    { id: 'danger', x: 610, y: 380, name: '04 DANGER', instruction: 'Enter the striped circle, then leave before the warning ends.' },
    { id: 'reward', x: 830, y: 400, name: '05 REWARD', instruction: 'Reach the reward plinth. Press E or Interact to collect.' }
  ];
  const LABELS = { bonk: 'BONK!', thrust: 'POKE', poke: 'POKE HIT', blocked: 'BLOCKED', miss: 'MISS', cooling: 'RECOVERING', ready: 'READY', interact: 'ACTIVATED', danger: 'MOVE OUT', dangerActive: 'DANGER ACTIVE', hurt: 'CAUGHT', safe: 'CLEAR', reward: '+1 LAB SEAL' };
  const DURATIONS = { bonk: 0.85, thrust: 0.28, poke: 0.6, blocked: 0.8, miss: 0.6, cooling: 0.5, ready: 1.2, interact: 1.1, danger: 1.6, dangerActive: 0.7, hurt: 1, safe: 1, reward: 1.8 };
  Object.assign(LABELS, { lateDodge: 'LATE DODGE', nearMiss: 'NEAR MISS', simultaneous: '3 SIMULTANEOUS CUES', early: 'TOO EARLY', tooFar: 'TOO FAR' });
  Object.assign(DURATIONS, { lateDodge: 1.15, nearMiss: 0.75, simultaneous: 2.8, early: 1.1, tooFar: 1.1 });
  const ANNEX = [
    { id: 'late', x: 210, y: 190, name: '07 LATE DODGE', instruction: 'E inside the ring to arm. Exit in the final 0.30s; stay clear.' },
    { id: 'near', x: 690, y: 190, name: '08 NEAR MISS', instruction: 'E to arm. Stay in the outer 20-unit band during the pulse.' },
    { id: 'overlap', x: 420, y: 390, name: '09 CUE MIXER', instruction: 'E to arm. Move to the safe pad; face left and Poke during ACTIVE.' },
    { id: 'finale', x: 830, y: 420, name: '10 RELAY SEAL', instruction: 'All three reads complete. E at the plinth to finish the relay.' }
  ];
  const TRANSFER = { id: 'transfer', x: 830, y: 400, name: '06 NEXT BAY', instruction: 'Press E at the seal plinth to enter the timing annex.' };
  const TRIALS = {
    late: { radius: 80, warning: 1.5, active: 0.45, lateWindow: 0.30 },
    near: { radius: 70, warning: 1, active: 0.3, nearBand: 20 },
    overlap: { radius: 75, warning: 1.4, active: 0.8 }
  };
  const EXTENDED_ROUTE = [...STATIONS, TRANSFER, ...ANNEX];
  const getRoute = s => s.routeKind === 'extended' ? EXTENDED_ROUTE : STATIONS;
  const getStations = s => s.room === 'annex' ? ANNEX : STATIONS;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function createState() {
    return { time: 0, player: { x: 95, y: 300, fx: 1, fy: 0 }, cooldown: 0, attack: 0, bonkCd: 0, pendingPoke: null, targetBlocked: false,
      events: [], serial: 0, route: false, step: 0, elapsed: 0, completed: false, mistakes: 0,
      hits: 0, bonks: 0, lever: false, collected: false, hazard: 'idle', hazardT: 0,
      hazardRetry: 0, hazardArmed: true, lastDangerCaught: false, ready: false, readyTarget: '',
      room: 'course', routeKind: 'classic', trial: null, trialStats: [], trialAttempts: { late: 0, near: 0, overlap: 0 },
      annexDone: { late: false, near: false, overlap: false }, annexCollected: false,
      message: 'Walk to a station, or sample a cue below.' };
  }
  function emit(s, kind, x, y, extra = {}) {
    const event = { id: ++s.serial, kind, x, y, start: s.time, duration: DURATIONS[kind] || 1, label: LABELS[kind] || kind, ...extra };
    s.events.push(event); if (s.events.length > 48) s.events.shift(); return event;
  }
  function startRoute(s, kind = 'classic') {
    const serial = s.serial; Object.assign(s, createState()); s.serial = serial;
    s.routeKind = kind === 'extended' ? 'extended' : 'classic';
    s.player.x = 90; s.player.y = 170; s.route = true; s.message = STATIONS[0].instruction;
  }
  function startPractice(s, room = 'course') {
    const serial = s.serial; Object.assign(s, createState()); s.serial = serial;
    if (room === 'annex') { s.room = room; s.player.x = 95; s.player.y = 190; s.message = 'Timing annex practice. E arms a fixture; complete all three to unlock its seal.'; }
  }
  function advance(s, id) {
    const route = getRoute(s);
    if (!s.route || s.completed || route[s.step]?.id !== id) return;
    s.step++;
    if (s.step === route.length) { s.completed = true; s.message = `Route complete in ${s.elapsed.toFixed(1)}s. ${s.mistakes} retries. Switch style and try again.`; }
    else s.message = route[s.step].instruction;
  }
  function action(s, name) {
    if (s.room === 'annex') return annexAction(s, name);
    const p = s.player;
    if (name === 'bonk') {
      if (s.bonkCd > 0) { s.message = 'Let the bonk recover, then try again.'; return false; }
      s.bonkCd = 0.4;
      if (dist(p, STATIONS[0]) <= 100) { s.bonks++; s.message = 'Bonk contact. The burst stays on the bumper.'; emit(s, 'bonk', 185, 170); advance(s, 'bonk'); return true; }
      emit(s, 'miss', p.x + p.fx * 35, p.y + p.fy * 35, { label: 'NO CONTACT' }); s.message = 'Bonk needs contact: move within the bumper ring.'; return false;
    }
    if (name === 'poke') {
      if (s.cooldown > 0.0001) { s.message = `Poke recovering: ${s.cooldown.toFixed(1)}s`; return false; }
      s.cooldown = 0.5; s.attack = 0.28;
      const target = STATIONS[1], d = dist(p, target);
      const facing = d < 1 || ((target.x - p.x) * p.fx + (target.y - p.y) * p.fy) / d >= 0.6;
      const hit = d <= 115 && facing;
      const kind = hit ? (s.targetBlocked ? 'blocked' : 'poke') : 'miss';
      s.pendingPoke = { kind, x: hit ? target.x : p.x + p.fx * 65, y: hit ? target.y : p.y + p.fy * 65, dx: p.fx, dy: p.fy, reason: d > 115 ? 'Miss: get closer to the Poke target.' : 'Miss: face the Poke target.' };
      emit(s, 'thrust', p.x, p.y, { dx: p.fx, dy: p.fy });
      return kind === 'poke';
    }
    if (name === 'interact') {
      if (dist(p, STATIONS[2]) <= 95) {
        if (s.lever) { s.message = 'Lever already activated. Its check mark stays on.'; return false; }
        if (s.route && s.step !== 2) { s.message = 'Finish Bonk and Poke before activating this lever.'; return false; }
        s.lever = true; s.message = 'Lever activated. The check mark records the result.'; emit(s, 'interact', 710, 170); advance(s, 'ready'); return true;
      }
      if (dist(p, STATIONS[4]) <= 95) {
        if (s.routeKind === 'extended' && s.step === 5) {
          s.room = 'annex'; s.player = { x: 95, y: 190, fx: 1, fy: 0 }; s.events = []; s.ready = false; s.readyTarget = ''; s.pendingPoke = null; s.cooldown = 0; s.attack = 0;
          advance(s, 'transfer'); return true;
        }
        if (s.route && s.step < 4) { s.message = 'Complete the four feedback stations first.'; return false; }
        if (s.collected) { s.message = 'Seal already collected. Restart the route for another comparison.'; return false; }
        s.collected = true; s.message = 'One lab seal collected. Reset practice to collect again.'; emit(s, 'reward', 830, 400); advance(s, 'reward'); return true;
      }
      s.message = 'Nothing in reach. Find the lever or reward plinth.'; return false;
    }
    return false;
  }
  function tick(s, dt, input = {}) {
    dt = clamp(Number.isFinite(dt) ? dt : 0, 0, 0.05); s.time += dt;
    if (s.route && !s.completed) s.elapsed += dt;
    const attackBefore = s.attack;
    s.cooldown = Math.max(0, s.cooldown - dt); s.attack = Math.max(0, s.attack - dt); s.bonkCd = Math.max(0, s.bonkCd - dt);
    if (s.pendingPoke && s.attack <= 0.0001) {
      const hit = s.pendingPoke; s.pendingPoke = null;
      if (hit.trialId) {
        // The mixer confirms the three outcomes together only after its active field ends.
        const trial = s.trial;
        const contactDuringActive = trial && (trial.phase === 'active' ? attackBefore <= trial.remaining + 1e-9 : attackBefore >= trial.remaining - 1e-9 && attackBefore <= trial.remaining + trial.activeDuration);
        if (hit.kind === 'poke' && trial?.id === 'overlap' && contactDuringActive && !trial.caught && dist(s.player, ANNEX[2]) > TRIALS.overlap.radius) {
          s.trial.pokeHit = true; s.message = 'Poke registered. Stay outside until the mixer confirms all three cues.';
        } else { emit(s, 'miss', hit.x, hit.y, { label: 'NO SYNC HIT' }); s.message = 'Poke must resolve during ACTIVE, from outside the mixer circle.'; }
      } else {
        emit(s, hit.kind, hit.x, hit.y, { dx: hit.dx, dy: hit.dy });
        if (hit.kind === 'poke') { s.hits++; s.message = 'Poke hit confirmed. Recovery ends 0.5s after the press.'; advance(s, 'poke'); }
        else s.message = hit.kind === 'blocked' ? 'Guarded target: contact blocked. Set the practice target to Open.' : hit.reason;
      }
    }
    const beforeMove = { x: s.player.x, y: s.player.y };
    let x = input.x || 0, y = input.y || 0, length = Math.hypot(x, y);
    if (length > 0) { x /= Math.max(1, length); y /= Math.max(1, length); s.player.x = clamp(s.player.x + x * 205 * dt, 42, 918); s.player.y = clamp(s.player.y + y * 205 * dt, 80, 485); s.player.fx = x / Math.hypot(x,y); s.player.fy = y / Math.hypot(x,y); }
    if (s.room === 'annex') {
      updateTrial(s, dt, beforeMove); updateAnnexReadiness(s);
      s.events = s.events.filter(e => s.time - e.start < Math.max(3.5, e.duration)); return;
    }
    const nearby = [STATIONS[2], STATIONS[4]].find(t => dist(s.player,t) <= 95 && !(t.id === 'ready' && (s.lever || (s.route && s.step !== 2))) && !(t.id === 'reward' && (s.collected || (s.route && s.step < 4))));
    const readyId = nearby?.id || '';
    if (readyId && readyId !== s.readyTarget) emit(s, 'ready', nearby.x, nearby.y, { label: 'E / INTERACT READY' });
    s.readyTarget = readyId; s.ready = !!nearby;
    if (s.routeKind === 'extended' && s.step === 5 && dist(s.player, TRANSFER) <= 95) { s.ready = true; s.readyTarget = 'transfer'; }
    s.hazardRetry = Math.max(0, s.hazardRetry - dt);
    const nearDanger = dist(s.player, STATIONS[3]) <= 95;
    if (!nearDanger) s.hazardArmed = true;
    const enabled = !s.route || s.step === 3;
    if (s.hazard === 'idle' && enabled && nearDanger && !s.hazardRetry && s.hazardArmed) { s.hazard = 'warning'; s.hazardT = 1.6; s.hazardArmed = false; s.lastDangerCaught = false; emit(s, 'danger', 610, 380); s.message = 'MOVE OUT: leave the striped circle before it fills.'; }
    if (s.hazard === 'warning') {
      s.hazardT -= dt;
      if (s.hazardT <= 0) { s.hazard = 'resolve'; s.hazardT = 0.7; emit(s, 'dangerActive', 610, 380); }
    } else if (s.hazard === 'resolve') {
      s.hazardT -= dt;
      if (s.hazardT <= 0) { s.hazard = 'idle'; s.hazardRetry = 0.6; if (!s.lastDangerCaught) { s.message = 'Clear. You stayed outside the field while it was active.'; emit(s, 'safe', 610, 380); advance(s, 'danger'); } }
    }
    if (s.hazard === 'resolve' && nearDanger && !s.lastDangerCaught) { s.lastDangerCaught = true; s.mistakes++; emit(s, 'hurt', s.player.x, s.player.y); s.message = 'Caught by the active cue. Leave the circle, then enter to retry.'; }
    s.events = s.events.filter(e => s.time - e.start < Math.max(2.5, e.duration));
  }
  function effectPlan(kind, style, reduced, intensity = 1) {
    const key = STYLES.some(s => s.id === style) ? style : 'marrow';
    const count = reduced ? 0 : Math.round(({ marrow: 12, spectral: 8, woodcut: 7 }[key]) * clamp(intensity, 0.5, 1.5));
    const reducedHold = { lateDodge: 2.1, nearMiss: 1.7, simultaneous: 3.2 }[kind] || 1.4;
    return { style: key, label: LABELS[kind] || kind, duration: reduced ? Math.max(reducedHold, DURATIONS[kind] || 1) : DURATIONS[kind] || 1,
      particles: count, shake: 0, travel: reduced ? 0 : 1, scale: reduced ? 0 : 1, color: STYLES.find(s => s.id === key).color };
  }
  function canArm(s, fixture) {
    return !s.trial && !s.annexDone[fixture.id] && (!s.route || getRoute(s)[s.step]?.id === fixture.id);
  }
  function updateAnnexReadiness(s) {
    const fixture = ANNEX.find(f => f.id === 'finale'
      ? !s.annexCollected && Object.values(s.annexDone).every(Boolean) && dist(s.player, f) <= 95
      : canArm(s, f) && dist(s.player, f) <= (f.id === 'late' ? 80 : TRIALS[f.id].radius + 35));
    s.ready = !!fixture; s.readyTarget = fixture?.id || '';
  }
  function annexAction(s, name) {
    const p = s.player;
    if (name === 'bonk') { s.message = 'The timing annex uses Interact and Poke. Base practice keeps the bumper.'; return false; }
    if (name === 'poke') {
      if (s.cooldown > 0.0001) return false;
      s.cooldown = 0.5; s.attack = 0.28;
      const target = { x: 460, y: 390 }, d = dist(p, target);
      const facing = d < 1 || ((target.x-p.x)*p.fx+(target.y-p.y)*p.fy)/d >= 0.6;
      const kind = d <= 115 && facing ? 'poke' : 'miss';
      s.pendingPoke = { kind, x: target.x, y: target.y, dx: p.fx, dy: p.fy, trialId: 'overlap' };
      emit(s, 'thrust', p.x, p.y, { dx: p.fx, dy: p.fy }); return kind === 'poke';
    }
    if (name !== 'interact') return false;
    if (s.trial) { s.message = 'A trial is running. Read its countdown and wait for the outcome.'; return false; }
    const fixture = ANNEX.find(f => dist(p, f) <= (f.id === 'finale' ? 95 : f.id === 'late' ? 80 : TRIALS[f.id].radius + 35));
    if (!fixture) { s.message = 'Move inside the late ring, or near another fixture, then press E.'; return false; }
    if (fixture.id === 'finale') {
      if (s.annexCollected) { s.message = 'Relay seal already collected. Restart to compare another run.'; return false; }
      if (!Object.values(s.annexDone).every(Boolean)) { s.message = 'The relay seal needs Late Dodge, Near Miss and Cue Mixer.'; return false; }
      s.annexCollected = true; emit(s, 'reward', fixture.x, fixture.y, { label: '+1 RELAY SEAL' }); s.message = 'Timing annex complete. Your relay seal is recorded.'; advance(s, 'finale'); return true;
    }
    if (!canArm(s, fixture)) { s.message = s.annexDone[fixture.id] ? 'This fixture is complete. Continue or reset the annex.' : getRoute(s)[s.step].instruction; return false; }
    const def = TRIALS[fixture.id];
    s.trialAttempts[fixture.id]++;
    s.trial = { id: fixture.id, phase: 'warning', remaining: def.warning, duration: def.warning, activeDuration: def.active, caught: false, exitLead: null, closest: Infinity, pokeHit: false, started: s.time };
    emit(s, 'danger', fixture.x, fixture.y, { label: fixture.id === 'late' ? 'WAIT / LATE WINDOW' : fixture.id === 'near' ? 'HOLD THE OUTER BAND' : 'MOVE TO SAFE PAD', trialId: fixture.id });
    s.message = fixture.instruction; s.ready = false; s.readyTarget = ''; return true;
  }
  function lerpPoint(a, b, t) { return { x: a.x + (b.x-a.x)*t, y: a.y + (b.y-a.y)*t }; }
  function segmentDistance(a, b, c) {
    const dx=b.x-a.x, dy=b.y-a.y, length=dx*dx+dy*dy;
    const t=length ? clamp(((c.x-a.x)*dx+(c.y-a.y)*dy)/length,0,1) : 0;
    return dist(lerpPoint(a,b,t),c);
  }
  function exitFraction(a, b, c, radius) {
    const x=a.x-c.x,y=a.y-c.y,dx=b.x-a.x,dy=b.y-a.y,A=dx*dx+dy*dy;
    if (!A) return 1;
    const B=2*(x*dx+y*dy),D=Math.max(0,B*B-4*A*(x*x+y*y-radius*radius));
    return clamp((-B+Math.sqrt(D))/(2*A),0,1);
  }
  function updateTrial(s, dt, previous) {
    const trial=s.trial; if (!trial || !dt) return;
    const fixture=ANNEX.find(f=>f.id===trial.id),def=TRIALS[trial.id],before=trial.remaining;
    let activeFrom=0,activeTo=1,hasActive=trial.phase==='active';
    if (trial.phase === 'warning') {
      if (dist(previous,fixture)<=def.radius && dist(s.player,fixture)>def.radius) trial.exitLead=before-dt*exitFraction(previous,s.player,fixture,def.radius);
      trial.remaining -= dt;
      if (trial.remaining <= 0) { activeFrom=clamp(before/dt,0,1);hasActive=true;trial.phase='active';trial.remaining+=def.active;
        emit(s,'dangerActive',fixture.x,fixture.y,{label:'ACTIVE / STAY CLEAR',trialId:trial.id});
      }
    } else { trial.remaining -= dt; if(trial.remaining<0)activeTo=clamp(before/dt,0,1); }
    if (hasActive) {
      const gap=segmentDistance(lerpPoint(previous,s.player,activeFrom),lerpPoint(previous,s.player,activeTo),fixture)-def.radius;
      trial.closest=Math.min(trial.closest,gap);
      if (gap<=0 && !trial.caught) { trial.caught=true;emit(s,'hurt',s.player.x,s.player.y,{label:'CAUGHT / RETRY',trialId:trial.id}); }
    }
    if (trial.phase==='active' && trial.remaining<=0) finishTrial(s,trial,fixture,def);
  }
  function finishTrial(s, trial, fixture, def) {
    let success=false,kind='hurt',label='CAUGHT / RETRY';
    if (!trial.caught) {
      if (trial.id==='late') { success=trial.exitLead!==null && trial.exitLead>=0 && trial.exitLead<=def.lateWindow+1e-8;kind=success?'lateDodge':'early';label=success?LABELS.lateDodge:'TOO EARLY / RETRY'; }
      if (trial.id==='near') { success=trial.closest>0 && trial.closest<=def.nearBand+1e-8;kind=success?'nearMiss':'tooFar';label=success?LABELS.nearMiss:'TOO FAR / RETRY'; }
      if (trial.id==='overlap') { success=trial.pokeHit;kind=success?'simultaneous':'miss';label=success?LABELS.simultaneous:'NO SYNC HIT / RETRY'; }
    }
    const stat={id:trial.id,success,kind,attempt:s.trialAttempts[trial.id],exitLead:trial.exitLead,clearance:Number.isFinite(trial.closest)?trial.closest:null,time:s.time};
    s.trialStats.push(stat); if(s.trialStats.length>24)s.trialStats.shift();
    s.trial=null;
    if(success) {
      s.annexDone[fixture.id]=true;
      if(kind==='simultaneous') {
        const batch='mixer-'+s.serial;
        emit(s,'safe',420,390,{label:'DANGER CLEAR',batch,priority:0});
        emit(s,'poke',460,390,{label:'POKE HIT',batch,priority:1,dx:-1,dy:0});
        emit(s,'reward',540,390,{label:'+1 SYNC SEAL',batch,priority:2});
        s.hits++;
      } else emit(s,kind,s.player.x,s.player.y,{detail:kind==='lateDodge'?`${Math.round(trial.exitLead*1000)} ms before pulse`:`${trial.closest.toFixed(1)} units clear`});
      s.message=label+'. Read confirmed.';advance(s,fixture.id);
    } else { s.mistakes++;if(!trial.caught)emit(s,kind,fixture.x,fixture.y,{label});s.message=trial.caught?'Caught during the active pulse. Move clear and arm again with E.':kind==='early'?'Too early. Arm inside the ring; cross its edge in the final 0.30s.':kind==='tooFar'?'Safe, but too far for a near miss. Stay in the outer 20-unit band.':'No sync hit. Poke from the safe pad while ACTIVE; stay clear until it ends.'; }
  }
  function composeCue(events) {
    if(!events.length)return null;
    const last=events[events.length-1];
    const group=last.batch?events.filter(e=>e.batch===last.batch):[last];
    if(group.length<2)return {...last};
    return {kind:'simultaneous',label:LABELS.simultaneous,start:last.start,duration:DURATIONS.simultaneous,events:group.map(e=>({...e})).sort((a,b)=>(a.priority||0)-(b.priority||0))};
  }
  function trialReadout(s) {
    const t=s.trial;
    if(!t)return s.room==='annex'?'E arms a fixture. Solid circle = danger; outer band = near miss.':'Base course / five feedback stations';
    const seconds=Math.max(0,t.remaining).toFixed(2);
    if(t.phase==='active')return `ACTIVE ${seconds}s / ${t.caught?'CAUGHT':t.id==='overlap'?(t.pokeHit?'HIT REGISTERED / stay clear':'POKE NOW from safe pad'):'stay outside'}`;
    return `WARNING ${seconds}s / ${t.id==='late'?(t.remaining<=.30?'EXIT WINDOW NOW':'wait near the rim'):t.id==='near'?'hold outer band':'move to safe pad'}`;
  }
  const api = { BUILD, STYLES, STATIONS, ANNEX, TRANSFER, TRIALS, EXTENDED_ROUTE, LABELS, DURATIONS, createState, startRoute, startPractice, getRoute, getStations, action, tick, emit, effectPlan, composeCue, trialReadout, dist, clamp };
  root.VFXCore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
