// Isolated exploration-camera experiment. No game runtime imports.
const CAM_EPS = 1e-7;
const camClamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const camMix = (a, b, k) => a + (b - a) * k;
const camCopy = p => ({ x: p.x, y: p.y, z: p.z });
const camDistance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const camPoint = (a, b, t) => ({ x: camMix(a.x, b.x, t), y: camMix(a.y, b.y, t), z: camMix(a.z, b.z, t) });
const camInside = (p, b, pad) => p.x > b.min.x - pad && p.x < b.max.x + pad
  && p.y > b.min.y - pad && p.y < b.max.y + pad && p.z > b.min.z - pad && p.z < b.max.z + pad;

/** A conservative sphere test using boxes expanded by padding. */
export function pointBlocked(p, boxes, padding = 0) {
  return boxes.some(box => camInside(p, box, padding));
}

/** Continuous segment versus expanded axis-aligned boxes. t is in [0, 1]. */
export function segmentHit(a, b, boxes, padding = 0) {
  let result = null;
  for (const box of boxes) {
    let enter = 0, leave = 1, normal = { x: 0, y: 0, z: 0 }, miss = false;
    for (const axis of ['x', 'y', 'z']) {
      const delta = b[axis] - a[axis], lo = box.min[axis] - padding, hi = box.max[axis] + padding;
      if (Math.abs(delta) < CAM_EPS) {
        if (a[axis] < lo || a[axis] > hi) { miss = true; break; }
        continue;
      }
      let near = (lo - a[axis]) / delta, far = (hi - a[axis]) / delta;
      let sign = -1;
      if (near > far) { [near, far] = [far, near]; sign = 1; }
      if (near > enter) { enter = near; normal = { x: 0, y: 0, z: 0 }; normal[axis] = sign; }
      leave = Math.min(leave, far);
      if (enter > leave) { miss = true; break; }
    }
    if (!miss && leave >= 0 && enter <= 1 && (!result || enter < result.t)) {
      result = { t: Math.max(0, enter), id: box.id, normal };
    }
  }
  return result;
}

function camBoomEnd(pivot, yaw, pitch, distance) {
  const horizontal = Math.cos(pitch) * distance;
  return { x: pivot.x - Math.sin(yaw) * horizontal, y: pivot.y + Math.sin(pitch) * distance,
    z: pivot.z - Math.cos(yaw) * horizontal };
}

// A target near a wall may touch its expanded volume. Permit exiting that margin
// only when moving away from the actual wall. Never ignore an actual solid overlap.
function camBoomBoxes(pivot, end, boxes, radius) {
  return boxes.filter(box => {
    if (!camInside(pivot, box, radius) || camInside(pivot, box, 0)) return true;
    const nearest = ['x', 'y', 'z'].flatMap(axis => [
      { axis, sign: -1, depth: pivot[axis] - (box.min[axis] - radius) },
      { axis, sign: 1, depth: box.max[axis] + radius - pivot[axis] }
    ]).sort((a, b) => a.depth - b.depth)[0];
    return (end[nearest.axis] - pivot[nearest.axis]) * nearest.sign <= 0;
  });
}

function camReach(pivot, yaw, pitch, distance, boxes, radius) {
  const end = camBoomEnd(pivot, yaw, pitch, distance);
  const hit = segmentHit(pivot, end, camBoomBoxes(pivot, end, boxes, radius), radius);
  return { distance: hit ? Math.max(0, distance * hit.t - 0.035) : distance, hit };
}

export function createCamera(mode = 'recovery') {
  return { mode, position: { x: 0, y: 3, z: -5 }, target: { x: 0, y: 1.1, z: 0 },
    distance: 5, obstruction: null, status: 'open', sideAngle: 0, blocked: false,
    visibility: 1, clearance: 0.26, safetyReset: false,
    _ready: false, _obstructedFor: 0, _clearFor: 0, _holdFor: 0, _wantedSide: 0,
    _lastPose: null };
}

/**
 * Both modes consume the same pose and orientation intent. Recovery changes only
 * camera placement, never player heading or the meaning of movement input.
 * aspect/fov guard the actual near plane, with a conservative minimum sphere.
 */
