import type { Collider } from './colliders';
import type { Game } from './game';
import type { Builder, Level } from './level';
import { approach, clamp, lerp, v3, type V3 } from './math';
import { terrainHeight, type Terrain } from './terrain';
import { TIMBER_MILL_OPEN } from './forest-timber-mill';

export const MILL_BEAM_STAGED = 'wood_mill_beam_staged';
export const MILL_FREIGHT_HALF = { x: .53, y: .28, z: 1.55 };
export const MILL_FREIGHT_LIFT = .16;

// A loaded skid leaves the mill's west crest, crosses the existing north bank,
// then follows the old skid road and swings into a berth beside the tram.
const route: readonly (readonly [number, number])[] = [
  [483, -225], [478, -221], [471, -213], [474.5, -205],
  [476, -201], [472, -194], [467.5, -185], [467, -173],
  [469, -159.5], [478, -158.8], [486, -160], [498, -154.5],
  [510, -149], [528, -146], [535, -145.6], [539, -138.5], [543, -138.5],
];

type Consider = (pos: V3, range: number, label: string, kind: string, act: () => void) => void;
interface Point { pos: V3; distance: number }
interface Track { points: Point[]; length: number; solid: Collider }
interface Run { distance: number; speed: number; waiting: boolean }
export interface MillFreightPose { pos: V3; yaw: number; pitch: number }

const tracks = new WeakMap<Level, Track>();
const runs = new WeakMap<Game, Run>();

function surfaceAt(mill: Terrain, country: Terrain, x: number, z: number): V3 {
  const millY = terrainHeight(mill, x, z);
  const countryY = terrainHeight(country, x, z);
  const y = millY === null ? countryY : countryY === null ? millY : Math.max(millY, countryY);
  if (y === null) throw new Error('Mill freight must stay on the received grades');
  return v3(x, y, z);
}

function pointAt(track: Track, distance: number): V3 {
  if (distance <= 0) return track.points[0].pos;
  if (distance >= track.length) return track.points[track.points.length - 1].pos;
  const next = track.points.findIndex(point => point.distance >= distance);
  const a = track.points[next - 1], b = track.points[next];
  const t = (distance - a.distance) / (b.distance - a.distance);
  return v3(lerp(a.pos.x, b.pos.x, t), lerp(a.pos.y, b.pos.y, t), lerp(a.pos.z, b.pos.z, t));
}

function poseAt(track: Track, distance: number): MillFreightPose {
  const p = pointAt(track, distance);
  const a = pointAt(track, distance - 1.3), b = pointAt(track, distance + 1.3);
  const dx = b.x - a.x, dz = b.z - a.z;
  return { pos: v3(p.x, p.y + MILL_FREIGHT_LIFT, p.z),
    yaw: Math.atan2(dx, dz), pitch: -Math.atan2(b.y - a.y, Math.hypot(dx, dz)) };
}

export function millFreightPose(game: Game): MillFreightPose | null {
  const track = tracks.get(game.level);
  if (!track || !game.flags.has(TIMBER_MILL_OPEN)) return null;
  const staged = game.flags.has(MILL_BEAM_STAGED);
  return poseAt(track, staged ? track.length : runs.get(game)?.distance ?? 0);
}

/** Call on ordinary world refresh and after resetting a transient run. */
export function syncMillFreight(game: Game) {
  const track = tracks.get(game.level);
  if (!track) return;
  const pose = millFreightPose(game), solid = track.solid;
  solid.on = pose !== null;
  if (!pose) return;
  solid.yaw = pose.yaw; solid.pitch = pose.pitch;
  solid.sy = Math.sin(pose.yaw); solid.cy = Math.cos(pose.yaw);
  solid.sp = Math.sin(pose.pitch); solid.cp = Math.cos(pose.pitch);
  solid.c.x = pose.pos.x + solid.h.y * solid.sp * solid.sy;
  solid.c.y = pose.pos.y + solid.h.y * solid.cp;
  solid.c.z = pose.pos.z + solid.h.y * solid.sp * solid.cy;
}

/** Call on Continue/New Game, checkpoint restart and successful door travel. */
export function resetMillFreight(game: Game) {
  runs.delete(game);
  syncMillFreight(game);
}

export function millFreightInteract(game: Game, consider: Consider) {
  const track = tracks.get(game.level);
  if (!track || !game.flags.has(TIMBER_MILL_OPEN)) return;
  if (game.flags.has(MILL_BEAM_STAGED)) {
    consider(pointAt(track, track.length), 2.6, 'Read the beam dispatch card', 'read', () => {
      game.say([{ who: 'Lower tram', text: 'Checked at Split Rock Mill. Set aside on these skids for the next Crypt load.' }]);
    });
    return;
  }
  if (runs.has(game)) {
    const pose = millFreightPose(game);
    if (pose) consider(pose.pos, 2.5, 'Return the beam to the mill rack', 'lever', () => {
      resetMillFreight(game);
      game.toast('Beam back at the mill loading rack. Release it again whenever you like.');
    });
    return;
  }
  consider(pointAt(track, 0), 2.8, 'Release the checked beam', 'lever', () => {
    runs.set(game, { distance: 0, speed: 0, waiting: false });
    const load = pointAt(track, 0);
    game.sfx('lever', load.x, load.y, load.z);
    game.toast('Follow the beam down the sawdust grade. It stops if you fall behind.');
  });
}

