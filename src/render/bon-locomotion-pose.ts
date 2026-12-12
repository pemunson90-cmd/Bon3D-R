import { clamp, smooth } from '../sim/math';

export const BON_FORM_SECONDS = .3;
export const BON_REV_ACCENT_SECONDS = .18;

export function bonGroundedFormPose(progress: number, upright: boolean, speed: number) {
  const travel = smooth(speed / 6);
  const support = 1 - travel * .7;
  const weight = upright ? smooth(progress) : smooth((progress - .08) / .86);
  // Show the knee bend before the leg bundle takes over. Reverse that order on the rise.
  const legs = upright ? smooth((progress - .06) / .60) : 1 - smooth((progress - .32) / .58);
  const bundle = upright ? 1 - smooth(progress / .53) : smooth((progress - .45) / .48);
  const press = upright
    ? smooth(progress / .26) * (1 - smooth((progress - .26) / .74))
    : smooth(progress / .34) * (1 - smooth((progress - .34) / .66));
  return {
    weight, legs, bundle,
    sink: press * support * (upright ? .13 : .17),
    pitch: press * (upright ? .24 : .38),
    reach: press * (upright ? .11 + travel * .10 : .17),
    plant: support * smooth(progress / .20) * (1 - smooth((progress - .78) / .22)),
    fold: upright ? 0 : smooth((progress - .40) / .43),
  };
}

export function bonRevPose(charge: number, remaining: number, strength: number) {
  const coil = smooth(charge);
  const release = smooth(clamp(remaining / BON_REV_ACCENT_SECONDS, 0, 1)) * strength;
  return {
    coil,
    pitch: -.34 * coil,
    clearance: -.065 * coil + .025 * release,
    compression: .10 * coil,
    stretch: .115 * release,
    surge: .13 * release,
  };
}
