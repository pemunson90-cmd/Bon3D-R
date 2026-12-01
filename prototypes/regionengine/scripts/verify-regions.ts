// Bounded geometry/content evidence. This does not render or measure a GPU.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CHUNK_SIZE, type ChunkData, type Point, type Prop } from '../src/contracts.ts';
import { REGIONS, buildChunk, chunkKey, heightAt, regionById, protectedRoutes } from '../src/regions.ts';

const chunks = new Map<string, ChunkData>();
const counts = { regions: REGIONS.length, chunks: 0, sharedVertices: 0, heightSamples: 0,
  pickups: 0, portals: 0, repeatHashes: 0, protectedRouteProps: 0, terrainBytes: 0, tasks: 0, taskStages: 0, gatedPortals: 0, sameRegionPortals: 0 };
let maxHeightError = 0;
const contentHash = createHash('sha256');
function hash(chunk: ChunkData): string {
  const result = createHash('sha256');
  for (const array of [chunk.positions, chunk.colors, chunk.indices]) {
    result.update(new Uint8Array(array.buffer, array.byteOffset, array.byteLength));
  }
  result.update(JSON.stringify({ props: chunk.props, portals: chunk.portals, pickups: chunk.pickups }));
  return result.digest('hex');
}
function vec(array: Float32Array, index: number): number[] { return [...array.subarray(index * 3, index * 3 + 3)]; }
function distanceToSegment(point: Point, a: Point, b: Point): number {
  const dx = b.x - a.x, dz = b.z - a.z;
  const square = dx * dx + dz * dz;
  const t = square ? Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.z - a.z) * dz) / square)) : 0;
  return Math.hypot(point.x - a.x - dx * t, point.z - a.z - dz * t);
}
// Ground-level footprint bounds from the existing candidate renderer primitives.
// Tree crowns and tower roofs are overhead, not ground obstructions.
function footprint(prop: Prop): number {
  return ({ tree: .55, tower: Math.hypot(1.3, 1.2), rock: 1.3, mushroom: 1.3,
    arch: Math.hypot(1.6, .4), crate: Math.hypot(.7, .65) }[prop.kind]) * prop.scale;
}

