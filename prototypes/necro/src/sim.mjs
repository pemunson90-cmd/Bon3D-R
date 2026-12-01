import { WORLD, surfaceBase } from './world.mjs';
import { COPY } from './content.mjs';

// Independent atlas-2 fixture. These movement values and civic events are not canon.
export const SIM_VERSION = 'necro-district-transit-1';
export const TUNE = Object.freeze({
  radius: 0.42, standingHeight: 1.8, torsoHeight: 0.76,
  legsSpeed: 6.2, torsoSpeed: 8.8, gravity: 23, jumpSpeed: 10,
  wingJumpSpeed: 8.4, glideFall: 2.3, glideSeconds: 3, railSpeed: 19,
});
const FLAGS = ['job', 'roofMail', 'canalMail', 'permit', 'lift', 'souvenir',
  'quayJob', 'quayParcel', 'quayDirect', 'quayRelay', 'quayRestored', 'quayToken'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const finite = n => typeof n === 'number' && Number.isFinite(n);
const copyPoint = p => ({ scene: p.scene || 'city', x: p.x, y: p.y, z: p.z });
const height = p => p.form === 'torso' ? TUNE.torsoHeight : TUNE.standingHeight;
const live = (item, flags) => (!item.need || flags[item.need]) && (!item.unless || !flags[item.unless]);
const inside = (x, z, r, padding = 0) => x >= r.x0 - padding && x <= r.x1 + padding && z >= r.z0 - padding && z <= r.z1 + padding;

function event(state, name) {
  state.events.push(name);
  if (state.events.length > 64) state.events.shift();
}
function say(state, message, seconds = 4.5) {
  state.toast = message;
  state.toastTime = seconds;
}
function surfaceHeight(s, x, z) {
  if (!s.ramp) return s.y;
  const axis = s.ramp.axis;
  const start = axis === 'x' ? s.x0 : s.z0;
  const end = axis === 'x' ? s.x1 : s.z1;
  return s.ramp.from + (s.ramp.to - s.ramp.from) * clamp(((axis === 'x' ? x : z) - start) / (end - start), 0, 1);
}

/** Highest currently usable support no higher than maxY. Returned y is sampled on ramps. */
export function surfaceAt(scene, x, z, maxY = Infinity, flags = {}) {
  let found = null;
  for (const s of WORLD.surfaces) {
    if (s.scene !== scene || !live(s, flags) || !inside(x, z, s, 0.025)) continue;
    const y = surfaceHeight(s, x, z);
    if (y <= maxY + 0.001 && (!found || y > found.y)) found = { ...s, y };
  }
  // Solid props are visible landing surfaces too, not hollow boxes on the way down.
  for (const s of WORLD.solids) {
    if (s.gate || s.scene !== scene || !live(s, flags) || !inside(x, z, s, 0.025)) continue;
    if (s.y1 <= maxY + 0.001 && (!found || s.y1 > found.y)) found = { ...s, y: s.y1 };
  }
  return found;
}
function colliders(state) {
  return WORLD.solids.filter(s => s.scene === state.scene && live(s, state.flags));
}
// Clip each linear wedge to the part too high to step onto at the current feet height.
// The resulting rectangle is exact for these axis-aligned ramps, including tall sides.
function surfaceObstructions(scene, flags, point, stepAllowance = 0.4) {
  const blocked = [];
  for (const s of WORLD.surfaces) {
    if (s.scene !== scene || !live(s, flags)) continue;
    const bottom = surfaceBase(s);
    const top = s.ramp ? Math.max(s.ramp.from, s.ramp.to) : s.y;
    const threshold = point.y + stepAllowance;
    if (top <= threshold || point.y + TUNE.standingHeight <= bottom + 0.015) continue;
    const volume = { id: s.id, x0: s.x0, x1: s.x1, z0: s.z0, z1: s.z1, y0: bottom, y1: top };
    if (s.ramp && s.ramp.from !== s.ramp.to) {
      const { axis, from, to } = s.ramp;
      const start = s[axis + '0'], end = s[axis + '1'];
      const cut = clamp(start + (threshold - from) / (to - from) * (end - start), start, end);
      if (to > from) volume[axis + '0'] = cut;
      else volume[axis + '1'] = cut;
    }
    if (volume.x1 > volume.x0 && volume.z1 > volume.z0) blocked.push(volume);
  }
  return blocked;
}
function overlapsSolid(point, form, solids, margin = 0) {
  const radius = TUNE.radius + margin;
  const h = form === 'torso' ? TUNE.torsoHeight : TUNE.standingHeight;
  return solids.some(s => {
    if (point.y >= s.y1 - 0.02 || point.y + h <= s.y0 + 0.02) return false;
    const cx = clamp(point.x, s.x0, s.x1), cz = clamp(point.z, s.z0, s.z1);
    return Math.hypot(point.x - cx, point.z - cz) < radius - 0.001;
  });
}
function validCheckpoint(point, flags) {
  if (!point || !['city', 'office'].includes(point.scene) || !['x', 'y', 'z'].every(k => finite(point[k]))) return false;
  const financial = WORLD.districts.find(d => d.id === 'financial');
  if (point.scene === 'city' && !flags.permit && financial && inside(point.x, point.z, financial)) return false;
  const support = surfaceAt(point.scene, point.x, point.z, point.y + 0.15, flags);
  if (!support || Math.abs(support.y - point.y) > 0.2) return false;
  const solids = WORLD.solids.filter(s => s.scene === point.scene && live(s, flags));
  return !overlapsSolid(point, 'legs', solids.concat(surfaceObstructions(point.scene, flags, point)), 0.08);
}

export function createState(saved = null) {
  if (typeof saved === 'string') {
    try { saved = JSON.parse(saved); } catch { saved = null; }
  }
  const accepted = !!saved && saved.prototype === SIM_VERSION && saved.version === 1;
  const flags = Object.fromEntries(FLAGS.map(k => [k, accepted && saved.flags?.[k] === true]));
  // A permit is a civic completion state, not an independently forgeable partial objective.
  if (flags.permit) { flags.job = true; flags.roofMail = true; flags.canalMail = true; }
  // The parcel is handed over once. Existing v1 saves simply acquire false defaults.
  if (flags.quayDirect || flags.quayRelay) {
    flags.quayJob = true; flags.quayParcel = false;
    if (flags.quayDirect && flags.quayRelay) flags.quayRelay = false;
  } else if (flags.quayRestored) flags.quayRestored = false;
  if (flags.quayParcel) flags.quayJob = true;
  const fallback = copyPoint(WORLD.spawn);
  const checkpoint = accepted && validCheckpoint(saved.checkpoint, flags) ? copyPoint(saved.checkpoint) : fallback;
  const state = {
    player: { x: checkpoint.x, y: checkpoint.y, z: checkpoint.z, vx: 0, vy: 0, vz: 0, yaw: Math.PI,
      grounded: true, form: 'legs', jumpCount: 0, glideTime: 0, gliding: false, coyote: 0.12, jumpBuffer: 0 },
    scene: checkpoint.scene, flags,
    discovered: accepted && Array.isArray(saved.discovered) ? [...new Set(saved.discovered.filter(id => WORLD.districts.some(d => d.id === id)))] : [],
    district: '', checkpoint, time: accepted && finite(saved.playTime) ? Math.max(0, saved.playTime) : 0,
    dialogue: null, menu: null, ride: null, toast: '', toastTime: 0, events: [],
    completedRides: accepted && Number.isInteger(saved.completedRides) ? clamp(saved.completedRides, 0, 9999) : 0,
    recoveries: 0, paused: false, interactionCooldown: 0, transition: 0, station: null,
  };
  updateDistrict(state, false);
  return state;
}

export function serialize(state) {
  return {
    prototype: SIM_VERSION, version: 1,
    flags: Object.fromEntries(FLAGS.map(k => [k, state.flags[k] === true])),
    discovered: [...state.discovered], checkpoint: copyPoint(state.checkpoint),
    completedRides: state.completedRides, playTime: Math.round(state.time * 100) / 100,
  };
}

function stopPlayer(state) {
  const p = state.player;
  p.vx = 0; p.vy = 0; p.vz = 0; p.gliding = false; p.jumpBuffer = 0;
}
function moveTo(state, destination, save = true) {
  state.scene = destination.scene || 'city';
  Object.assign(state.player, { x: destination.x, y: destination.y, z: destination.z,
    grounded: true, jumpCount: 0, glideTime: 0, coyote: 0.12 });
  stopPlayer(state);
  if (finite(destination.yaw)) state.player.yaw = destination.yaw;
  if (overlapsSolid(state.player, 'legs', colliders(state).concat(surfaceObstructions(state.scene, state.flags, state.player)))) state.player.form = 'torso';
  if (save && validCheckpoint(copyPoint(destination), state.flags)) {
    state.checkpoint = copyPoint(destination);
    event(state, 'save');
  }
  state.transition = 0.4;
  updateDistrict(state);
}

export function resetToSafe(state) {
  if (!validCheckpoint(state.checkpoint, state.flags)) state.checkpoint = copyPoint(WORLD.spawn);
  state.dialogue = null; state.menu = null; state.ride = null; state.station = null;
  moveTo(state, state.checkpoint, false);
  state.recoveries++;
  say(state, 'Municipal retrieval. Your letters and shortcuts are safe.');
  event(state, 'recover');
}

function updateDistrict(state, notify = true) {
  const p = state.player;
  const district = WORLD.districts.find(d => d.scene === state.scene && live(d, state.flags) && inside(p.x, p.z, d)
    && ((d.minY ?? d.y0) == null || p.y >= (d.minY ?? d.y0))
    && ((d.maxY ?? d.y1) == null || p.y <= (d.maxY ?? d.y1)));
  if (!district) return;
  state.district = district.id;
  if (state.discovered.includes(district.id)) return;
  state.discovered.push(district.id);
  if (notify) {
    const intro = (COPY.districts || COPY.districtIntros || {})[district.id];
    const detail = typeof intro === 'string' ? intro : intro?.detail;
    say(state, `${district.name}${detail ? ' | ' + detail : ''}`, 5);
    event(state, 'discover'); event(state, 'save');
  }
}

function isCollected(state, item) {
  return (item.id === 'roof_mail' && state.flags.roofMail)
    || (item.id === 'canal_mail' && state.flags.canalMail)
    || (item.id === 'souvenir' && state.flags.souvenir)
    || (item.id === 'quay_token' && state.flags.quayToken);
}
function inReach(state, item) {
  if (item.scene !== state.scene) return false;
  const p = state.player;
  return Math.hypot(item.x - p.x, item.z - p.z) <= (item.radius || 2.5)
    && Math.abs(item.y - p.y) <= (item.verticalRadius || 1.45);
}

export function nearestInteraction(state) {
  if (state.ride || state.dialogue || state.menu || state.paused) return null;
  return WORLD.interactions.filter(item => inReach(state, item) && !isCollected(state, item))
    .sort((a, b) => Math.hypot(a.x - state.player.x, a.z - state.player.z)
      - Math.hypot(b.x - state.player.x, b.z - state.player.z))[0] || null;
}
function textFor(state, id, fallback) {
  const value = (COPY.dialogue || COPY.npcs || {})[id];
  const lines = typeof value === 'function' ? value(state) : value;
  return Array.isArray(lines) && lines.length ? lines.map(String) : fallback;
}
function talk(state, item, fallback) {
  state.dialogue = { title: item.label, lines: textFor(state, item.id, fallback) };
  stopPlayer(state);
  event(state, 'talk');
}

export function dismiss(state) {
  state.dialogue = null; state.menu = null; state.station = null;
  state.interactionCooldown = 0.2;
}

export function interact(state, id = null) {
  if (state.paused || state.ride) return false;
  if (state.dialogue || state.menu) { dismiss(state); return true; }
  if (state.interactionCooldown > 0) return false;
  const item = id ? WORLD.interactions.find(i => i.id === id) : nearestInteraction(state);
  if (!item || !inReach(state, item)) {
    say(state, 'Move closer to a marked resident, door or service.');
    return false;
  }
  state.interactionCooldown = 0.25;
  if (item.need && !state.flags[item.need]) {
    say(state, item.need === 'permit' ? 'The district opens when both mislaid letters reach the Dead Letter Office.'
      : item.need === 'lift' ? 'Release the lift from the rooftop first. The long stair is west of the plaza.'
      : item.need === 'quayRestored' ? 'Deliver the keeper\'s parcel, then turn the quay valve to restore this shortcut and station.'
      : 'This service is not ready yet.');
    event(state, 'locked');
    return false;
  }
  if (item.id === 'office_in' || item.id === 'office_out') {
    const destination = WORLD.doors[item.id];
    if (!destination) { say(state, 'This doorway is awaiting inspection.'); return false; }
    moveTo(state, destination);
    say(state, item.id === 'office_in' ? 'Dead Letter Office | Take a number. Any century will do.' : 'Back to the city.');
    event(state, 'door');
    return true;
  }
  if (item.id === 'clerk') {
    state.flags.job = true;
    if (state.flags.roofMail && state.flags.canalMail && !state.flags.permit) {
      state.flags.permit = true;
      say(state, 'Delivery complete! Financial Crypt bridge and Franken Line stop are open.', 7);
      event(state, 'unlock');
    }
    talk(state, item, state.flags.permit
      ? ['Both letters delivered. The Financial Crypt crossing is clear, and your pass now works at its station.', 'The city is bigger than this shift. Come back when you need your bearings.']
      : ['Two letters missed their delivery. One is on the north roof; the other fell to the canal walk.', 'The west stair reaches the roof. Fold into your torso for the canal service duct.', 'Bring both back and I can clear the Financial Crypt crossing.']);
    state.checkpoint = copyPoint({ ...WORLD.doors.office_in, scene: 'office' });
    event(state, 'save');
    return true;
  }
  if (item.id === 'roof_mail' || item.id === 'canal_mail') {
    const key = item.id === 'roof_mail' ? 'roofMail' : 'canalMail';
    if (state.flags[key]) { say(state, 'That letter is already in your ribs.'); return false; }
    state.flags[key] = true;
    say(state, state.flags.roofMail && state.flags.canalMail
      ? 'Both letters recovered. Return to the clerk inside the Dead Letter Office.'
      : item.id === 'roof_mail' ? 'Roof letter recovered. The other is down on the canal walk.' : 'Canal letter recovered. The other is on the north roof.', 6);
    event(state, 'pickup'); event(state, 'save');
    return true;
  }
  if (item.id === 'roof_lever') {
    const fresh = !state.flags.lift;
    state.flags.lift = true;
    const lower = WORLD.interactions.find(i => i.id === 'roof_lift');
    const landing = item.to || { scene: 'city', x: item.x, y: item.y, z: item.z + 1.7 };
    if (validCheckpoint(copyPoint(landing), state.flags)) state.checkpoint = copyPoint(landing);
    say(state, fresh ? 'Roof lift released. A permanent shortcut now connects the plaza and rooftops.'
      : lower ? 'The lift is ready. Use its lower call post or the rooftop return post.' : 'The roof shortcut is already open.', 6);
    event(state, fresh ? 'unlock' : 'talk'); event(state, 'save');
    return true;
  }
  if (item.id === 'roof_lift' || item.id === 'roof_down' || item.kind === 'lift') {
    if (!state.flags.lift) { say(state, 'Release the rooftop lever to bring this lift into service.'); return false; }
    const upper = WORLD.interactions.find(i => i.id === 'roof_lever');
    const lower = WORLD.interactions.find(i => i.id === 'roof_lift');
    const destination = item.to || (item.id === 'roof_down'
      ? { scene: 'city', x: lower?.x || -31, y: lower?.y || 0, z: (lower?.z || -8) + 1.5 }
      : { scene: 'city', x: upper?.x || -31, y: upper?.y || 6, z: (upper?.z || -18) + 1.7 });
    moveTo(state, destination);
    say(state, 'Postal lift | Knees optional.');
    event(state, 'door');
    return true;
  }
  if (item.id === 'souvenir') {
    if (state.flags.souvenir) return false;
    state.flags.souvenir = true;
    talk(state, item, ['A brass first-shift token. Someone scratched: STILL ON PROBATION.', 'Keepsake saved. No extra body part, just a small piece of this city.']);
    event(state, 'pickup'); event(state, 'save');
    return true;
  }
  if (item.id === 'quay_keeper') {
    state.flags.quayJob = true;
    if (!state.flags.quayDirect && !state.flags.quayRelay) {
      const fresh = !state.flags.quayParcel;
      state.flags.quayParcel = true;
      if (fresh) {
        say(state, 'A parcel for the night clinic. Carry it to the upper nurse or hand it to the lower ferry relay.', 7);
        event(state, 'pickup');
      }
    }
    talk(state, item, state.flags.quayRestored
      ? ['The crossing is working and the train calls here again. You can take either way home.']
      : state.flags.quayDirect || state.flags.quayRelay
        ? ['The parcel is on its way. Turn the lower quay valve to reopen the crossing and Franken Line stop.']
        : ['The clinic needs this parcel. You can carry it to the nurse on the upper walk, or leave it with the ferry relay below.', 'Both routes count. The delivery clears our night-shift valve order.']);
    const landing = copyPoint(item.checkpoint || { ...state.player, scene: state.scene });
    if (validCheckpoint(landing, state.flags)) state.checkpoint = landing;
    event(state, 'save');
    return true;
  }
  if (item.id === 'quay_nurse' || item.id === 'quay_ferryman') {
    const direct = item.id === 'quay_nurse';
    const alreadyDelivered = state.flags.quayDirect || state.flags.quayRelay;
    if (state.flags.quayJob && state.flags.quayParcel && !alreadyDelivered) {
      state.flags[direct ? 'quayDirect' : 'quayRelay'] = true;
      state.flags.quayParcel = false;
      say(state, direct
        ? 'Parcel delivered to the clinic. The lower quay valve is now cleared for use.'
        : 'Parcel accepted by the ferry relay. The lower quay valve is now cleared for use.', 7);
      event(state, 'pickup'); event(state, 'save');
    }
    talk(state, item, !state.flags.quayDirect && !state.flags.quayRelay
      ? ['The quay keeper has a parcel for the clinic. Ask at the ward entrance first.']
      : alreadyDelivered
        ? ['The first handover is recorded. No need to deliver the same parcel twice.', 'The lower quay valve opens the crossing and local train stop.']
        : direct
          ? ['Received, thank you. The clinic keeps its own night shift. Your valve clearance is ready below.']
          : ['I can take it from here. The clinic receives its parcel and you can open the lower quay crossing.']);
    return true;
  }
  if (item.id === 'quay_valve') {
    if (!state.flags.quayDirect && !state.flags.quayRelay) {
      talk(state, item, ['The night-shift clearance is still pending. Deliver the keeper\'s parcel to the upper nurse or the lower ferry relay first.']);
      event(state, 'locked');
      return true;
    }
    const fresh = !state.flags.quayRestored;
    state.flags.quayRestored = true;
    const landing = copyPoint(item.checkpoint || { ...state.player, scene: state.scene });
    if (validCheckpoint(landing, state.flags)) state.checkpoint = landing;
    talk(state, item, ['Quay crossing restored. The canal shortcut and fourth Franken Line stop are open.', 'The ward keeps the repair for your next visit.']);
    say(state, fresh ? 'Quay crossing restored! The lower shortcut and fourth Franken Line stop are open.' : 'The quay crossing and station are already running.', 7);
    event(state, fresh ? 'unlock' : 'talk'); event(state, 'save');
    return true;
  }
  if (item.id === 'quay_token') {
    if (state.flags.quayToken) { say(state, 'The quay token is already tucked safely into your ribs.'); return false; }
    state.flags.quayToken = true;
    talk(state, item, ['A worn quay token. A small keepsake from another part of the city.']);
    event(state, 'pickup'); event(state, 'save');
    return true;
  }
  if (item.kind === 'station') {
    state.menu = 'transit'; state.station = item.id;
    stopPlayer(state);
    if (validCheckpoint(copyPoint(item), state.flags)) state.checkpoint = copyPoint(item);
    event(state, 'save'); event(state, 'station');
    return true;
  }
  talk(state, item, item.lines || ['The city carries on, one small errand at a time.']);
  return true;
}

function railData() {
  const points = WORLD.rail;
  const distances = [0];
  for (let i = 1; i <= points.length; i++) {
    const a = points[i - 1], b = points[i % points.length];
    distances.push(distances.at(-1) + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z));
  }
  return { points, distances, length: distances.at(-1) };
}
function stationDistance(station, rail) {
  if (Number.isInteger(station.railIndex) && station.railIndex < rail.points.length) return rail.distances[station.railIndex];
  let best = { distance: Infinity, along: 0 };
  for (let i = 0; i < rail.points.length; i++) {
    const a = rail.points[i], b = rail.points[(i + 1) % rail.points.length];
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const len2 = dx * dx + dy * dy + dz * dz;
    const t = clamp(((station.x - a.x) * dx + (station.y - a.y) * dy + (station.z - a.z) * dz) / (len2 || 1), 0, 1);
    const dist = Math.hypot(station.x - a.x - dx * t, station.y - a.y - dy * t, station.z - a.z - dz * t);
    if (dist < best.distance) best = { distance: dist, along: rail.distances[i] + Math.sqrt(len2) * t };
  }
  return best.along;
}
function sampleRail(distance, rail) {
  const wrapped = ((distance % rail.length) + rail.length) % rail.length;
  let index = rail.distances.findIndex((d, i) => i > 0 && d >= wrapped) - 1;
  if (index < 0) index = rail.points.length - 1;
  const a = rail.points[index], b = rail.points[(index + 1) % rail.points.length];
  const t = clamp((wrapped - rail.distances[index]) / (rail.distances[index + 1] - rail.distances[index] || 1), 0, 1);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t,
    yaw: Math.atan2(b.x - a.x, b.z - a.z) };
}

