// Franken Line: authored spline graph (stations, junctions, segments) and arc-length sampling.
import { V3, v3 } from './math';
import { deadEndAt } from './dead-end-region-terrain-anchors';

export interface RailSeg {
  id: string; from: string; to: string;
  label: string;        // route name shown on fork signage
  pts: V3[];
  samples: V3[]; cum: number[]; length: number;
  speed: number;
}
export interface RailNode { id: string; station?: string; pos: V3; segs: string[] }
export interface RailGraph { nodes: Record<string, RailNode>; segs: Record<string, RailSeg> }

function catmull(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

export function buildSeg(id: string, from: string, to: string, label: string, raw: number[][], speed: number): RailSeg {
  const pts = raw.map(p => v3(p[0], p[1], p[2]));
  const samples: V3[] = [];
  const per = 14;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per;
      samples.push(v3(catmull(p0.x, p1.x, p2.x, p3.x, t), catmull(p0.y, p1.y, p2.y, p3.y, t), catmull(p0.z, p1.z, p2.z, p3.z, t)));
    }
  }
  samples.push({ ...pts[pts.length - 1] });
  const cum = [0];
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1], b = samples[i];
    cum.push(cum[i - 1] + Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2));
  }
  return { id, from, to, label, pts, samples, cum, length: cum[cum.length - 1], speed };
}

/** Position at arc length s (clamped). Also writes the unit tangent (in from->to direction) into `tan`. */
export function railPos(seg: RailSeg, s: number, out: V3, tan?: V3): V3 {
  const cum = seg.cum;
  if (s <= 0) s = 0; else if (s >= seg.length) s = seg.length;
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
  const a = seg.samples[lo], b = seg.samples[hi];
  const span = cum[hi] - cum[lo] || 1;
  const t = (s - cum[lo]) / span;
  out.x = a.x + (b.x - a.x) * t; out.y = a.y + (b.y - a.y) * t; out.z = a.z + (b.z - a.z) * t;
  if (tan) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    tan.x = dx / l; tan.y = dy / l; tan.z = dz / l;
  }
  return out;
}

// Split an existing sampled line at an authored control point. The express keeps its original curve.
function postalSection(line: RailSeg, start: number, end: number, id: string, from: string, to: string): RailSeg {
  const a = line.samples.findIndex(p => p.x === line.pts[start].x && p.z === line.pts[start].z);
  const b = line.samples.findIndex(p => p.x === line.pts[end].x && p.z === line.pts[end].z);
  const cum = line.cum.slice(a, b + 1).map(distance => distance - line.cum[a]);
  return { id, from, to, label: line.label, pts: line.pts.slice(start, end + 1), samples: line.samples.slice(a, b + 1),
    cum, length: cum[cum.length - 1], speed: line.speed };
}

export const TERRACE_STATION = 'dead_end_rail_terrace';
export const TERRACE_SPUR = 'seg_terrace';
export const TERRACE_STOP = deadEndAt('eastRailTerrace', 5.5, .72, 0);
export const TERRACE_PLATFORM = deadEndAt('eastRailTerrace', 3.25, .56, 0);