const globalPickups = new Set<string>(), globalPortals = new Set<string>();
const taskIds = new Set<string>(), rewardFlags = new Set(REGIONS.flatMap(region => region.task ? [region.task.rewardFlag] : []));
for (const region of REGIONS) {
  if (region.task) {
    const task = region.task, bound = (region.radius + .5) * CHUNK_SIZE - 2;
    assert(!taskIds.has(task.id), `Duplicate task ID ${task.id}`); taskIds.add(task.id); counts.tasks++;
    assert.equal(task.stages.length, 3, 'Three-stage task route');
    for (const stage of task.stages) {
      assert(Math.abs(stage.x) < bound && Math.abs(stage.z) < bound, `${task.id} stage outside walkable bounds`);
      assert(stage.form === 'torso' || stage.form === 'upright', 'Explicit visible form condition');
      assert(Number.isFinite(heightAt(region, stage.x, stage.z))); counts.taskStages++;
    }
  }
  const pickupCounts = new Map(region.pickups.map(item => [item.id, 0]));
  const portalCounts = new Map(region.portals.map(item => [item.id, 0]));
  for (const pickup of region.pickups) {
    assert(!globalPickups.has(pickup.id), `Duplicate pickup ID ${pickup.id}`); globalPickups.add(pickup.id);
  }
  for (const portal of region.portals) {
    assert(!globalPortals.has(portal.id), `Duplicate portal ID ${portal.id}`); globalPortals.add(portal.id);
    const target = regionById(portal.target), bound = (target.radius + .5) * CHUNK_SIZE;
    assert(Math.abs(portal.arrival.x) < bound && Math.abs(portal.arrival.z) < bound, `${portal.id} arrival outside target`);
    assert(target.portals.some(back => back.target === region.id), `${portal.id} lacks a return route`);
    for (const other of target.portals) assert(Math.hypot(portal.arrival.x - other.x, portal.arrival.z - other.z) > 3,
      `${portal.id} arrives inside another portal`);
    if (portal.requires) { assert(rewardFlags.has(portal.requires), `${portal.id} has no task grant`); counts.gatedPortals++; }
    if (portal.target === region.id) { assert(Math.hypot(portal.x - portal.arrival.x, portal.z - portal.arrival.z) > CHUNK_SIZE * 2); counts.sameRegionPortals++; }
  }
  for (let cz = -region.radius; cz <= region.radius; cz++) for (let cx = -region.radius; cx <= region.radius; cx++) {
    const chunk = buildChunk(region, cx, cz);
    chunks.set(chunk.key, chunk); counts.chunks++; counts.terrainBytes += chunk.bytes;
    assert.equal(chunk.bytes, chunk.positions.byteLength + chunk.colors.byteLength + chunk.indices.byteLength);
    const firstHash = hash(chunk); assert.equal(hash(buildChunk(region, cx, cz)), firstHash, `${chunk.key} is nondeterministic`);
    contentHash.update(chunk.key + ':' + firstHash + '\n'); counts.repeatHashes++;
    for (const pickup of chunk.pickups) pickupCounts.set(pickup.id, (pickupCounts.get(pickup.id) ?? 0) + 1);
    for (const portal of chunk.portals) portalCounts.set(portal.id, (portalCounts.get(portal.id) ?? 0) + 1);
    for (let triangle = 0; triangle < chunk.indices.length; triangle += 3) {
      const a = vec(chunk.positions, chunk.indices[triangle]);
      const b = vec(chunk.positions, chunk.indices[triangle + 1]);
      const c = vec(chunk.positions, chunk.indices[triangle + 2]);
      const upward = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
      assert(upward > 0, `${chunk.key} has downward triangle`);
      for (const weights of [[1 / 3, 1 / 3, 1 / 3], [.1, .2, .7]]) {
        const point = a.map((v, axis) => v * weights[0] + b[axis] * weights[1] + c[axis] * weights[2]);
        const error = Math.abs(heightAt(region, point[0], point[2]) - point[1]);
        maxHeightError = Math.max(maxHeightError, error); counts.heightSamples++;
        assert(error < 0.000002, `${chunk.key} simulation/render height differs by ${error}`);
      }
    }
    for (const prop of chunk.props) {
      for (const [from, to] of protectedRoutes(region)) {
        assert(distanceToSegment(prop, from, to) - footprint(prop) > .75,
          `${chunk.key} scenery overlaps a protected task, arrival or interaction route`);
      }
      assert(Math.hypot(prop.x - region.spawn.x, prop.z - region.spawn.z) - footprint(prop) > .75,
        `${chunk.key} scenery overlaps spawn`);
      for (const pickup of region.pickups) assert(Math.hypot(prop.x - pickup.x, prop.z - pickup.z) - footprint(prop) > .75,
        `${chunk.key} scenery overlaps pickup ${pickup.id}`);
      counts.protectedRouteProps++;
    }
  }
  for (const [id, count] of pickupCounts) assert.equal(count, 1, `${id} must be owned by exactly one chunk`);
  for (const [id, count] of portalCounts) assert.equal(count, 1, `${id} must be owned by exactly one chunk`);
  counts.pickups += pickupCounts.size; counts.portals += portalCounts.size;
}
for (const chunk of chunks.values()) {
  const east = chunks.get(chunkKey(chunk.region, chunk.cx + 1, chunk.cz));
  const south = chunks.get(chunkKey(chunk.region, chunk.cx, chunk.cz + 1));
  for (let i = 0; i < 13; i++) {
    if (east) {
      assert.deepEqual(vec(chunk.positions, i * 13 + 12), vec(east.positions, i * 13), `${chunk.key} east position seam`);
      assert.deepEqual(vec(chunk.colors, i * 13 + 12), vec(east.colors, i * 13), `${chunk.key} east color seam`);
      counts.sharedVertices++;
    }
    if (south) {
      assert.deepEqual(vec(chunk.positions, 12 * 13 + i), vec(south.positions, i), `${chunk.key} south position seam`);
      assert.deepEqual(vec(chunk.colors, 12 * 13 + i), vec(south.colors, i), `${chunk.key} south color seam`);
      counts.sharedVertices++;
    }
  }
}
for (const start of REGIONS) {
  const visited = new Set<string>(), pending = [start.id];
  while (pending.length) {
    const id = pending.pop()!; if (visited.has(id)) continue; visited.add(id);
    pending.push(...regionById(id).portals.filter(portal => !portal.requires).map(portal => portal.target));
  }
  assert.equal(visited.size, REGIONS.length, `Ungated graph not fully reachable from ${start.id}`);
}
assert.equal(REGIONS.length, 12); assert.equal(counts.tasks, 12); assert.equal(counts.pickups, 30);
assert(counts.chunks >= 300 && counts.chunks <= 700); assert(counts.sameRegionPortals >= 1);
const result = {
  status: 'passed', scope: 'Candidate region geometry, deterministic data, graph and interaction ownership',
  counts, maxHeightErrorMetres: maxHeightError, contentSha256: contentHash.digest('hex'),
  limitations: ['No GPU rendering or browser observations', 'No physical touch, audio or controller observations',
    'Protected routes cover spawn, portals, pickups, incoming arrivals and task stage chains; scenery remains non-colliding'],
};
const directory = new URL('../evidence/', import.meta.url); mkdirSync(directory, { recursive: true });
writeFileSync(new URL('regions-v02.json', directory), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ ...result, evidence: fileURLToPath(new URL('regions-v02.json', directory)) }, null, 2));