export function chooseDestination(state, id) {
  if (state.paused || state.ride || state.menu !== 'transit' || !state.station) return false;
  const from = WORLD.stations.find(s => s.id === state.station);
  const to = WORLD.stations.find(s => s.id === id);
  if (!from || !to || !inReach(state, { ...from, radius: 3 })) { say(state, 'Board at a Franken Line stop first.'); return false; }
  if (from.id === to.id) { say(state, 'You are already at this stop. Choose another destination.'); return false; }
  if (to.need && !state.flags[to.need]) {
    say(state, to.need === 'quayRestored'
      ? 'The Quays stop opens after the clinic parcel is delivered and the lower quay valve is turned.'
      : 'Financial Crypt service opens after the two-letter delivery.');
    return false;
  }
  const rail = railData();
  if (!rail.length) { say(state, 'Track inspection has delayed this service.'); return false; }
  const start = stationDistance(from, rail), end = stationDistance(to, rail);
  const forward = ((end - start) % rail.length + rail.length) % rail.length;
  const backward = rail.length - forward;
  const direction = forward <= backward ? 1 : -1;
  const totalDistance = Math.min(forward, backward);
  const position = sampleRail(start, rail);
  state.ride = { from: from.id, to: to.id, fromName: from.name, toName: to.name, elapsed: 0,
    duration: totalDistance / TUNE.railSpeed + 1.2, start, direction, distance: 0, totalDistance,
    progress: 0, ...position };
  state.menu = null; state.dialogue = null;
  stopPlayer(state);
  Object.assign(state.player, { ...position, y: position.y + 0.55, grounded: false });
  say(state, `Franken Line to ${to.name}. Mind the gap between lives.`, 5);
  event(state, 'ride-start');
  return true;
}
function updateRide(state, dt) {
  const r = state.ride, rail = railData();
  r.elapsed += dt;
  // Smooth acceleration and braking; finite travel still follows the physical line.
  const t = clamp(r.elapsed / r.duration, 0, 1);
  const edge = 0.1;
  const normalized = t < edge ? (t * t) / (2 * edge) : t > 1 - edge
    ? 1 - edge - (1 - t) * (1 - t) / (2 * edge) : t - edge / 2;
  r.progress = clamp(normalized / (1 - edge), 0, 1);
  r.distance = r.totalDistance * r.progress;
  const p = sampleRail(r.start + r.distance * r.direction, rail);
  if (r.direction < 0) p.yaw += Math.PI;
  Object.assign(r, p);
  Object.assign(state.player, p, { y: p.y + 0.55 });
  if (t >= 1) {
    const target = WORLD.stations.find(s => s.id === r.to);
    state.ride = null; state.station = null;
    moveTo(state, target);
    state.completedRides++;
    state.interactionCooldown = 0.5;
    say(state, `${target.name}. Doors open. Your return train is always available.`, 5);
    event(state, 'ride-end'); event(state, 'save');
  }
}