/** Step after the player motor using ordinary movement, with no new control or carry mode. */
export function stepMillFreight(game: Game, dt: number) {
  const track = tracks.get(game.level), run = runs.get(game);
  if (!track) return;
  if (!run) {
    if (track.solid.on !== game.flags.has(TIMBER_MILL_OPEN)) syncMillFreight(game);
    return;
  }
  if (game.deadT > 0) { resetMillFreight(game); return; }
  if (game.mode !== 'play') return;
  const p = game.player;
  const here = pointAt(track, run.distance);
  const gripDistance = Math.hypot(p.pos.x - here.x, p.pos.z - here.z);
  const heightGap = Math.abs(p.pos.y - p.r - here.y);
  if (gripDistance > 29 || heightGap > 11) {
    resetMillFreight(game);
    game.toast('The beam was taken back to the mill rack. The foot road is still open.');
    return;
  }
  if (gripDistance > 7.5 || heightGap > 3.0) {
    if (!run.waiting) game.toast('The beam is waiting. Get back beside the skid to continue.');
    run.waiting = true;
    run.speed = 0;
    return;
  }
  run.waiting = false;
  const ahead = pointAt(track, run.distance + 2.5);
  const descent = Math.max(0, (here.y - ahead.y) / 2.5);
  const pace = clamp(2.9 + descent * 6, 2.9, p.form === 'upright' ? 4.4 : 5.7);
  run.speed = approach(run.speed, pace, dt * 7);
  run.distance = Math.min(track.length, run.distance + run.speed * dt);
  if (run.distance >= track.length) {
    game.flags.add(MILL_BEAM_STAGED);
    resetMillFreight(game);
    const berth = pointAt(track, track.length);
    game.sfx('unlock', berth.x, berth.y, berth.z);
    game.toast('Beam staged beside the lower tram. The walking road and both tram services keep their usual routes.');
    game.save();
  } else syncMillFreight(game);
}

export function appendTimberMillFreight(level: Level, b: Builder) {
  const mill = level.colliders.find(c => c.id === 'wood_mill_ground')?.terrain;
  const country = level.colliders.find(c => c.id === 'wood_country_ground')?.terrain;
  if (!mill || !country) throw new Error('Append mill freight after Split Rock Mill and Crossed Stems');
  const at = (x: number, z: number) => surfaceAt(mill, country, x, z);
  const points: Point[] = [{ pos: at(...route[0]), distance: 0 }];
  let length = 0;
  for (let i = 1; i < route.length; i++) {
    const [ax, az] = route[i - 1], [bx, bz] = route[i];
    const segment = Math.hypot(bx - ax, bz - az);
    const count = Math.ceil(segment / 1.65);
    for (let j = 1; j <= count; j++) {
      length += segment / count;
      const t = j / count;
      points.push({ pos: at(lerp(ax, bx, t), lerp(az, bz, t)), distance: length });
    }
  }

  const start = points[0].pos;
  const solid = b.box(start.x, start.y, start.z, MILL_FREIGHT_HALF.x, MILL_FREIGHT_HALF.y,
    MILL_FREIGHT_HALF.z, 'wood', 0, 'wood_mill_beam_skid_solid');
  solid.hidden = true;
  solid.noCam = true;
  solid.on = false;
  const track = { points, length, solid };
  tracks.set(level, track);

  for (const [id, distance] of [['mill', 0], ['tram', length]] as const) {
    const pose = poseAt(track, distance);
    const { x, y, z } = pose.pos;
    const sn = Math.sin(pose.yaw), cs = Math.cos(pose.yaw);
    for (const side of [-1, 1]) {
      const rx = x + cs * side * .61, rz = z - sn * side * .61;
      const rise = -Math.tan(pose.pitch) * 1.83;
      b.ramp(rx - sn * 1.83, y - rise, rz - cs * 1.83, rx + sn * 1.83, y + rise, rz + cs * 1.83,
        .30, 'wood', .25).id = 'wood_mill_beam_rail_' + id + '_' + side;
      b.box(x + cs * side * .91, y + .14, z - sn * side * .91,
        .15, .42, .16, 'wood', pose.yaw, 'wood_mill_beam_stop_' + id + '_' + side);
    }
    const end = id === 'mill' ? -1.83 : 1.83;
    b.box(x + sn * end, y - .10, z + cs * end,
      .86, .13, .12, 'iron', pose.yaw, 'wood_mill_beam_chock_' + id);
  }

  const sign = (key: string, pos: V3, title: string, text: string[], yaw: number) => {
    level.signs.push({ id: 'wood_mill_freight_' + key, pos, yaw, title, text });
    b.prop('sign', pos.x, pos.y, pos.z, yaw, .9, { text: title });
  };
  sign('inspection', v3(521.2, 18.08, -243.55), 'BEAM DISPATCH', [
    'The checked beam is strapped to a skid at the west crest. Read the sawdust grade board at the loading rack.',
  ], 0);
  sign('rack', at(484.9, -226.6), 'BEAM LOADING', [
    'Seat the mill weight to finish the inspection. Then release the beam beside these rails.',
    'Follow the skid on foot or folded. Use Rev on the straight if it gets ahead, and brake for the bend. The cobbled foot road is the way back.',
  ], Math.PI / 2);
  sign('berth', at(544.4, -137.3), 'CRYPT LOAD', [
    'The short rails hold inspected beams for the lower tram. Walk south to the tram boards or west to the high foot road.',
  ], -Math.PI / 2);
  b.prop('shopsign', 476.5, at(476.5, -199.3).y + 1.7, -199.3, 0, .74, { text: 'BEAMS / LOWER TRAM' });
  b.prop('shopsign', 470.3, at(470.3, -161.8).y + 1.65, -161.8, Math.PI / 2, .68, { text: 'TRAM YARD EAST' });
}
