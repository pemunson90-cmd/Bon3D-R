import { WORLD } from './world.mjs';
import { COPY } from './content.mjs';

export function selectedTask(state, preference = 'auto') {
  if (preference !== 'auto') return preference;
  const f = state.flags;
  return state.scene === 'city' && (state.player.z > 53 || f.quayJob && !f.quayRestored || f.permit && state.completedRides > 0) ? 'quays' : 'postal';
}

export function taskView(state, preference = 'auto') {
  const id = selectedTask(state, preference), f = state.flags;
  const objective = id === 'quays' && COPY.sideObjective ? COPY.sideObjective(state) : COPY.objective(state);
  let targetId;
  if (id === 'quays') targetId = objective.targetId || 'quay_keeper';
  else targetId = f.permit
    ? !state.completedRides ? 'arrival' : !f.lift ? 'roof_lever' : !f.souvenir ? 'souvenir' : 'financial'
    : f.roofMail && f.canalMail ? 'office_in' : f.roofMail ? 'canal_mail' : f.canalMail ? 'roof_mail' : f.job ? 'roof_mail' : 'office_in';
  if (state.scene === 'office') targetId = id === 'postal' && (!f.job || f.roofMail && f.canalMail && !f.permit) ? 'clerk' : 'office_out';
  const find = target => WORLD.interactions.find(item => item.id === target);
  return { id, objective, target: find(targetId), alternate: find(objective.alternateTargetId),
    tags: id === 'quays' ? [['PARCEL', f.quayJob], ['DELIVERED', f.quayDirect || f.quayRelay], ['TOWPATH', f.quayRestored]]
      : [['ROOF', f.roofMail], ['CANAL', f.canalMail], ['CITY PASS', f.permit]],
  };
}

export function drawDistrictMap(canvas, state, task, overview = false) {
  const c = canvas.getContext('2d'), w = canvas.width, h = canvas.height, padding = overview ? 26 : 12;
  const office = WORLD.interactions.find(item => item.id === 'office_in');
  const player = state.scene === 'city' ? state.player : office;
  // The full survey lives in the notebook. The HUD retains useful street detail as the city grows.
  const bounds = overview ? WORLD.bounds : { x0: player.x - 38, x1: player.x + 38, z0: player.z - 38, z1: player.z + 38 };
  const scale = Math.min((w - 2 * padding) / (bounds.x1 - bounds.x0), (h - 2 * padding) / (bounds.z1 - bounds.z0));
  const ox = (w - (bounds.x1 - bounds.x0) * scale) / 2, oz = (h - (bounds.z1 - bounds.z0) * scale) / 2;
  const X = x => ox + (x - bounds.x0) * scale, Z = z => oz + (z - bounds.z0) * scale;
  const rect = b => c.fillRect(X(b.x0), Z(b.z0), (b.x1 - b.x0) * scale, (b.z1 - b.z0) * scale);
  const live = item => (!item.need || state.flags[item.need]) && (!item.unless || !state.flags[item.unless]);
  c.clearRect(0, 0, w, h); c.fillStyle = '#0a1c27'; c.fillRect(0, 0, w, h);
  c.strokeStyle = '#39545b55'; c.lineWidth = .5;
  for (let x = Math.floor(bounds.x0 / 10) * 10; x <= bounds.x1; x += 10) {
    c.beginPath(); c.moveTo(X(x), 0); c.lineTo(X(x), h); c.stroke();
  }
  for (let z = Math.floor(bounds.z0 / 10) * 10; z <= bounds.z1; z += 10) {
    c.beginPath(); c.moveTo(0, Z(z)); c.lineTo(w, Z(z)); c.stroke();
  }
  for (const s of WORLD.surfaces) {
    if (s.scene !== 'city' || !live(s)) continue;
    c.fillStyle = s.y >= 5 ? '#67786d' : s.y < -4 ? '#597981' : s.y < 0 ? '#254c53' : '#3a5355'; rect(s);
  }
  for (const b of WORLD.solids) {
    if (b.scene !== 'city' || !live(b)) continue;
    c.fillStyle = b.unless ? '#c3a164' : '#20373a'; rect(b);
  }
  for (const s of WORLD.surfaces) {
    if (s.scene !== 'city' || s.y < 5 || !live(s)) continue;
    c.fillStyle = '#8f8c77'; rect(s);
  }
  // Bring dry canal corridors back above street footprints in the survey.
  if (player.y < -1 || overview) for (const s of WORLD.surfaces) {
    if (s.scene !== 'city' || !live(s) || !/culvert|underpass|towpath/.test(s.id)) continue;
    c.fillStyle = '#56858a'; rect(s);
  }
  if (overview) for (const d of WORLD.districts) {
    if (d.scene !== 'city' || !state.discovered.includes(d.id)) continue;
    c.fillStyle = '#f0dca6'; c.textAlign = 'center'; c.font = '10px system-ui';
    c.fillText(d.name, X((d.x0 + d.x1) / 2), Z(d.id === 'plaza' ? 7 : (d.z0 + d.z1) / 2));
  }
  c.strokeStyle = '#72bead'; c.lineWidth = overview ? 1.5 : 1; c.setLineDash([3, 4]); c.beginPath();
  WORLD.rail.forEach((p, i) => i ? c.lineTo(X(p.x), Z(p.z)) : c.moveTo(X(p.x), Z(p.z))); c.closePath(); c.stroke(); c.setLineDash([]);
  for (const st of WORLD.stations) {
    c.fillStyle = st.need && !state.flags[st.need] ? '#a17f61' : '#7be0c2'; c.fillRect(X(st.x) - 3, Z(st.z) - 3, 6, 6);
    if (overview) { c.textAlign = 'left'; c.font = '9px system-ui'; c.fillText(st.name, X(st.x) + 7, Z(st.z) + 3); }
  }
  if (office) { c.fillStyle = '#d5b579'; c.fillRect(X(office.x) - 3, Z(office.z) - 3, 6, 6); }
  function goal(target, alternate = false) {
    if (target?.scene !== 'city') return;
    const px = X(target.x), pz = Z(target.z), x = Math.max(8, Math.min(w - 8, px)), z = Math.max(18, Math.min(h - 8, pz));
    c.fillStyle = alternate ? '#bd9fca' : '#ebca83'; c.strokeStyle = c.fillStyle;
    if (px !== x || pz !== z) {
      c.save(); c.translate(x, z); c.rotate(Math.atan2(pz - h / 2, px - w / 2));
      c.beginPath(); c.moveTo(5, 0); c.lineTo(-4, -4); c.lineTo(-4, 4); c.closePath(); c.fill(); c.restore();
    } else {
      c.beginPath(); c.moveTo(x, z - 5); c.lineTo(x + 4, z); c.lineTo(x, z + 5); c.lineTo(x - 4, z); c.closePath();
      alternate ? c.stroke() : c.fill();
    }
  }
  goal(task.target); goal(task.alternate, true);
  if (player) {
    c.save(); c.translate(X(player.x), Z(player.z)); c.rotate(Math.PI - state.player.yaw);
    c.fillStyle = '#fff3c9'; c.strokeStyle = '#0a1923'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, -6); c.lineTo(4, 4); c.lineTo(0, 2); c.lineTo(-4, 4); c.closePath(); c.stroke(); c.fill(); c.restore();
  }
  c.fillStyle = '#a9bbb1'; c.font = '9px system-ui'; c.textAlign = 'right'; c.fillText('N ↑', w - 5, 12);
}
