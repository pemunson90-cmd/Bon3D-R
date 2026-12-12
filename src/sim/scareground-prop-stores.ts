import type { Campaign14EnemyKind } from './campaign14-enemies';
import type { Game } from './game';
import type { Builder, Level } from './level';
import { approach, v3, type V3 } from './math';
import type { SiConsider } from './scareground-industrial';

const ID = 'si_prop_stores_';
const PUBLIC_Y = .03;
const WORK_Y = -1.33;
export const SCAREGROUND_PROP_STORES = {
  publicY: PUBLIC_Y,
  workY: WORK_Y,
  westDoor: v3(2601.62, PUBLIC_Y, 322.19),
  eastDoor: v3(2622.04, PUBLIC_Y, 322.19),
  westFoot: v3(2601.62, WORK_Y, 317.95),
  eastFoot: v3(2622.04, WORK_Y, 317.95),
  drum: v3(2602.80, WORK_Y + 1.81, 311.30),
  operator: v3(2602.81, WORK_Y, 313.26),
} as const;

interface PropStoreEncounter {
  id: string;
  kind: Campaign14EnemyKind;
  group: string;
  point: V3;
}

export const SCAREGROUND_PROP_STORE_ENEMIES: readonly PropStoreEncounter[] = [
  { id: ID + 'heel', kind: 'heel', group: ID + 'working_pair', point: v3(2609.62, WORK_Y, 312.86) },
  { id: ID + 'hinge', kind: 'hinge', group: ID + 'working_pair', point: v3(2618.16, WORK_Y, 312.78) },
];

type Fixture = { name: string; center: V3; size: V3; color: number };

export const SCAREGROUND_PROP_FIXTURES: readonly Fixture[] = [
  { name: 'heel_mask', center: v3(2610.04, WORK_Y + 1.22, 315.64), size: v3(6.12, 2.44, .56), color: 0x725969 },
  { name: 'hinge_mask', center: v3(2618.00, WORK_Y + 1.31, 315.58), size: v3(3.94, 2.62, .54), color: 0x78684f },
  { name: 'runout_buffer', center: v3(2605.20, WORK_Y + .54, 311.51), size: v3(.71, 1.08, 2.12), color: 0x786853 },
  { name: 'drum_table', center: v3(2602.8, WORK_Y + .45, 311.30), size: v3(2.01, .90, 1.64), color: 0x705645 },
  { name: 'drum_cage', center: v3(2602.8, WORK_Y + 1.64, 311.30), size: v3(1.56, 1.53, 1.54), color: 0x827763 },
  { name: 'drying_left', center: v3(2604.0, WORK_Y + .98, 308.24), size: v3(5.03, 1.96, 1.05), color: 0x746158 },
  { name: 'drying_right', center: v3(2619.72, WORK_Y + 1.07, 308.21), size: v3(5.37, 2.14, 1.05), color: 0x745f4d },
  { name: 'public_dispatch_rack', center: v3(2610.95, PUBLIC_Y + .48, 326.08), size: v3(13.24, .96, .86), color: 0x66564d },
];

type Store = { panel: number; target: number };
const stores = new WeakMap<Level, Store>();

