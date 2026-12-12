import type { Builder, Level } from './level';
import type { Game } from './game';
import type { Collider } from './colliders';
import { approach, v3, type V3 } from './math';
import { PARCEL_DISPATCHED } from './necropolis-parcel-depot';

export const TRAY_LATCH_FITTED = 'civic_low_yard_tray_latch_fitted';
export const TRAY_LATCH = {
  hinge: v3(74.33, -1.91, -88.13),
  operator: v3(74.43, -3, -90.55),
  spare: v3(72.53, -1.89, -88.57),
  span: 1.24, depth: 1.18, openAngle: 1.10,
} as const;

type Rig = { col: Collider; angle: number; target: number };
const rigs = new WeakMap<Level, Rig>();

function sync(rig: Rig) {
  const c = rig.col, h = TRAY_LATCH.hinge;
  const distance = TRAY_LATCH.depth / 2;
  c.pitch = rig.angle;
  c.cp = Math.cos(rig.angle);
  c.sp = Math.sin(rig.angle);
  c.c.y = h.y + distance * c.sp;
  c.c.z = h.z - distance * c.cp;
}

export function appendNecropolisTrayLatch(level: Level, b: Builder) {
  if (rigs.has(level)) return;
  const h = TRAY_LATCH.hinge;
  b.box(h.x, -2.49, h.z - .49, .76, .51, .59, 'iron', 0, 'civic_low_yard_tray_stand');
  const col = b.box(h.x, h.y, h.z, TRAY_LATCH.span / 2, .13, TRAY_LATCH.depth / 2, 'copper', 0, 'civic_low_yard_hinged_tray');
  col.hidden = true;
  col.noCam = true;
  const rig = { col, angle: 0, target: 0 };
  sync(rig);
  rigs.set(level, rig);
  const at = TRAY_LATCH.operator;
  b.box(at.x, at.y + .008, at.z, .30, .008, .035, 'copper', 0, 'civic_low_yard_tray_operator_mark');
  b.prop('shopsign', h.x, -.43, h.z + .08, Math.PI, .52, { text: 'TRAY FITTING' });
}

export function resetNecropolisTrayLatch(game: Game) {
  const rig = rigs.get(game.level);
  if (!rig) return;
  rig.angle = rig.target = 0;
  sync(rig);
}

export function stepNecropolisTrayLatch(game: Game, dt: number) {
  const rig = rigs.get(game.level);
  if (!rig || rig.angle === rig.target) return;
  const player = game.player.pos, h = TRAY_LATCH.hinge;
  // Yield while the player stands on the stand or reaches into the swept volume.
  if (Math.abs(player.x - h.x) < .98 && player.z > h.z - 1.55 && player.z < h.z + .43
      && player.y > h.y - .44 && player.y < h.y + 1.53) return;
  rig.angle = approach(rig.angle, rig.target, dt * 1.55);
  sync(rig);
}

export function necropolisTrayLatchPose(game: Game) {
  const rig = rigs.get(game.level);
  if (!rig) return null;
  const fitted = game.flags.has(TRAY_LATCH_FITTED);
  return { angle: rig.angle, fitted, spare: game.flags.has(PARCEL_DISPATCHED) && !fitted };
}

type Consider = (pos: V3, range: number, label: string, kind: string, act: () => void) => void;
type ClearLine = (from: V3, to: V3) => boolean;

export function necropolisTrayLatchInteract(game: Game, consider: Consider, clearLine: ClearLine) {
  const rig = rigs.get(game.level), p = game.player, at = TRAY_LATCH.operator;
  if (!rig || !p.grounded || game.activity || game.zone !== 'civic' || rig.angle !== rig.target
      || Math.abs(p.pos.y - p.r - at.y) > .43 || Math.hypot(p.pos.x - at.x, p.pos.z - at.z) >= 1.15) return;
  if (!clearLine(v3(p.pos.x, p.pos.y + .12, p.pos.z), v3(at.x, at.y + .38, at.z))) return;
  const fitted = game.flags.has(TRAY_LATCH_FITTED), delivered = game.flags.has(PARCEL_DISPATCHED);
  if (!fitted) {
    consider(at, 1.15, delivered ? 'Fit the delivered tray latch' : 'Inspect the hinge seat', delivered ? 'lever' : 'read', () => {
      if (!delivered) {
        game.hint('The hinge has an empty latch seat. The spare belongs with the Low Yard repair parcel.');
        return;
      }
      game.flags.add(TRAY_LATCH_FITTED);
      game.sfx('lever', at.x, at.y + 1, at.z);
      game.save();
      game.toast('Latch fitted. Lift and lower the loaded tray from the floor mark.');
    });
    return;
  }
  consider(at, 1.15, rig.angle > 0 ? 'Lower and catch the loaded tray' : 'Release and lift the loaded tray', 'lever', () => {
    rig.target = rig.angle > 0 ? 0 : TRAY_LATCH.openAngle;
    game.sfx('lever', at.x, at.y + 1, at.z);
  });
}
