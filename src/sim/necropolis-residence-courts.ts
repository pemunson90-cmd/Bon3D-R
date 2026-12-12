import type { Game } from './game';
import type { Builder, Level } from './level';
import { v3 } from './math';

export const NECROPOLIS_HOUSEHOLD_BAY = {
  origin: v3(131, 0, -135),
  yaw: 0,
  footprint: { minX: -4, maxX: 4, minZ: -3, maxZ: 4, y: 0 },
} as const;

export function necropolisHouseholdPoint(x: number, y: number, z: number) {
  const { origin, yaw } = NECROPOLIS_HOUSEHOLD_BAY;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return v3(origin.x + x * c + z * s, origin.y + y, origin.z + z * c - x * s);
}

type Consider = (pos: ReturnType<typeof v3>, range: number, label: string, kind: string, act: () => void) => void;
const installed = new WeakSet<Level>();
export const hasNecropolisResidenceCourts = (level: Level) => installed.has(level);

export const NECROPOLIS_COURTS = {
  upper: 1.65,
  home: 4.55,
  resident: v3(168.35, 4.55, -134.14),
  worktop: v3(124.55, 0, -135.87),
  dryingRack: v3(156.2, 1.65, -129.75),
  roofBench: v3(173.27, 4.55, -137.2),
} as const;

export function residenceCourtsZone(p: ReturnType<typeof v3>): 'civic' | null {
  const lower = p.x >= 118.55 && p.x <= 140.25 && p.z >= -141 && p.z <= -124;
  const entry = p.x >= 118.8 && p.x <= 122.3 && p.z >= -124 && p.z <= -110;
  const upper = p.x >= 139.9 && p.x <= 174.85 && p.z >= -144 && p.z <= -124.5;
  const returnWalk = p.x >= 153.34 && p.x <= 165 && p.z >= -125 && p.z <= -106.7;
  return (lower || entry || upper || returnWalk) && p.y >= -1.7 && p.y <= 11 ? 'civic' : null;
}

