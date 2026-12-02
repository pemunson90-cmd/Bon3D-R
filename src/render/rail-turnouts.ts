// Cast-steel junction pieces replace the independently capped, overlapping ends of three tracks.
// The authored rail graph, cart sampling, controls and station IDs are unchanged.
import * as THREE from 'three/webgpu';
import { paint } from './geo';
import { RAIL_HALF_GAUGE, RAIL_HEIGHT } from '../sim/cart';
import { railPos, type RailGraph } from '../sim/rail';
import { v3, type V3 } from '../sim/math';

export const RAIL_WIDTH = 0.09;
export interface TurnoutPort { seg: string; s: number; from: boolean; pos: V3; tangent: V3; left: V3; right: V3 }
export interface Turnout { id: string; centre: V3; ports: TurnoutPort[]; rim: V3[]; geometry: THREE.BufferGeometry }

const cross = (a: V3, b: V3, p: V3) => (b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x);
function clip(poly: V3[], a: V3, b: V3, sign: number, inside: boolean): V3[] {
  const out: V3[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const d = cross(a, b, p) * sign, e = cross(a, b, q) * sign;
    const pin = inside ? d >= -1e-9 : d <= 1e-9, qin = inside ? e >= -1e-9 : e <= 1e-9;
    if (pin) out.push(p);
    if (pin !== qin) {
      const t = d / (d - e);
      out.push(v3(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t, p.z + (q.z - p.z) * t));
    }
  }
  return out;
}
function subtract(poly: V3[], triangle: V3[]): V3[][] {
  const sign = Math.sign(cross(triangle[0], triangle[1], triangle[2])), outside: V3[][] = [];
  let remainder = poly;
  for (let i = 0; i < 3 && remainder.length >= 3; i++) {
    const a = triangle[i], b = triangle[(i + 1) % 3];
    const piece = clip(remainder, a, b, sign, false);
    if (piece.length >= 3) outside.push(piece);
    remainder = clip(remainder, a, b, sign, true);
  }
  return outside;
}
function weights(t: V3[], x: number, z: number): [number, number, number] | null {
  const p = v3(x, 0, z), d = cross(t[0], t[1], t[2]);
  const a = cross(t[1], t[2], p) / d, b = cross(t[2], t[0], p) / d, c = 1 - a - b;
  return Math.min(a, b, c) >= -1e-7 ? [a, b, c] : null;
}

export function railEdge(p: V3, t: V3, side: number): V3 {
  const h = Math.hypot(t.x, t.z) || 1;
  return v3(p.x + t.z / h * side, p.y + RAIL_HEIGHT / 2, p.z - t.x / h * side);
}

