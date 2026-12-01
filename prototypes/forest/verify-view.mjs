// Bounded CPU-side construction and walk-surface coherence evidence, not a GPU render.
import assert from 'node:assert/strict';
import * as THREE from 'three/webgpu';
import { createWorld } from './world.mjs';
import { createState } from './sim.mjs';
import { terrainHeight, surfacesAt, GROWTH_PATH, RETURN_PATH, CANOPY, ROOT_TUNNEL, PATH_WIDTH, GROVE, GROVE_RETURN_PATH } from './layout.mjs';

const world = createWorld(), state = createState();
const groveOnly = process.argv.includes('--grove-only');
const results = [], ray = new THREE.Raycaster();
const down = new THREE.Vector3(0, -1, 0);
const get = name => {
  const object = world.scene.getObjectByName(name);
  assert.ok(object, `Scene contains ${name}`);
  return object;
};
const refresh = () => { world.update(state, 1 / 60); world.scene.updateMatrixWorld(true); };
refresh();
assert.equal(get('grown-walk-path').visible, false, 'Ungrown route is not shown as a usable bridge');
assert.equal(get('return-walk-path').visible, false, 'Return route is closed before the crown seed');

function probe(name, surface, x, z, label, tolerance = .11) {
  const expected = surfacesAt(x, z, state).filter(s => s.id === surface).map(s => s.y);
  assert.ok(expected.length, `Simulation supports ${label}`);
  ray.set(new THREE.Vector3(x, 40, z), down); ray.near = 0; ray.far = 80;
  const hits = ray.intersectObject(get(name), false);
  assert.ok(hits.length, `Rendered top supports ${label}`);
  const actualY = hits[0].point.y, expectedY = Math.max(...expected), error = Math.abs(actualY - expectedY);
  results.push({ label, x, z, expectedY, renderedY: actualY, error, tolerance });
  assert.ok(error <= tolerance, `${label}: render ${actualY.toFixed(4)} versus sim ${expectedY.toFixed(4)}, error ${error.toFixed(4)} > ${tolerance}`);
}

function probePath(path, name, surface, phase) {
  for (let i = 0; i < path.length; i++) probe(name, surface, path[i].x, path[i].z, `${phase} node ${i}`);
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
    for (const t of [.25, .5, .75]) for (const offset of [0, .65 * PATH_WIDTH / 2]) {
      probe(name, surface, a.x + dx * t - dz / length * offset, a.z + dz * t + dx / length * offset, `${phase} segment ${i} t${t} offset${offset}`);
    }
  }
  for (const [index, neighbor] of [[0, 1], [path.length - 1, path.length - 2]]) {
    const p = path[index], n = path[neighbor], dx = p.x - n.x, dz = p.z - n.z, length = Math.hypot(dx, dz), extension = PATH_WIDTH * .4;
    probe(name, surface, p.x + dx / length * extension, p.z + dz / length * extension, `${phase} round cap ${index}`);
  }
}

if (!groveOnly) {
for (const growth of [.35, .7, 1]) {
  state.growth = growth; state.flags.grown = growth === 1; refresh();
  probePath(GROWTH_PATH, 'grown-walk-path', 'growth', `growth ${growth}`);
}
for (let i = 0; i < 12; i++) {
  const angle = i / 12 * Math.PI * 2;
  for (const radius of [CANOPY.radius, CANOPY.radius + CANOPY.width * .3]) {
    probe('canopy-walk-ring', 'canopy', Math.cos(angle) * radius, Math.sin(angle) * radius, `canopy ${i} r${radius}`);
  }
}
state.flags.canopyReward = true; refresh();
assert.equal(get('return-walk-path').visible, true, 'Reward opens the rendered return route');
probePath(RETURN_PATH, 'return-walk-path', 'return', 'return');
for (const xoff of [-1.2, 0, 1.2]) for (const zoff of [-5.5, 0, 5.5]) {
  probe('root-tunnel', 'root-roof', ROOT_TUNNEL.x + xoff, ROOT_TUNNEL.z + zoff, `root roof ${xoff}/${zoff}`);
}
}

