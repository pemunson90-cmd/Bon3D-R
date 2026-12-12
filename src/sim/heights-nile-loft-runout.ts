import type { Builder, Level } from './level';
import { clamp, lerp, smooth, v3, type V3 } from './math';
import { terrainHeight, type Terrain } from './terrain';

// World-space grades. Rolling direction is from the existing loft outlet toward the bowl.
const ROLL_KNOTS: readonly V3[] = [
  v3(1714.5, 2.3, 291.8), v3(1716.4, 1.5, 296),
  v3(1720.7, .65, 299.35), v3(1726.7, -.48, 300.55),
  v3(1731.4, -1.96, 303.6), v3(1733.25, -2.92, 307.6),
  v3(1732.4, -3.15, 310.55), v3(1730, -3.2, 311.2),
];
const WALK_KNOTS: readonly V3[] = [
  ROLL_KNOTS[ROLL_KNOTS.length - 1],
  v3(1727.3, -2.75, 309.9), v3(1724.4, -1.62, 307.15),
  v3(1721.3, -.51, 304.35), v3(1718.3, .54, 302.6),
];
const VISTA_KNOTS: readonly V3[] = [
  WALK_KNOTS[1], v3(1727.1, -1.53, 307.73), v3(1727, -.53, 306.12), v3(1726.85, -.53, 305.15),
];

const catmull = (a: number, b: number, c: number, d: number, t: number) =>
  .5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2
    + (-a + 3 * b - 3 * c + d) * t ** 3);

function curve(knots: readonly V3[]): V3[] {
  const line: V3[] = [];
  for (let i = 0; i < knots.length - 1; i++) {
    const a = knots[Math.max(0, i - 1)], b = knots[i], c = knots[i + 1], d = knots[Math.min(knots.length - 1, i + 2)];
    const steps = Math.ceil(Math.hypot(c.x - b.x, c.z - b.z));
    for (let j = 0; j < steps; j++) {
      const t = j / steps;
      line.push(v3(catmull(a.x, b.x, c.x, d.x, t), lerp(b.y, c.y, t), catmull(a.z, b.z, c.z, d.z, t)));
    }
  }
  line.push(knots[knots.length - 1]);
  return line;
}

interface Projection { distance: number; y: number; side: number }
function project(x: number, z: number, line: readonly V3[]): Projection {
  let best = { distance: Infinity, y: 0, side: 0 };
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], dx = b.x - a.x, dz = b.z - a.z;
    const len2 = dx * dx + dz * dz;
    const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / len2, 0, 1);
    const ox = x - a.x - t * dx, oz = z - a.z - t * dz;
    const distance = Math.hypot(ox, oz);
    if (distance < best.distance) best = {
      distance, y: lerp(a.y, b.y, t), side: (dx * oz - dz * ox) / Math.sqrt(len2),
    };
  }
  return best;
}

const roll = curve(ROLL_KNOTS), walk = curve(WALK_KNOTS), vista = curve(VISTA_KNOTS);

export function makeLoftRunoutSurface(chute: readonly V3[]) {
  function surface(x: number, z: number) {
    if (x <= 1712 || x >= 1740 || z <= 290 || z >= 315) return;
    const chuteMargin = smooth((project(x, z, chute).distance - 3.35) / 2.05);
    const edge = smooth((z - 290) / 3) * smooth((315 - z) / 3.6)
      * smooth((1740 - x) / 2.55) * chuteMargin;
    if (edge === 0) return;

    const down = project(x, z, roll), foot = project(x, z, walk), spur = project(x, z, vista);
    const bowl = Math.hypot((x - 1731.35) / 1.16, z - 310.4);
    const bendBank = smooth((x - 1724) / 6);
    const bank = Math.max(0, -down.side - .8) * .17 * bendBank;
    const lanes = [
      { score: down.distance / 3.05, rise: down.y + bank, material: 'hn_packed' },
      { score: bowl / 3.35, rise: -3.16 + Math.max(0, bowl - 1.8) * .08, material: 'hn_packed' },
      { score: foot.distance / 2.5, rise: foot.y, material: 'hn_worked' },
      { score: spur.distance / 1.82, rise: spur.y, material: 'hn_worked' },
    ];
    // The nearest corridor owns the surface. Feather adjacent grades at the bowl and spur junctions.
    let best = lanes[0];
    for (const lane of lanes.slice(1)) if (lane.score < best.score) best = lane;
    const strength = edge * (1 - smooth((best.score - .85) / 1.02));
    if (strength <= 0) return;
    let height = 0, weight = 0;
    for (const lane of lanes) {
      const match = 1 - smooth((lane.score - best.score) / .42);
      const relief = Math.max(0, lane.score - .88) * 1.2;
      height += (lane.rise + relief) * match;
      weight += match;
    }
    return { height: height / weight, strength, material: best.material };
  }

  return {
    height(x: number, z: number, base: number): number {
      const sample = surface(x, z);
      return sample ? lerp(base, sample.height, sample.strength) : base;
    },
    material(x: number, z: number): string | undefined {
      const sample = surface(x, z);
      return sample && sample.strength > .54 ? sample.material : undefined;
    },
  };
}