export function appendNecropolisResidenceCourts(level: Level, b: Builder) {
  if (installed.has(level)) return;
  const prefix = 'civic_residence_';
  const { home, upper, resident, worktop, dryingRack, roofBench } = NECROPOLIS_COURTS;
  const floor = (id: string, x0: number, z0: number, x1: number, z1: number, top: number, thick: number, mat: string) => {
    b.floor(x0, z0, x1, z1, top, thick, mat).id = prefix + id;
  };
  const box = (id: string, x: number, y: number, z: number, hx: number, hy: number, hz: number, mat: string) =>
    b.box(x, y, z, hx, hy, hz, mat, 0, prefix + id);
  const grade = (id: string, a: readonly [number, number, number], end: readonly [number, number, number],
    width: number, mat: string, depth: number) =>
    b.ramp(...a, ...end, width, mat, depth);
  const label = (x: number, y: number, z: number, yaw: number, text: string) =>
    b.prop('shopsign', x, y, z, yaw, .72, { text });

  // The west return passes the depot's east wall and lands north of Sorting Street.
  grade('sorting_lane', [120.55, .015, -110.7], [120.55, 0, -124.12], 3.50, 'cobble', .58).id = prefix + 'sorting_lane';
  floor('common_yard', 118.60, -141, 140.2, -124, 0, 1.7, 'cobble');
  floor('upper_court', 151.94, -144, 174.85, -124.5, upper, 1.75, 'stone');
  grade('court_link', [140.02, 0, -127.55], [152.07, upper, -127.55], 5.2, 'cobble', .50).id = prefix + 'court_link';

  // The east return skirts the archive's north-west corner without using its
  // interior or the reading gallery. Its south toe lands on the public porch.
  floor('archive_side_lane', 153.34, -121.2, 155.78, -106.8, .015, .63, 'cobble');
  floor('archive_north_turn', 153.34, -121.2, 165.15, -118.30, .015, .63, 'cobble');
  grade('archive_return', [162.65, .016, -119.86], [162.65, upper, -124.62], 4.2, 'stone', .42).id = prefix + 'archive_return';

  box('archive_lane_outer_rail', 153.41, .46, -116.1, .075, .45, 4.95, 'iron');
  box('archive_turn_north_rail', 156.86, .46, -121.12, 3.43, .45, .075, 'iron');
  box('common_back_wall', 129.38, .55, -140.80, 10.74, .55, .18, 'brick');
  box('common_east_wall', 140.06, .54, -135.52, .13, .54, 5.37, 'brick');
  box('common_south_wall', 131.35, .50, -124.16, 9.02, .50, .15, 'brick');
  box('upper_north_wall', 163.37, upper + .49, -143.83, 11.37, .49, .16, 'brick');
  box('upper_east_wall', 174.71, upper + .52, -134.16, .12, .52, 9.65, 'brick');
  box('upper_south_west', 155.82, upper + .48, -124.66, 3.87, .48, .13, 'brick');
  box('upper_south_east', 169.0, upper + .48, -124.66, 4.13, .48, .13, 'brick');

  // Brick work below a residential timber floor. The upper threshold is open
  // on the west and east so the roof of the wash lean-to gives a real alternate.
  floor('home_floor', 164.06, -138.30, 171.1, -131.66, home, .40, 'plank');
  floor('wash_roof_terrace', 170.92, -138.30, 174.75, -133.69, home, .40, 'stone');
  grade('home_approach', [153.00, upper, -135.06], [164.25, home, -135.06], 3.10, 'stone', .43).id = prefix + 'home_approach';
  grade('roof_alternate', [173.36, upper, -125.14], [173.36, home, -133.84], 2.74, 'stone', .43).id = prefix + 'roof_alternate';
  for (const dz of [-1.45, 1.45]) {
    grade('home_rail', [153, upper + .73, -135.06 + dz], [164.24, home + .73, -135.06 + dz],
      .14, 'iron', .73).id = prefix + 'home_rail_' + dz;
  }
  box('terrace_north', 172.90, home + .44, -138.18, 1.79, .44, .08, 'iron');
  box('terrace_east', 174.64, home + .44, -135.97, .08, .44, 2.18, 'iron');
  box('terrace_south_west', 171.40, home + .44, -133.79, .45, .44, .08, 'iron');
  grade('roof_outer_rail', [174.62, upper + .73, -125.24], [174.62, home + .73, -133.84],
    .15, 'iron', .73).id = prefix + 'roof_outer_rail';
  box('home_ground_back', 167.62, 2.9, -138.20, 3.59, 1.25, .15, 'brick');
  box('wash_lean_to_back', 172.88, 2.90, -138.18, 1.74, 1.25, .15, 'brick');
  box('home_north', 167.58, 6.1, -138.17, 3.44, 1.55, .14, 'brick');
  box('home_south', 167.56, 6.1, -131.80, 3.43, 1.55, .14, 'plaster2');
  for (const x of [164.18, 170.97]) {
    box('home_jamb_back_' + x, x, 6.1, -137.63, .14, 1.55, .54, 'brick');
    box('home_jamb_front_' + x, x, 6.1, -132.58, .14, 1.55, .77, 'brick');
    box('home_lintel_' + x, x, 7.35, -135.17, .16, .30, 2.25, 'stone');
  }
  floor('home_canopy', 163.92, -138.40, 171.19, -131.53, 7.83, .20, 'copper');

  const furniture = (id: string, p: ReturnType<typeof v3>, w: number, h: number, depth: number) =>
    box(id, p.x, p.y + h / 2, p.z, w / 2, h / 2, depth / 2, 'plank').hidden = true;
  furniture('common_worktop', worktop, 2.44, 1.06, 1.18);
  furniture('drying_rack', dryingRack, 2.38, 1.18, .92);
  furniture('roof_bench', roofBench, 1.65, .52, .54);
  box('upstairs_settle', 167.78, home + .31, -132.36, 1.40, .31, .37, 'plank');
  box('upstairs_shelf', 167.00, home + .83, -137.59, 1.03, .83, .40, 'plank');
  b.cyl(resident.x, resident.y + 1.53, resident.z, .42, 1.53, 'stone', prefix + 'caretaker').hidden = true;
  label(120.6, 2.18, -122.4, 0, 'COMMON YARD');
  label(145.9, 2.93, -129.56, 0, 'WASH COURT / UPPER ROOMS');
  label(162.5, 3.33, -124.0, Math.PI, 'ARCHIVE PORCH');
  b.prop('lamp', 135.9, 0, -137);
  b.prop('lamp', 158.2, upper, -141.9);
  installed.add(level);
}

export function necropolisResidenceCourtsInteract(game: Game, consider: Consider, clearLine: (a: ReturnType<typeof v3>, b: ReturnType<typeof v3>) => boolean) {
  if (!hasNecropolisResidenceCourts(game.level)) return;
  const p = game.player;
  const { resident, worktop } = NECROPOLIS_COURTS;
  const offers = [
    { at: v3(resident.x - .78, resident.y, resident.z), label: 'Talk to the court caretaker', kind: 'talk',
      text: 'You can go round the roof of the wash lean-to. Give the tiles a moment after rain. Take the lower slope to the archive, or cross the common yard for Sorting Street.' },
    { at: v3(worktop.x, worktop.y, worktop.z + 1.18), label: 'Read the shared worktable', kind: 'read',
      text: 'Leave the repaired pegs in the tray. The long ones are for the upper wash court. The small ones go in the drawer.' },
  ];
  for (const offer of offers) {
    if (Math.abs(p.pos.y - p.r - offer.at.y) > .55 || Math.hypot(p.pos.x - offer.at.x, p.pos.z - offer.at.z) > 1.6) continue;
    if (!clearLine(v3(p.pos.x, p.pos.y + .2, p.pos.z), v3(offer.at.x, offer.at.y + .55, offer.at.z))) continue;
    consider(offer.at, 1.6, offer.label, offer.kind, () => {
      if (offer.kind === 'talk') game.say([{ who: 'Court caretaker', text: offer.text }]);
      else game.hint(offer.text);
    });
  }
}
