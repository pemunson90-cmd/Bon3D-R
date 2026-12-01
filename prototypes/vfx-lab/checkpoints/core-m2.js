(function (root) {
  'use strict';
  const BUILD = 'vfx-lab.0.2.0';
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
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function createState() {
    return { time: 0, player: { x: 95, y: 300, fx: 1, fy: 0 }, cooldown: 0, attack: 0, bonkCd: 0, pendingPoke: null, targetBlocked: false,
      events: [], serial: 0, route: false, step: 0, elapsed: 0, completed: false, mistakes: 0,
      hits: 0, bonks: 0, lever: false, collected: false, hazard: 'idle', hazardT: 0,
      hazardRetry: 0, lastDangerCaught: false, ready: false, readyTarget: '', message: 'Walk to a station, or sample a cue below.' };
  }
  function emit(s, kind, x, y, extra = {}) {
    const event = { id: ++s.serial, kind, x, y, start: s.time, duration: DURATIONS[kind] || 1, label: LABELS[kind] || kind, ...extra };
    s.events.push(event); if (s.events.length > 48) s.events.shift(); return event;
  }
  function startRoute(s) {
    const serial = s.serial; Object.assign(s, createState()); s.serial = serial;
    s.player.x = 90; s.player.y = 170; s.route = true; s.message = STATIONS[0].instruction;
  }
  function advance(s, id) {
    if (!s.route || s.completed || STATIONS[s.step]?.id !== id) return;
    s.step++;
    if (s.step === STATIONS.length) { s.completed = true; s.message = `Route complete in ${s.elapsed.toFixed(1)}s. ${s.mistakes} retries. Switch style and try again.`; }
    else s.message = STATIONS[s.step].instruction;
  }
  function action(s, name) {
    const p = s.player;
    if (name === 'bonk') {
      if (s.bonkCd > 0) { s.message = 'Let the bonk recover, then try again.'; return false; }
      s.bonkCd = 0.4;
      if (dist(p, STATIONS[0]) <= 100) { s.bonks++; emit(s, 'bonk', 185, 170); advance(s, 'bonk'); return true; }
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
        s.lever = true; emit(s, 'interact', 710, 170); advance(s, 'ready'); return true;
      }
      if (dist(p, STATIONS[4]) <= 95) {
        if (s.route && s.step < 4) { s.message = 'Complete the four feedback stations first.'; return false; }
        if (s.collected) { s.message = 'Seal already collected. Restart the route for another comparison.'; return false; }
        s.collected = true; emit(s, 'reward', 830, 400); advance(s, 'reward'); return true;
      }
      s.message = 'Nothing in reach. Find the lever or reward plinth.'; return false;
    }
    return false;
  }
  function tick(s, dt, input = {}) {
    dt = clamp(Number.isFinite(dt) ? dt : 0, 0, 0.05); s.time += dt;
    if (s.route && !s.completed) s.elapsed += dt;
    s.cooldown = Math.max(0, s.cooldown - dt); s.attack = Math.max(0, s.attack - dt); s.bonkCd = Math.max(0, s.bonkCd - dt);
    if (s.pendingPoke && s.attack <= 0.0001) {
      const hit = s.pendingPoke; s.pendingPoke = null; emit(s, hit.kind, hit.x, hit.y, { dx: hit.dx, dy: hit.dy });
      if (hit.kind === 'poke') { s.hits++; advance(s, 'poke'); }
      else s.message = hit.kind === 'blocked' ? 'Guarded target: contact blocked. Set the practice target to Open.' : hit.reason;
    }
    let x = input.x || 0, y = input.y || 0, length = Math.hypot(x, y);
    if (length > 0) { x /= Math.max(1, length); y /= Math.max(1, length); s.player.x = clamp(s.player.x + x * 205 * dt, 42, 918); s.player.y = clamp(s.player.y + y * 205 * dt, 80, 485); s.player.fx = x / Math.hypot(x,y); s.player.fy = y / Math.hypot(x,y); }
    const nearby = [STATIONS[2], STATIONS[4]].find(t => dist(s.player,t) <= 95 && !(t.id === 'ready' && (s.lever || (s.route && s.step !== 2))) && !(t.id === 'reward' && (s.collected || (s.route && s.step < 4))));
    const readyId = nearby?.id || '';
    if (readyId && readyId !== s.readyTarget) emit(s, 'ready', nearby.x, nearby.y, { label: 'E / INTERACT READY' });
    s.readyTarget = readyId; s.ready = !!nearby;
    s.hazardRetry = Math.max(0, s.hazardRetry - dt);
    const nearDanger = dist(s.player, STATIONS[3]) <= 95;
    const enabled = !s.route || s.step === 3;
    if (s.hazard === 'idle' && enabled && nearDanger && !s.hazardRetry) { s.hazard = 'warning'; s.hazardT = 1.6; s.lastDangerCaught = false; emit(s, 'danger', 610, 380); s.message = 'MOVE OUT: leave the striped circle before it fills.'; }
    if (s.hazard === 'warning') {
      s.hazardT -= dt;
      if (s.hazardT <= 0) { s.hazard = 'resolve'; s.hazardT = 0.7; emit(s, 'dangerActive', 610, 380); }
    } else if (s.hazard === 'resolve') {
      s.hazardT -= dt;
      if (s.hazardT <= 0) { s.hazard = 'idle'; s.hazardRetry = 0.6; if (!s.lastDangerCaught) { emit(s, 'safe', 610, 380); advance(s, 'danger'); } }
    }
    if (s.hazard === 'resolve' && nearDanger && !s.lastDangerCaught) { s.lastDangerCaught = true; s.mistakes++; emit(s, 'hurt', s.player.x, s.player.y); s.message = 'Caught by the active cue. Leave the circle, then enter to retry.'; }
    s.events = s.events.filter(e => s.time - e.start < Math.max(2.5, e.duration));
  }
  function effectPlan(kind, style, reduced, intensity = 1) {
    const key = STYLES.some(s => s.id === style) ? style : 'marrow';
    const count = reduced ? 0 : Math.round(({ marrow: 12, spectral: 8, woodcut: 7 }[key]) * clamp(intensity, 0.5, 1.5));
    return { style: key, label: LABELS[kind] || kind, duration: reduced ? Math.max(1.4, DURATIONS[kind] || 1) : DURATIONS[kind] || 1,
      particles: count, shake: 0, travel: reduced ? 0 : 1, scale: reduced ? 0 : 1, color: STYLES.find(s => s.id === key).color };
  }
  const api = { BUILD, STYLES, STATIONS, LABELS, DURATIONS, createState, startRoute, action, tick, emit, effectPlan, dist, clamp };
  root.VFXCore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
