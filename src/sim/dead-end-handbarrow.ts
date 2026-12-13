import type { Builder, Level } from './level';
import type { Game } from './game';
import { surfaceBelow, type Collider } from './colliders';
import { terrainHeight } from './terrain';
import { circuitSites } from './dead-end-circuit';
import { neighborhoodRoads } from './dead-end-neighborhood';
import { deadEndTerrainHeight } from './dead-end-region-terrain';
import { approach, clamp, hyp, lerp, v3, yawOf, type V3 } from './math';

type Yard = 'rail' | 'catch';
type Phase = 'ready' | 'running' | 'docked' | 'returning';
type Cargo = 'aboard' | 'slipping' | 'loose' | 'held' | 'empty';
type Consider = (pos: V3, range: number, label: string, kind: string, action: () => void) => void;
type ClearLine = (from: V3, to: V3) => boolean;

export const BARROW = { halfWidth: .48, halfLength: .83, height: .85, wheelRadius: .36, loadY: .75 } as const;
const yards: readonly Yard[] = ['rail', 'catch'];
const prefix = 'dead_end_freight_barrow_';

type Stop = { pos: V3; yaw: number; s: number };
type Course = {
  path: readonly V3[]; lengths: readonly number[]; total: number; corner: number; safeSpeed: number;
  recovery: V3; receiving: V3; resetPost: V3; solid: Collider;
};
type Run = {
  phase: Phase; cargo: Cargo; travel: number; speed: number; braked: boolean; checked: boolean;
  slipTime: number; spillFrom: V3; warned: boolean;
};

const layout = new WeakMap<Level, Record<Yard, Course>>();
const runs = new WeakMap<Game, Record<Yard, Run>>();
export function carriesBale(game: Game) {
  const active = runs.get(game);
  return active?.rail.cargo === 'held' || active?.catch.cargo === 'held';
}

function measure(points: readonly V3[]) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    lengths.push(lengths[i - 1] + hyp(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z));
  }
  return lengths;
}

function freshRun(): Run {
  return {
    phase: 'ready', cargo: 'aboard', travel: 0, speed: 0, braked: false, checked: false,
    slipTime: 0, spillFrom: v3(), warned: false,
  };
}

function getRuns(game: Game) {
  const known = runs.get(game);
  if (known) return known;
  const next = { rail: freshRun(), catch: freshRun() };
  runs.set(game, next);
  return next;
}

function sample(course: Course, s: number): V3 {
  const d = clamp(s, 0, course.total);
  const end = course.lengths.findIndex((q, i) => i > 0 && q >= d);
  const i = end > 0 ? end : course.path.length - 1;
  const a = course.path[i - 1], b = course.path[i];
  const t = (d - course.lengths[i - 1]) / (course.lengths[i] - course.lengths[i - 1]);
  return v3(lerp(a.x, b.x, t), lerp(a.y, b.y, t), lerp(a.z, b.z, t));
}

function pose(course: Course, s: number): Stop {
  const a = sample(course, s - .38), b = sample(course, s + .38);
  return { pos: sample(course, s), yaw: yawOf(b.x - a.x, b.z - a.z), s };
}

function place(course: Course, s: number) {
  const { pos, yaw } = pose(course, s);
  const col = course.solid;
  col.c.x = pos.x; col.c.y = pos.y + BARROW.height / 2; col.c.z = pos.z;
  col.yaw = yaw; col.cy = Math.cos(yaw); col.sy = Math.sin(yaw);
}