export function stepCamera(state, pose, intent, obstacles, options = {}, dt = 1 / 60) {
  dt = camClamp(Number.isFinite(dt) ? dt : 1 / 60, 0, 0.1);
  const desiredDistance = camClamp(options.distance ?? 5.4, 2.4, 8);
  const aspect = camClamp(options.aspect ?? 1.6, 0.35, 4);
  const fov = camClamp(options.fov ?? 62, 40, 100);
  const near = 0.08;
  const planeRadius = near * Math.sqrt(1 + Math.tan(fov * Math.PI / 360) ** 2 * (1 + aspect ** 2)) + 0.025;
  const radius = Math.max(camClamp(options.radius ?? 0.26, 0.14, 0.65), planeRadius);
  const strength = camClamp(options.recoveryStrength ?? 1, 0, 1);
  const returnSpeed = camClamp(options.returnSpeed ?? 2.5, 0.5, 8);
  const yaw = Number.isFinite(intent.yaw) ? intent.yaw : 0;
  const pitch = camClamp(Number.isFinite(intent.pitch) ? intent.pitch : 0.3, -0.12, 0.95);
  const target = { x: pose.x, y: pose.y + 1.1, z: pose.z };
  const teleported = !state._ready || (state._lastPose && camDistance(pose, state._lastPose) > 3);
  if (teleported) {
    state.sideAngle = 0; state._wantedSide = 0; state._clearFor = 0;
    state._holdFor = 0; state._obstructedFor = 0; state.distance = desiredDistance;
  }
  const straight = camReach(target, yaw, pitch, desiredDistance, obstacles, radius);
  const isObstructed = straight.distance < desiredDistance - 0.12;
  state._obstructedFor = isObstructed ? state._obstructedFor + dt : 0;
  state._clearFor = isObstructed ? 0 : state._clearFor + dt;
  state._holdFor = Math.max(0, state._holdFor - dt);
  const recovery = state.mode === 'recovery' && strength > 0;

  if (recovery && isObstructed && state._obstructedFor > 0.12) {
    const maxSide = 50 * Math.PI / 180 * strength;
    const candidates = [0, -0.24, 0.24, -0.48, 0.48, -0.72, 0.72, -1, 1].map(s => s * maxSide);
    const currentReach = camReach(target, yaw + state._wantedSide, pitch, desiredDistance, obstacles, radius);
    let chosen = state._wantedSide;
    let bestScore = currentReach.distance - Math.abs(chosen) * 0.72;
    for (const side of candidates) {
      const sample = camReach(target, yaw + side, pitch, desiredDistance, obstacles, radius);
      const switchingSides = side * state._wantedSide < 0;
      const score = sample.distance - Math.abs(side) * 0.72 - (switchingSides ? 0.65 : 0);
      // A new side needs meaningful clearance, not a tiny numerical improvement.
      if (score > bestScore + 0.42 && (state._holdFor === 0 || currentReach.distance < 1.15)) {
        bestScore = score; chosen = side;
      }
    }
    if (Math.abs(chosen - state._wantedSide) > 0.001) { state._wantedSide = chosen; state._holdFor = 0.5; }
  } else if (!recovery || state._clearFor > 0.55) state._wantedSide = 0;

  // Bound angular velocity rather than snapping to a newly discovered candidate.
  const sideDelta = state._wantedSide - state.sideAngle;
  const sideRate = Math.abs(state._wantedSide) < Math.abs(state.sideAngle) ? 0.55 * returnSpeed : 1.05;
  state.sideAngle += camClamp(sideDelta, -sideRate * dt, sideRate * dt);
  if (!recovery) state.sideAngle = 0;
  const selected = camReach(target, yaw + state.sideAngle, pitch, desiredDistance, obstacles, radius);
  const extending = selected.distance > state.distance;
  const canExtend = !recovery || state._clearFor > 0.28 || Math.abs(state.sideAngle) > 0.04;
  if (!extending || teleported) state.distance = selected.distance;
  else if (canExtend) state.distance += (selected.distance - state.distance) * (1 - Math.exp(-returnSpeed * dt));
  state.distance = Math.min(state.distance, selected.distance);
  let position = camBoomEnd(target, yaw + state.sideAngle, pitch, state.distance);
  let safetyReset = false;

  // Final continuous travel guard. Angular smoothing alone can cut a corner.
  // A freshly safe radial boom is still required if a moving subject rounds a wall.
  if (recovery && !teleported && segmentHit(state.position, position, obstacles, radius)) {
    let safe = null;
    for (let i = 15; i >= 0; i--) {
      const point = camBoomEnd(target, yaw + state.sideAngle, pitch, state.distance * i / 16);
      if (!pointBlocked(point, obstacles, radius)
        && !segmentHit(state.position, point, obstacles, radius)
        && !segmentHit(target, point, obstacles, 0.035)) { safe = point; break; }
    }
    if (safe) { position = safe; state.distance = camDistance(target, safe); }
    else safetyReset = true;
  }

  // Additional sightline samples cover the torso rather than a single centre ray.
  const subjectSamples = [target, { x: pose.x, y: pose.y + 0.45, z: pose.z },
    { x: pose.x, y: pose.y + 1.6, z: pose.z }];
  const visible = subjectSamples.filter(sample => !segmentHit(position, sample, obstacles, 0.02)).length;
  state.position = position;
  state.target = target;
  state.clearance = radius;
  state.obstruction = straight.hit?.id ?? null;
  state.blocked = isObstructed;
  state.visibility = visible / subjectSamples.length;
  state.safetyReset = safetyReset;
  state.status = pointBlocked(position, obstacles, radius) ? 'no clearance'
    : safetyReset ? 'safety retract'
    : recovery && Math.abs(state.sideAngle) > 0.04 ? (state._wantedSide === 0 ? 'returning' : 'side recovery')
    : isObstructed ? 'boom retracted'
    : state.distance < desiredDistance - 0.15 ? 'returning' : 'open';
  state._lastPose = camCopy(pose);
  state._ready = true;
  return state;
}
