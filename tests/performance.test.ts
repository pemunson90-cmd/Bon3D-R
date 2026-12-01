// Differential CPU evidence adapted from candidate 509d943. GPU timing is outside this check.
import { createHash, writeFileSync, env } from '../scripts/performance-io.mjs';
import { expect, it, vi } from 'vitest';
import * as THREE from 'three/webgpu';
import { Batcher } from '../src/render/batch';
import { Effects } from '../src/render/effects';
import { Batcher as PreviousBatcher } from './fixtures/render-before-performance/batch';
import { Effects as PreviousEffects } from './fixtures/render-before-performance/effects';
import { Baker } from '../src/render/bake';
import { buildLevel } from '../src/sim/level';
import { buildSkirts, dressWorld, moodLights } from '../src/render/scenery';

vi.mock('../src/render/textures', () => ({
  ATLAS: { soft: 0, hard: 1, heart: 2, star: 3, bone: 4, ring: 5, leaf: 6, puff: 7, cols: 4, rows: 2 },
  particleAtlas: () => new THREE.Texture(), blobTexture: () => new THREE.Texture(),
}));

const results: Record<string, unknown> = {};
function record(name: string, value: unknown) {
  results[name] = value;
  console.info(JSON.stringify({ [name]: value }));
  if (env.BON3DR_PERF_REPORT && Object.keys(results).length === 2)
    writeFileSync(env.BON3DR_PERF_REPORT, JSON.stringify(results, null, 2) + '\n');
}

function geometry(indexed: boolean) {
  const level = buildLevel();
  const batch = indexed ? new Batcher() : new PreviousBatcher();
  const lights = moodLights(), start = performance.now();
  // The frozen reference predates mesh terrain. Its new rendering is checked separately.
  for (const c of level.colliders) if (c.kind !== 'terrain') batch.addCollider(c);
  buildSkirts(level, batch as Batcher); dressWorld(level, batch as Batcher, lights);
  const baker = new Baker(level.colliders); baker.setLights(lights);
  const material = new THREE.MeshBasicMaterial(), meshes = batch.build(() => material, baker);
  const buildMs = performance.now() - start;
  let storedVertices = 0, triangleVertices = 0, bytes = 0;
  const hash = createHash('sha256'), word = new Float32Array(1), wordBytes = new Uint8Array(word.buffer);
  for (const mesh of meshes) {
    const g = mesh.geometry, index = g.getIndex();
    storedVertices += g.getAttribute('position').count;
    const count = index?.count ?? g.getAttribute('position').count;
    triangleVertices += count; bytes += index?.array.byteLength ?? 0;
    for (const name of ['position', 'normal', 'uv', 'color']) {
      const attr = g.getAttribute(name); bytes += attr.array.byteLength;
      for (let i = 0; i < count; i++) for (let c = 0; c < attr.itemSize; c++) {
        word[0] = attr.array[(index ? index.getX(i) : i) * attr.itemSize + c]; hash.update(wordBytes);
      }
    }
    g.dispose();
  }
  material.dispose(); baker.releaseCache();
  return { meshes: meshes.length, triangleVertices, storedVertices, bytes, buildMs,
    bakes: baker.bakes, expandedAttributeHash: hash.digest('hex') };
}

it('indexes the current box/cylinder world without changing ordered triangles, normals, UVs or baked colors', () => {
  const before = geometry(false), after = geometry(true);
  record('geometry', { before, after });
  expect(after.expandedAttributeHash).toBe(before.expandedAttributeHash);
  expect(after.triangleVertices).toBe(before.triangleVertices);
  expect(after.meshes).toBe(before.meshes);
  expect(after.bytes).toBeLessThan(before.bytes * 0.6);
});

function particles(pooled: boolean) {
  const fx = pooled ? new Effects() : new PreviousEffects(), cam = new THREE.PerspectiveCamera();
  cam.rotation.set(0.2, -0.4, 0.1);
  const identities = new Set<object>(), hash = createHash('sha256');
  const layers = (fx as unknown as { layers: Record<string, { items: object[] }> }).layers;
  let spawned = 0, peakActive = 0;
  const start = performance.now();
  for (let frame = 0; frame < 360; frame++) {
    if (frame % 7 === 0) { fx.burst('debris', 1, 2, 3); spawned += 20; }
    if (frame % 11 === 0) { fx.burst('heartpulse', -3, 4, -5); spawned += 19; }
    if (frame === 0 || frame === 180) for (let n = 0; n < 300; n++) {
      fx.spawn({ shape: 'soft', x: n / 10, y: 2, z: -n / 10, life: 0.4 + (n % 4) / 10, size: 0.4, color: 0xffb04a });
      spawned++;
      for (const p of layers.soft.items) identities.add(p);
    }
    for (const l of Object.values(layers)) for (const p of l.items) identities.add(p);
    fx.update(1 / 60, cam);
    let active = 0;
    for (const obj of fx.group.children) {
      const mesh = obj as THREE.InstancedMesh; active += mesh.count;
      hash.update(String(mesh.count) + ':');
      for (const attr of [mesh.instanceMatrix, mesh.instanceColor!])
        hash.update(new Uint8Array(attr.array.buffer, attr.array.byteOffset, mesh.count * attr.itemSize * 4));
    }
    peakActive = Math.max(peakActive, active);
  }
  const data = { frames: 360, spawned, peakActive, particleObjects: identities.size,
    cpuMs: performance.now() - start, renderedInstanceHash: hash.digest('hex') };
  for (const obj of fx.group.children) {
    const mesh = obj as THREE.InstancedMesh;
    mesh.dispose(); mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose();
  }
  return data;
}

it('reuses particle records while preserving overflow, expiry, order and every displayed instance', () => {
  const before = particles(false), after = particles(true);
  record('particles', { before, after });
  expect(after.renderedInstanceHash).toBe(before.renderedInstanceHash);
  expect(after.peakActive).toBe(before.peakActive);
  expect(after.particleObjects).toBeLessThan(before.particleObjects / 2);
});
