import type { Game } from './game';
import type { Builder, Level } from './level';
import { clamp, lerp, smooth, v3, type V3 } from './math';

export type CourtHouseholdAnchor = Readonly<V3 & { yaw: number }>;
type Consider = (pos: V3, range: number, label: string, kind: string, act: () => void) => void;
type RoomSolid = { id: string; center: V3; size: V3; material: string; color?: number };

export const COURT_AWNING_SET = 'civic_household_awning_set';
export const COURT_HOUSEHOLD = {
  hinge: v3(0, 2.94, -2.34),
  width: 2.43,
  canvasLength: .61,
  loweredAngle: .10,
  raisedAngle: 1.37,
  crank: v3(2.19, 0, -.72),
  talk: v3(.43, 0, .18),
  tableTop: .81,
  seat: v3(1.07, 0, -1.31),
  headPivot: v3(0, 1.29, .033),
  speakingYaw: -.43,
  cuff: v3(.40, .818, -.91),
  fittingRead: v3(-.92, 0, .36),
} as const;

export const COURT_MENDING_SEAM = {
  x: .10, y: .060, holes: [-.148, -.075, -.002, .071, .144, .217],
} as const;

export const COURT_MENDING_SOLIDS: readonly RoomSolid[] = [
  { id: 'west_wall', center: v3(-3.62, 1.65, .16), size: v3(.32, 3.30, 5.10), material: 'plaster2', color: 0x938674 },
  { id: 'east_wall', center: v3(3.62, 1.65, .16), size: v3(.32, 3.30, 5.10), material: 'plaster2', color: 0x9c8c78 },
  { id: 'rear_west', center: v3(-2.55, 1.65, -2.47), size: v3(2.32, 3.30, .36), material: 'plaster2', color: 0xa28e76 },
  { id: 'rear_east', center: v3(2.55, 1.65, -2.47), size: v3(2.32, 3.30, .36), material: 'plaster2', color: 0xa28e76 },
  { id: 'window_below', center: v3(0, 1.14, -2.47), size: v3(2.78, 2.28, .36), material: 'plaster2', color: 0x917c68 },
  { id: 'window_head', center: v3(0, 3.16, -2.47), size: v3(2.78, .28, .36), material: 'plaster2', color: 0x9e8b75 },
  { id: 'roof', center: v3(0, 3.47, .14), size: v3(7.68, .34, 6.18), material: 'plank', color: 0x68675a },
  { id: 'lintel', center: v3(0, 3.12, 2.65), size: v3(7.43, .40, .28), material: 'wood', color: 0x69533e },
  { id: 'west_jamb', center: v3(-3.18, 1.50, 2.63), size: v3(.35, 3, .31), material: 'wood', color: 0x74583f },
  { id: 'east_jamb', center: v3(3.18, 1.50, 2.63), size: v3(.35, 3, .31), material: 'wood', color: 0x74583f },
  { id: 'mending_table', center: v3(-.53, .405, -1.12), size: v3(2.42, .81, 1.15), material: 'wood', color: 0x6e5746 },
  { id: 'basket', center: v3(-2.65, .31, -.61), size: v3(.79, .62, .68), material: 'wood', color: 0x857150 },
  { id: 'crank_stand', center: v3(2.19, .48, -1.39), size: v3(.42, .96, .35), material: 'wood', color: 0x635749 },
  { id: 'mender_seat', center: v3(1.07, .45, -1.31), size: v3(.66, .9, .71), material: 'wood' },
  { id: 'fitting_apron', center: v3(0, -.13, 3.20), size: v3(5.57, .304, 1.49), material: 'plank', color: 0x716957 },
  { id: 'fitting_rail_front', center: v3(-1.87, .44, 1.41), size: v3(.17, .88, .17), material: 'wood', color: 0x6e5746 },
  { id: 'fitting_rail_back', center: v3(-1.87, .44, -.15), size: v3(.17, .88, .17), material: 'wood', color: 0x6e5746 },
  { id: 'fitting_handrail', center: v3(-1.87, .827, .63), size: v3(.16, .13, 1.85), material: 'wood', color: 0x896e50 },
  { id: 'resident_body', center: v3(1.07, 1.16, -1.31), size: v3(.49, .68, .48), material: 'wood' },
  { id: 'awning_case', center: v3(0, 2.648, -2.615), size: v3(2.78, .736, .74), material: 'iron' },
];

const C = COURT_HOUSEHOLD;
const FULL_STROKE = 1.12;
const SEAM_WORK_SECONDS = 2.10;
const PREFIX = 'civic_mending_';
const installed = new WeakMap<Level, { anchor: CourtHouseholdAnchor; turning: number | null; sewing: number | null }>();

export function courtHouseholdPoint(anchor: CourtHouseholdAnchor, local: V3): V3 {
  const c = Math.cos(anchor.yaw), s = Math.sin(anchor.yaw);
  return v3(anchor.x + local.x * c + local.z * s, anchor.y + local.y, anchor.z - local.x * s + local.z * c);
}

