import { PLATE_PASS_HANDS, PLATE_PASS_RACK } from '../sim/bone-appetit-plate-pass';
import type { GripTarget } from '../sim/grip';
import type { V3 } from '../sim/math';

interface GripSockets {
  forward: number;
  height: number;
  halfSpan: number;
  releaseOnSeat?: true;
}

// Moving art dimensions in runner space: +forward points toward the approach,
// height starts at GripTarget.start.y, and halfSpan is measured across the rail.
const groveHandles: GripSockets = { forward: 0, height: 1.12, halfSpan: .48 };
const handSockets = new Map<string, GripSockets>([
  [PLATE_PASS_RACK.id, PLATE_PASS_HANDS],
  // arms.ts: both leather bars share the runner's yaw.
  ['ac_graft_haul', groveHandles],
  ['ac_landing_haul', groveHandles],
  // necropolis-receiving-district.ts: the pair of brass drawbar grips.
  ['civic_receiving_drawbar', { forward: .06, height: 1.15, halfSpan: .46 }],
  // scareground-industrial.ts: the rings on the approach face flip at the stop.
  ['si_seat_jig', { forward: .50, height: 1, halfSpan: .70, releaseOnSeat: true }],
  // moon-table-level.ts: drawbar half-depth .29 minus .034, center height .58 plus .49.
  ['moon_leveling_drawbar', { forward: .256, height: 1.07, halfSpan: .26 }],
  // great-beyond-finale-equipment.ts: the ivory mantle rings.
  ['gb_mantle_handle', { forward: 0, height: 1.15, halfSpan: .47 }],
  // dead-end-pub-cask-return.ts: copper crossbar, above its two iron uprights.
  ['pub_cask_return_handle', { forward: .982, height: 1.15, halfSpan: .32 }],
]);

export function gripHandSockets(target: GripTarget) {
  return handSockets.get(target.id);
}

export function setGripHandPoint(out: V3, target: GripTarget, center: V3, sockets: GripSockets | undefined,
  side: number, cosHeading: number, sinHeading: number) {
  if (!sockets) {
    out.x = center.x + cosHeading * side * .35;
    out.y = center.y;
    out.z = center.z - sinHeading * side * .35;
    return;
  }

  const { axis } = target;
  // Grip is acquired on the positive end, facing down the rail. Keep the same
  // socket for each hand as the displayed heading catches up or Bon steps.
  const across = -side * sockets.halfSpan;
  out.x = center.x + axis.x * sockets.forward + axis.z * across;
  out.y = target.start.y + sockets.height;
  out.z = center.z + axis.z * sockets.forward - axis.x * across;
}
