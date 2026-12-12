import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
// @ts-ignore Node built-in; the game does not require Node types.
import { writeFileSync } from 'node:fs';
import { buildRail, railPos } from '../src/sim/rail';
import { v3 } from '../src/sim/math';
import { RAIL_HALF_GAUGE, RAIL_HEIGHT } from '../src/sim/cart';
import { buildTurnouts, railEdge, railSpan } from '../src/render/rail-turnouts';

it('replaces measurable split ends with single surfaced turnouts that support both wheel paths', () => {
  const graph = buildRail(), turnouts = buildTurnouts(graph);
  const evidence: Record<string, unknown>[] = [];
  for (const turnout of turnouts) {
    const node = graph.nodes[turnout.id];
    const oldEnds = node.segs.map(id => {
      const seg = graph.segs[id], p = v3(), t = v3();
      railPos(seg, seg.from === node.id ? 0 : seg.length, p, t);
      return railEdge(p, t, RAIL_HALF_GAUGE);
    });
    const oldGap = Math.max(...oldEnds.flatMap((a, i) => oldEnds.slice(i + 1).map(b => Math.hypot(a.x - b.x, a.z - b.z))));
    const mesh = new THREE.Mesh(turnout.geometry, new THREE.MeshBasicMaterial());
    mesh.position.copy(turnout.centre); mesh.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
    let missing = 0, worstHeight = 0, seamError = 0;
    const missingAt: unknown[] = [], heightAt: unknown[] = [];
    for (const port of turnout.ports) {
      const seg = graph.segs[port.seg], [lo, hi] = railSpan(graph, turnouts, port.seg);
      expect(port.from ? lo : hi).toBe(port.s);
      for (let n = 0; n <= 24; n++) {
        const s = port.from ? port.s * n / 24 : seg.length - (seg.length - port.s) * n / 24;
        const p = v3(), tangent = v3(); railPos(seg, s, p, tangent);
        for (const side of [-RAIL_HALF_GAUGE, RAIL_HALF_GAUGE]) {
          const edge = railEdge(p, tangent, side);
          // Float32 mesh boundaries need micrometre tolerance; a real gap cannot pass this probe.
          const hits = [[0, 0], [0.000005, 0], [-0.000005, 0], [0, 0.000005], [0, -0.000005]].flatMap(([dx, dz]) => {
            ray.set(new THREE.Vector3(edge.x + dx, edge.y + 4, edge.z + dz), down);
            return ray.intersectObject(mesh);
          }).sort((a, b) => Math.abs(a.point.y - edge.y) - Math.abs(b.point.y - edge.y));
          if (!hits.length) { missing++; missingAt.push({ seg: port.seg, n, side, edge }); }
          else {
            const error = Math.abs(hits[0].point.y - p.y - RAIL_HEIGHT / 2);
            if (error > worstHeight) { worstHeight = error; heightAt.push({ seg: port.seg, n, side, error }); }
          }
        }
      }
      const positions = turnout.geometry.getAttribute('position');
      for (const edge of [port.left, port.right]) {
        const target = new THREE.Vector3().copy(edge).sub(mesh.position), closest = new THREE.Vector3();
        let nearest = Infinity;
        for (let k = 0; k < positions.count; k += 3) {
          const triangle = new THREE.Triangle(...[0, 1, 2].map(j => new THREE.Vector3().fromBufferAttribute(positions, k + j)) as [THREE.Vector3, THREE.Vector3, THREE.Vector3]);
          triangle.closestPointToPoint(target, closest); nearest = Math.min(nearest, closest.distanceTo(target));
        }
        seamError = Math.max(seamError, nearest);
      }
    }
    const pos = turnout.geometry.getAttribute('position'), normals = turnout.geometry.getAttribute('normal');
    const topFaces: string[] = [];
    for (let i = 0; i < pos.count; i += 3) if (normals.getY(i) > 0.2) {
      topFaces.push([0, 1, 2].map(j => [pos.getX(i + j), pos.getY(i + j), pos.getZ(i + j)].join(',')).sort().join('|'));
    }
    evidence.push({ node: turnout.id, baselineEndpointGap: oldGap, maxPortSurfaceDifference: seamError, unsupportedWheelSamples: missing,
      maxWheelHeightDifference: worstHeight, missingAt, heightAt, topTriangles: topFaces.length, uniqueTopTriangles: new Set(topFaces).size,
      portDistances: turnout.ports.map(p => ({ seg: p.seg, trim: p.from ? p.s : graph.segs[p.seg].length - p.s })) });
    mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose();
  }
  writeFileSync('docs/qa/v02b-preview4-turnout-measurements.json', JSON.stringify(evidence, null, 2) + '\n');
  for (const row of evidence) {
    expect(row.baselineEndpointGap).toBeGreaterThan(0.05);
    expect(row.maxPortSurfaceDifference).toBeLessThan(0.05);
    expect(row.unsupportedWheelSamples).toBe(0);
    expect(row.maxWheelHeightDifference).toBeLessThan(0.065);
    expect(row.uniqueTopTriangles).toBe(row.topTriangles);
    expect(row.topTriangles).toBeLessThan(1300);
  }
});
