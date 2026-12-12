import { civicPoint, POSTAL_ORDERS } from './civic';
import { RECEIVING_BRIDGE_OPEN, RECEIVING_DRAWBAR } from './necropolis-receiving-district';
import type { Game } from './game';
import type { Collider } from './colliders';
import type { Builder, Level } from './level';
import type { V3 } from './math';
import { lerp, smooth, v3 } from './math';

const ID = 'civic_archive_';
export const ARCHIVE_INDEX_REPAIRED = ID + 'index_repaired';
export const ARCHIVE_RESIDENT = {
  id: ID + 'attendant', kind: 'ghost', name: 'Archive attendant', yaw: 0,
  pos: v3(159.4, 0, -110.6),
} as const;

export const archivePoint = (x: number, y: number, z: number) => v3(156 + x, y, -118 + z);
export const ARCHIVE_UPPER = 3.4;
export type IndexMark = 'ring' | 'wave' | 'bars';

export const ARCHIVE_RECORDS = [
  { id: 'canal', title: 'Canal shelves', pos: archivePoint(8.49, 0, 8.05), x: 7.13,
    mark: 'wave', text: 'Wave spine. The Canal set is ordered by bank level. A landing cut into the water steps belongs under the three bars, even when a shop uses it.' },
  { id: 'streets', title: 'Street shelves', pos: archivePoint(12.02, 0, 8.8), x: 10.62,
    mark: 'ring', text: 'Ring spine. The Street set follows door numbers and stall fronts. It shows who uses the stairs. For the height of a river landing, use Canal plans.' },
  { id: 'foundations', title: 'Foundations shelves', pos: archivePoint(12.42, 0, 5.28), x: 13.67,
    mark: 'bars', text: 'Three bars. This is the section mark for steps and landings in any district. The other two section marks are ring for footprints and wave for channels.' },
] as const satisfies readonly { id: string; title: string; pos: V3; x: number; mark: IndexMark; text: string }[];

const DESK = archivePoint(3.4, 0, 9.9);
const REGISTER = archivePoint(1.24, 0, 9.12);
const READING = archivePoint(9.9, ARCHIVE_UPPER, 5.16);
export const ARCHIVE_RELIEF_TABLE = {
  center: archivePoint(9.9, ARCHIVE_UPPER + 1.11, 3.02),
  width: 6.52, depth: 2.70,
  survey: { x: 130, z: -84, xScale: .046, zScale: .041, rise: .087, low: -3.22 },
  approach: {
    receiving: archivePoint(5.57, ARCHIVE_UPPER, 3.02),
    bridge: archivePoint(9.9, ARCHIVE_UPPER, 1.02),
    canal: archivePoint(14.25, ARCHIVE_UPPER, 3.02),
  },
} as const;
type ReliefRoute = keyof typeof ARCHIVE_RELIEF_TABLE.approach;
const signal = POSTAL_ORDERS.find(order => order.flag === 'civic_canal')!.pos;
const dock = v3(151.60, 0, -106.05);
const hall = v3(107.4, 0, -87);
const gallery = v3(119, 5.7, -97);

