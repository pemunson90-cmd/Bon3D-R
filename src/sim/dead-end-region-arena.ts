import { BIG_FINISH } from './dead-end-region-origin';
import { makeTerrain } from './colliders';
import { Builder, type Level } from './level';
import { lerp, v3, type V3 } from './math';
import { createTerrain, terrainFace, terrainHeight } from './terrain';

export interface DeadEndArenaAnchors {
  arenaOrigin: V3;
  causewayTown: V3;
}

// Keep the original arena and sword bridge as a single translated core.
// The town end takes the terrain owner's named causewayTown anchor.
export const DEAD_END_ARENA_ORIGIN = BIG_FINISH;
const SWORD_BRIDGE_END = 30;
const SEAM_HALF_WIDTH = 3.6;

interface Station {
  t: number;
  roadZ: number; roadY: number; half: number;
  rimZ: number; rimY: number; rimHalf: number;
  ditchY: number; shoulder: number;
}

// Offsets from the chord between the two seams. On the west bend the road
// drops below the old span, then climbs beside its foundations toward town.
const sections: readonly Station[] = [
  { t: .035, roadZ: 0, roadY: 0, half: 4.4, rimZ: -11, rimY: .4, rimHalf: 2.6, ditchY: -.4, shoulder: 3 },
  { t: .10, roadZ: 3, roadY: .2, half: 5.8, rimZ: -15, rimY: 1.3, rimHalf: 3.8, ditchY: -.7, shoulder: 7 },
  { t: .18, roadZ: 10, roadY: -.45, half: 7, rimZ: -20, rimY: 3.4, rimHalf: 4.3, ditchY: -1.1, shoulder: 11 },
  { t: .25, roadZ: 18, roadY: -1.5, half: 7, rimZ: -22, rimY: 7.4, rimHalf: 5.9, ditchY: -3.1, shoulder: 15 },
  { t: .34, roadZ: 18, roadY: -3.3, half: 7, rimZ: -17, rimY: 10.5, rimHalf: 5.6, ditchY: -6.2, shoulder: 12 },
  { t: .44, roadZ: 17, roadY: -4.2, half: 7, rimZ: -10, rimY: 12.3, rimHalf: 4.8, ditchY: -7.1, shoulder: 13 },
  { t: .53, roadZ: 16, roadY: -4.2, half: 7, rimZ: -7, rimY: 10.8, rimHalf: 4.1, ditchY: -6.4, shoulder: 14 },
  { t: .62, roadZ: 13, roadY: -2.55, half: 7.3, rimZ: -5, rimY: 8.2, rimHalf: 3.9, ditchY: -3.7, shoulder: 11 },
  { t: .71, roadZ: 15, roadY: -.85, half: 6.7, rimZ: 2.4, rimY: 5.7, rimHalf: 3.6, ditchY: -1.2, shoulder: 3.1 },
  { t: .79, roadZ: 5.5, roadY: .35, half: 5.5, rimZ: -5, rimY: 2.6, rimHalf: 3.1, ditchY: .2, shoulder: 5.5 },
  { t: .87, roadZ: 2, roadY: .5, half: 4.8, rimZ: -6, rimY: .9, rimHalf: 2, ditchY: .25, shoulder: 3.6 },
  { t: .94, roadZ: .2, roadY: .13, half: 3.9, rimZ: -5.7, rimY: .25, rimHalf: 1, ditchY: .08, shoulder: 1.2 },
];

const SOURCE_WIDTH = 10;
const RIM_CENTER = 2;
const DITCH = 4;
const ROAD_CENTER = 6;
const OUTER_SHELF = 8;
const roadBands = ['rock', 'dirt', 'dirt', 'rock', 'stone', 'stone', 'stone', 'cobble', 'rock'];

export function deadEndArenaPoint(anchors: DeadEndArenaAnchors, local: V3) {
  const a = anchors.arenaOrigin;
  return v3(a.x + local.x, a.y + local.y, a.z + local.z);
}

