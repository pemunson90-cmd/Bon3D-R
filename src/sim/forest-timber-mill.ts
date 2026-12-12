import { timberNorthBankZ } from './forest-timber-country';
import { makeTerrain } from './colliders';
import type { Game } from './game';
import type { Builder, Level } from './level';
import { lerp, smooth, v3, type V3 } from './math';
import { createTerrain, terrainFace, terrainHeight, type Terrain } from './terrain';

export const TIMBER_MILL_ZONE = 'wood_split_rock_mill';
export const TIMBER_MILL_NAME = 'Mourning Wood / Split Rock Mill';
export const MILL_COUNTERWEIGHT = 'wood_mill_counterweight';
const SEAT = 'wood_mill_weight_seat';
export const TIMBER_MILL_OPEN = 'latch:' + SEAT;
const MILL_HEIGHT = 18;
const DECK_HEIGHT = MILL_HEIGHT + .08;
const weightHome = v3(500, DECK_HEIGHT + .6, -239);
const weightSeat = v3(507, weightHome.y, weightHome.z);
const westEdge = 458;
const eastEdge = 552;
const bottom = -9;

// Depth is measured north from the edge of Crossed Stems. At depth 20 the rows
// finish straightening at z = -177 - depth.
interface Grade {
  depth: number;
  rollX: number;
  rollY: number;
  footX: number;
  footY: number;
}
const grades: readonly Grade[] = [
  { depth: 0, rollX: 467, rollY: 11.2, footX: 532, footY: 10 },
  { depth: 12, rollX: 468, rollY: 12.5, footX: 532, footY: 10.8 },
  { depth: 24, rollX: 476, rollY: 14.65, footX: 527, footY: 13 },
  { depth: 36, rollX: 471, rollY: 17.9, footX: 533, footY: 15 },
  { depth: 48, rollX: 482, rollY: 19.7, footX: 533, footY: 17.1 },
  { depth: 56, rollX: 488, rollY: 18.55, footX: 526, footY: 18 },
  { depth: 64, rollX: 492, rollY: 18, footX: 523, footY: 18 },
  { depth: 76, rollX: 492, rollY: 18, footX: 523, footY: 18 },
  { depth: 84, rollX: 492, rollY: 18, footX: 523, footY: 18 },
  { depth: 88, rollX: 492, rollY: 24.5, footX: 523, footY: 24.5 },
];

function gradeAt(depth: number): Grade {
  const next = grades.findIndex(row => row.depth >= depth);
  if (next < 0) return grades[grades.length - 1];
  if (next === 0) return grades[0];
  const a = grades[next - 1], b = grades[next];
  const t = (depth - a.depth) / (b.depth - a.depth);
  return {
    depth,
    rollX: lerp(a.rollX, b.rollX, t), rollY: lerp(a.rollY, b.rollY, t),
    footX: lerp(a.footX, b.footX, t), footY: lerp(a.footY, b.footY, t),
  };
}

function northEdge(old: Terrain): V3[] {
  const byX = new Map<number, V3>();
  for (const face of old.faces) {
    if (face.n.y <= .2) continue;
    for (const p of [face.a, face.b, face.c]) {
      if (p.x < westEdge || p.x > eastEdge) continue;
      const current = byX.get(p.x);
      if (!current || p.z < current.z) byX.set(p.x, p);
    }
  }
  return [...byX.values()].sort((a, b) => a.x - b.x);
}