function moveAxis(state, axis, amount, solids) {
  const p = state.player;
  const previous = p[axis];
  p[axis] += amount;
  const other = axis === 'x' ? 'z' : 'x';
  const obstacles = solids.concat(surfaceObstructions(state.scene, state.flags, p, p.grounded ? 0.4 : 0.03));
  for (const s of obstacles) {
    if (p.y >= s.y1 - 0.03 || p.y + height(p) <= s.y0 + 0.015) continue;
    const nearestOther = clamp(p[other], s[other + '0'], s[other + '1']);
    const offset = Math.abs(p[other] - nearestOther);
    if (offset >= TUNE.radius) continue;
    const extent = Math.sqrt(TUNE.radius ** 2 - offset ** 2);
    const minimum = s[axis + '0'] - extent, maximum = s[axis + '1'] + extent;
    if (p[axis] > minimum && p[axis] < maximum) {
      // A small step down can start this sweep inside the previous ramp's margin.
      // Resolve that shallow overlap to its nearest face, never across the whole box.
      if (previous <= minimum) p[axis] = minimum - 0.001;
      else if (previous >= maximum) p[axis] = maximum + 0.001;
      else p[axis] = previous - minimum <= maximum - previous ? minimum - 0.001 : maximum + 0.001;
      p[axis === 'x' ? 'vx' : 'vz'] = 0;
    }
  }
}