function buildRows(anchors: DeadEndArenaAnchors) {
  const a = deadEndArenaPoint(anchors, v3(SWORD_BRIDGE_END, 0, 0));
  const town = anchors.causewayTown;
  const seam = (p: V3) => Array.from({ length: SOURCE_WIDTH }, (_, i) =>
    v3(p.x, p.y, p.z + lerp(-SEAM_HALF_WIDTH, SEAM_HALF_WIDTH, i / (SOURCE_WIDTH - 1))));
  const interior = sections.map(s => {
    const x = lerp(a.x, town.x, s.t), y = lerp(a.y, town.y, s.t), z = lerp(a.z, town.z, s.t);
    const rimNorth = s.rimZ - s.rimHalf, rimSouth = s.rimZ + s.rimHalf;
    const roadNorth = s.roadZ - s.half, roadSouth = s.roadZ + s.half;
    const between = lerp(rimSouth, roadNorth, .57);
    return [
      v3(x, y + s.rimY + 1.2, z + rimNorth - Math.min(3.2, s.rimHalf)),
      v3(x, y + s.rimY, z + rimNorth),
      v3(x, y + s.rimY, z + s.rimZ),
      v3(x, y + s.rimY, z + rimSouth),
      v3(x, y + s.ditchY, z + between),
      v3(x, y + s.roadY, z + roadNorth),
      v3(x, y + s.roadY, z + s.roadZ),
      v3(x, y + s.roadY, z + roadSouth),
      v3(x, y + s.roadY + .12, z + roadSouth + s.shoulder * .72),
      v3(x, y + s.roadY + .86, z + roadSouth + s.shoulder),
    ];
  });
  return [seam(a), ...interior, seam(town)];
}

export function deadEndWashRoads(anchors: DeadEndArenaAnchors) {
  const rows = buildRows(anchors);
  return [rows.map(row => row[ROAD_CENTER]), rows.map(row => row[RIM_CENTER])];
}

function makeGround(rows: V3[][]) {
  const bottomY = Math.min(rows[0][0].y, rows[rows.length - 1][0].y) - 12;
  const ground = createTerrain(bottomY);
  const under = rows.map(row => row.map(p => v3(p.x, bottomY, p.z)));
  for (let j = 1; j < rows.length; j++) {
    for (let i = 1; i < SOURCE_WIDTH; i++) {
      const a = rows[j - 1][i - 1], b = rows[j][i - 1], c = rows[j][i], d = rows[j - 1][i];
      const loA = under[j - 1][i - 1], loB = under[j][i - 1], loC = under[j][i], loD = under[j - 1][i];
      const mat = j === 1 || j === rows.length - 1 ? 'stone' : roadBands[i - 1];
      terrainFace(ground, a, d, c, mat);
      terrainFace(ground, a, c, b, mat);
      terrainFace(ground, loA, loC, loD, 'rock');
      terrainFace(ground, loA, loB, loC, 'rock');
    }
  }
  const last = rows.length - 1;
  const rim = [
    ...rows[0].slice().reverse(),
    ...rows.slice(1).map(row => row[0]),
    ...rows[last].slice(1),
    ...rows.slice(1, -1).reverse().map(row => row[SOURCE_WIDTH - 1]),
  ];
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length];
    const loA = v3(a.x, bottomY, a.z), loB = v3(b.x, bottomY, b.z);
    terrainFace(ground, a, b, loB, 'rock');
    terrainFace(ground, a, loB, loA, 'rock');
  }
  return ground;
}

export interface DeadEndArenaSites {
  overlook: V3;
  brokenSpan: readonly [V3, V3];
  chainYard: V3;
  rearLanding: V3;
  flameLanding: V3;
}

const sitesByLevel = new WeakMap<Level, DeadEndArenaSites>();
export const deadEndArenaSites = (level: Level) => sitesByLevel.get(level);

export function deadEndArenaApproachContains(p: V3, anchors: DeadEndArenaAnchors) {
  const startX = anchors.arenaOrigin.x + SWORD_BRIDGE_END;
  const t = (p.x - startX) / (anchors.causewayTown.x - startX);
  if (t < 0 || t > 1) return false;
  const i = sections.findIndex(s => s.t > t);
  const before = sections[i < 0 ? sections.length - 1 : i - 1];
  const after = sections[i];
  const beforeT = before?.t ?? 0, afterT = after?.t ?? 1;
  const k = (t - beforeT) / (afterT - beforeT);
  const min = (s: Station | undefined) => s ? s.rimZ - s.rimHalf - Math.min(3.2, s.rimHalf) : -SEAM_HALF_WIDTH;
  const max = (s: Station | undefined) => s ? s.roadZ + s.half + s.shoulder : SEAM_HALF_WIDTH;
  const z = p.z - lerp(anchors.arenaOrigin.z, anchors.causewayTown.z, t);
  return z >= lerp(min(before), min(after), k) && z <= lerp(max(before), max(after), k);
}