export const ARCHIVE_RELIEF_ROUTES = {
  receiving: {
    label: 'Receiving and the cart road', mark: 'ring',
    paths: [
      [archivePoint(1.1, 0, 11.95), dock, v3(151.60, 0, -97), v3(151.60, 0, -90),
        v3(151.60, 0, -68.4), v3(141.60, 0, -68.4), v3(141.60, .038, -64.9)],
      [dock, v3(120, 0, -106.05), v3(99, 0, -106.05), v3(87, 0, -102), v3(84, 0, -102),
        v3(74, -3, -102), v3(71.8, -3, -102), v3(71.8, -3, -95.5),
        v3(77.5, -3, -87), v3(77.5, -3, -82), v3(77.5, 0, -70), v3(82, 0, -66.5),
        v3(99, 0, -66.5), v3(99, 0, -87), hall],
    ],
  },
  bridge: {
    label: 'Upper sorting bridge', mark: 'bars',
    paths: [
      [hall, v3(106.3, 0, -81.1), v3(105.8, 0, -79.5), v3(117, 3.2, -79.5),
        v3(119, 3.2, -79.5), v3(119, 3.2, -84), gallery, RECEIVING_DRAWBAR.start,
        v3(121.9, 5.7, -100.5), v3(129, 5.7, -100.5)],
      [v3(136, 5.7, -100.5), v3(141.8, 5.7, -100.5), v3(142, 5.7, -87.6),
        v3(137, 5.7, -87.6), v3(137, 5.7, -81), v3(137, 0, -66)],
    ],
  },
  canal: {
    label: 'Canal towpath and shelf', mark: 'wave',
    paths: [
      [civicPoint(1.5, 0, 12), civicPoint(6, 0, 12), civicPoint(6, -2, 3), civicPoint(6, -2, -.8),
        civicPoint(6, -2, -4.50), signal],
      [civicPoint(6, -2, 1.6), civicPoint(8.9, -2, 1.6), civicPoint(10.25, -3.22, 1.6),
        civicPoint(10.25, -3.22, 3.1), civicPoint(10.25, -2.2, 3.1),
        civicPoint(10.25, -2.2, 5.4), civicPoint(10.25, -1.2, 5.4),
        civicPoint(10.25, -1.2, 6.7), civicPoint(8.74, -1.2, 6.7), civicPoint(6, -1.18, 6.7)],
    ],
  },
} as const satisfies Record<ReliefRoute, { label: string; mark: IndexMark; paths: readonly (readonly V3[])[] }>;

export const ARCHIVE_RELIEF_BRIDGE = [v3(129, 5.7, -100.5), v3(136, 5.7, -100.5)] as const;
export function archiveReliefPose(game: Game) {
  return { selected: states.get(game)?.relief, bridgeOpen: game.flags.has(RECEIVING_BRIDGE_OPEN) };
}
const DISTRICT = archivePoint(3.05, ARCHIVE_UPPER, 17.92);
const SECTION = archivePoint(5.26, ARCHIVE_UPPER, 17.92);
const HANDLE = archivePoint(7.55, ARCHIVE_UPPER, 18.23);
const RETURN = archivePoint(6.34, ARCHIVE_UPPER, 20.32);

export const ARCHIVE_INDEX = {
  district: DISTRICT, section: SECTION, handle: HANDLE, register: REGISTER,
  cabinet: archivePoint(6.35, ARCHIVE_UPPER + 1.39, 20.52),
  cabinetHalf: v3(1.72, 1.39, .27),
  parkedX: archivePoint(10.05, 0, 0).x,
} as const;

type Key = 'district' | 'section';
const DISTRICTS: readonly IndexMark[] = ['ring', 'bars', 'wave'];
const SECTIONS: readonly IndexMark[] = ['wave', 'ring', 'bars'];
const LABEL: Readonly<Record<IndexMark, string>> = { ring: 'ring', wave: 'wave', bars: 'three bars' };
const SLIDE_SECONDS = .8;

type Consider = (pos: V3, range: number, label: string, kind: string, act: () => void) => void;
type LineClear = (from: V3, to: V3) => boolean;
type IndexState = { district: number; section: number; slide?: number; relief?: ReliefRoute };
const states = new WeakMap<Game, IndexState>();
const cabinets = new WeakMap<Level, Collider>();

function indexState(game: Game): IndexState {
  const current = states.get(game);
  if (current) return current;
  const state: IndexState = { district: 0, section: 0 };
  states.set(game, state);
  return state;
}

export function archiveIndexPose(game: Game) {
  const cabinet = cabinets.get(game.level);
  if (!cabinet) return null;
  const state = states.get(game), repaired = game.flags.has(ARCHIVE_INDEX_REPAIRED);
  return {
    cabinet: cabinet.c, repaired,
    opening: state?.slide !== undefined,
    district: repaired ? 'wave' : DISTRICTS[state?.district ?? 0],
    section: repaired ? 'bars' : SECTIONS[state?.section ?? 0],
  } as const;
}