export function appendDeadEndHandbarrows(level: Level, b: Builder) {
  if (layout.has(level)) return;
  const circuit = circuitSites(level);
  const railMouth = circuit?.profiles.find(road => road.road === 'terrace_down_walk')?.center;
  const lowerSketch = neighborhoodRoads(level)[3];
  const grade = level.colliders.find(collider => collider.id === 'de_neighborhood_banked_cart_grade')?.terrain;
  if (!circuit || !railMouth?.length || !lowerSketch || lowerSketch.length < 4 || !grade) return;

  // The neighborhood exports the map centerline in XZ. Bind the wheels to the corresponding solid triangles.
  const lowerBend: V3[] = [];
  for (const point of lowerSketch) {
    const top = terrainHeight(grade, point.x, point.z);
    if (top === null) return;
    lowerBend.push(v3(point.x, top, point.z));
  }

  const fittedGround = (x: number, z: number, limit?: number) => {
    const base = deadEndTerrainHeight(x, z, level);
    if (base === null) throw new Error('Freight barrow position leaves Dead End backing at ' + x + ', ' + z);
    return v3(x, surfaceBelow(level.colliders, x, limit ?? base + .85, z, 3.75) ?? base, z);
  };
  const build = (id: Yard, path: V3[], turn: V3, recovery: V3, rack: V3, resetPost: V3, safeSpeed: number): Course => {
    const lengths = measure(path);
    const cornerIndex = path.indexOf(turn);
    const total = lengths[lengths.length - 1];
    const home = path[0];
    const solid = b.box(home.x, home.y + BARROW.height / 2, home.z, BARROW.halfWidth, BARROW.height / 2,
      BARROW.halfLength, 'wood', 0, prefix + id);
    solid.hidden = true;
    b.box(rack.x, rack.y + .285, rack.z, .51, .285, .42, 'wood', 0, prefix + id + '_rack');
    const receiving = v3(rack.x, rack.y + .57, rack.z);
    const course = { path, lengths, total, corner: lengths[cornerIndex], safeSpeed, recovery, receiving, resetPost, solid };
    place(course, 0);

    const sign = (suffix: string, p: V3, title: string, text: string[]) => {
      level.signs.push({ id: prefix + id + suffix, pos: p, yaw: 0, title, text });
      b.prop('sign', p.x, p.y, p.z, 0, .77, { text: title });
    };
    sign('_yard', resetPost, id === 'rail' ? 'RAIL BARROW' : 'CATCH YARD BARROW', [
      'Release the loaded barrow at the handle. Walk alongside it and use Interact at the handle to set the brake before the turn.',
      'If the bale slips, follow it on foot. Pick it up and set it back at the unloading stop. Walk the empty barrow back alongside its handle when finished.',
    ]);
    const warn = pose(course, Math.max(0, course.corner - 3.2));
    const brakeSign = v3(warn.pos.x + Math.cos(warn.yaw) * 1.48, warn.pos.y, warn.pos.z - Math.sin(warn.yaw) * 1.48);
    sign('_corner', brakeSign, 'BRAKE AT TURN', [
      'Brake before the bend. The bale can be fetched from the side bay if it slips.',
    ]);
    return course;
  };

  const railY = circuit.levels.railApron;
  const railTurn = fittedGround(143.45, 8.88);
  const rail = build('rail', [
    v3(133.8, railY, -1.34), v3(135.55, railY, -.25), ...railMouth,
    fittedGround(141.15, 6.65), railTurn, fittedGround(145.05, 10.37), fittedGround(145.4, 12.25),
  ], railTurn, fittedGround(142.3, 11.52), fittedGround(147.28, 12.55), v3(132.8, railY, -2.68), 2.72);

  const washY = lowerBend[0].y;
  const catchY = lowerBend[lowerBend.length - 1].y;
  const lowerTurn = lowerBend[3];
  const lower = build('catch', [
    v3(174.05, washY, 150.83), v3(176.15, terrainHeight(grade, 176.15, 153.02) ?? lerp(washY, lowerBend[1].y, .48), 153.02),
    ...lowerBend.slice(1), v3(196.2, catchY, 159.25), v3(199.35, catchY, 158.2),
  ], lowerTurn, v3(194.9, catchY, 155.7), v3(199.5, catchY, 156.2), v3(173.8, washY, 149.0), 3.12);
  layout.set(level, { rail, catch: lower });
}

export function resetDeadEndHandbarrows(game: Game) {
  const courses = layout.get(game.level);
  runs.set(game, { rail: freshRun(), catch: freshRun() });
  if (courses) for (const id of yards) place(courses[id], 0);
}

export function stepDeadEndHandbarrows(game: Game, dt: number) {
  const courses = layout.get(game.level);
  const active = runs.get(game);
  if (!courses || !active || game.zone !== 'town' || game.deadT > 0) return;
  const p = game.player;

  for (const id of yards) {
    const course = courses[id], run = active[id];
    if (run.cargo === 'slipping') {
      run.slipTime = Math.min(1, run.slipTime + dt / .9);
      if (run.slipTime >= 1) run.cargo = 'loose';
    }
    if (run.phase !== 'running' && run.phase !== 'returning') continue;

    const backing = run.phase === 'returning';
    const old = pose(course, run.travel);
    if (backing && (hyp(p.pos.x - old.pos.x, p.pos.z - old.pos.z) > 2.55
        || Math.abs(p.pos.y - p.r - old.pos.y) > 1.5)) {
      run.speed = 0;
      continue;
    }
    const probe = sample(course, run.travel + 1);
    const rise = old.pos.y - probe.y;
    const target = backing ? 2.45 : run.braked ? 1.17 : clamp(3.95 + rise * 1.45, 3.45, 5.05);
    run.speed = approach(run.speed, target, (run.braked ? 6.2 : 2.45) * dt);
    const next = clamp(run.travel + (backing ? -1 : 1) * run.speed * dt, 0, course.total);
    const ahead = sample(course, next);
    // The barrow yields to a player obstructing the moving body. Stepping aside resumes the same run.
    const towardPlayer = (p.pos.x - old.pos.x) * (ahead.x - old.pos.x) + (p.pos.z - old.pos.z) * (ahead.z - old.pos.z);
    if (towardPlayer > 0 && hyp(p.pos.x - ahead.x, p.pos.z - ahead.z) < 1.27
        && Math.abs(p.pos.y - p.r - ahead.y) < 1.35) {
      if (!run.warned) game.toast('The barrow is waiting. Step to the shoulder.');
      run.warned = true; run.speed = 0;
      continue;
    }
    run.warned = false;
    run.travel = next;
    place(course, next);

    if (!backing && !run.checked && next >= course.corner) {
      run.checked = true;
      if (run.speed > course.safeSpeed) {
        run.cargo = 'slipping';
        run.slipTime = 0;
        run.spillFrom = v3(ahead.x, ahead.y + BARROW.loadY, ahead.z);
        game.sfx('land', ahead.x, ahead.y, ahead.z);
        game.toast('The bale slipped to the side bay. Walk down and pick it up.');
      }
    }
    if (backing && next === 0) active[id] = freshRun();
    else if (!backing && next === course.total) { run.phase = 'docked'; run.speed = 0; }
  }
}