function localPoint(anchor: CourtHouseholdAnchor, world: V3): V3 {
  const x = world.x - anchor.x, z = world.z - anchor.z;
  const c = Math.cos(anchor.yaw), s = Math.sin(anchor.yaw);
  return v3(x * c - z * s, world.y - anchor.y, x * s + z * c);
}

export function appendNecropolisCourtHousehold(level: Level, builder: Builder, anchor: CourtHouseholdAnchor) {
  if (installed.has(level)) return;
  const finalAnchor = { ...anchor };
  for (const { id, center, size, material } of COURT_MENDING_SOLIDS) {
    const p = courtHouseholdPoint(finalAnchor, center);
    builder.box(p.x, p.y, p.z, size.x / 2, size.y / 2, size.z / 2,
      material, finalAnchor.yaw, PREFIX + id).hidden = true;
  }
  installed.set(level, { anchor: finalAnchor, turning: null, sewing: null });
}

export function necropolisCourtHouseholdAnchor(level: Level) {
  return installed.get(level)?.anchor;
}

export function restoreNecropolisCourtHousehold(game: Game) {
  const state = installed.get(game.level);
  if (state) state.turning = state.sewing = null;
}

export function stepNecropolisCourtHousehold(game: Game, dt: number) {
  const state = installed.get(game.level);
  if (!state) return;
  if (state.sewing !== null) {
    state.sewing += dt;
    if (state.sewing >= SEAM_WORK_SECONDS) state.sewing = null;
  }
  if (state.turning === null) return;
  state.turning += dt;
  if (state.turning < FULL_STROKE) return;
  state.turning = null;
  state.sewing = 0;
  game.flags.add(COURT_AWNING_SET);
  const p = courtHouseholdPoint(state.anchor, C.hinge);
  game.sfx('lever', p.x, p.y, p.z);
  game.toast('The awning stays up. The mender can see the stitches again.');
  game.save();
}

export function necropolisCourtHouseholdPose(game: Game) {
  const state = installed.get(game.level);
  if (!state) return null;
  const done = game.flags.has(COURT_AWNING_SET);
  const light = done ? 1 : smooth(clamp((state.turning ?? 0) / FULL_STROKE, 0, 1));
  const seam = done ? state.sewing === null ? 1 : clamp(state.sewing / SEAM_WORK_SECONDS, 0, 1) : 0;
  return { done, light, angle: lerp(C.loweredAngle, C.raisedAngle, light), seam };
}

export function necropolisCourtHouseholdInteract(game: Game, consider: Consider) {
  const state = installed.get(game.level);
  if (!state) return;
  const player = game.player;
  const p = localPoint(state.anchor, player.pos);
  if (!player.grounded || Math.abs(p.y - player.r) > .6 || Math.abs(p.x) > 3.25
      || p.z < -1.75 || p.z > 2.6) return;

  const done = game.flags.has(COURT_AWNING_SET);
  if (p.x > -1.65 && p.z > -.07) {
    const fitting = courtHouseholdPoint(state.anchor, C.fittingRead);
    const label = !done ? 'Inspect the cuff' : state.sewing === null ? 'Inspect the finished stitch' : 'Inspect the old needle holes';
    consider(fitting, 1.24, label, 'read', () => game.toast(!done
      ? 'The cuff is split along the old needle holes. The window is too dark to follow them.'
      : state.sewing === null ? 'The seam follows the old holes. The mender holds the last stitch taut.'
        : 'The thread is going through the old holes in order.'));
  }
  if (p.z > -.08) consider(courtHouseholdPoint(state.anchor, C.talk), 1.85, 'Talk to the mender', 'talk', () => {
    const head = courtHouseholdPoint({ ...C.seat, yaw: C.speakingYaw }, C.headPivot);
    const focus = { face: courtHouseholdPoint(state.anchor, head), yaw: state.anchor.yaw + C.speakingYaw };
    game.say([{ who: 'Mender', focus, text: done
      ? 'I can see the old needle holes now. I’ll follow those. The coat’s already had enough holes put in it today.'
      : 'The awning drops across the whole window. Give the side crank a turn until its catch takes. I can finish this cuff if I can see where the thread goes.' }]);
  });

  if (p.x < 1.35) return;
  const crank = courtHouseholdPoint(state.anchor, C.crank);
  consider(crank, 1.45, done ? 'Inspect the awning catch' : state.turning !== null ? 'Watch the awning rise' : 'Turn the awning crank',
    done || state.turning !== null ? 'read' : 'lever', () => {
      if (done) game.toast('The catch is holding. Daylight reaches the mending table.');
      else if (state.turning === null) {
        state.turning = 0;
        game.sfx('lever', crank.x, crank.y + .9, crank.z);
      }
    });
}
