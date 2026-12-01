// Bounded CPU-only Three scene construction and switch-lifecycle verification.
// This does not initialize a renderer, draw a frame, open a browser or contact a service.
import { createServer } from 'vite';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('.', import.meta.url));
const loader = await createServer({ configFile: false, root, server: { middlewareMode: true }, appType: 'custom' });
const hash = createHash('sha256').update(readFileSync(join(root, 'src/render.ts'))).digest('hex');
const lines = ['Atlas35.3 CPU scene construction and resource lifecycle', `render.ts SHA256 ${hash}`];
let failures = 0;
const check = (ok, label) => { lines.push(`${ok ? 'PASS' : 'FAIL'} ${label}`); if (!ok) failures++; };

class ElementStandIn extends EventTarget {
  style = {};
  children = [];
  parentElement = null;
  className = '';
  textContent = '';
  append(child) { child.parentElement = this; this.children.push(child); }
  replaceChildren(...children) {
    for (const child of this.children) child.parentElement = null;
    this.children = [];
    for (const child of children) this.append(child);
  }
  setPointerCapture() {}
}

try {
  const { View } = await loader.ssrLoadModule('/src/render.ts');
  const { createGame } = await loader.ssrLoadModule('/src/sim.ts');
  const creators = [];
  for (const [file, exported] of [['scareground', 'createScareground'], ['resort', 'createResort'], ['heights', 'createHeights']]) {
    creators.push((await loader.ssrLoadModule(`/src/worlds/${file}.ts`))[exported]);
  }
  const labelRoot = new ElementStandIn();
  const fakeDocument = new EventTarget();
  fakeDocument.querySelector = selector => selector === '#labels' ? labelRoot : null;
  fakeDocument.createElement = () => new ElementStandIn();
  Object.defineProperty(globalThis, 'window', { value: new EventTarget(), configurable: true });
  Object.defineProperty(globalThis, 'document', { value: fakeDocument, configurable: true });
  const view = new View(new ElementStandIn());
  const disposalCounts = new Map();
  let priorObjects = [], priorLabels = [], priorGeometries = [];
  const completedGeometrySets = [];
  const order = [creators[0], creators[1], creators[2], creators[0]];

  for (let visit = 0; visit < order.length; visit++) {
    const world = order[visit]();
    const game = createGame(world);
    view.build(world, game);
    const label = `${world.title} visit ${visit + 1}`;
    if (visit > 0) {
      check(priorGeometries.every(g => disposalCounts.get(g) === 1), `${label}: all prior root geometries disposed exactly once`);
      check(priorObjects.every(obj => obj.parent === null && !view.root.children.includes(obj)), `${label}: no prior root object survives the switch`);
      check(priorLabels.every(node => node.parentElement === null && !labelRoot.children.includes(node)), `${label}: prior labels detached`);
      completedGeometrySets.push(priorGeometries);
    }
    check(view.world === world, `${label}: scene references the current world instance`);
    check(view.meshes.size === world.props.length && world.props.every(p => view.meshes.has(p.id)), `${label}: prop identities match the authored world`);
    check(view.labels.size === world.markers.length && world.markers.every(m => view.labels.has(m.id)), `${label}: marker identities match the authored world`);
    check(labelRoot.children.length === world.markers.length && world.markers.every(m => view.labels.get(m.id).textContent === m.text), `${label}: labels contain the current authored text only`);
    check(view.root.children.length === world.props.length + 2 && [...view.meshes.values()].every(mesh => mesh.parent === view.root), `${label}: root contains terrain, skirt and exactly the current props`);

    const geometryByShape = new Map();
    let sharedByShape = true;
    for (const prop of world.props) {
      const geometry = view.meshes.get(prop.id).geometry;
      if (geometryByShape.has(prop.shape)) sharedByShape &&= geometryByShape.get(prop.shape) === geometry;
      else geometryByShape.set(prop.shape, geometry);
    }
    const propGeometries = new Set([...view.meshes.values()].map(mesh => mesh.geometry));
    check(sharedByShape && propGeometries.size === geometryByShape.size && propGeometries.size <= 5, `${label}: prop geometry sharing is bounded to one buffer per shape, at most five`);

    const terrain = view.root.children[0].geometry;
    const positions = terrain.getAttribute('position');
    const normals = terrain.getAttribute('normal');
    check(positions.count === 91 * 91 && Array.from(positions.array).every(Number.isFinite), `${label}: all 8281 sampled terrain vertices are finite`);
    check(Array.from(normals.array).every(Number.isFinite), `${label}: sampled terrain normals are finite`);
    let terrainMatches = true;
    for (let i = 0; i < positions.count; i++) {
      const expected = world.ground(positions.getX(i), positions.getZ(i));
      if (Math.abs(positions.getY(i) - expected) > 0.0001) { terrainMatches = false; break; }
    }
    check(terrainMatches, `${label}: sampled rendered terrain agrees with collision ground within float precision`);
    const currentGeometries = new Set();
    view.root.traverse(obj => { if (obj.isMesh) currentGeometries.add(obj.geometry); });
    check(currentGeometries.size === propGeometries.size + 2, `${label}: only two additional terrain buffers exist`);
    for (const geometry of currentGeometries) {
      disposalCounts.set(geometry, 0);
      geometry.addEventListener('dispose', () => disposalCounts.set(geometry, disposalCounts.get(geometry) + 1));
    }
    lines.push(`COUNTS ${label}: ${world.props.length} props, ${world.markers.length} labels, ${view.root.children.length} root children, ${propGeometries.size} shared prop geometries, ${currentGeometries.size} total root geometries.`);
    priorObjects = [...view.root.children];
    priorLabels = [...labelRoot.children];
    priorGeometries = [...currentGeometries];
  }
  check(completedGeometrySets.flat().every(g => disposalCounts.get(g) === 1), 'Disposed buffers stay disposed exactly once across all subsequent switches');
  check(priorGeometries.every(g => disposalCounts.get(g) === 0), 'Current scene buffers remain live after construction');
  check(view.renderer === undefined, 'No renderer instance was constructed or initialized');
} catch (error) {
  failures++;
  lines.push(`FAIL ${error.stack ?? error}`);
} finally {
  await loader.close();
  lines.push('LIMIT: CPU scene objects and EventTarget stand-ins only. No renderer init, draw, GPU allocation, browser DOM behavior, screenshots, visual acceptance, FPS, latency or device performance was measured.');
  lines.push(`RESULT ${failures ? 'FAILED' : 'PASSED'}; ${failures} unresolved failure(s).`);
  const out = join(root, 'qa/atlas35.3');
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'scene.txt'), lines.join('\n') + '\n');
  console.log(lines.join('\n'));
  if (failures) process.exitCode = 1;
}