function sculptMill(old: Terrain): Terrain {
  const seam = northEdge(old);
  if (seam.length < 2) throw new Error('Split Rock Mill needs the north edge of Crossed Stems');
  const mill = createTerrain(bottom);
  const rows = [seam];
  const rowGrades = [gradeAt(0)];
  for (let depth = 4; depth <= 88; depth += 4) {
    const grade = gradeAt(depth);
    rowGrades.push(grade);
    rows.push(seam.map(p => {
      const t = Math.min(1, depth / 20);
      const between = smooth((p.x - grade.rollX - 4) / (grade.footX - grade.rollX - 8));
      const shoulder = Math.max(0, Math.min(Math.abs(p.x - grade.rollX), Math.abs(p.x - grade.footX)) - 4);
      const boundary = 5.6 * (1 - smooth(Math.min(p.x - westEdge, eastEdge - p.x) / 7));
      const rim = lerp(grade.rollY, grade.footY, between) + Math.min(2.8, shoulder * .15) + boundary;
      const terrace = smooth((depth - 44) / 8) * (1 - smooth((depth - 76) / 8))
        * smooth((p.x - 478) / 9) * smooth((545 - p.x) / 8);
      const height = lerp(rim, MILL_HEIGHT, terrace);
      return v3(p.x, lerp(p.y, height, smooth(depth / 15)), lerp(p.z, -177, t) - depth);
    }));
  }
  const colEnd = seam.length - 1;
  const lower = (p: V3) => v3(p.x, bottom, p.z);
  for (let row = 1; row < rows.length; row++) {
    const south = rows[row - 1], north = rows[row];
    const grade = rowGrades[row];
    for (let i = 1; i <= colEnd; i++) {
      const a = south[i - 1], b = south[i], c = north[i], d = north[i - 1];
      const x = (a.x + b.x) / 2;
      const pad = grade.depth >= 52 && grade.depth <= 76 && x >= 488 && x <= 537;
      const mat = pad ? 'dirt' : Math.abs(x - grade.footX) <= 4.7 ? 'cobble'
        : Math.abs(x - grade.rollX) <= 5 ? 'dirt' : 'grass';
      terrainFace(mill, a, b, c, mat);
      terrainFace(mill, a, c, d, mat);
    }
    const a = lower(south[0]), b = lower(south[colEnd]), c = lower(north[colEnd]), d = lower(north[0]);
    terrainFace(mill, a, d, c, 'rock');
    terrainFace(mill, a, c, b, 'rock');
  }
  const far = rows[rows.length - 1];
  const rim = [
    ...far, ...rows.slice(0, -1).reverse().map(row => row[colEnd]),
    ...seam.slice(0, -1).reverse(), ...rows.slice(1, -1).map(row => row[0]),
  ];
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length];
    terrainFace(mill, a, b, lower(b), 'rock');
    terrainFace(mill, a, lower(b), lower(a), 'rock');
  }
  return mill;
}

export function timberMillZone(p: V3): string | null {
  return p.x >= westEdge && p.x <= eastEdge && p.z >= -265 && p.z <= timberNorthBankZ(p.x) && p.y >= bottom && p.y <= 48
    ? TIMBER_MILL_ZONE : null;
}

export function timberMillObjective(flags: ReadonlySet<string>): string {
  return flags.has(TIMBER_MILL_OPEN)
    ? 'The inspection room is open. The beam rack is at the west crest above the sawdust grade. The lower tram is at the end of the skid road.'
    : 'Follow the cobbled foot grade to the mill. Draw the counterweight onto its seat with Heart On.';
}

// Wire beside rootyardSync so the completed mechanism stays physically seated after load and later pulses.
export function timberMillSync(game: Game) {
  if (!game.flags.has(TIMBER_MILL_OPEN)) return;
  const weight = game.blocks.find(block => block.def.id === MILL_COUNTERWEIGHT);
  if (!weight) return;
  Object.assign(weight.col.c, weightSeat);
  weight.pullT = 0;
}