export function appendLoftRunoutLandmarks(level: Level, b: Builder, ground: Terrain) {
  const point = (x: number, z: number) => {
    const y = terrainHeight(ground, x, z);
    if (y === null) throw new Error('Loft runout landmark outside the Heights: ' + x + ', ' + z);
    return v3(x, y, z);
  };
  const sign = (id: string, x: number, z: number, yaw: number, title: string, ...text: string[]) => {
    const p = point(x, z);
    level.signs.push({ id: 'hn_loft_runout_' + id, pos: p, yaw, title, text });
    b.prop('sign', p.x, p.y, p.z, yaw, .97, { text: title });
  };
  const trailPost = (x: number, z: number, yaw: number, title: string) => {
    const p = point(x, z);
    b.prop('shopsign', p.x, p.y + 1.32, p.z, yaw, .63, { text: title });
  };
  const guard = (a: V3, c: V3, lift: number) => {
    b.ramp(a.x, a.y + lift, a.z, c.x, c.y + lift, c.z, .19, 'wood', .17);
  };

  // Set dressing sits on the shoulders. Wear marks run along the sampled C19 grades.
  for (const [type, x, z, yaw] of [
    ['hn_loft_drying_frame', 1718.75, 286.95, .46],
    ['hn_loft_bend_standard', 1720.4, 294.5, .15],
    ['hn_loft_bend_standard', 1725.8, 297.6, -.55],
    ['hn_loft_drag_stack', 1735.95, 311.1, -.55],
    ['hn_loft_grit_bin', 1724.05, 308.96, .7],
    ['hn_loft_grit_bin', 1729.06, 305.03, 1.55],
  ] as const) {
    const p = point(x, z);
    b.prop(type, p.x, p.y, p.z, yaw);
  }
  for (const [i, p] of roll.entries()) {
    if (p.x < 1719.5 || i % 2 || i === roll.length - 1) continue;
    const next = roll[i + 1];
    const onSnow = point(p.x, p.z);
    b.prop('hn_loft_blade_wear', p.x, onSnow.y, p.z, Math.atan2(next.x - p.x, next.z - p.z));
  }
  for (const [i, p] of walk.entries()) {
    if (i === 0 || i === walk.length - 1) continue;
    const next = walk[i + 1];
    const onSnow = point(p.x, p.z);
    b.prop('hn_loft_boot_wear', p.x, onSnow.y, p.z, Math.atan2(next.x - p.x, next.z - p.z), 1,
      { a: i % 2 ? .28 : -.28 });
  }

  // Keep the outlet/checkpoint and the tray course clear of new collision props.
  trailPost(1716.65, 286.55, .5, 'DRYING LOFT OUTLET');
  trailPost(1717.25, 289.85, Math.PI, 'LOFT BEND / EAST');
  trailPost(1712.15, 297.25, Math.PI, 'TRAYS / STRAIGHT');
  for (const [x, z, yaw] of [[1721, 296.52, .7], [1727, 297.43, 1.2], [1736.25, 306.85, 1.7]]) {
    const p = point(x, z);
    b.prop('hn_snow_bank_marker', p.x, p.y, p.z, yaw, .76);
  }

  sign('bowl', 1734.65, 311.1, -.65, 'LOW TURN',
    'Use the pale walking grade on the inside of the turn. It joins the old chute above the inlet.',
    'The short spur at the first rail climbs to the loft view.');
  trailPost(1729.35, 309.03, .72, 'WALK / INLET');
  trailPost(1718.45, 305.0, Math.PI / 2, 'INLET / THAW SHELTER');

  const west = point(1725.27, 305.27), east = point(1728.75, 305.17);
  for (const p of [west, east]) b.box(p.x, p.y + .43, p.z, .13, .51, .13, 'wood');
  guard(west, east, .67);
  // An asymmetric seat leaves the south edge open to the spur and the north-west sightline over the rail.
  const seat = point(1728.23, 306.48);
  b.box(seat.x, seat.y + .39, seat.z, .58, .11, .32, 'wood', -.12);
  for (const dx of [-.42, .42]) b.box(seat.x + dx, seat.y + .18, seat.z, .09, .24, .24, 'rock');
  sign('vista', 1725.65, 306.55, 1.92, 'DRYING LOFT VIEW',
    'The marked outlet is across the bend. The guest opens it after taking the dry wrapping.',
    'Return down the spur to the pale walking grade for the inlet and thaw shelter.');
}