export function buildRail(): RailGraph {
  const segs: Record<string, RailSeg> = {};
  const add = (s: RailSeg) => { segs[s.id] = s; };
  add(buildSeg('seg_a', 'stA', 'junction', 'Dead End spur', [
    [61, 0.6, 0], [63, 1.0, -12], [62, 2.5, -24], [58, 4, -32], [56, 5, -38]], 8));
  add(buildSeg('seg_direct', 'junction', 'merge', 'Belfry Express', [
    [56, 5, -38], [52, 6.5, -44], [45, 9, -48], [37, 12, -50], [30, 14, -50.2], [26, 14.6, -50]], 9));
  add(buildSeg('seg_scenic', 'junction', 'merge', 'Scenic Skull Loop', [
    [56, 5, -38], [58, 5.5, -45], [64, 7, -54], [68, 9.5, -64], [62, 12, -74], [50, 13.5, -72],
    [42, 14.2, -62], [35, 14.6, -53], [26, 14.6, -50]], 8));
  add(buildSeg('seg_b', 'merge', 'stB', 'Belfry spur', [
    [26, 14.6, -50], [22, 14.6, -50], [18, 14.6, -50]], 6));
  const postal = buildSeg('seg_post', 'stA', 'stCentral', 'Necropolis night post', [
    [61, 0.6, 0], [61.7, 0.6, 3], [65.4, 0.8, 4.3], [75, 2, 1], [96, 6, -16],
    [111, 7, -40], [126, 2, -53], [134, 0.6, -54], [141, 0.6, -54]], 11);
  const crypt = buildSeg('seg_crypt', 'stCentral', 'stCrypt', 'Financial Crypt', [
    [141, 0.6, -54], [156, 0.6, -54], [175, 0.6, -54], [188, 0.6, -54]], 8);
  const junction = 'postPoints';
  const points = postal.pts[4];
  add(postalSection(postal, 0, 4, 'seg_post', 'stA', junction));
  add(postalSection(postal, 4, postal.pts.length - 1, 'seg_post_central', junction, 'stCentral'));
  add(buildSeg(TERRACE_SPUR, junction, 'terraceStop', 'Rail Terrace local', [
    [points.x, points.y, points.z], [103, 7, -18.5], [111, 7.8, -18.8],
    [119, 7.35, TERRACE_STOP.z], [124, TERRACE_STOP.y, TERRACE_STOP.z],
    [TERRACE_STOP.x, TERRACE_STOP.y, TERRACE_STOP.z],
  ], 7));
  add(crypt);
  const nodes: Record<string, RailNode> = {
    stA: { id: 'stA', station: 'stationA', pos: v3(61, 0.6, 0), segs: ['seg_a', 'seg_post'] },
    postPoints: { id: junction, pos: points, segs: ['seg_post', 'seg_post_central', TERRACE_SPUR] },
    terraceStop: { id: 'terraceStop', station: TERRACE_STATION, pos: TERRACE_STOP, segs: [TERRACE_SPUR] },
    stCentral: { id: 'stCentral', station: 'central', pos: postal.pts[postal.pts.length - 1], segs: ['seg_post_central', 'seg_crypt'] },
    stCrypt: { id: 'stCrypt', station: 'crypt', pos: crypt.pts[crypt.pts.length - 1], segs: ['seg_crypt'] },
    junction: { id: 'junction', pos: v3(56, 5, -38), segs: ['seg_a', 'seg_direct', 'seg_scenic'] },
    merge: { id: 'merge', pos: v3(26, 14.6, -50), segs: ['seg_direct', 'seg_scenic', 'seg_b'] },
    stB: { id: 'stB', station: 'stationB', pos: v3(18, 14.6, -50), segs: ['seg_b'] },
  };
  return { nodes, segs };
}

export const STATIONS: Record<string, { id: string; name: string; node: string; platform: V3; checkpoint: string; arrivalYaw?: number }> = {
  [TERRACE_STATION]: { id: TERRACE_STATION, name: 'Rail Terrace', node: 'terraceStop',
    platform: TERRACE_PLATFORM, checkpoint: 'cp_dead_end_rail_terrace', arrivalYaw: 0 },
  stationA: { id: 'stationA', name: 'Dead End', node: 'stA', platform: v3(58.2, 1.1, 0), checkpoint: 'cp_stationA' },
  central: { id: 'central', name: 'Last Stop Central', node: 'stCentral', platform: v3(143, 0.5, -57.5), arrivalYaw: Math.PI, checkpoint: 'cp_central' },
  crypt: { id: 'crypt', name: 'Financial Crypt', node: 'stCrypt', platform: v3(190, 0.5, -57.5), arrivalYaw: Math.PI, checkpoint: 'cp_crypt' },
  stationB: { id: 'stationB', name: 'Belfry Works', node: 'stB', platform: v3(18, 14.6, -47.2), checkpoint: 'cp_stationB' },
};

/** All routes between two stations exist (used by tests and by quick travel validation). */
export function reachable(g: RailGraph, fromNode: string, toNode: string): boolean {
  const seen = new Set<string>([fromNode]);
  const q = [fromNode];
  while (q.length) {
    const n = q.shift()!;
    if (n === toNode) return true;
    for (const sid of g.nodes[n].segs) {
      const s = g.segs[sid];
      const other = s.from === n ? s.to : s.from;
      if (!seen.has(other)) { seen.add(other); q.push(other); }
    }
  }
  return false;
}
