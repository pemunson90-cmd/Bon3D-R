import type { Builder, Level } from './level';
import { v3 } from './math';

export const GUEST_LAUNCH = {
  city: {
    door: 'ck_arrive', prompt: v3(135.5, 0, -61),
    hull: v3(121.10, -.70, -60.5), yaw: Math.PI / 2,
    board: v3(134.03, 2.13, -61.97), boardYaw: Math.PI / 2,
    cleats: [v3(124.26, .045, -58.12), v3(124.24, .045, -62.16)],
  },
  resort: {
    door: 'ck_depart', prompt: v3(1116, .05, 264),
    hull: v3(1118.14, -.70, 239.14), yaw: 0,
    board: v3(1115.02, 2.12, 262.26), boardYaw: 0,
    cleats: [v3(1116.65, .14, 244.66), v3(1120.07, .14, 244.66)],
  },
  deckHalf: { length: 4.06, beam: 1.45 },
} as const;

const installed = new WeakSet<Level>();
export const hasGuestLaunch = (level: Level) => installed.has(level);

export function guestLaunchDeck(level: Level, doorId: string) {
  if (!hasGuestLaunch(level)) return;
  if (doorId === GUEST_LAUNCH.city.door) return GUEST_LAUNCH.city.hull;
  if (doorId === GUEST_LAUNCH.resort.door) return GUEST_LAUNCH.resort.hull;
}

export function appendGuestLaunch(level: Level, b: Builder) {
  if (installed.has(level) || ![GUEST_LAUNCH.city, GUEST_LAUNCH.resort].every(s =>
    level.doors.some(d => d.id === s.door && d.at.x === s.prompt.x && d.at.y === s.prompt.y && d.at.z === s.prompt.z))) return;
  const tag = (id: string) => 'ck_guest_launch_' + id;
  const floor = (id: string, x0: number, z0: number, x1: number, z1: number, top: number, depth: number, mat: string) =>
  {
    const surface = b.floor(x0, z0, x1, z1, top, depth, mat);
    surface.id = tag(id);
    return surface;
  };
  const box = (id: string, x: number, y: number, z: number, hx: number, hy: number, hz: number, mat: string) =>
    b.box(x, y, z, hx, hy, hz, mat, 0, tag(id));
  const ramp = (id: string, a: readonly [number, number, number], end: readonly [number, number, number], width: number) =>
    b.ramp(...a, ...end, width, 'plank', .31).id = tag(id);

  // A narrow public footway goes around the Dispatch grade's south end.
  // It stays north of the live postal line and west of Central's ramp.
  floor('city_turn', 133.32, -59.42, 135.63, -56.36, .045, .39, 'cobble');
  floor('city_link', 127.24, -56.66, 135.63, -55.24, .045, .39, 'plank');
  floor('city_quay', 123.96, -62.89, 127.60, -55.24, .045, .63, 'plank');
  box('city_track_rail', 129.8, .42, -55.34, 5.69, .385, .075, 'iron');
  box('city_quay_back', 125.78, .42, -62.78, 1.75, .385, .08, 'iron');
  box('city_outer_rail_north', 124.04, .42, -62.18, .075, .385, .64, 'iron');
  box('city_outer_rail_south', 124.04, .42, -57.36, .075, .385, 2.04, 'iron');
  ramp('city_gangway', [124.17, .045, -60.53], [122.48, -.70, -60.53], 1.85);

  // The shore walk ties the arrival deck to the Receiving tide boards.
  // The gangway stays on the landward lip of the old shelf.
  floor('resort_approach', 1113.4, 247.76, 1116.34, 260.31, .135, .38, 'plank');
  floor('resort_pier_head', 1114.85, 243.76, 1121.18, 245.22, .151, .47, 'plank');
  ramp('resort_gangway', [1118.14, .151, 244.23], [1118.14, -.70, 240.52], 2.14);
  box('resort_pier_west_rail', 1114.94, .55, 244.49, .081, .40, .60, 'iron');
  box('resort_pier_east_rail', 1121.09, .55, 244.49, .081, .40, .60, 'iron');

  for (const [name, s] of ([['city', GUEST_LAUNCH.city], ['resort', GUEST_LAUNCH.resort]] as const)) {
    const { length, beam } = GUEST_LAUNCH.deckHalf;
    const { x, y, z } = s.hull;
    const across = name === 'city';
    floor(name + '_boat_deck', x - (across ? beam : length), z - (across ? length : beam),
      x + (across ? beam : length), z + (across ? length : beam), y, .24, 'plank').hidden = true;
    // Keep the walkable passenger deck bounded with a gap at the shore-facing door.
    for (const sign of [-1, 1]) {
      const sideRailX = across ? x + beam * sign : x + length * sign;
      if (!across) box(name + '_rail_end_' + sign, sideRailX, y + .35, z, .08, .35, beam, 'iron').hidden = true;
      else box(name + '_rail_end_' + sign, x, y + .35, z + length * sign, beam, .35, .08, 'iron').hidden = true;
      const far = 2.54 * sign;
      const x0 = across ? x + beam : x + far;
      const z0 = across ? z + far : z + beam;
      box(name + '_dock_rail_' + sign, x0, y + .35, z0,
        across ? .08 : 1.50, .35, across ? 1.50 : .08, 'iron').hidden = true;
    }
    box(name + '_sea_rail', across ? x - beam : x, y + .35, across ? z : z - beam,
      across ? .08 : length, .35, across ? length : .08, 'iron').hidden = true;
    for (const [i, c] of s.cleats.entries()) b.cyl(c.x, c.y + .55, c.z, .14, .55, 'copper', tag(name + '_cleat_' + i));
  }
  installed.add(level);
}