export function appendScaregroundPropStores(level: Level, b: Builder) {
  if (stores.has(level)) return;
  const box = (name: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: string) =>
    b.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (y1 - y0) / 2,
      (z1 - z0) / 2, mat, 0, ID + name);
  const floor = (name: string, x0: number, z0: number, x1: number, z1: number, y: number, mat: string) => {
    b.floor(x0, z0, x1, z1, y, .63, mat).id = ID + name;
  };
  floor('public_apron', 2595.78, 321.95, 2625.02, 328.92, PUBLIC_Y, 'cobble');
  floor('dispatch_join', 2595.78, 328.85, 2598.64, 331.04, PUBLIC_Y, 'cobble');
  floor('working_floor', 2599.45, 307.55, 2624.61, 322.04, WORK_Y, 'plank');
  floor('north_shelf_roof', 2599.45, 307.55, 2624.61, 309.26, 3.41, 'wood');

  const L = SCAREGROUND_PROP_STORES;
  for (const [name, mouth, foot] of [['west', L.westDoor, L.westFoot], ['east', L.eastDoor, L.eastFoot]] as const) {
    b.ramp(mouth.x, mouth.y, mouth.z, foot.x, foot.y, foot.z, 3.02, 'cobble', .42).id = ID + 'foot_' + name;
    for (const side of [-1, 1]) {
      const x = mouth.x + side * 1.42;
      b.ramp(x, mouth.y + .77, mouth.z, x, foot.y + .77, foot.z, .17, 'wood', .81).id = ID + 'ramp_rail_' + name + side;
    }
  }
  box('wall_north', 2599.45, WORK_Y, 307.55, 2624.61, 3.18, 307.78, 'plaster2');
  box('wall_west', 2599.45, WORK_Y, 307.78, 2599.68, 3.18, 321.97, 'plaster2');
  box('wall_east', 2624.38, WORK_Y, 307.78, 2624.61, 3.18, 322.08, 'plaster2');
  box('front_west', 2599.45, WORK_Y, 321.91, 2600.08, 3.26, 322.16, 'plaster2');
  box('front_centre', 2603.17, WORK_Y, 321.91, 2620.49, 3.26, 322.16, 'plaster2');
  box('front_east', 2623.59, WORK_Y, 321.91, 2625.02, 3.26, 322.16, 'plaster2');
  box('west_header', 2600.08, 2.50, 321.91, 2603.17, 3.26, 322.16, 'wood');
  box('east_header', 2620.49, 2.50, 321.91, 2623.59, 3.26, 322.16, 'wood');

  box('public_north_lip', 2596.09, PUBLIC_Y, 321.95, 2599.45, .86, 322.11, 'iron');
  box('public_east_lip', 2624.85, PUBLIC_Y, 322.16, 2625.02, .86, 328.92, 'iron');
  box('public_south_lip', 2598.65, PUBLIC_Y, 328.75, 2624.85, .86, 328.92, 'iron');
  box('west_hole_filler', 2603.05, WORK_Y, 320.05, 2603.26, .03, 321.92, 'wood');
  box('east_hole_filler', 2620.39, WORK_Y, 320.05, 2620.59, .03, 321.92, 'wood');

  for (const { name, center: c, size: s } of SCAREGROUND_PROP_FIXTURES) {
    b.box(c.x, c.y, c.z, s.x / 2, s.y / 2, s.z / 2, 'wood', 0, ID + name).hidden = true;
  }
  for (const [x, y, z, text, yaw] of [
    [2597.88, 2.18, 324.32, 'PROP STORES / PUBLIC WALK', Math.PI / 2],
    [2601.74, 2.61, 322.26, 'WORKING FLOOR / OPEN BELOW', 0],
    [2622.03, 2.61, 322.26, 'PROP RUNNERS / RETURN', 0],
    [2601.32, WORK_Y + 2.31, 311.47, 'PAINT PROOF / TURN', 0],
    [2597.48, 2.15, 329.1, 'SEAT WORKS ROAD', 0],
  ] as const) b.prop('shopsign', x, y, z, yaw, .73, { text });

  stores.set(level, { panel: 0, target: 0 });
}

export function resetScaregroundPropStores(game: Game) {
  const store = stores.get(game.level);
  if (store) store.panel = store.target = 0;
}

export function stepScaregroundPropStores(game: Game, dt: number) {
  const store = stores.get(game.level);
  if (store) store.panel = approach(store.panel, store.target, dt * 1.65);
}

export function scaregroundPropStoresInteract(game: Game, consider: SiConsider) {
  const store = stores.get(game.level);
  const p = game.player;
  const at = SCAREGROUND_PROP_STORES.operator;
  if (!store || !p.grounded || Math.abs(p.pos.y - p.r - at.y) > .5 || store.panel !== store.target
      || Math.hypot(p.pos.x - at.x, p.pos.z - at.z) > 1.37) return;
  consider(at, 1.37, 'Turn the paint proof', 'lever', () => {
    store.target = store.target > 0 ? 0 : 1;
    game.sfx('lever', at.x, at.y + .76, at.z);
    game.toast(store.target ? 'The waterside face is out. Hang this side where stray riders can see it.'
      : 'The stone face is out. The other side can dry inside the rack.');
  });
}

export function scaregroundPropStoresPose(game: Game) {
  return stores.get(game.level)?.panel;
}
