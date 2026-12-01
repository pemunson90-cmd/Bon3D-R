// Tiny dependency-free math helpers shared by the simulation (no three.js here so the sim runs headless).
                                                       

export const v3 = (x = 0, y = 0, z = 0)     => ({ x, y, z });
export const clamp = (v        , a        , b        )         => (v < a ? a : v > b ? b : v);
export const lerp = (a        , b        , t        )         => a + (b - a) * t;
export const hyp = (x        , z        )         => Math.sqrt(x * x + z * z);
export const dist2 = (a    , b    )         => hyp(a.x - b.x, a.z - b.z);
export const dist3 = (a    , b    )         => {
  const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
};
export const approach = (v        , target        , delta        )         =>
  v < target ? Math.min(v + delta, target) : Math.max(v - delta, target);
export const wrapAngle = (a        )         => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};
export const angleApproach = (a        , target        , delta        )         => {
  const d = wrapAngle(target - a);
  if (Math.abs(d) <= delta) return target;
  return wrapAngle(a + Math.sign(d) * delta);
};
/** Yaw convention used everywhere: forward = (sin yaw, cos yaw) in (x, z). */
export const yawOf = (dx        , dz        )         => Math.atan2(dx, dz);
export const smooth = (t        )         => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/** Deterministic small PRNG (mulberry32) for procedural content and effects. */
export function rng(seed        )               {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