export function restoreNecropolisArchive(game: Game) {
  states.delete(game);
  const cabinet = cabinets.get(game.level);
  if (cabinet) cabinet.c.x = game.flags.has(ARCHIVE_INDEX_REPAIRED) ? ARCHIVE_INDEX.parkedX : ARCHIVE_INDEX.cabinet.x;
}

export function stepNecropolisArchive(game: Game, dt: number) {
  const state = states.get(game), cabinet = cabinets.get(game.level);
  if (state?.slide === undefined || !cabinet) return;
  const nextSlide = Math.min(1, state.slide + dt / SLIDE_SECONDS);
  const nextX = lerp(ARCHIVE_INDEX.cabinet.x, ARCHIVE_INDEX.parkedX, smooth(nextSlide));
  const player = game.player;
  const head = player.form === 'upright' ? player.headY() : player.pos.y;
  const front = cabinet.c.x + cabinet.h.x;
  // Let someone crossing ahead of the cabinet step out before the next increment.
  if (player.pos.x >= front && player.pos.x - player.r <= nextX + cabinet.h.x
      && Math.abs(player.pos.z - cabinet.c.z) < cabinet.h.z + player.r
      && head + player.r > cabinet.c.y - cabinet.h.y
      && player.pos.y - player.r < cabinet.c.y + cabinet.h.y) return;
  state.slide = nextSlide;
  cabinet.c.x = nextX;
  if (state.slide >= 1) {
    state.slide = undefined;
    game.sfx('unlock', RETURN.x, RETURN.y, RETURN.z);
    if (!game.saveFailed) game.toast('The cabinet is in its recess. The gallery exit to Central is clear.');
  }
}