export function buildTurnouts(graph: RailGraph): Turnout[] {
  return Object.values(graph.nodes).filter(node => node.segs.length > 2).map(node => {
    const width = RAIL_HALF_GAUGE + RAIL_WIDTH / 2;
    const portsAt = (trim: number): TurnoutPort[] => node.segs.map(id => {
      const seg = graph.segs[id], from = seg.from === node.id, distance = Math.min(trim, seg.length * 0.8);
      const s = from ? distance : seg.length - distance, pos = v3(), tangent = v3();
      railPos(seg, s, pos, tangent);
      return { seg: id, s, from, pos, tangent, left: railEdge(pos, tangent, -width), right: railEdge(pos, tangent, width) };
    });
    // A compact cast throat closes the split end sections. Keep the separate rising grades beyond
    // the throat: a broad flat switch deck would intersect the lower express route near the merge.
    const ports = portsAt(0.45);
    const centre = v3(node.pos.x, node.pos.y + RAIL_HEIGHT / 2, node.pos.z);
    const rim = ports.flatMap(p => [p.left, p.right]);
    const cells: { vertices: V3[]; seg: string }[] = [];
    for (const port of ports) {
      const seg = graph.segs[port.seg], begin = port.from ? 0 : seg.length;
      const count = Math.ceil(Math.abs(port.s - begin) / 0.09);
      let a = v3(), ta = v3(); railPos(seg, begin, a, ta);
      for (let i = 1; i <= count; i++) {
        const b = v3(), tb = v3(); railPos(seg, begin + (port.s - begin) * i / count, b, tb);
        const al = railEdge(a, ta, -width), ar = railEdge(a, ta, width);
        const bl = railEdge(b, tb, -width), br = railEdge(b, tb, width);
        cells.push({ vertices: [al, ar, br], seg: port.seg }, { vertices: [al, br, bl], seg: port.seg });
        a = b; ta = tb;
      }
    }
    // Union the swept mouths in plan view. Subtraction leaves one top face wherever branches overlap.
    const pieces: V3[][] = [];
    cells.forEach((cell, i) => {
      let pending = [cell.vertices];
      for (let j = 0; j < i && pending.length; j++) {
        const cutter = cells[j].vertices;
        pending = pending.flatMap(poly => {
          if (Math.max(...poly.map(p => p.x)) < Math.min(...cutter.map(p => p.x)) - 1e-8
            || Math.min(...poly.map(p => p.x)) > Math.max(...cutter.map(p => p.x)) + 1e-8
            || Math.max(...poly.map(p => p.z)) < Math.min(...cutter.map(p => p.z)) - 1e-8
            || Math.min(...poly.map(p => p.z)) > Math.max(...cutter.map(p => p.z)) + 1e-8) return [poly];
          return subtract(poly, cutter);
        });
      }
      pieces.push(...pending);
    });
    const height = (p: V3) => {
      const branches = new Map<string, { sum: number; count: number }>();
      for (const cell of cells) {
        const w = weights(cell.vertices, p.x, p.z); if (!w) continue;
        const entry = branches.get(cell.seg) ?? { sum: 0, count: 0 };
        entry.sum += w[0] * cell.vertices[0].y + w[1] * cell.vertices[1].y + w[2] * cell.vertices[2].y;
        entry.count++; branches.set(cell.seg, entry);
      }
      // Equal branch contribution bounds the grade compromise where two wheel paths cross.
      const heights = [...branches.values()].map(b => b.sum / b.count);
      return v3(p.x, heights.length ? heights.reduce((a, b) => a + b, 0) / heights.length : p.y, p.z);
    };
    const positions: number[] = [], uv: number[] = [];
    const triangle = (a: V3, b: V3, c: V3) => {
      for (const p of [a, b, c]) { positions.push(p.x - centre.x, p.y - centre.y, p.z - centre.z); uv.push(p.x * 0.5, p.z * 0.5); }
    };
    const low = (p: V3) => v3(p.x, p.y - RAIL_HEIGHT, p.z);
    const midpoint = (a: V3, b: V3) => height(v3((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2));
    const surfaceTriangle = (a: V3, b: V3, c: V3, depth = 0) => {
      const ab = Math.hypot(a.x - b.x, a.z - b.z), bc = Math.hypot(b.x - c.x, b.z - c.z), ca = Math.hypot(c.x - a.x, c.z - a.z);
      if (Math.max(ab, bc, ca) > 0.18 && depth < 8) {
        if (ab >= bc && ab >= ca) { const m = midpoint(a, b); surfaceTriangle(a, m, c, depth + 1); surfaceTriangle(m, b, c, depth + 1); }
        else if (bc >= ca) { const m = midpoint(b, c); surfaceTriangle(a, b, m, depth + 1); surfaceTriangle(a, m, c, depth + 1); }
        else { const m = midpoint(c, a); surfaceTriangle(a, b, m, depth + 1); surfaceTriangle(m, b, c, depth + 1); }
        return;
      }
      triangle(a, b, c); triangle(low(a), low(c), low(b));
    };
    const wall = (a: V3, b: V3, depth = 0) => {
      if (Math.hypot(a.x - b.x, a.z - b.z) > 0.18 && depth < 8) { const m = midpoint(a, b); wall(a, m, depth + 1); wall(m, b, depth + 1); return; }
      triangle(a, b, low(b)); triangle(a, low(b), low(a));
    };
    for (const piece of pieces) {
      const surface = piece.map(height);
      for (let i = 1; i + 1 < surface.length; i++) {
        let [a, b, c] = [surface[0], surface[i], surface[i + 1]];
        if (Math.abs(cross(a, b, c)) < 1e-8) continue;
        if (cross(a, b, c) > 0) [b, c] = [c, b];
        surfaceTriangle(a, b, c);
      }
      for (let i = 0; i < surface.length; i++) {
        const a = surface[i], b = surface[(i + 1) % surface.length], dx = b.x - a.x, dz = b.z - a.z;
        const length = Math.hypot(dx, dz); if (length < 1e-7) continue;
        const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, eps = 1e-4;
        const covers = (side: number) => cells.some(c => weights(c.vertices, mx + side * dz / length * eps, mz - side * dx / length * eps));
        if (covers(1) && covers(-1)) continue;
        wall(a, b);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geometry.computeVertexNormals();
    return { id: node.id, centre, ports, rim, geometry: paint(geometry, 0xa8aebc, 0x565a68) };
  });
}

export function railSpan(graph: RailGraph, turnouts: Turnout[], id: string): [number, number] {
  const seg = graph.segs[id];
  let start = graph.nodes[seg.from].station && graph.nodes[seg.from].segs.length === 1 ? -0.85 : 0;
  let end = seg.length + (graph.nodes[seg.to].station && graph.nodes[seg.to].segs.length === 1 ? 0.85 : 0);
  for (const t of turnouts) for (const p of t.ports) if (p.seg === id) {
    if (p.from) start = p.s; else end = p.s;
  }
  return [start, end];
}
