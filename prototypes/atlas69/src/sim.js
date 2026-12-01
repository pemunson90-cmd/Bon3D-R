// Candidate-only fixed-step simulation. Coordinates are feet; surface y is its top.
export const DT = 1 / 60;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const approach = (v, t, d) => v < t ? Math.min(v + d, t) : Math.max(v - d, t);
export const activeSurfaces = s => {
  // Geometry is static; only latched route flags change visibility/collision.
  // Cache the active list until a flag is added rather than allocate at 60Hz.
  if (s.surfaceCache?.flagCount !== s.flags.size) s.surfaceCache = {
    flagCount: s.flags.size, values: s.world.surfaces.filter(p => !p.requires || s.flags.has(p.requires)),
  };
  return s.surfaceCache.values;
};
export const requiredPickups = w => w.pickups.filter(p => !p.optional && !p.quest);
export const readyForGoal = s => requiredPickups(s.world).every(p => s.collected.has(p.id));
export const leg2Ready = s => !!s.world.leg2 && s.world.leg2.pickupIds.every(id => s.collected.has(id));
export const leg2Complete = s => !!s.world.leg2 && s.flags.has(s.world.leg2.completeFlag);
export function emit(s, type, text) {
  s.events.push({ n: ++s.eventId, type, text, time: s.time });
  if (s.events.length > 80) s.events.shift();
}
export function createState(world) {
  const s = {
    world, time: 0, player: { ...world.spawn, vx: 0, vy: 0, vz: 0, yaw: Math.PI, grounded: false, form: 'standing' },
    collected: new Set(), flags: new Set(), events: [], eventId: 0, ability: false,
    charge: 6, sink: 0, complete: false, completedAt: 0, deaths: 0, checkpoint: { ...world.spawn },
    checkpointId: 'arrival', anchorTime: 0, anchoredOn: '', groundId: '', coyote: 0,
    jumpBuffer: 0, abilityCooldown: 0, dashTime: 0, bounceCooldown: 0, returnRequested: false,
    ruleStatus: world.rule, lastRecovery: '', mechanicUses: 0, maxY: world.spawn.y, leg2CompletedAt: 0, surfaceCache: null,
  };
  emit(s, 'arrival', `${world.title}: ${world.goal}`);
  return s;
}
export function recover(s, reason = 'Returned to the last safe landing.') {
  Object.assign(s.player, s.checkpoint, { vx: 0, vy: 0, vz: 0, grounded: false });
  s.sink = 0; s.charge = 6; s.ability = false; s.dashTime = 0;
  s.anchorTime = 0; s.groundId = ''; s.coyote = 0; s.jumpBuffer = 0;
  s.deaths++; s.lastRecovery = reason;
  emit(s, 'recover', reason + ' Collected items are kept.');
}
export function nearestInteraction(s) {
  return s.world.interactables.map(i => ({ i, distance: Math.hypot(i.x - s.player.x, i.z - s.player.z) }))
    .filter(o => o.distance <= 2.2 && Math.abs(o.i.y - s.player.y) <= 2)
    .sort((a, b) => a.distance - b.distance)[0]?.i || null;
}
export function interact(s) {
  const i = nearestInteraction(s);
  if (!i) { emit(s, 'hint', 'Move close to a sign, clerk, switch or return ring to interact.'); return; }
  const wasComplete = i.doneFlag ? s.flags.has(i.doneFlag) : i.kind === 'quest' ? s.flags.has(i.flag) : s.complete;
  if (i.requires?.some(id => !s.flags.has(id) && !s.collected.has(id))) {
    emit(s, 'hint', i.hint || 'Collect the marked items before using this.'); return;
  }
  if (i.kind === 'return') { s.returnRequested = true; return; }
  if (i.kind === 'goal' && !readyForGoal(s)) {
    emit(s, 'hint', `${requiredPickups(s.world).filter(p => !s.collected.has(p.id)).map(p => p.label).join(', ')} still needed.`); return;
  }
  if (i.kind === 'goal' && !s.complete) {
    s.complete = true; s.completedAt = s.time; s.flags.add('core-clear');
    emit(s, 'complete', `${i.label}: first errand complete.${s.world.leg2 ? ' A connected local favor is now available.' : ' Explore, reset, or return to compare.'}`);
  }
  if (i.kind === 'quest' && i.flag && !s.flags.has(i.flag)) {
    s.flags.add(i.flag); s.leg2CompletedAt = s.time;
    emit(s, 'questcomplete', `${s.world.leg2?.title || i.label}: local favor complete. Your return shortcut is open.`);
  }
  if (i.kind === 'switch' && i.flag) {
    const fresh = !s.flags.has(i.flag); s.flags.add(i.flag);
    if (fresh) emit(s, 'switch', `${i.label}: route changed.`);
  }
  const lines = wasComplete && i.doneLines ? i.doneLines : i.lines;
  if (lines?.length) emit(s, 'dialogue', lines.join('\n'));
}
const atop = (p, b, margin = 0.2) => Math.abs(p.x - b.x) <= b.w / 2 + margin && Math.abs(p.z - b.z) <= b.d / 2 + margin;
function moveAxis(p, surfaces, axis, amount) {
  p[axis] += amount;
  const other = axis === 'x' ? 'z' : 'x', size = axis === 'x' ? 'w' : 'd', otherSize = axis === 'x' ? 'd' : 'w';
  const radius = .38, height = p.form === 'standing' ? 1.5 : .7;
  for (const b of surfaces) {
    if (p.y >= b.y - .18 || p.y + height <= b.y - (b.h || 1) + .03) continue;
    if (Math.abs(p[other] - b[other]) >= b[otherSize] / 2 + radius) continue;
    if (Math.abs(p[axis] - b[axis]) >= b[size] / 2 + radius) continue;
    p[axis] = b[axis] + Math.sign(amount || p[axis] - b[axis] || 1) * -(b[size] / 2 + radius);
    p[axis === 'x' ? 'vx' : 'vz'] = 0;
  }
}
export function step(s, input = {}, dt = DT) {
  const p = s.player;
  s.time += dt;
  s.abilityCooldown = Math.max(0, s.abilityCooldown - dt);
  s.bounceCooldown = Math.max(0, s.bounceCooldown - dt);
  s.dashTime = Math.max(0, s.dashTime - dt);
  if (input.recover) { recover(s, 'Manual recovery.'); return; }
  if (input.form) {
    const standingBlocked = activeSurfaces(s).some(b => atop(p, b, .35) && b.y > p.y + .8 && b.y - (b.h || 1) < p.y + 1.5);
    if (p.form === 'standing' || !standingBlocked) {
      p.form = p.form === 'standing' ? 'torso' : 'standing';
      emit(s, 'form', p.form === 'torso' ? 'Torso: faster roll, dough bounce, sand skim.' : 'Standing: precision movement and high jump.');
    }
  }
  if (input.ability && s.abilityCooldown === 0) {
    if (s.world.mechanic === 'sand') {
      if (p.form === 'torso') {
        s.dashTime = .7; s.abilityCooldown = 1.2; s.mechanicUses++;
        emit(s, 'ability', 'Sand surge. Keep moving across the soft ground.');
      } else emit(s, 'hint', 'Collapse to torso before using Sand Surge.');
    } else {
      s.ability = !s.ability; s.abilityCooldown = .2; s.mechanicUses++;
      emit(s, 'ability', `${s.world.abilityName}: ${s.ability ? 'ON' : 'OFF'}.`);
    }
  }
  const surfaces = activeSurfaces(s);
  let ground = surfaces.find(b => b.id === s.groundId && atop(p, b) && Math.abs(p.y - b.y) < .22);
  const magnet = s.world.mechanic === 'magnet' && s.ability && ['metal', 'belt'].includes(ground?.kind);
  let mx = input.x || 0, mz = input.z || 0;
  const length = Math.hypot(mx, mz); if (length > 1) { mx /= length; mz /= length; }
  const moving = Math.hypot(mx, mz) > .05;
  if (moving) p.yaw = Math.atan2(mx, mz);
  let speed = p.form === 'torso' ? 7.2 : 5.5;
  if (magnet) speed = 2.6;
  if (ground?.kind === 'sand' && p.form !== 'torso') speed = 2.3;
  if (s.dashTime > 0) { speed = 11.5; if (!moving) { mx = Math.sin(p.yaw); mz = Math.cos(p.yaw); } }
  const butter = ground?.kind === 'butter';
  const accel = butter ? (moving ? 6 : 2) : p.grounded ? (p.form === 'torso' ? 30 : 42) : 17;
  p.vx = approach(p.vx, mx * speed, accel * dt); p.vz = approach(p.vz, mz * speed, accel * dt);
  if (input.brake) { p.vx = approach(p.vx, 0, 70 * dt); p.vz = approach(p.vz, 0, 70 * dt); }
  s.coyote = p.grounded ? .11 : Math.max(0, s.coyote - dt);
  s.jumpBuffer = input.jump ? .13 : Math.max(0, s.jumpBuffer - dt);
  if (s.jumpBuffer > 0 && s.coyote > 0) {
    p.vy = p.form === 'torso' ? 7.1 : 8.8; p.grounded = false; s.coyote = 0; s.jumpBuffer = 0;
    emit(s, 'jump', '');
  }
  const lowGravity = s.world.mechanic === 'gravity' && s.ability && s.charge > 0;
  if (lowGravity && !p.grounded) {
    s.charge = Math.max(0, s.charge - dt);
    if (!s.charge) { s.ability = false; emit(s, 'hint', 'Gravity allowance spent. Land, switch to normal gravity and refill.'); }
  } else if (p.grounded && !s.ability) s.charge = Math.min(6, s.charge + dt * 3);
  const oldY = p.y;
  p.vy -= (lowGravity ? 7.5 : 23) * dt;
  const carryX = p.grounded && !magnet ? (ground?.vx || 0) : 0;
  const carryZ = p.grounded && !magnet ? (ground?.vz || 0) : 0;
  moveAxis(p, surfaces, 'x', (p.vx + carryX) * dt);
  moveAxis(p, surfaces, 'z', (p.vz + carryZ) * dt);
  p.y += p.vy * dt; p.grounded = false; ground = null;
  for (const b of surfaces) {
    if (atop(p, b) && oldY >= b.y - .18 && p.y <= b.y && p.vy <= 0 && (!ground || b.y > ground.y)) ground = b;
  }
  if (ground) { p.y = ground.y; p.vy = 0; p.grounded = true; }
  // Ceiling collision agrees with the visible underside of each block.
  if (!p.grounded && p.vy > 0) {
    const height = p.form === 'standing' ? 1.5 : .7;
    for (const b of surfaces) {
      const bottom = b.y - (b.h || 1);
      if (atop(p, b) && oldY + height <= bottom && p.y + height >= bottom) { p.y = bottom - height; p.vy = 0; }
    }
  }
  s.groundId = ground?.id || '';
  if (ground?.checkpoint && ground.id !== s.checkpointId && ['stone', 'metal', 'cloud'].includes(ground.kind)) {
    s.checkpoint = { x: ground.x, y: ground.y + .03, z: ground.z };
    s.checkpointId = ground.id; emit(s, 'checkpoint', 'Safe landing recorded. Recovery keeps collected items.');
  }
  if (s.world.mechanic === 'sand') {
    const skim = p.form === 'torso' && Math.hypot(p.vx, p.vz) > 2.2;
    s.sink = clamp(s.sink + (ground?.kind === 'sand' && !skim ? dt / 2.7 : -dt * 1.6), 0, 1);
    s.ruleStatus = ground?.kind === 'sand' ? (skim ? 'SKIMMING: keep your roll moving' : 'SINKING: collapse, move, then surge') : 'Sand: moving torso stays afloat; standing sinks';
    if (s.sink >= 1) { recover(s, 'The burial queue swallowed your ankles.'); return; }
  }
  if (s.world.mechanic === 'magnet') {
    const anchored = s.ability && ground?.kind === 'metal' && Math.hypot(p.vx, p.vz) < .5;
    if (anchored) {
      s.anchorTime = s.anchoredOn === ground.id ? s.anchorTime + dt : dt; s.anchoredOn = ground.id;
      if (s.anchorTime >= 1 && !s.flags.has(ground.id)) { s.flags.add(ground.id); emit(s, 'switch', 'Induction charged. The quality seal is released.'); }
    } else { s.anchorTime = 0; s.anchoredOn = ''; }
    s.ruleStatus = anchored ? `INDUCTION ${Math.min(100, Math.floor(s.anchorTime * 100))}%: hold still` : magnet ? 'CLAMPED: belts cannot carry you; movement is slower' : 'Free-running: belts add to your movement';
  }
  if (s.world.mechanic === 'heat') {
    if (ground && s.bounceCooldown === 0 && ((ground.kind === 'dough' && p.form === 'torso') || (ground.kind === 'steam' && s.ability))) {
      p.vy = ground.bounce || (ground.kind === 'steam' ? 16 : 12); p.grounded = false;
      s.bounceCooldown = .25; s.mechanicUses++; emit(s, 'bounce', ground.kind === 'steam' ? 'Steam lift!' : 'Dough rebound!');
    }
    s.ruleStatus = s.ability ? 'BURNER ON: steam lifts; torso rebounds on dough' : 'BURNER OFF: dough still rebounds in torso form';
  }
  if (s.world.mechanic === 'gravity') s.ruleStatus = lowGravity ? `LOW GRAVITY: ${s.charge.toFixed(1)}s airborne allowance` : 'NORMAL GRAVITY: safe landings refill allowance';
  s.maxY = Math.max(s.maxY, p.y);
  for (const item of s.world.pickups) {
    if (s.collected.has(item.id) || (item.requires && !s.flags.has(item.requires))) continue;
    if (Math.hypot(p.x - item.x, p.z - item.z) < 1.05 && Math.abs(p.y + .75 - item.y) < 1.15) {
      s.collected.add(item.id); emit(s, 'pickup', `${item.label}${item.optional ? ' (optional)' : ''} collected.`);
      if (item.quest && leg2Ready(s) && !leg2Complete(s)) emit(s, 'hint', `Everything for ${s.world.leg2.title} is ready. Return to its quest marker and interact.`);
      else if (!item.quest && !s.complete && readyForGoal(s)) emit(s, 'hint', 'All first-errand items found. Return to the marked goal and interact.');
    }
  }
  if (input.interact) interact(s);
  const b = s.world.bounds;
  if (p.y < (s.world.voidY ?? -12) || p.x < b.minX - 10 || p.x > b.maxX + 10 || p.z < b.minZ - 10 || p.z > b.maxZ + 10) recover(s, 'Missed landing. Back to the last safe platform.');
}
