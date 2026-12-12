import { makeBox, makeTerrain, type Collider } from './colliders';
import { TIMBER_TRAM_READY } from './forest-timber-country';
import { MILL_BEAM_STAGED, millFreightPose } from './forest-timber-mill-freight';
import type { Game } from './game';
import type { Level } from './level';
import { lerp, smooth, v3, type V3 } from './math';
import { createTerrain, terrainFace, terrainHeight, type Terrain } from './terrain';

type Consider = (pos: V3, range: number, text: string, kind: string, action: () => void) => void;

interface Section {
  x: number;
  toe: number;
  run: number;
  shoulder: number;
  bed: number;
  bank: number;
}

// X advances down the existing foot road. The toes blend into its south
// verge, leaving the skid, its grading marks and the freight berth to the north.
const profile: readonly Section[] = [
  { x: 498, toe: -122.5, run: -119.5, shoulder: -117.2, bed: 0, bank: 0 },
  { x: 504, toe: -120.7, run: -117.9, shoulder: -115.4, bed: .11, bank: .24 },
  { x: 513, toe: -120.8, run: -118.3, shoulder: -115.9, bed: .20, bank: .63 },
  { x: 523, toe: -122.2, run: -119.8, shoulder: -118.05, bed: .14, bank: .68 },
  { x: 532, toe: -123.5, run: -120.9, shoulder: -118.4, bed: .09, bank: .70 },
  { x: 539, toe: -123.25, run: -121.2, shoulder: -118.85, bed: .04, bank: .51 },
  { x: 544, toe: -126.0, run: -122.8, shoulder: -119.1, bed: .045, bank: .22 },
  { x: 548, toe: -126.3, run: -122.65, shoulder: -119.5, bed: .14, bank: .18 },
  { x: 550.5, toe: -126.3, run: -122.5, shoulder: -119.7, bed: .42, bank: .4 },
  { x: 552, toe: -126.05, run: -122.5, shoulder: -120.1, bed: 0, bank: 0 },
];

export const TRAM_TURNOUT = {
  roof: { center: v3(536.7, 4.82, -124.9), size: v3(8.1, .24, 3.15) },
  bench: { x: 535.6, z: -124.55, width: 3.28, depth: .8, height: .91 },
  lever: { x: 539.6, z: -124.48 },
  threshold: { x: 539.55, z: -126.18 },
  inspection: { x: 535.85, z: -126.18 },
  signal: { x: 542.35, z: -124.92 },
  entry: { x: 499.9, z: -122.9 },
  catch: { x: 551.05, z0: -126.05, z1: -119.95 },
} as const;

interface Site {
  posts: readonly V3[];
  bench: V3;
  lever: V3;
  threshold: V3;
  inspection: V3;
  signal: V3;
  entry: V3;
  stop: V3;
  toes: readonly V3[];
}
const sites = new WeakMap<Level, Site>();
const holds = new WeakSet<Game>();
export const forestTramTurnoutSite = (level: Level) => sites.get(level);
export const resetForestTramTurnout = (game: Game) => { holds.delete(game); };

export type TurnoutAspect = 'freight' | 'hold' | 'closed' | 'parked' | 'clear';
export function forestTramTurnoutAspect(game: Game): TurnoutAspect {
  const staged = game.flags.has(MILL_BEAM_STAGED);
  const beam = staged ? null : millFreightPose(game);
  // A paused skid occupies the grade just as a moving skid does. The mill
  // rack is west and well north of this approach, outside this condition.
  if (beam && beam.pos.x >= 510 && beam.pos.z >= -154 && beam.pos.z < -135) return 'freight';
  if (holds.has(game)) return 'hold';
  if (staged) return 'parked';
  return game.flags.has(TIMBER_TRAM_READY) ? 'clear' : 'closed';
}
export const forestTramTurnoutHeld = (game: Game) => holds.has(game);

function bankedGround(base: Terrain) {
  const hillside = createTerrain(-4);
  const samples: Section[] = [profile[0]];
  for (let i = 1; i < profile.length; i++) {
    const a = profile[i - 1], b = profile[i];
    const pieces = Math.ceil((b.x - a.x) / 1.4);
    for (let j = 1; j <= pieces; j++) {
      const t = j / pieces;
      // Centreline stations remain monotone in X. Smooth only the crossfall
      // change so the wheel can follow the bend without separate kicker slabs.
      const bank = lerp(a.bank, b.bank, smooth(t));
      samples.push({ x: lerp(a.x, b.x, t), toe: lerp(a.toe, b.toe, t),
        run: lerp(a.run, b.run, t), shoulder: lerp(a.shoulder, b.shoulder, t),
        bed: lerp(a.bed, b.bed, t), bank });
    }
  }
  const path = samples.map(s => {
    const { toe, run, shoulder, bank, bed } = s;
    const at = (z: number, dist: number) =>
      v3(s.x, (terrainHeight(base, s.x, z) ?? 1) + .04 + dist, z);
    return [at(toe, 0), at(lerp(toe, run, .45), bed * .60), at(run, bed),
      at(lerp(run, shoulder, .50), bed + bank * .55),
      at(lerp(run, shoulder, .83), bed + bank), at(shoulder, 0)];
  });
  const under = (p: V3) => v3(p.x, hillside.bottom, p.z);
  const mats = ['grass', 'dirt', 'dirt', 'dirt', 'grass'];
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i];
    for (let j = 1; j < a.length; j++) {
      const mat = a[0].x >= 544 && j > 1 && j < 5 ? 'stone' : mats[j - 1];
      terrainFace(hillside, a[j - 1], a[j], b[j], mat);
      terrainFace(hillside, a[j - 1], b[j], b[j - 1], mat);
      terrainFace(hillside, under(a[j - 1]), under(b[j]), under(a[j]), 'stone');
      terrainFace(hillside, under(a[j - 1]), under(b[j - 1]), under(b[j]), 'stone');
    }
  }
  const last = path.length - 1;
  const rim = [...path.map(row => row[0]), ...path[last].slice(1),
    ...path.slice(0, last).reverse().map(row => row[row.length - 1]), ...path[0].slice(1, -1).reverse()];
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length];
    terrainFace(hillside, a, b, under(b), 'stone');
    terrainFace(hillside, a, under(b), under(a), 'stone');
  }
  return hillside;
}

