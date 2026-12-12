import type { Francis } from '../sim/bosses';
import { lerp, smooth } from '../sim/math';

type Pair = [number, number];
interface Pose {
  pitch: number;
  roll: number;
  drop: number;
  headPitch: number;
  headRoll: number;
  armX: Pair;
  armZ: Pair;
  elbow: Pair;
  legX: Pair;
  lift: Pair;
  plant: Pair;
  seat: number;
  face: number;
}

function neutral(): Pose {
  return {
    pitch: 0, roll: 0, drop: 0, headPitch: 0, headRoll: 0,
    armX: [.1, .1], armZ: [.12, -.12], elbow: [-.15, -.15],
    legX: [0, 0], lift: [0, 0], plant: [1, 1], seat: 0, face: 0,
  };
}

/** Samples presentation from the existing Francis clocks. No pose can advance the encounter. */
export function francisActingPose(b: Francis, traveled: number, greetingAge: number): Pose {
  const pose = neutral();
  const late = b.hits >= 2;
  const telegraphSeconds = late ? .85 : 1.1;
  const progress = 1 - b.t / telegraphSeconds;
  switch (b.state) {
    case 'teleCharge': {
      const gather = smooth(progress / .63);
      const lock = b.aimLocked ? smooth((.30 - b.t) / .14) : 0;
      pose.pitch = .12 + .27 * gather + .22 * lock;
      pose.drop = .13 * gather + .05 * lock;
      pose.roll = .11 * gather * (1 - lock);
      pose.headPitch = -.15 * gather - .12 * lock;
      pose.armX = [lerp(.1, -.86, lock), lerp(.12, .78, gather)];
      pose.armZ = [.22 + .20 * gather, -.18 - .10 * lock];
      pose.elbow = [-.20 - .60 * gather, -.17 - .42 * gather];
      pose.legX = [.16 * gather, -.34 * gather];
      pose.face = 2;
      break;
    }
    case 'charge': {
      const push = smooth(traveled / .60);
      const stride = Math.sin(traveled * 2.9);
      pose.pitch = .61;
      pose.drop = .17 * (1 - push) + .06 * Math.abs(stride);
      pose.roll = .08 * stride;
      pose.headPitch = -.22;
      pose.armX = [lerp(-.86, -1.25 + .22 * stride, push), lerp(.78, -1.25 - .22 * stride, push)];
      pose.armZ = [.45, -.45];
      pose.elbow = [-.44, -.44];
      pose.legX = [lerp(.16, -.79 * stride, push), lerp(-.34, .79 * stride, push)];
      pose.lift = [.17 * Math.max(0, stride), .17 * Math.max(0, -stride)];
      pose.plant = [1 - .7 * Math.max(0, stride), 1 - .7 * Math.max(0, -stride)];
      pose.face = 2;
      break;
    }
    case 'teleStomp': {
      const gather = smooth(progress / .52);
      const ready = smooth((progress - .36) / .46);
      pose.pitch = -.20 * gather;
      pose.drop = -.12 * ready;
      pose.roll = -.12 * ready;
      pose.armX = [-2.55 * gather, -2.72 * gather];
      pose.armZ = [.31, -.31];
      pose.elbow = [-.22 - .39 * ready, -.25 - .46 * ready];
      pose.headPitch = .17 * ready;
      pose.legX = [-.63 * ready, .13 * ready];
      pose.lift = [.34 * ready, 0];
      pose.plant = [.49, 1];
      pose.face = 2;
      break;
    }
    case 'tired': {
      const age = Math.max(0, (late ? 2.9 : 2.7) - b.t);
      const firstPlant = 1 - smooth(age / .19);
      const followPlant = late && age >= .60 ? 1 - smooth((age - .60) / .16) : 0;
      const preparation = b.wave2 > 0 ? smooth((.39 - b.wave2) / .32) : 0;
      const plant = Math.max(firstPlant, followPlant);
      const rising = smooth((age - 1.87) / .77);
      pose.pitch = .44 - .32 * rising + .15 * plant;
      pose.drop = .15 - .13 * rising + .15 * plant;
      pose.roll = -.10 * plant + .10 * preparation;
      pose.armX = [-.27 - .27 * plant + .23 * rising, -.31 - .8 * preparation + .26 * rising];
      pose.elbow = [-.41 + .22 * rising, -.44 + .24 * rising];
      pose.headPitch = .19 - .12 * rising + .13 * plant;
      pose.legX = [-.14 * (1 - rising), -.44 * preparation];
      pose.lift = [0, .20 * preparation];
      pose.face = 1;
      break;
    }
    case 'stunned': {
      const age = Math.max(0, (b.chargeCoil ? 3.3 : 2.7) - b.t);
      const impact = 1 - smooth(age / .26);
      const sag = smooth(age / .38) * smooth((b.t - .05) / .62);
      const inside = (b.center.x - b.pos.x) * Math.cos(b.yaw)
        - (b.center.z - b.pos.z) * Math.sin(b.yaw) < 0 ? -1 : 1;
      pose.pitch = -.32 * impact + .27 * sag;
      pose.roll = inside * (-.14 * impact + .15 * sag);
      pose.drop = .21 * sag + .07 * impact;
      pose.headRoll = inside * -.24 * sag;
      pose.headPitch = .23 * sag;
      pose.armX = [-.68 * impact + .16 * sag, -.42 * impact + .14 * sag];
      pose.armZ = [.42 + .28 * impact, -.42 - .28 * impact];
      pose.legX = [.12 * impact - .15 * sag, -.14 * impact - .11 * sag];
      pose.face = 3;
      break;
    }
    case 'hurt': {
      const age = Math.max(0, .90 - b.t);
      const recoil = 1 - smooth(age / .30);
      const catchWeight = smooth(age / .18) * (1 - smooth((age - .38) / .52));
      const side = b.hits % 2 ? -1 : 1;
      pose.pitch = -.47 * recoil + .12 * catchWeight;
      pose.roll = side * (.20 * recoil - .09 * catchWeight);
      pose.drop = .11 * catchWeight;
      pose.headPitch = -.23 * recoil;
      pose.armX = [-.92 * recoil, -.68 * recoil];
      pose.armZ = [.15 + .54 * recoil, -.15 - .47 * recoil];
      pose.legX = [side * .32 * catchWeight, -side * .27 * catchWeight];
      pose.face = 3;
      break;
    }
    case 'defeated':
    case 'friend': {
      const open = smooth(greetingAge / .28) * (1 - smooth((greetingAge - .37) / .61));
      const seated = b.state === 'defeated';
      pose.seat = seated ? 1 : 0;
      pose.pitch = seated ? .14 : -.04;
      pose.roll = .065 * open;
      pose.armX = [seated ? -.32 : -.03, (seated ? -.37 : -.08) - .53 * open];
      pose.armZ = [.16, -.16 - .30 * open];
      pose.elbow = [seated ? -.77 : -.19, (seated ? -.73 : -.16) - .64 * open];
      pose.headPitch = (seated ? .22 : .04) - .12 * open;
      pose.headRoll = -.10 * open;
      pose.face = seated ? 0 : 4;
      break;
    }
    case 'dormant':
      pose.armX = [.5, .5];
      pose.armZ = [.5, -.5];
      pose.elbow = [-1.6, -1.6];
      pose.headPitch = .2;
      break;
  }
  return pose;
}