export function appendDeadEndArenaRegion(level: Level, anchors: DeadEndArenaAnchors) {
  const rows = buildRows(anchors);
  const ground = makeGround(rows);
  level.colliders.push(makeTerrain('dead_end_arena_approach_ground', ground));

  const b = new Builder();
  const sample = (station: number, band: number, dx = 0, dz = 0) => {
    const row = rows[station + 1][band];
    const x = row.x + dx, z = row.z + dz;
    return v3(x, terrainHeight(ground, x, z) ?? row.y, z);
  };
  const prop = (type: string, p: V3, yaw = 0, scale = 1, text?: string) =>
    b.prop(type, p.x, p.y, p.z, yaw, scale, { text });
  const sign = (id: string, p: V3, yaw: number, title: string, text: string[]) => {
    level.signs.push({ id: 'dead_end_arena_' + id, pos: p, yaw, title, text });
    prop('sign', p, yaw, .9, title.toUpperCase());
  };
  const slab = (p: V3, hx: number, height: number, hz: number, mat: string, yaw = 0) =>
    b.box(p.x, p.y + height / 2, p.z, hx, height / 2, hz, mat, yaw);

  const verge = sample(8, ROAD_CENTER, 0, -4);
  level.checkpoints.push({ id: 'cp_dead_end_wash', name: 'Arena wash / Chain yard', pos: verge, yaw: Math.PI / 2 });
  const overlook = sample(3, RIM_CENTER);
  const brokenSpan = [sample(4, DITCH), sample(6, DITCH)] as const;
  const chainYard = sample(7, OUTER_SHELF, 0, -2);
  const rearLanding = deadEndArenaPoint(anchors, v3(-24.3, 0, 0));
  const flameLanding = v3(-21, 0, 0);
  sitesByLevel.set(level, { overlook, brokenSpan, chainYard, rearLanding, flameLanding });

  // The road and the old span disagree in plan. Their two broken heads face
  // the wash, leaving its walkable bed open around the snapped masonry.
  for (const [i, p] of brokenSpan.entries()) {
    const head = v3(p.x, p.y, p.z - 3.1);
    slab(head, 2.4, i === 0 ? 5.7 : 4.6, 1.4, 'ruin');
    slab(v3(head.x + (i === 0 ? 1.8 : -1.8), head.y + 4.05, head.z), 2.1, .58, 2.3, 'column');
  }
  // The failed load fell into a catch ditch. Repair equipment stays on the
  // shoulder; the through road and the walk to the first town gate stay clear.
  slab(chainYard, 3.1, .65, 1.45, 'plank', .19);
  slab(v3(chainYard.x - 4.6, chainYard.y, chainYard.z - .1), .42, 3.65, .42, 'column');
  slab(v3(chainYard.x + 4.6, chainYard.y, chainYard.z - .1), .42, 3.65, .42, 'column');
  slab(v3(chainYard.x, chainYard.y + 3.65, chainYard.z - .1), 5.1, .35, .52, 'iron');
  prop('lamp', sample(7, OUTER_SHELF, -6, -1));
  prop('lamp', sample(8, OUTER_SHELF, 6, -1));

  // A fallen inspection deck makes a low through-cut on this broad shoulder.
  const crawlIn = sample(4, OUTER_SHELF, -5.5, -1.6);
  const crawlOut = sample(4, OUTER_SHELF, 4, -1.6);
  const clearance = 1.48;
  b.ramp(crawlIn.x, crawlIn.y + clearance, crawlIn.z, crawlOut.x, crawlOut.y + clearance, crawlOut.z, 3.8, 'ruin', .23);
  for (const dx of [-3.8, 3.1]) {
    for (const dz of [-3.5, .28]) slab(sample(4, OUTER_SHELF, dx, dz), .32, 1.37, .3, 'column');
  }
  sign('inspection_slot', sample(4, OUTER_SHELF, -7, -1.3), -Math.PI / 2, 'Under the deck', [
    'The old inspection deck has come down on its posts. A folded body fits beneath it.',
    'The open road along the inside of the wash also reaches the chain yard.',
  ]);

  // The rail follows the exposed end of the overlook while both ends of the
  // higher walk remain open. The spire is across the wash, not through a door.
  const rimRail = sample(3, 1, 0, .45);
  slab(rimRail, 4.6, 1.04, .24, 'iron');
  prop('bench', sample(3, RIM_CENTER, 6, -.8), Math.PI / 2, .95);
  prop('spyglass', sample(3, RIM_CENTER, -3.1, -.65), -Math.PI / 2, .95);

  sign('arena_fork', sample(2, ROAD_CENTER, -3, 4.4), -Math.PI / 2, 'Town road', [
    'The straight span dropped into the wash. Stay on the paved bend for Dead End.',
    'The high seats still have a walk along the rim. It comes back to this road before the town gate.',
  ]);
  sign('chain_yard', sample(7, ROAD_CENTER, 0, 4.65), Math.PI / 2, 'Chain yard', [
    'Recovered from the arena road: two sound lengths of chain and a board painted FINAL BOUT.',
    'The frame would not fit back through the arch. Unbolt it here and send the pieces back one at a time.',
  ]);
  sign('rim_view', sample(3, RIM_CENTER, 2.6, 1.4), Math.PI / 2, 'Upper seats', [
    'That is the same spire above the broken road. You can see where the arena floor ends and the old span starts.',
    'Either end of the rim walk returns to the paved road. The wash below catches a short glide.',
  ]);
  sign('town_return', sample(10, ROAD_CENTER, -3, 2.7), Math.PI / 2, 'The Big Finish', [
    'Go back around the wash to reach the arena. The paved lower road and the upper seats meet before the sword bridge.',
  ]);

  // The high walk reaches an arena-facing lip. It stays outside the walls.
  // Walking returns to the fork; the old north ledge still needs a glide.
  const spur = [
    sample(1, RIM_CENTER), deadEndArenaPoint(anchors, v3(41.5, 3.25, -29)),
    deadEndArenaPoint(anchors, v3(30, 6.1, -34)), deadEndArenaPoint(anchors, v3(20, 8.55, -34)),
    deadEndArenaPoint(anchors, v3(11, 10.6, -27)),
  ];
  for (let i = 1; i < spur.length; i++) {
    const p = spur[i - 1], q = spur[i];
    b.ramp(p.x, p.y, p.z, q.x, q.y, q.z, 5.1, 'stone', .7);
    b.floor(q.x - 2.6, q.z - 2.55, q.x + 2.6, q.z + 2.55, q.y, 1.4, 'ruin');
    b.cyl(q.x, q.y - 1.4, q.z, 1.25, 7, 'rock');
  }
  const lip = spur[spur.length - 1];
  slab(v3(lip.x + 2.35, lip.y, lip.z), .24, .86, 2.4, 'iron');
  sign('north_ledge_view', v3(lip.x + .8, lip.y, lip.z - .9), Math.PI / 2, 'North ledge', [
    'Look down and west. The ledge with the score board is still hanging on.',
    'With the Wing you can glide to it. Take the stone walk back if you are staying on foot.',
  ]);

  // The existing Old Flame lever still earns rear access. The old approach
  // ramp and its lower landing stay in place; the matching carriage meets it.
  const west = deadEndArenaPoint(anchors, v3(-28.2, 0, -3.55));
  const east = deadEndArenaPoint(anchors, v3(-18.2, 0, 3.55));
  b.floor(west.x, west.z, east.x, east.z, west.y, 4.5, 'stone');
  slab(v3(west.x, west.y, rearLanding.z), .27, 1.1, 3.55, 'ruin');
  for (const z of [west.z, east.z]) slab(v3((west.x + east.x) / 2, west.y, z), 5, 1.1, .25, 'iron');
  for (const [p, side] of [[rearLanding, -1], [flameLanding, 1]] as const) {
    slab(v3(p.x + side * 1.45, p.y, p.z - 1.6), .47, .7, 1.12, 'plank', Math.PI / 2);
  }
  level.doors.push(
    { id: 'dead_end_arena_rear_in', at: v3(-19.55, 0, -.7),
      to: { ...rearLanding }, yaw: Math.PI / 2, checkpoint: 'cp_arena', needFlag: 'lever_west',
      label: 'Ride the rear carriage to The Big Finish', hint: 'The lever beside the Old Flame ramp opens the rear gate.' },
    { id: 'dead_end_arena_rear_out', at: deadEndArenaPoint(anchors, v3(-26.15, 0, -.5)),
      to: v3(-22.9, 0, 0), yaw: -Math.PI / 2, checkpoint: 'cp_lilith', needFlag: 'lever_west',
      label: 'Ride the rear carriage to the Old Flame ramp' },
  );

  for (const [id, p] of [
    ['wash', sample(6, DITCH, -3, 1.3)],
    ['span', sample(5, DITCH, -4, -.9)],
    ['rim', sample(3, RIM_CENTER, -5.2, .75)],
    ['bench', sample(7, OUTER_SHELF, -5.6, -1.1)],
  ] as const) {
    level.collectibles.push({ id: 'dead_end_arena_frag_' + id, type: 'fragment',
      pos: v3(p.x, p.y + .7, p.z), zone: 'causeway', optional: true });
  }
  for (const c of b.cols) c.id = 'dead_end_arena_' + c.id;
  level.colliders.push(...b.cols);
  level.props.push(...b.props);
}
