// Bounded CPU measurements. Texture drawing and GPU work are deliberately outside this check.
import { createHash, readFileSync, writeFileSync, env } from '../scripts/performance-io.mjs';
import { describe, expect, it, vi } from 'vitest';
import * as THREE from 'three/webgpu';
import { Batcher } from '../src/render/batch';
import { Baker } from '../src/render/bake';
import { buildLevel } from '../src/sim/level';
import { buildSkirts, dressWorld, moodLights } from '../src/render/scenery';
import { Effects } from '../src/render/effects';

vi.mock('../src/render/textures', () => ({
  ATLAS: { soft: 0, hard: 1, heart: 2, star: 3, bone: 4, ring: 5, leaf: 6, puff: 7, cols: 4, rows: 2 },
  particleAtlas: () => new THREE.Texture(), blobTexture: () => new THREE.Texture(),
}));

const capture = env.BON3DR_PERF_CAPTURE;
const report = capture || env.BON3DR_PERF_REPORT;
const baselinePath = 'docs/qa/performance-baseline-20261201.json';
const result: Record<string, unknown> = {};
const baseline = capture ? null : JSON.parse(readFileSync(baselinePath, 'utf8'));
function record(key: string, value: unknown) {
  result[key] = value;
  console.info(JSON.stringify({ [key]: value }));
  if (report && Object.keys(result).length === 2) writeFileSync(report, JSON.stringify(result, null, 2) + '\n');
}

describe('performance candidate: preserved rendered data and bounded allocation', () => {
  it('preserves every ordered triangle attribute in the authored colliders, skirts and wall dressing', () => {
    const level = buildLevel(), batch = new Batcher(), lights = moodLights();
    const start = performance.now();
    for (const collider of level.colliders) batch.addCollider(collider);
    buildSkirts(level, batch); dressWorld(level, batch, lights);
    const baker = new Baker(level.colliders); baker.setLights(lights);
    const material = new THREE.MeshBasicMaterial();
    const meshes = batch.build(() => material, baker);
    const buildMs = performance.now() - start;
    let storedVertices = 0, triangleVertices = 0, bytes = 0;
    const hash = createHash('sha256');
    const word = new Float32Array(1), wordBytes = new Uint8Array(word.buffer);
    for (const mesh of meshes) {
      const g = mesh.geometry, index = g.getIndex();
      storedVertices += g.getAttribute('position').count;
      const count = index?.count ?? g.getAttribute('position').count;
      triangleVertices += count;
      bytes += index?.array.byteLength ?? 0;
      for (const name of ['position', 'normal', 'uv', 'color']) {
        const attr = g.getAttribute(name);
        bytes += attr.array.byteLength;
        for (let i = 0; i < count; i++) for (let c = 0; c < attr.itemSize; c++) {
          word[0] = attr.array[(index ? index.getX(i) : i) * attr.itemSize + c]; hash.update(wordBytes);
        }
      }
      g.dispose();
    }
    material.dispose(); baker.releaseCache();
    const data = { meshes: meshes.length, triangleVertices, storedVertices, bytes, buildMs, bakes: baker.bakes, expandedAttributeHash: hash.digest('hex') };
    record('geometry', data);
    if (baseline) {
      expect(data.expandedAttributeHash).toBe(baseline.geometry.expandedAttributeHash);
      expect(data.triangleVertices).toBe(baseline.geometry.triangleVertices);
      expect(data.meshes).toBe(baseline.geometry.meshes);
      expect(data.bytes).toBeLessThan(baseline.geometry.bytes);
    }
  });

  it('preserves particle ordering, expiry, overflow, motion and fading through repeated bursts', () => {
    const fx = new Effects(), cam = new THREE.PerspectiveCamera();
    cam.rotation.set(0.2, -0.4, 0.1);
    const identities = new Set<object>(), hash = createHash('sha256');
    const layers = (fx as unknown as { layers: Record<string, { items: object[] }> }).layers;
    let spawned = 0, peakActive = 0;
    const start = performance.now();
    for (let frame = 0; frame < 360; frame++) {
      if (frame % 7 === 0) { fx.burst('debris', 1, 2, 3); spawned += 20; }
      if (frame % 11 === 0) { fx.burst('heartpulse', -3, 4, -5); spawned += 19; }
      // Saturate one layer, then let it drain completely and refill.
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
        for (const attr of [mesh.instanceMatrix, mesh.instanceColor!]) {
          hash.update(new Uint8Array(attr.array.buffer, attr.array.byteOffset, mesh.count * attr.itemSize * 4));
        }
      }
      peakActive = Math.max(peakActive, active);
    }
    const data = { frames: 360, spawned, peakActive, particleObjects: identities.size, cpuMs: performance.now() - start, renderedInstanceHash: hash.digest('hex') };
    record('particles', data);
    if (baseline) {
      expect(data.renderedInstanceHash).toBe(baseline.particles.renderedInstanceHash);
      expect(data.peakActive).toBe(baseline.particles.peakActive);
      expect(data.particleObjects).toBeLessThan(baseline.particles.particleObjects / 2);
    }
    for (const obj of fx.group.children) {
      const mesh = obj as THREE.InstancedMesh; mesh.dispose(); mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose();
    }
  });
});