export function appendTimberMill(level: Level, b: Builder) {
  const country = level.colliders.find(c => c.id === 'wood_country_ground')?.terrain;
  if (!country) throw new Error('Append Split Rock Mill after Crossed Stems');
  const mill = sculptMill(country);
  level.colliders.push(makeTerrain('wood_mill_ground', mill));

  const box = (name: string, x: number, y: number, z: number, hx: number, hy: number, hz: number, mat: string) =>
    b.box(x, y, z, hx, hy, hz, mat, 0, 'wood_mill_' + name);
  const groundAt = (ground: Terrain, x: number, z: number) => {
    const y = terrainHeight(ground, x, z);
    if (y === null) throw new Error('Split Rock Mill item outside its grade');
    return v3(x, y, z);
  };
  const sign = (id: string, pos: V3, title: string, text: string[], yaw = 0) => {
    level.signs.push({ id: 'wood_mill_' + id, pos, yaw, title, text });
    b.prop('sign', pos.x, pos.y, pos.z, yaw, .95, { text: title });
  };

  const eastApproach = groundAt(country, 532, -135);
  const westApproach = groundAt(country, 467, -159.6);
  sign('east_turn', eastApproach, 'MILL FOOT ROAD', [
    'Head uphill on the north bank. Keep the cedar on the split rock to your left and follow the stone road to the mill.',
  ], Math.PI);
  sign('west_turn', westApproach, 'SAWDUST GRADE', [
    'The west bank climbs beside the mill race. Take the stone road for the steadier climb and come back down this way.',
  ], Math.PI);

  // Two stone shoulders carry one cedar above the grade, leaving the two travel lanes on opposite sides.
  const split = groundAt(mill, 504, -211);
  b.ramp(499, split.y + 1.2, -215, 502.8, split.y + 7.5, -210, 4.3, 'rock', 2.8).id = 'wood_mill_split_west';
  b.ramp(509, split.y + .9, -209, 505.4, split.y + 6.7, -211, 4.7, 'rock', 2.7).id = 'wood_mill_split_east';
  const cedar = v3(503, split.y + 6.5, -211);
  b.prop('tributary_tree', cedar.x, cedar.y, cedar.z, .35, 3.7);
  b.cyl(cedar.x, cedar.y + 10.4, cedar.z, 1.8, 10.7, 'wood', 'wood_mill_split_cedar').hidden = true;
  const viewpoint = groundAt(mill, 515, -214);
  b.prop('bench', viewpoint.x, viewpoint.y, viewpoint.z, -.5, 1);
  sign('split', groundAt(mill, 518, -215.5), 'SPLIT ROCK', [
    'The mill road was cheaper to bend than the cedar. The bench faces the sawdust grade.',
  ], Math.PI / 2);

  for (const [i, [x, z, scale]] of [
    [461, -202, 1.8], [463, -223, 2.05], [479, -246, 1.85], [483, -255, 1.6],
    [541, -194, 1.7], [544, -211, 2.05], [543, -232, 1.65], [539, -250, 1.9],
  ].entries()) {
    const p = groundAt(mill, x, z);
    b.prop('tributary_tree', p.x, p.y, p.z, i * .6, scale);
    b.cyl(p.x, p.y + 3 * scale, p.z, .56 * scale, 3 * scale, 'wood', 'wood_mill_tree_' + i).hidden = true;
  }

  b.floor(491, -249, 525, -230, DECK_HEIGHT, .5, 'plank').id = 'wood_mill_floor';
  // An open-sided saw shelter shares a full back wall with the gated inspection room.
  for (const x of [492, 511]) for (const z of [-248, -231])
    box('roof_post_' + x + '_' + z, x, DECK_HEIGHT + 2.6, z, .3, 2.6, .3, 'wood');
  b.ramp(491, DECK_HEIGHT + 5, -239.5, 512, DECK_HEIGHT + 5.8, -239.5, 19.4, 'plank', .42).id = 'wood_mill_shelter_roof';
  box('saw_foot', 496, DECK_HEIGHT + .42, -245.2, 2.15, .42, .9, 'wood');
  box('saw_rail', 496, DECK_HEIGHT + 1.18, -245.2, 2.3, .1, .3, 'iron');
  for (const x of [494.2, 497.8])
    box('saw_frame_' + x, x, DECK_HEIGHT + 2.1, -245.2, .2, 1.38, .22, 'wood');
  box('saw_frame_top', 496, DECK_HEIGHT + 3.45, -245.2, 2.08, .18, .26, 'wood');
  box('saw_blade', 496.1, DECK_HEIGHT + 2, -245.2, .09, 1.38, .36, 'iron');
  for (const z of [-247.15, -243.3])
    box('sorted_timber_' + z, 501, DECK_HEIGHT + .4, z, 1.78, .4, .55, 'wood');

  // Wheel, axle and race framing sit outside the pedestrian milling bay.
  const wheel = v3(488.2, MILL_HEIGHT + 2.7, -242.6);
  box('wheel_axle', 489.3, wheel.y, wheel.z, 1.5, .15, .15, 'iron');
  for (let i = 0; i < 10; i++) {
    const at = (index: number) => {
      const angle = .13 + index * Math.PI * 2 / 10;
      return v3(wheel.x, wheel.y + Math.sin(angle) * 2.82, wheel.z + Math.cos(angle) * 2.82);
    };
    const a = at(i), end = at(i + 1);
    b.ramp(a.x, a.y, a.z, end.x, end.y, end.z, .72, 'wood', .26).id = 'wood_mill_wheel_rim_' + i;
    if (i % 2 === 0) b.ramp(wheel.x, wheel.y, wheel.z, a.x, a.y, a.z, .36, 'wood', .19).id = 'wood_mill_wheel_spoke_' + i;
  }
  for (const x of [486.4, 489.8])
    box('race_wall_' + x, x, MILL_HEIGHT + .18, -242.6, .32, .36, 6.85, 'stone');

  // The shared Heart motor moves the caged 1.2 m block along the guides. Only a block latches the seat.
  const weight = box('weight_solid', weightHome.x, weightHome.y, weightHome.z, .6, .6, .6, 'iron');
  weight.hidden = true;
  weight.tag = 'block';
  level.blocks.push({ id: MILL_COUNTERWEIGHT, col: weight, home: weightHome, min: weightHome, max: weightSeat, caged: true });
  level.plates.push({ id: SEAT, pos: v3(weightSeat.x, DECK_HEIGHT, weightSeat.z), r: .78 });
  for (const z of [-239.82, -238.18])
    box('weight_rail_' + z, 503.45, DECK_HEIGHT + .16, z, 4.25, .16, .11, 'iron');
  sign('weight', v3(508.1, DECK_HEIGHT, -237.25), 'MILL WEIGHT', [
    'Stand at the east end of the rails. Pull the weight toward the round seat with {ability}. Step beside the track when it comes.',
    'With the weight seated, the inspection-room shutter stays open. The foot road and sawdust grade stay clear.',
  ], -Math.PI / 2);
  b.prop('shopsign', 508.55, DECK_HEIGHT + 1.5, -238.65, Math.PI / 2, .62, { text: 'PULL FROM HERE' });

  const roomY = DECK_HEIGHT + 2.35;
  for (const [z, width] of [[-243.35, 1.65], [-234.65, 1.65]] as const)
    box('room_end_' + z, 513, roomY, z, .22, 2.35, width, 'wood');
  box('room_north', 519, roomY, -245, 6.05, 2.35, .22, 'wood');
  box('room_south', 519, roomY, -233, 6.05, 2.35, .22, 'wood');
  box('room_east', 525, roomY, -239, .23, 2.35, 6.05, 'wood');
  box('room_roof', 519, DECK_HEIGHT + 4.75, -239, 6.22, .28, 6.22, 'plank');
  box('room_lintel', 513, DECK_HEIGHT + 4.02, -239, .22, .68, 2.7, 'wood');
  const shutter = box('shutter_solid', 513, DECK_HEIGHT + 1.7, -239, .21, 1.7, 2.7, 'wood');
  shutter.hidden = true;
  level.gates.push({ id: 'wood_mill_room_shutter', cols: [shutter], rule: { flag: TIMBER_MILL_OPEN },
    pos: v3(513, DECK_HEIGHT, -239), yaw: 0, w: 5.4, h: 3.4, style: 'wood' });
  sign('inspection', v3(520.2, DECK_HEIGHT, -235.5), 'INSPECTION ROOM', [
    'The samples with roots go back to the nursery. Any beam that still asks for water stays out of the city order.',
  ]);
  level.collectibles.push({ id: 'wood_mill_inspection_fragment', type: 'fragment',
    pos: v3(522.1, DECK_HEIGHT + .65, -239), zone: TIMBER_MILL_ZONE, optional: true });

  const millArrival = groundAt(mill, 529, -232);
  sign('mill_arrival', millArrival, 'SPLIT ROCK MILL', [
    'The shelter and weight rails are west. For the faster way down, cross the apron to the sawdust grade.',
  ], Math.PI);
  sign('roll_start', groundAt(mill, 488.7, -230.4), 'SAWDUST GRADE', [
    'Fold and roll around the west bank. Brake for the bend before the old skid road. The stone foot road runs back past the cedar.',
  ], Math.PI / 2);
  level.checkpoints.push({ id: 'wood_cp_mill', name: TIMBER_MILL_NAME,
    pos: groundAt(mill, 531, -234), yaw: Math.PI });
}
