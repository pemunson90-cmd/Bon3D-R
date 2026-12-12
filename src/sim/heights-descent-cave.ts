import { Builder, type Level } from './level';
import { clamp, lerp, smooth, v3, type V3 } from './math';
import { terrainHeight, type Terrain } from './terrain';

const ID = 'hn_descent_cave_';
const chamber = v3(1709.78, 4.92, 282.45);

export const HEIGHTS_DESCENT_CAVE = {
  descent: [v3(1720.98, 7.38, 267.8), v3(1717.30, 6.76, 270.65), v3(1713.9, 6.17, 274.5),
    v3(1711.88, 5.68, 278.3), chamber],
  lower: [v3(1714.63, 2.08, 293), v3(1710.92, 2.40, 292.12), v3(1708.75, 3.56, 287.88), chamber],
  ridge: [chamber, v3(1706.53, 6.18, 278.8), v3(1707.7, 8.60, 272.1), v3(1710.1, 11.40, 263.70),
    v3(1708.05, 13.30, 259.45), v3(1704.10, 14.60, 260.10), v3(1703.40, 16.65, 265.55), v3(1702.15, 17.49, 270), v3(1700.15, 16.50, 274.35)],
  preview: v3(1724.6, 0, 263.4),
};

const corridors = [
  { id: 'descent', line: HEIGHTS_DESCENT_CAVE.descent, width: 4.15, material: 'hn_packed' },
  { id: 'lower', line: HEIGHTS_DESCENT_CAVE.lower, width: 3.4, material: 'hn_worked' },
  { id: 'ridge', line: HEIGHTS_DESCENT_CAVE.ridge, width: 3.35, material: 'hn_worked' },
] as const;

function project(x: number, z: number, points: readonly V3[]) {
  let nearest = { distance: Infinity, y: 0 };
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], dx = b.x - a.x, dz = b.z - a.z;
    const along = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1);
    const distance = Math.hypot(x - a.x - dx * along, z - a.z - dz * along);
    if (distance < nearest.distance) nearest = { distance, y: lerp(a.y, b.y, along) };
  }
  return nearest;
}

/** Trim only snow under the new floors. The original ascent, tray lane and
 * the loft runout keep their terrain and movement materials through the junctions. */
export function heightsDescentCaveHeight(x: number, z: number, base: number,
  ascent: readonly V3[], chute: readonly V3[]) {
  if (x < 1698 || x > 1725 || z < 256 || z > 296) return base;
  const fromOld = Math.min(project(x, z, ascent).distance, project(x, z, chute).distance);
  const seam = smooth((fromOld - 2.85) / 1.32);
  const loftEdge = 1 - smooth((x - 1711.3) / 2.4) * smooth((z - 289.4) / 2.5);
  const origin = project(x, z, [v3(chamber.x - 1.3, chamber.y, chamber.z), v3(chamber.x + 1.3, chamber.y, chamber.z)]);
  let result = lerp(base, Math.min(base, origin.y - .46), (1 - smooth((origin.distance - 2.4) / 2.6)) * seam);
  for (const lane of corridors) {
    const trace = project(x, z, lane.line);
    const clear = lane.width / 2 + 1.65;
    const carve = (1 - smooth((trace.distance - clear) / 2.05)) * seam * loftEdge;
    result = Math.min(result, lerp(base, Math.min(base, trace.y - .43), carve));
  }
  return result;
}

const heading = (a: V3, b: V3) => Math.atan2(b.x - a.x, b.z - a.z);

