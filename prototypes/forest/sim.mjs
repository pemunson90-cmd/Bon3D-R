import { SPAWN, TREE, ROOT_TUNNEL, CANOPY, OBJECTS, SPORES, STREAM_DRAFT, EXTENT, terrainHeight, surfacesAt, inRootTunnel } from './layout.mjs';

export const SAVE_VERSION = 1;
export const FIXED_STEP = 1 / 60;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const groundObject = (p) => ({ ...p, y: p.y ?? terrainHeight(p.x, p.z) });
const approach = (a, b, n) => a < b ? Math.min(a + n, b) : Math.max(a - n, b);
export function createState() {
  return {
    version: SAVE_VERSION, time: 0,
    player: { ...SPAWN, y: terrainHeight(SPAWN.x, SPAWN.z), vx: 0, vy: 0, vz: 0, yaw: Math.PI, grounded: true, form: 'upright', gliding: false, surface: 'ground' },
    weight: { ...groundObject(OBJECTS.weight), carried: false, surface: 'ground' },
    vane: 0, plateActive: false, growth: 0, growing: false,
    flags: { grown: false, canopyReward: false, returned: false, rootVisited: false, canopyVisited: false },
    spores: [], events: [], message: 'The roots remember the way. Follow the amber trail down to the hollow log.', messageTime: 7,
    checkpoint: 'home', steps: 0, jumpBuffer: 0, coyote: 0.1, fallPeak: 0,
  };
}
function emit(s, type, text) {
  s.events.push({ type, ...(text ? { text } : {}) });
  if (text) { s.message = text; s.messageTime = 4.5; }
}
function near(s, p, radius = 2.3) {
  const y = p.y ?? terrainHeight(p.x, p.z);
  return dist(s.player, p) < radius && Math.abs(s.player.y - y) < 2;
}
function reachableWeightSurface(s, x, z, feetY, tolerance = 0.65) {
  return surfacesAt(x, z, s).filter(surface => Math.abs(surface.y - feetY) <= tolerance)
    .sort((a, b) => b.y - a.y)[0] ?? null;
}
function putWeight(s, p, support = null) {
  const floor = support ?? { y: terrainHeight(p.x, p.z), id: 'ground' };
  s.weight.x = p.x; s.weight.z = p.z; s.weight.y = floor.y;
  s.weight.carried = false; s.weight.surface = floor.id;
}
function scalePressed(s) {
  const plateY = terrainHeight(OBJECTS.plate.x, OBJECTS.plate.z);
  const stone = !s.weight.carried && dist(s.weight, OBJECTS.plate) < 1.45 && Math.abs(s.weight.y - plateY) < 0.5;
  const body = s.player.grounded && dist(s.player, OBJECTS.plate) < 1.3 && Math.abs(s.player.y - plateY) < 0.45;
  return stone || body;
}
export function getPrompt(s) {
  if (near(s, OBJECTS.reward, 2.6) && !s.flags.canopyReward) return { id: 'reward', text: 'Gather the crown seed' };
  if (s.weight.carried) {
    if (!s.player.grounded) return { id: 'carry-air', text: 'Land before setting down the seedstone' };
    if (near(s, OBJECTS.plate, 2.5)) return { id: 'place', text: 'Set seedstone on the root scale' };
    return { id: 'drop', text: 'Set down seedstone' };
  }
  if (near(s, OBJECTS.seed, 2.7) && !s.flags.grown) {
    if (s.growing) return { id: 'growing', text: 'The vine stair is growing' };
    if (!s.plateActive) return { id: 'seed-blocked', text: 'Nursery needs weight on the root scale' };
    if (s.vane !== 1) return { id: 'seed-blocked', text: 'Nursery needs the wind vane turned toward it' };
    return { id: 'grow', text: 'Wake the vine stair' };
  }
  if (near(s, s.weight, 2.15)) return { id: 'pickup', text: 'Carry seedstone' };
  if (near(s, OBJECTS.vane, 2.6)) return { id: 'vane', text: s.vane ? 'Turn wind toward the stream' : 'Turn wind toward the nursery' };
  if (near(s, OBJECTS.plate, 2.5)) return { id: 'plate', text: s.plateActive ? 'Root scale holds the nursery shutter open' : 'Bring the seedstone here to hold the shutter open' };
  if (near(s, OBJECTS.home, 3) && s.flags.canopyReward && !s.flags.returned) return { id: 'return', text: 'Plant the crown seed at the trailhead' };
  return null;
}
export function getObjective(s) {
  if (s.flags.returned) return 'Loop complete. Explore both routes and gather the six wandering spores.';
  if (s.flags.canopyReward) return 'Follow the new east bough down. Plant the crown seed at the trailhead.';
  if (s.flags.grown) return 'Climb the vine stair. Circle the canopy to the crown seed on the north bough.';
  if (s.growing) return 'Watch the vine stair grow, then climb toward the canopy.';
  if (!s.plateActive) return 'Carry the fallen seedstone onto the root scale in the northwest nursery.';
  if (!s.vane) return 'Turn the wind vane toward the nursery.';
  return 'Wake the nursery seed. Weight and wind can grow a new route.';
}
function interact(s) {
  const prompt = getPrompt(s);
  if (!prompt) return;
  switch (prompt.id) {
    case 'pickup': s.weight.carried = true; emit(s, 'pickup', 'Seedstone carried. Set it on the copper root scale.'); break;
    case 'place': putWeight(s, OBJECTS.plate); emit(s, 'drop', 'The seedstone holds the shutter open.'); break;
    case 'drop': {
      const p = s.player;
      const target = { x: p.x + Math.sin(p.yaw) * 1.2, z: p.z + Math.cos(p.yaw) * 1.2 };
      if (Math.hypot(target.x, target.z) < TREE.radius + 0.6) { target.x = p.x; target.z = p.z; }
      let support = reachableWeightSurface(s, target.x, target.z, p.y);
      if (!support) {
        // An edge is not a request to teleport the stone to the ground far below.
        target.x = p.x; target.z = p.z;
        support = reachableWeightSurface(s, target.x, target.z, p.y);
      }
      if (support) { putWeight(s, target, support); emit(s, 'drop', 'Seedstone set down on this route.'); }
      else emit(s, 'hint', 'Find level footing before setting down the seedstone.');
      break;
    }
    case 'vane': s.vane = 1 - s.vane; emit(s, 'vane', s.vane ? 'Wind now feeds the nursery. The stream draft rests.' : 'Wind now rises beside the stream.'); break;
    case 'grow': s.growing = true; emit(s, 'growth', 'Weight holds the shutter. Wind wakes the seed. A path takes root.'); break;
    case 'reward': s.flags.canopyReward = true; s.checkpoint = 'canopy'; emit(s, 'reward', 'Crown seed gathered. The east bough unfurls a route home.'); break;
    case 'return': s.flags.returned = true; s.checkpoint = 'home'; emit(s, 'return', 'A fallen thing becomes a beginning. The forest loop is complete.'); break;
    case 'seed-blocked': case 'plate': case 'carry-air': emit(s, 'hint', prompt.text); break;
  }
}
function recover(s, why = 'Returned to safe roots. Your discoveries remain.') {
  const target = s.checkpoint === 'canopy' && s.flags.canopyReward ? OBJECTS.reward : s.checkpoint === 'nursery' ? { x: -13, z: -17 } : SPAWN;
  Object.assign(s.player, groundObject(target), { vx: 0, vy: 0, vz: 0, grounded: true, gliding: false, surface: target.y ? 'canopy' : 'ground' });
  if (s.weight.carried) putWeight(s, OBJECTS.weight);
  s.plateActive = scalePressed(s);
  s.jumpBuffer = 0; s.coyote = 0.1; s.fallPeak = s.player.y;
  emit(s, 'recover', why);
}
function horizontalCollision(s, oldX, oldZ) {
  const p = s.player, r = 0.42, d = Math.hypot(p.x, p.z);
  if (d < TREE.radius + r) {
    const angle = Math.atan2(p.x || oldX || 1, p.z || oldZ);
    p.x = Math.sin(angle) * (TREE.radius + r); p.z = Math.cos(angle) * (TREE.radius + r);
  }
  if (p.form === 'upright' && inRootTunnel(p.x, p.z, r)) {
    const base = terrainHeight(p.x, p.z);
    if (p.y < base + ROOT_TUNNEL.ceiling + 0.1) {
      p.x = oldX; p.z = oldZ; p.vx = 0; p.vz = 0;
      if (s.messageTime < 1) { s.message = 'Collapse into torso form to roll through the hollow log, or walk around.'; s.messageTime = 2; }
    }
  }
  p.x = clamp(p.x, -EXTENT + 1, EXTENT - 1); p.z = clamp(p.z, -EXTENT + 1, EXTENT - 1);
}
export function step(s, input = {}, dt = FIXED_STEP) {
  dt = clamp(Number.isFinite(dt) ? dt : FIXED_STEP, 0, 1 / 20);
  s.events = []; s.time += dt; s.steps++; s.messageTime = Math.max(0, s.messageTime - dt);
  const p = s.player;
  if (input.recover) { recover(s); return s; }
  if (input.form) {
    if (p.form === 'torso' && inRootTunnel(p.x, p.z) && p.y < terrainHeight(p.x, p.z) + ROOT_TUNNEL.ceiling) emit(s, 'hint', 'The hollow log is too low to stand. Roll out first.');
    else { p.form = p.form === 'torso' ? 'upright' : 'torso'; emit(s, 'form', p.form === 'torso' ? 'Torso: quick rolling and low root passages.' : 'Upright: precise steps, higher jump and leaf glide.'); }
  }
  if (input.interact) interact(s);
  const wasPlate = s.plateActive;
  s.plateActive = scalePressed(s);
  if (s.plateActive !== wasPlate) emit(s, 'plate', s.plateActive ? 'Root scale pressed. Nursery shutter open.' : 'Root scale released.');
  if (s.growing) {
    s.growth = Math.min(1, s.growth + dt / 3.4);
    if (s.growth >= 1) { s.growing = false; s.flags.grown = true; emit(s, 'grown', 'The vine stair holds. Climb to the high green road.'); }
  }
  if (!s.weight.carried && s.weight.surface === 'growth') {
    const support = surfacesAt(s.weight.x, s.weight.z, s).filter(surface => surface.id === 'growth')
      .sort((a, b) => Math.abs(a.y - s.weight.y) - Math.abs(b.y - s.weight.y))[0];
    if (support) s.weight.y = support.y;
  }
  let mx = Number.isFinite(input.mx) ? input.mx : 0, mz = Number.isFinite(input.mz) ? input.mz : 0;
  const mag = Math.hypot(mx, mz); if (mag > 1) { mx /= mag; mz /= mag; }
  const speed = s.weight.carried ? 3.2 : p.form === 'torso' ? 7.6 : 5.3;
  const accel = p.grounded ? (p.form === 'torso' ? 23 : 39) : 13;
  const braking = p.form === 'torso' ? 13 : 40;
  p.vx = approach(p.vx, mx * speed, (mag > 0.05 ? accel : braking) * dt);
  p.vz = approach(p.vz, mz * speed, (mag > 0.05 ? accel : braking) * dt);
  if (mag > 0.05) p.yaw = Math.atan2(mx, mz);
  if (input.jump) s.jumpBuffer = 0.13; else s.jumpBuffer = Math.max(0, s.jumpBuffer - dt);
  s.coyote = p.grounded ? 0.11 : Math.max(0, s.coyote - dt);
  if (s.jumpBuffer > 0 && s.coyote > 0) {
    p.vy = p.form === 'torso' ? 6.4 : 8.6; p.grounded = false; s.coyote = 0; s.jumpBuffer = 0; emit(s, 'jump');
  }
  const oldX = p.x, oldZ = p.z, oldY = p.y, wasGrounded = p.grounded;
  p.x += p.vx * dt; p.z += p.vz * dt;
  horizontalCollision(s, oldX, oldZ);
  const streamDraft = s.vane === 0 && dist(p, STREAM_DRAFT) < STREAM_DRAFT.radius && p.y < STREAM_DRAFT.ceiling;
  p.gliding = p.form === 'upright' && !p.grounded && (p.vy < 0 || streamDraft) && !!input.jumpHeld && !s.weight.carried;
  p.inUpdraft = streamDraft && p.gliding;
  if (streamDraft && p.gliding) p.vy = Math.min(4.8, p.vy + dt * 28);
  else p.vy -= (p.gliding ? 5 : 22) * dt;
  if (p.gliding && !streamDraft) p.vy = Math.max(p.vy, -2.1);
  p.y += p.vy * dt;
  // The hollow root is a real low passage, including its ceiling and walkable roof.
  const tunnelGround = terrainHeight(p.x, p.z);
  if (p.form === 'torso' && inRootTunnel(p.x, p.z) && oldY < tunnelGround + ROOT_TUNNEL.ceiling) {
    const ceilingFeet = tunnelGround + ROOT_TUNNEL.ceiling - (s.weight.carried ? 1.08 : 0.82);
    if (p.y > ceilingFeet) { p.y = ceilingFeet; p.vy = Math.min(0, p.vy); }
  }
  const candidates = surfacesAt(p.x, p.z, s);
  let floor = null;
  for (const surface of candidates) {
    const reachable = surface.y <= oldY + (wasGrounded ? 0.65 : 0.08);
    if (reachable && p.y <= surface.y + (wasGrounded ? 0.65 : 0.02) && (p.vy <= 0 || wasGrounded) && (!floor || surface.y > floor.y)) floor = surface;
  }
  p.grounded = !!floor;
  if (floor) {
    p.y = floor.y; p.vy = 0; p.surface = floor.id;
    if (!wasGrounded) emit(s, 'land');
    s.fallPeak = p.y;
  } else { p.surface = 'air'; s.fallPeak = Math.max(s.fallPeak, p.y); }
  if (inRootTunnel(p.x, p.z) && p.form === 'torso' && p.y < terrainHeight(p.x, p.z) + 1.3) s.flags.rootVisited = true;
  if (p.y > 9.5 && Math.abs(Math.hypot(p.x, p.z) - CANOPY.radius) < 3 && p.grounded) s.flags.canopyVisited = true;
  if (p.grounded && p.y < 3 && dist(p, { x: -13, z: -17 }) < 7 && s.checkpoint === 'home') s.checkpoint = 'nursery';
  if (s.weight.carried) {
    s.weight.x = p.x + Math.sin(p.yaw) * 0.8; s.weight.z = p.z + Math.cos(p.yaw) * 0.8;
    // Weight y is its bottom, matching the rendered 0.98 m stone. Keep low carries under the root roof.
    s.weight.y = p.y + (p.form === 'torso' ? 0.1 : 0.85);
  }
  for (const spore of SPORES) {
    if (!s.spores.includes(spore.id) && near(s, spore, 1.15)) { s.spores.push(spore.id); emit(s, 'spore', `Wandering spore ${s.spores.length} / ${SPORES.length}`); }
  }
  if (!Number.isFinite(p.x + p.y + p.z) || p.y < -15) recover(s);
  return s;
}
export function serialize(s) {
  return { version: SAVE_VERSION, flags: { ...s.flags }, spores: [...s.spores], vane: s.vane, growth: s.growth, weight: { ...s.weight }, checkpoint: s.checkpoint, time: s.time };
}
export function restore(data) {
  const s = createState();
  if (!data || data.version !== SAVE_VERSION) return s;
  for (const key of Object.keys(s.flags)) s.flags[key] = data.flags?.[key] === true;
  // Completion implies the route prerequisite. Saves never strand a player on missing branches.
  if (s.flags.returned) s.flags.canopyReward = true;
  if (s.flags.canopyReward) s.flags.grown = true;
  s.growth = s.flags.grown ? 1 : clamp(Number(data.growth) || 0, 0, 1);
  s.growing = s.growth > 0 && s.growth < 1;
  s.vane = data.vane === 1 ? 1 : 0;
  s.spores = SPORES.filter(p => Array.isArray(data.spores) && data.spores.includes(p.id)).map(p => p.id);
  s.time = Number.isFinite(data.time) ? Math.max(0, data.time) : 0;
  s.checkpoint = ['nursery', 'canopy'].includes(data.checkpoint) ? data.checkpoint : 'home';
  if (data.weight && !data.weight.carried && Number.isFinite(data.weight.x + data.weight.z)
    && Math.abs(data.weight.x) < EXTENT && Math.abs(data.weight.z) < EXTENT
    && Math.hypot(data.weight.x, data.weight.z) > TREE.radius + 0.5) {
    // Accept an elevated save only when it rests on a real surface in the restored layout.
    const support = Number.isFinite(data.weight.y)
      ? reachableWeightSurface(s, data.weight.x, data.weight.z, data.weight.y, 0.12) : null;
    putWeight(s, data.weight, support);
  }
  s.plateActive = scalePressed(s);
  recover(s, 'Trail restored. Your grown paths and discoveries remain.');
  return s;
}