export function necropolisArchiveInteract(game: Game, consider: Consider, clearLine: LineClear) {
  const pose = archiveIndexPose(game);
  if (!pose || !game.player.grounded) return;
  const player = game.player;
  const offer = (p: V3, label: string, kind: string, act: () => void, range = 1.78) => {
    if (Math.abs(player.pos.y - player.r - p.y) < .69
      && Math.hypot(player.pos.x - p.x, player.pos.z - p.z) < range
      && clearLine(player.pos, v3(p.x, p.y + .72, p.z))) consider(p, range, label, kind, act);
  };

  offer(DESK, 'Ask at the archive desk', 'talk', () => game.say([
    { who: ARCHIVE_RESIDENT.name, text: pose.repaired
      ? 'The landing plans are indexed again. The gallery door now reaches the outside ramp. Come back for the public plans whenever you need them.'
      : 'The plans cabinet stopped across our gallery exit. We need the old landing plan to set its two drums. Look in the public register and the floor stacks before you go upstairs.' },
    { who: ARCHIVE_RESIDENT.name, text: 'Public plans are beside the desk. The east ramp climbs to the reading room. Either way in, please leave the plans open to dry.' },
  ]), 2.15);
  offer(REGISTER, 'Read the public register', 'read', () => game.say([
    { who: 'Public register', text: 'Request: the original water-side steps and landing heights. The shop addresses on the street map cannot tell you the height of the landing.' },
    { who: 'Public register', text: 'The district mark is on the shelf spine. Match the drawing type to the section mark. Upstairs, use the left drum for district and the right drum for section.' },
  ]));
  offer(READING, 'Read the city walking plans', 'read', () => {
    indexState(game).relief = undefined;
    game.say([
      { who: 'Public plans', text: 'Lower yard: use the cart road west from Receiving. The upper sorting bridge needs its drawbar seated. This plan is for feet, so follow the ramps between levels.' },
      { who: 'Public plans', text: 'Far bank: the gated public crossing and the bank book lift use separate clearances. The low canal shelf has steps back to the towpath.' },
    ]);
  }, 1.32);
  for (const key of ['receiving', 'bridge', 'canal'] as const) {
    const { label } = ARCHIVE_RELIEF_ROUTES[key];
    offer(ARCHIVE_RELIEF_TABLE.approach[key], 'Trace ' + label.toLowerCase(), 'read', () => {
      indexState(game).relief = key;
      const text = key === 'receiving'
        ? [
          'The ring marks Receiving. From the archive porch, take North Entry south to Central. West of the porch, the cart road crosses the loading court.',
          'Follow the two grades. The north ramp drops to Low Unloading. The south ramp brings you back up to the public lane and the Tray Repair door.',
        ]
        : key === 'bridge' ? [
          'Three bars mark the climb. Enter Tray Repair from the public lane. The two ramps run from the work gallery to the drawbar gallery.',
          archiveReliefPose(game).bridgeOpen
            ? 'The drawbar is seated. Cross to Roof Dispatch, then take the old west freight grade down toward Central.'
            : 'The drawbar is unseated. Go back through Tray Repair to the cart road, or use the old west grade from Roof Dispatch toward Central.',
        ] : [
          'The wave marks the low walk. Go down the towpath from the plaza. Fold for the signal culvert beyond the pedestrian span.',
          'From the lower shelf, the two pale steps rise back toward the towpath. The public crossing overhead has its own clearance.',
        ];
      game.say(text.map(line => ({ who: label, text: line })));
    }, 1.06);
  }
  for (const record of ARCHIVE_RECORDS) {
    offer(record.pos, 'Read ' + record.title.toLowerCase(), 'read',
      () => game.say([{ who: record.title, text: record.text }]));
  }

  const drum = (p: V3, key: Key, order: readonly IndexMark[], caption: string) => {
    const mark = pose[key];
    offer(p, (pose.repaired ? 'Read ' : 'Turn ') + caption + ' drum [' + LABEL[mark] + ']',
      pose.repaired ? 'read' : 'lever', () => {
        if (pose.repaired) { game.toast('Filed under ' + LABEL[mark] + '. The cabinet is in its recess.'); return; }
        const state = indexState(game);
        state[key] = (state[key] + 1) % order.length;
        game.sfx('lever', p.x, p.y, p.z);
        game.toast(caption + ': ' + LABEL[order[state[key]]] + '.');
      });
  };
  drum(DISTRICT, 'district', DISTRICTS, 'District');
  drum(SECTION, 'section', SECTIONS, 'Section');

  if (pose.repaired) return;
  offer(HANDLE, 'Release the plans cabinet', 'lever', () => {
    if (pose.district !== 'wave' || pose.section !== 'bars') {
      game.sfx('deny', HANDLE.x, HANDLE.y, HANDLE.z);
      game.toast(pose.district !== 'wave'
        ? 'The district pin stayed down. Check the water-side shelf spine.'
        : 'The district pin lifted, but the section pin held. Check the mark for steps and landings.');
      return;
    }
    game.flags.add(ARCHIVE_INDEX_REPAIRED);
    indexState(game).slide = 0;
    game.sfx('lever', HANDLE.x, HANDLE.y, HANDLE.z);
    game.save();
  });
}