export function deadEndHandbarrowInteract(game: Game, consider: Consider, clearLine: ClearLine) {
  const courses = layout.get(game.level), p = game.player;
  if (!courses || game.zone !== 'town' || !p.grounded || game.activity || game.grips.hold) return;
  const active = getRuns(game);
  const offer = (at: V3, label: string, act: () => void) => {
    if (hyp(p.pos.x - at.x, p.pos.z - at.z) >= 1.58 || Math.abs(p.pos.y - p.r - at.y) > .62) return;
    if (!clearLine(v3(p.pos.x, p.pos.y + .18, p.pos.z), v3(at.x, at.y + .33, at.z))) return;
    consider(at, 1.58, label, 'lever', act);
  };
  for (const id of yards) {
    const course = courses[id], run = active[id];
    const { pos, yaw } = pose(course, run.travel);
    const handle = v3(pos.x - Math.sin(yaw) * 1.16, pos.y, pos.z - Math.cos(yaw) * 1.16);
    if (run.phase === 'ready') offer(handle, 'Release the loaded barrow', () => {
      run.phase = 'running';
      game.sfx('lever', pos.x, pos.y, pos.z);
    });
    if (run.phase === 'running') {
      offer(handle, run.braked ? 'Release the handbrake' : 'Set the handbrake', () => {
        run.braked = !run.braked;
        game.sfx('lever', pos.x, pos.y, pos.z);
      });
    }
    if (run.cargo === 'loose' && !yards.some(other => active[other].cargo === 'held')) {
      offer(course.recovery, 'Lift the slipped bale', () => {
        run.cargo = 'held';
        game.toast('Carry the bale to the barrow at the unloading stop.');
      });
    }
    if (run.phase === 'docked' && run.cargo === 'held') {
      offer(handle, 'Set the bale back on the barrow', () => { run.cargo = 'aboard'; game.sfx('lever', pos.x, pos.y, pos.z); });
    }
    if (run.phase === 'docked' && run.cargo === 'aboard') {
      offer(handle, 'Unload and walk the empty barrow back', () => {
        run.cargo = 'empty'; run.phase = 'returning'; run.speed = 0;
        game.sfx('lever', pos.x, pos.y, pos.z);
        game.toast('The barrow is empty. Walk alongside it back to the starting bay.');
      });
    }
    if (run.phase !== 'ready') offer(course.resetPost, 'Restock this barrow at the starting bay', () => {
      const home = course.path[0];
      if (hyp(p.pos.x - home.x, p.pos.z - home.z) < 1.45) {
        game.toast('Step clear of the starting bay first.');
        return;
      }
      active[id] = freshRun();
      place(course, 0);
    });
  }
}

export function deadEndHandbarrowView(game: Game) {
  const courses = layout.get(game.level);
  if (!courses) return [];
  const active = getRuns(game);
  return yards.map(id => {
    const course = courses[id], run = active[id];
    const stopped = pose(course, run.travel);
    const loose = run.cargo === 'slipping' ? v3(
      lerp(run.spillFrom.x, course.recovery.x, run.slipTime),
      lerp(run.spillFrom.y, course.recovery.y, run.slipTime) + Math.sin(run.slipTime * Math.PI) * .32,
      lerp(run.spillFrom.z, course.recovery.z, run.slipTime),
    ) : run.cargo === 'empty' ? course.receiving : course.recovery;
    return { id, ...stopped, cargo: run.cargo, loose, braked: run.braked };
  });
}
