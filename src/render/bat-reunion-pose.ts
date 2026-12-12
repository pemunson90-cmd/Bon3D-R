import type { Bat } from '../sim/bosses';
import { clamp, lerp, smooth, wrapAngle } from '../sim/math';

interface BatPose {
  lift: number; sweep: number; elbow: number; wrist: number; spread: number;
  flap: number; rate: number; bias: number;
  pitch: number; roll: number; bob: number; headPitch: number; headRoll: number;
  ear: number; jaw: number; claw: number; brace: number;
  face: number; lamp: number;
}

const LAMP = { idle: 0xab5646, search: 0x79d2d1, locked: 0xffd484, stall: 0xa3aecb, hot: 0xff7137, friend: 0x78b99d };

/** Combat uses the boss state, clock, and actual approach vectors. A conversation may pause that clock. */
export function batActingPose(b: Bat, reunionAge: number): BatPose {
  const pose: BatPose = {
    lift: .12, sweep: .1, elbow: -.25, wrist: -.15, spread: 1,
    flap: .43, rate: 10, bias: 0,
    pitch: 0, roll: 0, bob: Math.sin(b.animT * 3) * .055, headPitch: 0, headRoll: 0,
    ear: 0, jaw: .05, claw: -.35, brace: 0, face: 0, lamp: LAMP.idle,
  };
  const altitude = b.pos.y - b.floorY;
  switch (b.state) {
    case 'hover': {
      const cross = (b.pos.x - b.prev.x) * Math.cos(b.yaw) - (b.pos.z - b.prev.z) * Math.sin(b.yaw);
      const bank = clamp(cross / .11, -1, 1);
      return { ...pose, roll: -.30 * bank, bias: .12 * bank, headRoll: .12 * bank };
    }
    case 'sonar': {
      const gather = smooth(1 - b.t / Math.max(.35, b.sonarT));
      const lock = smooth((.35 - b.t) / .17);
      return {
        ...pose, lift: lerp(.23 + .31 * gather, .04, lock), sweep: .17 + .56 * lock,
        elbow: -.12 - .28 * lock, wrist: -.14 - .33 * lock, spread: 1 - .27 * lock,
        flap: .18 * (1 - lock), pitch: .19 + .30 * lock, bob: 0,
        headPitch: .08 + .16 * lock, ear: .30 - .50 * lock, jaw: .3,
        claw: -.44, face: 2, lamp: b.t > .35 ? LAMP.search : LAMP.locked,
      };
    }
    case 'swoop': {
      const span = Math.hypot(b.target.x - b.pos.x, b.target.z - b.pos.z);
      const descent = Math.atan2(Math.max(0, b.pos.y - b.target.y), span);
      const bottom = 1 - smooth((altitude - .9) / 1.55);
      return {
        ...pose, lift: .02 + .19 * bottom, sweep: .75 - .24 * bottom, elbow: -.39,
        wrist: -.52, spread: .68 + .11 * bottom, flap: 0,
        pitch: clamp(.34 + .62 * descent, .34, 1.17), bob: 0,
        headPitch: .13, ear: -.34, jaw: .52, claw: lerp(-.62, 0, bottom), brace: bottom,
        face: 2, lamp: LAMP.locked,
      };
    }
    case 'stall': {
      const skid = b.recoveryMark;
      const remaining = skid ? Math.hypot(skid.x - b.pos.x, skid.z - b.pos.z) : 0;
      const skidYaw = skid ? Math.atan2(skid.x - b.target.x, skid.z - b.target.z) : b.yaw;
      const side = Math.sin(wrapAngle(skidYaw - b.yaw));
      const brake = smooth(remaining / 2.6);
      const steady = smooth((2.3 - b.t - .23) / .42);
      return {
        ...pose, lift: -.44 - .35 * steady, sweep: .13 - .14 * steady, elbow: -.57,
        wrist: -.75, spread: .82, flap: 0, bias: .24 * side * brake,
        pitch: .47 - .12 * steady, roll: -.37 * side * brake, bob: 0,
        headPitch: .21, headRoll: .18 * side * brake, ear: -.34, jaw: .32,
        claw: .11 * brake, brace: 1, face: 0, lamp: LAMP.stall,
      };
    }
    case 'rise': {
      const above = smooth((altitude - .9) / 2.4);
      return {
        ...pose, lift: .05 + .48 * (1 - above), sweep: .28 * (1 - above),
        elbow: -.42 + .18 * above, flap: .25 + .13 * above,
        pitch: -.26 * (1 - above), bob: .04 * above,
        claw: -.46 * above, brace: 1 - above, lamp: LAMP.idle,
      };
    }
    case 'toCenter': {
      const approach = 1 - smooth((altitude - .9) / 2.8);
      return { ...pose, pitch: .4 * (1 - approach), lift: .16 + .40 * approach,
        claw: -.35 * (1 - approach), brace: approach, bob: 0 };
    }
    case 'pulseTele': {
      const load = smooth(1 - b.t / 1.05);
      return {
        ...pose, lift: .42 + .53 * load, sweep: .15, elbow: -.15 + .25 * load, wrist: 0,
        flap: 0, pitch: -.19 * load, bob: 0, headPitch: -.21, jaw: .60, claw: 0, brace: 1,
        face: 2, lamp: LAMP.locked,
      };
    }
    case 'overheat': {
      const vent = 1 - smooth((2.6 - b.t) / .32);
      const close = 1 - smooth((b.t - .05) / .55);
      return {
        ...pose, lift: lerp(.52 + .25 * vent, -.22, close), sweep: -.08, elbow: -.13 - .28 * close,
        wrist: -.15 - .28 * close, spread: .90, flap: 0,
        pitch: -.14 + .25 * vent, bob: 0, headPitch: .17 + .12 * vent, ear: -.36,
        jaw: .62 - .3 * close, claw: 0, brace: 1, face: 3, lamp: LAMP.hot,
      };
    }
    case 'hurt': {
      const recoil = smooth(b.t / .9);
      const side = b.hits % 2 ? 1 : -1;
      return {
        ...pose, lift: .42 * recoil, sweep: .29, elbow: -.52, wrist: -.48,
        flap: .17 * recoil, pitch: -.33 * recoil, roll: .31 * side * recoil, bob: 0,
        ear: -.31, jaw: .51, claw: -.25 * recoil, brace: altitude < 1.1 ? 1 : 0,
        face: 3, lamp: LAMP.idle,
      };
    }
    case 'dormant':
    case 'defeated':
    case 'friend': {
      const nod = smooth(reunionAge / .23) * (1 - smooth((reunionAge - .29) / .47));
      const friendly = b.state !== 'dormant';
      return {
        ...pose, lift: -.95, sweep: -.30, elbow: -.95, wrist: -2.55, spread: .30,
        flap: 0, bob: 0, headPitch: friendly ? .04 + .22 * nod : .12,
        ear: friendly ? .08 * nod : 0, jaw: .06, claw: 0, brace: 1,
        face: friendly ? 4 : 0, lamp: friendly ? LAMP.friend : LAMP.idle,
      };
    }
  }
  return pose;
}