assert.equal(get('grove-return-spur').visible, false, 'Grove bridge is absent before the choice');
for (let i = 0; i < GROVE.rings.length; i++) {
  const object = get(`grove-flight-ring-${i + 1}`), position = object.getWorldPosition(new THREE.Vector3()), def = GROVE.rings[i];
  assert.ok(position.distanceTo(new THREE.Vector3(def.x, def.y, def.z)) < .000001, `Flight ring ${i + 1} center matches simulation`);
  assert.equal(object.children[0].geometry.parameters.radius, def.radius, `Flight ring ${i + 1} aperture matches capture radius`);
}
for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
  probe('grove-bounce-pad', 'ground', GROVE.pad.x + dx, GROVE.pad.z + dz, `springcap ground ${dx}/${dz}`);
}
probe('grove-landing-shelf', 'grove-landing', GROVE.landing.x, GROVE.landing.z, 'grove landing center');
for (let i = 0; i < 8; i++) {
  const angle = i / 8 * Math.PI * 2, radius = GROVE.landing.radius * .8;
  probe('grove-landing-shelf', 'grove-landing', GROVE.landing.x + Math.cos(angle) * radius, GROVE.landing.z + Math.sin(angle) * radius, `grove landing ${i}`);
}
state.flags.groveComplete = true; state.grove.choice = 'bridge'; refresh();
assert.equal(get('grove-return-spur').visible, true, 'Shared bough choice opens visible bridge');
assert.equal(get('grove-memorial-draft').visible, false, 'Bridge choice does not imply a memorial draft');
probePath(GROVE_RETURN_PATH, 'grove-return-spur', 'grove-bridge', 'grove bridge');
state.grove.choice = 'memorial'; refresh();
assert.equal(get('grove-return-spur').visible, false, 'Memorial choice removes bridge support and geometry together');
assert.equal(get('grove-memorial-draft').visible, true, 'Memorial choice shows the active draft');
const npcPosition = get('widow-wicker').getWorldPosition(new THREE.Vector3());
assert.ok(npcPosition.distanceTo(new THREE.Vector3(GROVE.npc.x, terrainHeight(GROVE.npc.x, GROVE.npc.z), GROVE.npc.z)) < .000001, 'Visible bellkeeper shares dialogue location');

let meshes = 0, vertices = 0, nonfiniteVertices = 0;
world.scene.traverse(object => {
  if (!object.isMesh) return;
  meshes++;
  const position = object.geometry.getAttribute('position'); vertices += position.count;
  for (const n of position.array) if (!Number.isFinite(n)) nonfiniteVertices++;
});
assert.equal(nonfiniteVertices, 0, 'Every procedural vertex is finite');
state.player.form = 'torso';
state.player.x = ROOT_TUNNEL.x; state.player.z = ROOT_TUNNEL.z; state.player.y = terrainHeight(state.player.x, state.player.z);
world.update(state, 1 / 60, { gentle: true }); world.scene.updateMatrixWorld(true);
ray.set(new THREE.Vector3(state.player.x, 10, state.player.z), down);
assert.equal(ray.intersectObject(get('root-tunnel'), false).length, 0, 'Faded tunnel yields camera raycasts while player is inside');

console.log(JSON.stringify({
  kind: 'CPU Three.js scene and downward raycast evidence',
  scope: groveOnly ? 'grove expansion only; original 129 surface probes reused from prior evidence' : 'original loop and grove expansion',
  observedGPU: false,
  meshes, vertices, nonfiniteVertices,
  terrainTriangles: world.stats.terrainTriangles,
  walkSurfaceProbes: results.length,
  maximumSurfaceError: Math.max(...results.map(r => r.error)),
  results,
}, null, 2));
