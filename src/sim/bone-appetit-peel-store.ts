import type { Collider } from './colliders';
import { PLATE_PASS_OPEN } from './bone-appetit-plate-pass';
import type { Builder, Level } from './level';
import { v3 } from './math';

const PREFIX = 'ck_peel_store_';
const FLOOR = 6.035;

export const BONE_APPETIT_PEEL_STORE = {
  floorY: FLOOR,
  room: { x0: 1290.89, x1: 1294.32, z0: 270.62, z1: 278.76 },
  grade: {
    from: v3(1295.58, FLOOR, 272.42),
    to: v3(1295.58, 10.04, 279.13),
    width: 2.28,
  },
  lowSill: v3(1292.06, FLOOR, 273.85),
  stock: v3(1292.47, FLOOR, 271.56),
  peelHooks: v3(1291.22, FLOOR, 276.45),
  parkedGrade: v3(1295.58, FLOOR, 278.84),
} as const;

const installed = new WeakMap<Level, readonly Collider[]>();
export const boneAppetitPeelStoreGrade = (level: Level) => installed.get(level);

export function appendBoneAppetitPeelStore(level: Level, b: Builder) {
  if (installed.has(level)) return;
  const { room, grade, lowSill, stock, peelHooks } = BONE_APPETIT_PEEL_STORE;
  const solid = (name: string, x: number, y: number, z: number, hx: number, hy: number, hz: number, mat: string) =>
    b.box(x, y, z, hx, hy, hz, mat, 0, PREFIX + name);

  // The east end of the kitchen has a spare bay on the low floor. Its
  // exterior opening faces the kitchen rather than the active plate runs.
  b.floor(room.x0, room.z0, room.x1, room.z1, FLOOR, .26, 'ck_tile').id = PREFIX + 'floor';
  solid('west_wall', 1291.02, FLOOR + 1.41, 274.69, .13, 1.41, 4.07, 'plaster2');
  solid('north_wall', 1292.62, FLOOR + 1.41, 270.73, 1.56, 1.41, .11, 'plaster2');
  solid('front_header', 1292.62, FLOOR + 2.56, 278.64, 1.57, .27, .12, 'wood');
  solid('canopy', 1292.62, FLOOR + 2.87, 274.69, 1.73, .13, 4.07, 'wood');
  solid('front_jamb', 1294.19, FLOOR + 1.53, 278.63, .13, 1.53, .13, 'wood');

  // Look through the low opening at the lowest tin rails. The aisle east of
  // it stays open all the way to the grade toe and the ordinary kitchen exit.
  solid('peek_lintel', lowSill.x, FLOOR + 1.53, lowSill.z, .89, .31, .21, 'wood');
  solid('peek_jamb', 1292.97, FLOOR + .82, lowSill.z, .12, .82, .21, 'wood');
  solid('pan_storage', stock.x, FLOOR + .61, stock.z, 1.04, .61, .43, 'wood').noCam = true;
  solid('peel_base', peelHooks.x, FLOOR + .15, peelHooks.z, .22, .15, 1.08, 'wood').noCam = true;

  const standing = [b.ramp(grade.from.x, grade.from.y, grade.from.z, grade.to.x, grade.to.y, grade.to.z,
    grade.width, 'plank', .36)];
  standing[0].id = PREFIX + 'return_bed';
  for (const side of [-1, 1]) {
    const x = grade.from.x + side * (grade.width / 2 - .08);
    const rail = b.ramp(x, grade.from.y + .82, grade.from.z + .28,
      x, grade.to.y + .82, grade.to.z - .30, .15, 'iron', .58);
    rail.id = PREFIX + 'return_rail_' + side;
    standing.push(rail);
  }
  for (const col of standing) {
    col.hidden = true;
    col.on = false;
    level.rootWalks.push({ flag: PLATE_PASS_OPEN, col });
  }
  installed.set(level, standing);

  const plaques = [
    { pos: v3(1292.57, FLOOR, 278.46), yaw: 0, title: 'BAKEWARE / PEELS', text: [
      'Look under the low frame for the bread tins. The standing aisle beside it always goes back to the kitchen floor.',
      'For the scullery return, go round the east end of the bins. That grade comes down when the draining rack is seated upstairs.',
    ] },
    { pos: v3(1296.45, FLOOR, 271.64), yaw: 0, title: 'STANDING RETURN', text: [
      'This reaches the serving counter. When the rack is on its drain bed, the return grade stays down. Empty plates still use the separate copper run.',
    ] },
  ];
  plaques.forEach((plaque, index) => {
    level.signs.push({ id: PREFIX + 'notice_' + index, ...plaque });
    const { x, y, z } = plaque.pos;
    const displayY = index === 0 ? y + 2.42 : y + .87;
    b.prop('shopsign', x, displayY, z, plaque.yaw, .66, { text: plaque.title });
  });
}