export function appendForestTramTurnout(level: Level) {
  const base = level.colliders.find(c => c.id === 'wood_country_ground')?.terrain;
  if (!base || sites.has(level)) return;
  const hillside = bankedGround(base);
  const surface = (x: number, z: number) =>
    v3(x, Math.max(terrainHeight(base, x, z) ?? -4, terrainHeight(hillside, x, z) ?? -4), z);
  level.colliders.push(makeTerrain('wood_tram_turnout_earth', hillside));

  const { roof, bench, lever, threshold, inspection, signal, entry, catch: back } = TRAM_TURNOUT;
  const posts = [surface(532.9, -125.98), surface(532.9, -123.55),
    surface(540.5, -125.98), surface(540.5, -123.55)];
  const benchFoot = surface(bench.x, bench.z);
  const stop = surface(back.x, (back.z0 + back.z1) / 2);
  const set = (c: Collider) => { c.hidden = true; level.colliders.push(c); };
  set(makeBox('wood_tram_turnout_roof', roof.center.x, roof.center.y, roof.center.z,
    roof.size.x / 2, roof.size.y / 2, roof.size.z / 2, 'plank'));
  for (const [i, p] of posts.entries()) {
    const h = roof.center.y - p.y;
    set(makeBox('wood_tram_turnout_post_' + i, p.x, p.y + h / 2, p.z, .13, h / 2, .13, 'wood'));
  }
  set(makeBox('wood_tram_turnout_axle_bench', benchFoot.x, benchFoot.y + bench.height / 2, benchFoot.z,
    bench.width / 2, bench.height / 2, bench.depth / 2, 'plank'));
  set(makeBox('wood_tram_turnout_runout_stop', stop.x, stop.y + .45, stop.z,
    .26, .86, (back.z1 - back.z0) / 2, 'wood'));
  const site: Site = {
    posts, bench: benchFoot, lever: surface(lever.x, lever.z), threshold: surface(threshold.x, threshold.z),
    inspection: surface(inspection.x, inspection.z), signal: surface(signal.x, signal.z), stop,
    entry: surface(entry.x, entry.z),
    toes: [surface(499, -121.4), surface(505, -119.0), surface(516, -119.85),
      surface(527, -121.45), surface(542.1, -124.75), surface(543, -126.1),
      surface(548.5, -124.6), surface(549.75, -125.75)],
  };
  sites.set(level, site);
  level.signs.push({
    id: 'wood_tram_turnout_board', pos: site.entry, yaw: -Math.PI / 2, title: 'Turnout',
    text: ['The banked shoulder drops toward the axle shelter. The high foot road runs beside it all the way.',
      'Turn in by the lookout board. If you roll past it, take the catch and follow the pale stones back to the foot road.'],
  });
  const yard = level.signs.find(s => s.id === 'wood_country_tram_yard');
  yard?.text.push('The switch shelter is on the south shoulder. Its banked road ends in the public yard. If you roll past the turn, follow the runout marks back onto this road.');
}

function describe(game: Game, aspect: TurnoutAspect) {
  switch (aspect) {
    case 'freight': return 'A mill beam is on the lower skid. Use the walking road while the beam comes through or waits for its escort.';
    case 'hold': return 'The lookout lever is holding the turnout board. The foot road beside this shelter is open.';
    case 'parked': return game.flags.has(TIMBER_TRAM_READY)
      ? 'The beam is parked on the north berth. From here you can take the foot road or follow the old tram boards.'
      : 'The beam is parked on the north berth. The passenger tram still needs the grading run.';
    case 'closed': return 'The lower approach is clear. The passenger tram still needs the grading run.';
    case 'clear': return 'The lower skid is clear. The tram gate still follows the grading marks.';
  }
}

export function forestTramTurnoutInteract(game: Game, consider: Consider) {
  const site = forestTramTurnoutSite(game.level), p = game.player;
  if (!site || !p.grounded || p.health <= 0 || Math.abs(p.pos.x - site.threshold.x) > 6
      || Math.abs(p.pos.z - site.threshold.z) > 3 || Math.abs(p.pos.y - p.r - site.threshold.y) > .70) return;
  const hold = holds.has(game);
  consider(site.threshold, 1.24, hold ? 'Release the lookout board' : 'Set the lookout board to hold', 'lever', () => {
    if (hold) holds.delete(game); else holds.add(game);
    game.sfx('lever', site.lever.x, site.lever.y + .65, site.lever.z);
    game.toast(describe(game, forestTramTurnoutAspect(game)));
  });
  consider(site.inspection, 1.38, 'Inspect the spare axle and runner', 'read', () => {
    game.say([
      { who: 'Tram inspection bench', text: 'The axle turns in the two wooden saddles. Set the shoe against the short rail to check daylight under its runner.' },
      { who: 'Tram inspection bench', text: describe(game, forestTramTurnoutAspect(game)) },
    ]);
  });
}