function movement(state, input, dt) {
  const p = state.player, solids = colliders(state);
  if (input.form) {
    if (p.form === 'torso' && overlapsSolid(p, 'legs', solids.concat(surfaceObstructions(state.scene, state.flags, p)))) say(state, 'Low ceiling. Roll clear before standing.');
    else { p.form = p.form === 'legs' ? 'torso' : 'legs'; p.gliding = false; event(state, 'form'); }
  }
  let mx = finite(input.moveX) ? clamp(input.moveX, -1, 1) : 0;
  let mz = finite(input.moveZ) ? clamp(input.moveZ, -1, 1) : 0;
  const magnitude = Math.hypot(mx, mz);
  if (magnitude > 1) { mx /= magnitude; mz /= magnitude; }
  const speed = input.brake ? 2.3 : p.form === 'torso' ? TUNE.torsoSpeed : TUNE.legsSpeed;
  const acceleration = p.grounded ? (p.form === 'torso' ? 10 : 18) : 7;
  const response = 1 - Math.exp(-(magnitude > 0.05 ? acceleration : input.brake ? 28 : p.form === 'torso' ? 6 : 20) * dt);
  p.vx += (mx * speed - p.vx) * response;
  p.vz += (mz * speed - p.vz) * response;
  if (Math.hypot(p.vx, p.vz) > 0.15) p.yaw = Math.atan2(p.vx, p.vz);
  p.coyote = p.grounded ? 0.12 : Math.max(0, p.coyote - dt);
  p.jumpBuffer = input.jump ? 0.13 : Math.max(0, p.jumpBuffer - dt);
  if (p.jumpBuffer > 0 && (p.grounded || p.coyote > 0 || (p.form === 'legs' && input.jump && p.jumpCount < 2))) {
    const groundJump = p.grounded || p.coyote > 0;
    p.vy = groundJump ? TUNE.jumpSpeed : TUNE.wingJumpSpeed;
    p.jumpCount = groundJump ? 1 : 2;
    p.grounded = false; p.coyote = 0; p.jumpBuffer = 0;
    event(state, groundJump ? 'jump' : 'wing');
  }
  const beforeY = p.y;
  const wasGrounded = p.grounded;
  // Two small horizontal sweeps keep fast rolls from crossing narrow gates.
  const pieces = Math.max(1, Math.ceil(Math.hypot(p.vx, p.vz) * dt / 0.22));
  for (let i = 0; i < pieces; i++) {
    moveAxis(state, 'x', p.vx * dt / pieces, solids);
    moveAxis(state, 'z', p.vz * dt / pieces, solids);
    if (p.grounded) {
      const walkSupport = surfaceAt(state.scene, p.x, p.z, p.y + 0.4, state.flags);
      if (walkSupport && p.y - walkSupport.y <= 0.6) p.y = walkSupport.y;
      else p.grounded = false;
    }
  }
  p.gliding = !p.grounded && p.form === 'legs' && !!input.jumpHeld && p.vy < 0 && p.glideTime < TUNE.glideSeconds;
  if (!p.grounded) {
    p.vy -= TUNE.gravity * dt;
    if (p.gliding) { p.vy = Math.max(-TUNE.glideFall, p.vy); p.glideTime += dt; }
    const previousY = p.y;
    p.y += p.vy * dt;
    for (const s of solids) {
      if (!inside(p.x, p.z, s, TUNE.radius * 0.65)) continue;
      if (p.vy > 0 && previousY + height(p) <= s.y0 + 0.02 && p.y + height(p) >= s.y0) {
        p.y = s.y0 - height(p) - 0.015; p.vy = 0;
      }
    }
    for (const s of WORLD.surfaces) {
      if (s.scene !== state.scene || !live(s, state.flags) || !inside(p.x, p.z, s, TUNE.radius * 0.65)) continue;
      const bottom = surfaceBase(s);
      if (p.vy > 0 && previousY + height(p) <= bottom + 0.02 && p.y + height(p) >= bottom) {
        p.y = bottom - height(p) - 0.015; p.vy = 0;
      }
    }
    const floor = surfaceAt(state.scene, p.x, p.z, Math.max(previousY, beforeY) + (wasGrounded ? 0.4 : 0.04), state.flags);
    if (floor && p.vy <= 0 && p.y <= floor.y && previousY >= floor.y - 0.12) {
      const drop = p.vy;
      p.y = floor.y; p.vy = 0; p.grounded = true; p.jumpCount = 0; p.glideTime = 0; p.gliding = false;
      if (drop < -4) event(state, 'land');
    }
  } else { p.vy = 0; p.jumpCount = 0; p.glideTime = 0; p.gliding = false; }
  const bounds = WORLD.bounds;
  if (state.scene === 'city' && (p.x < bounds.x0 - 4 || p.x > bounds.x1 + 4 || p.z < bounds.z0 - 4 || p.z > bounds.z1 + 4)
    || p.y < -11 || ![p.x, p.y, p.z].every(finite)) resetToSafe(state);
}

export function step(state, input = {}, delta = 1 / 60) {
  if (!finite(delta) || delta <= 0) return state;
  const dt = Math.min(delta, 1 / 20);
  state.toastTime = Math.max(0, state.toastTime - dt);
  state.transition = Math.max(0, state.transition - dt);
  state.interactionCooldown = Math.max(0, state.interactionCooldown - dt);
  if (state.paused) return state;
  if (state.dialogue || state.menu) {
    if (input.interact && state.interactionCooldown <= 0) dismiss(state);
    return state;
  }
  state.time += dt;
  if (state.ride) { updateRide(state, dt); return state; }
  if (input.interact) {
    interact(state);
    if (state.dialogue || state.menu || state.transition > 0.2) return state;
  }
  movement(state, input, dt);
  updateDistrict(state);
  return state;
}