/** Named slabs are the visible floors and the physical street joins. */
export function appendNecropolisArchive(level: Level, b: Builder) {
  if (cabinets.has(level)) return;
  const at = archivePoint;
  const floor = (id: string, x0: number, z0: number, x1: number, z1: number, y: number, thickness: number, mat: string) => {
    const a = at(x0, y, z0), end = at(x1, y, z1);
    b.floor(a.x, a.z, end.x, end.z, y, thickness, mat).id = ID + id;
  };
  const box = (id: string, x: number, y: number, z: number, hx: number, hy: number, hz: number, mat: string) => {
    const p = at(x, y, z);
    return b.box(p.x, p.y, p.z, hx, hy, hz, mat, 0, ID + id);
  };
  const ramp = (id: string, a: V3, end: V3, width: number, mat: string, thickness: number) => {
    b.ramp(a.x, a.y, a.z, end.x, end.y, end.z, width, mat, thickness).id = ID + id;
  };
  const sign = (x: number, y: number, z: number, yaw: number, scale: number, text: string) => {
    const p = at(x, y, z);
    b.prop('shopsign', p.x, p.y, p.z, yaw, scale, { text });
  };
  const lamp = (x: number, y: number, z: number) => {
    const p = at(x, y, z);
    b.prop('lamp', p.x, p.y, p.z);
  };

  // Receiving apron terminates at x153.15. The porch overlaps it by .25 m.
  floor('receiving_porch', -3.1, 8.85, .35, 14.75, 0, 1.1, 'cobble');
  floor('porch_sill', -.61, 9.66, .51, 14.27, .075, .092, 'stone');
  floor('public_room', 0, 0, 18, 21, 0, 1.3, 'plank');
  floor('entry_rug', .43, 10.25, 5.7, 13.52, .016, .025, 'plaster2');
  floor('north_gallery', .17, .17, 17.83, 6.25, ARCHIVE_UPPER, .43, 'plank');
  floor('west_gallery', .17, 6.13, 4.24, 17.26, ARCHIVE_UPPER, .43, 'plank');
  floor('south_gallery', .17, 17.13, 12.26, 20.94, ARCHIVE_UPPER, .43, 'plank');
  ramp('east_gallery_grade', at(16.06, 0, 18.4), at(16.06, ARCHIVE_UPPER, 6.18), 3.27, 'plank', .35);

  // Outside ramp runs alongside the south wall. Its low end meets the east side of North Entry.
  floor('outside_gallery', 5.32, 20.81, 8.7, 24.35, ARCHIVE_UPPER, .49, 'stone');
  const streetToe = at(-2.88, 0, 22.85), balconyToe = at(5.63, ARCHIVE_UPPER, 22.85);
  ramp('reading_return', streetToe, balconyToe, 3, 'stone', .43);
  for (const side of [-1, 1]) {
    ramp('reading_return_rail_' + side,
      at(-2.74, .92, 22.85 + side * 1.41),
      at(5.64, ARCHIVE_UPPER + .92, 22.85 + side * 1.41), .15, 'iron', .92);
  }
  box('balcony_outer_rail', 7.14, ARCHIVE_UPPER + .49, 24.24, 1.47, .49, .1, 'iron');
  box('balcony_end_rail', 8.59, ARCHIVE_UPPER + .49, 22.59, .1, .49, 1.65, 'iron');
  for (const [i, x] of [6.28, 8.18].entries())
    box('balcony_foot_' + i, x, 1.46, 23.79, .33, 1.46, .34, 'brick');

  // West door opens onto the porch. The upper south entrance shares the cabinet's real clear span.
  box('west_wall_north', .13, 3.9, 4.79, .18, 3.9, 4.79, 'brick');
  box('west_wall_south', .13, 3.9, 17.64, .18, 3.9, 3.36, 'brick');
  box('western_lintel', .13, 5.9, 11.93, .25, 1.89, 2.35, 'stone');
  box('west_clerestory_beam', .04, 6.63, 10.5, .27, .18, 10.5, 'stone');
  box('east_wall', 17.87, 3.9, 10.5, .18, 3.9, 10.5, 'brick');
  box('north_wall', 9, 3.9, .13, 9, 3.9, .18, 'brick');
  box('south_street_wall', 9, 1.61, 20.91, 9, 1.61, .16, 'brick');
  box('south_gallery_wall_west', 2.3, 5.55, 20.91, 2.3, 2.35, .16, 'brick');
  box('south_gallery_wall_east', 13.05, 5.55, 20.91, 4.95, 2.35, .16, 'brick');
  box('south_gallery_lintel', 6.35, 6.99, 20.91, 1.75, .81, .21, 'stone');

  floor('north_light_shed_low', -.45, -.38, 18.45, 21.36, 7.95, .39, 'plaster2');
  floor('north_light_shed_cap', 4.05, 1.8, 13.95, 9.3, 9.19, .27, 'copper');
  box('light_monitor_back', 9, 8.43, 1.97, 4.82, .55, .15, 'brick');
  box('light_monitor_glazing', 9, 8.43, 9.16, 4.82, .55, .09, 'plaster');
  for (const x of [4.22, 7.4, 10.6, 13.78]) {
    box('roof_monitor_pier_' + x, x, 8.46, 5.55, .16, .61, 3.62, 'brick');
  }
  for (const z of [8.76, 15.06]) {
    box('porch_arch_pier_' + z, -.49, 2.04, z, .37, 2.04, .33, 'stone');
  }
  floor('porch_canopy', -1.49, 8.48, .24, 15.32, 4.38, .27, 'copper');
  box('porch_engraved_band', -1.24, 4.56, 11.9, .24, .22, 3.42, 'stone');

  // Gallery barriers leave the upper ramp mouth and the southwest turn open.
  box('north_gallery_rail', 9.28, ARCHIVE_UPPER + .46, 6.13, 4.97, .46, .08, 'iron');
  box('west_gallery_rail', 4.14, ARCHIVE_UPPER + .46, 11.63, .1, .46, 5.4, 'iron');
  box('south_gallery_rail', 8.29, ARCHIVE_UPPER + .46, 17.23, 3.95, .46, .09, 'iron');
  box('south_gallery_end', 12.17, ARCHIVE_UPPER + .46, 19.02, .09, .46, 1.78, 'iron');
  ramp('east_grade_inner_rail', at(14.47, .89, 17.8), at(14.47, ARCHIVE_UPPER + .89, 6.24), .12, 'iron', .89);

  box('public_desk', 3.45, .56, 8.63, 1.93, .56, .63, 'plank');
  box('public_register', 1.06, .56, 8.56, .52, .56, .44, 'plank');
  const relief = ARCHIVE_RELIEF_TABLE;
  box('reading_table', relief.center.x - at(0, 0, 0).x, relief.center.y - .555,
    relief.center.z - at(0, 0, 0).z, relief.width / 2, .555, relief.depth / 2, 'plank').hidden = true;
  box('reading_table_bench', 15.34, ARCHIVE_UPPER + .23, .89, .96, .23, .30, 'plank');
  for (const record of ARCHIVE_RECORDS) {
    box('stack_' + record.id, record.x, 1.18, 7.45, .47, 1.18, 2.63, 'plank').hidden = true;
    const { x,y,z } = record.pos;
    b.floor(x - .26, z - .42, x + .26, z + .42, y + .019, .025, 'copper').id = ID + 'reading_mark_' + record.id;
  }
  const { cabinet, cabinetHalf } = ARCHIVE_INDEX;
  const obstruction = b.box(cabinet.x, cabinet.y, cabinet.z, cabinetHalf.x, cabinetHalf.y, cabinetHalf.z,
    'plank', 0, ID + 'cabinet');
  obstruction.hidden = true;
  cabinets.set(level, obstruction);
  for (const z of [20.26, 20.8])
    floor('cabinet_runner_' + z, 4.68, z - .045, 11.82, z + .045, ARCHIVE_UPPER + .033, .05, 'copper');
  box('index_stand', 5.2, ARCHIVE_UPPER + .55, 17.46, 3.02, .55, .3, 'plank');
  box('index_recess_corbel', 10.22, ARCHIVE_UPPER + 2.77, 20.62, 1.91, .15, .31, 'stone');
  b.cyl(ARCHIVE_RESIDENT.pos.x, 1.94, ARCHIVE_RESIDENT.pos.z, .43, 1.94, 'stone',
    ID + 'attendant_solid').hidden = true;
  level.npcs.push(ARCHIVE_RESIDENT);

  sign(-1.51, 4.41, 11.88, -Math.PI / 2, 1.02, 'PUBLIC ARCHIVE');
  sign(-1.3, 1.79, 9.1, -Math.PI / 2, .66, 'DESK / PUBLIC PLANS');
  sign(.49, 2.42, 9.18, 0, .58, 'REGISTER / PUBLIC DESK');
  sign(13.85, 2.3, 16.95, 0, .68, 'READING GALLERY');
  sign(5.2, ARCHIVE_UPPER + 2.13, 17.28, 0, .64, 'DISTRICT / SECTION');
  sign(6.35, ARCHIVE_UPPER + 3.56, 21.16, 0, .67, 'READING RETURN');
  for (const [x,y,z] of [[-2.1,0,14.07],[.87,0,2.4],[12.67,0,13.3],[1.15,ARCHIVE_UPPER,14.6],[16.7,ARCHIVE_UPPER,1.1]])
    lamp(x,y,z);
}