export function appendHeightsDescentCave(level: Level, host: Builder, mountain: Terrain) {
  const b = new Builder();
  const floor = (a: V3, c: V3, width: number, material: string, thick = .50) =>
    b.ramp(a.x, a.y, a.z, c.x, c.y, c.z, width, material, thick);
  const rise = (p: V3, dy: number) => v3(p.x, p.y + dy, p.z);
  const rockSides = (a: V3, c: V3, width: number, height: number, thickness: number) => {
    const dx = c.x - a.x, dz = c.z - a.z, len = Math.hypot(dx, dz);
    for (const side of [-1, 1]) {
      const edge = (width / 2 + thickness / 2) * side / len;
      const sideA = v3(a.x + dz * edge, a.y + height, a.z - dx * edge);
      const sideC = v3(c.x + dz * edge, c.y + height, c.z - dx * edge);
      floor(sideA, sideC, thickness, 'rock', height + .14);
    }
  };
  const canopy = (a: V3, c: V3, width: number, walls: boolean) => {
    floor(rise(a, 4.14), rise(c, 4.14), width + 1.29, 'rock', .55);
    floor(rise(a, 4.36), rise(c, 4.36), width + .72, 'hn_snow', .35);
    if (walls) rockSides(a, c, width + .10, 3.94, .58);
  };
  const snapped = (p: V3) => {
    const y = terrainHeight(mountain, p.x, p.z);
    return y === null ? p : v3(p.x, y + .026, p.z);
  };

  for (const lane of corridors) {
    const line = lane.line.map((p, i) =>
      (lane.id === 'ridge' ? i === lane.line.length - 1 : i === 0) ? snapped(p) : p);
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], c = line[i];
      // Slightly extend each pitch plane through its join. A broad flat pad
      // here would leave a lip on the uphill side of the steeper returns.
      const u = .16 / Math.hypot(c.x - a.x, c.z - a.z);
      const overlapA = v3(lerp(a.x, c.x, -u), lerp(a.y, c.y, -u), lerp(a.z, c.z, -u));
      const overlapC = v3(lerp(a.x, c.x, 1 + u), lerp(a.y, c.y, 1 + u), lerp(a.z, c.z, 1 + u));
      const part = floor(overlapA, overlapC, lane.width, lane.material);
      part.id = ID + lane.id + '_grade_' + i;
      // Carry the apertures through the same authored tunnel stations used
      // for the floor. The final ridge turns are open to the main ascent.
      if (lane.id === 'descent' && i >= 3) canopy(a, c, lane.width, i === 3);
      if (lane.id === 'ridge' && i <= 3) canopy(a, c, lane.width, i > 1);
      if (lane.id === 'lower' && i === 2) rockSides(a, c, lane.width, .78, .21);
      if (i > 1 && i < line.length - 1) {
        b.cyl(a.x, a.y, a.z, .46, .43, lane.material);
      }
    }
  }

  // The stone crossing is a lee shelter and service junction. Neither
  // the existing chute nor the dry survey rooms are required to use it.
  b.floor(1707.15, 281.55, 1712.30, 283.18, chamber.y, .53, 'hn_sandstone');
  b.floor(1710.90, 282.32, 1712.30, 284.16, chamber.y, .53, 'hn_sandstone');
  b.floor(1706.55, 279.79, 1712.75, 284.40, chamber.y + 3.97, .40, 'rock');
  b.box(1707.12, chamber.y + 1.90, 282.79, .34, 1.99, 1.27, 'rock');
  b.box(1712.18, chamber.y + 1.90, 283.52, .38, 1.99, .87, 'rock');
  b.box(1711.98, chamber.y + .33, 283.15, .20, .28, .65, 'wood');
  b.box(1712.13, chamber.y + .16, 283.15, .31, .19, .65, 'rock');

  const [,, portal, around] = HEIGHTS_DESCENT_CAVE.descent;
  const foot = snapped(HEIGHTS_DESCENT_CAVE.lower[0]);
  const ridge = HEIGHTS_DESCENT_CAVE.ridge;
  const crest = snapped(ridge[ridge.length - 1]);
  const preview = snapped(HEIGHTS_DESCENT_CAVE.preview);
  b.prop('shopsign', preview.x, preview.y + 1.47, preview.z, Math.PI, .80, { text: 'LEE CUT / DARK MOUTH BELOW' });
  const portalYaw = heading(around, portal);
  b.prop('shopsign', portal.x, portal.y + 3.05, portal.z, portalYaw, .80, { text: 'LEE CUT / RIDGE RETURN' });
  b.prop('shopsign', foot.x - 1.9, foot.y + 1.45, foot.z + .7, 0, .70, { text: 'LEE CUT / FOOT GRADE' });
  b.prop('shopsign', crest.x + 1.3, crest.y + 1.44, crest.z + .55, .60, .68, { text: 'LEE CUT / TO THE CHUTE' });
  b.prop('shopsign', 1709.19, chamber.y + 2.50, 281.58, 0, .63, { text: 'RIDGE / UP' });
  b.prop('shopsign', 1710.50, chamber.y + 1.97, 283.77, Math.PI, .67, { text: 'LOWER CHUTE / OUT' });

  level.signs.push(
    { id: ID + 'preview', pos: preview, yaw: Math.PI, title: 'The lee cut', text: [
      'Look left of the tray chute below the next bend. The dark lintel with two pale posts is the lee cut.',
      'The broad chute still goes straight to De Nile. Turn early for the cut, or enter it on foot below the bend.',
    ] },
    { id: ID + 'junction', pos: v3(1709.58, chamber.y, 283.12), yaw: 0, title: 'Lee cut',
      text: ['The low grade puts you back on the inlet side of the chute. The covered grade climbs to the ridge.',
        'Either way is open. The cut lets you come back up on foot without hauling a tray or repeating the main climb.'] },
  );

  for (const c of b.cols) if (!c.id.startsWith(ID)) c.id = ID + c.id;
  host.cols.push(...b.cols);
  host.props.push(...b.props);
}
