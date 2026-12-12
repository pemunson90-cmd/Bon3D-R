import { makeTerrain } from './colliders';
import { Builder, type Level } from './level';
import { v3, type V3 } from './math';
import { MOON_CASINO_ZONE } from './moon-casino';
import { createTerrain, terrainFace } from './terrain';

// The casino's rear yard ends at z=169 with a 1.2-unit sill above its y=3 floor.
const EAST_ACCESS = { x: 3267, west: 3253, east: 3289, end: 194 };
const WEST_ACCESS = { x: 3216, west: 3201, east: 3244, end: 200 };
const REAR_YARD_Z = 164.8;
const SILL_START = 168.55;
const SILL_END = 170.1;
const SILL_Y = 4.38;
const APRON_START = 178;
const APRON_Y = 3;
const COURT_Z = 242;
const COURT_END = 266;
const CROSSWALK_NORTH = 182;
const CROSSWALK_SOUTH = 188;
const RUN_HALF_WIDTH = 5;
const KERB_WIDTH = .62;
const WALK_WIDTH = 9;
const WALK_HALF_WIDTH = WALK_WIDTH / 2;
const ACCESS_WIDTH = 7;
const ACCESS_HALF_WIDTH = ACCESS_WIDTH / 2;
const TERRAIN_BOTTOM = -6;

export const MOON_SERVICE_ENTRIES = {
  freight: v3(EAST_ACCESS.x, APRON_Y, REAR_YARD_Z),
  walkway: v3(WEST_ACCESS.x, APRON_Y, REAR_YARD_Z),
};

// The cradle runs down with gravity and coasts back up the cut to the lower
// dressing court. The columns are center x, z, deck y and the east banking rise.
export const MOON_SERVICE_FREIGHT_PROFILE = [
  [3271, EAST_ACCESS.end, APRON_Y, 0],
  [3273, 199, 2.65, .12],
  [3276, 205, .9, .23],
  [3277, 212, -1.42, .32],
  [3275, 218, -2.05, .2],
  [3272, 224, -1.81, .14],
  [3268, 232, -.55, .08],
  [3265, 237, -.09, .02],
  [3264, COURT_Z, 0, 0],
] as const;

export function moonServiceZone(p: V3): string | null {
  return p.x >= WEST_ACCESS.west && p.x <= EAST_ACCESS.east
    && p.z >= REAR_YARD_Z && p.z <= COURT_END
    ? MOON_CASINO_ZONE : null;
}

function freightTerrain() {
  const ground = createTerrain(TERRAIN_BOTTOM);
  const top = MOON_SERVICE_FREIGHT_PROFILE.map(([x, z, y, bank]) => [
    v3(x - RUN_HALF_WIDTH - KERB_WIDTH, y + .94, z),
    v3(x - RUN_HALF_WIDTH, y, z),
    v3(x, y, z),
    v3(x + RUN_HALF_WIDTH, y + bank, z),
    v3(x + RUN_HALF_WIDTH + KERB_WIDTH, y + bank + .94, z),
  ]);
  const bottom = top.map(row => row.map(p => v3(p.x, TERRAIN_BOTTOM, p.z)));
  for (let j = 1; j < top.length; j++) {
    for (let i = 1; i < top[j].length; i++) {
      const a = top[j - 1][i - 1], b = top[j][i - 1], c = top[j][i], d = top[j - 1][i];
      const loA = bottom[j - 1][i - 1], loB = bottom[j][i - 1];
      const loC = bottom[j][i], loD = bottom[j - 1][i];
      const mat = i === 1 || i === top[j].length - 1 ? 'belfry' : 'cobble';
      terrainFace(ground, a, b, c, mat);
      terrainFace(ground, a, c, d, mat);
      terrainFace(ground, loA, loC, loB, 'rock');
      terrainFace(ground, loA, loD, loC, 'rock');
    }
  }

  const last = top.length - 1;
  const rim = [
    ...top[0], ...top.slice(1).map(row => row[row.length - 1]),
    ...top[last].slice(0, -1).reverse(), ...top.slice(1, -1).reverse().map(row => row[0]),
  ];
  for (let i = 0; i < rim.length; i++) {
    const a = rim[i], b = rim[(i + 1) % rim.length];
    const loA = v3(a.x, TERRAIN_BOTTOM, a.z), loB = v3(b.x, TERRAIN_BOTTOM, b.z);
    terrainFace(ground, a, b, loB, 'rock');
    terrainFace(ground, a, loB, loA, 'rock');
  }
  return makeTerrain('moon_service_freight_cut', ground);
}

export function appendMoonService(level: Level) {
  const b = new Builder();
  const across = (west: number, east: number, z: number, y: number, mat = 'iron') =>
    b.box((west + east) / 2, y + .57, z, (east - west) / 2, .57, .24, mat);
  const along = (x: number, north: number, south: number, y: number, mat = 'iron') =>
    b.box(x, y + .57, (north + south) / 2, .24, .57, (south - north) / 2, mat);
  const railedSlope = (x: number, width: number, z0: number, y0: number, z1: number, y1: number, mat: string) => {
    b.ramp(x, y0, z0, x, y1, z1, width, mat);
    for (const edge of [x - width / 2, x + width / 2]) {
      b.ramp(edge, y0 + 1.14, z0, edge, y1 + 1.14, z1, .44, 'iron', 1.14);
    }
  };
  const sign = (id: string, pos: V3, title: string, text: string[], yaw = Math.PI) => {
    level.signs.push({ id: 'moon_service_' + id, pos, yaw, title, text });
    b.prop('sign', pos.x, pos.y, pos.z, yaw, 1, { text: title.toUpperCase() });
  };

  // These two steel plates clear the old sill. Neither passage needs a door
  // transition or replaces any of the casino's original collision.
  for (const { x, west, east, end } of [EAST_ACCESS, WEST_ACCESS]) {
    railedSlope(x, ACCESS_WIDTH, REAR_YARD_Z, APRON_Y, SILL_START, SILL_Y, 'deck');
    b.floor(x - ACCESS_HALF_WIDTH, SILL_START, x + ACCESS_HALF_WIDTH, SILL_END, SILL_Y, .55, 'deck');
    along(x - ACCESS_HALF_WIDTH, SILL_START, SILL_END, SILL_Y);
    along(x + ACCESS_HALF_WIDTH, SILL_START, SILL_END, SILL_Y);
    railedSlope(x, ACCESS_WIDTH, SILL_END, SILL_Y, APRON_START, APRON_Y, 'deck');
    b.floor(west, APRON_START, east, end, APRON_Y, 2.4, 'stone');
    across(west, x - ACCESS_HALF_WIDTH, APRON_START, APRON_Y);
    across(x + ACCESS_HALF_WIDTH, east, APRON_START, APRON_Y);
  }
  b.floor(WEST_ACCESS.east, CROSSWALK_NORTH, EAST_ACCESS.west, CROSSWALK_SOUTH, APRON_Y, .7, 'deck');
  for (const z of [CROSSWALK_NORTH, CROSSWALK_SOUTH]) across(WEST_ACCESS.east, EAST_ACCESS.west, z, APRON_Y);
  along(WEST_ACCESS.west, APRON_START, WEST_ACCESS.end, APRON_Y);
  along(EAST_ACCESS.east, APRON_START, EAST_ACCESS.end, APRON_Y);
  for (const { x, end } of [{ x: WEST_ACCESS.east, end: WEST_ACCESS.end }, { x: EAST_ACCESS.west, end: EAST_ACCESS.end }]) {
    along(x, APRON_START, CROSSWALK_NORTH, APRON_Y);
    along(x, CROSSWALK_SOUTH, end, APRON_Y);
  }

  const [runStartX] = MOON_SERVICE_FREIGHT_PROFILE[0];
  const [runEndX] = MOON_SERVICE_FREIGHT_PROFILE[MOON_SERVICE_FREIGHT_PROFILE.length - 1];
  const runEdge = RUN_HALF_WIDTH + KERB_WIDTH;
  const walkWest = WEST_ACCESS.x - WALK_HALF_WIDTH;
  const walkEast = WEST_ACCESS.x + WALK_HALF_WIDTH;
  across(EAST_ACCESS.west, runStartX - runEdge, EAST_ACCESS.end, APRON_Y);
  across(runStartX + runEdge, EAST_ACCESS.east, EAST_ACCESS.end, APRON_Y);
  across(WEST_ACCESS.west, walkWest, WEST_ACCESS.end, APRON_Y);
  across(walkEast, WEST_ACCESS.east, WEST_ACCESS.end, APRON_Y);
  railedSlope(WEST_ACCESS.x, WALK_WIDTH, WEST_ACCESS.end, APRON_Y, COURT_Z, 0, 'stone');
  b.cols.push(freightTerrain());

  // A receiving court leaves the two grade mouths open and gives a heavy
  // table blank room to be turned from its cradle onto the dressing benches.
  b.floor(WEST_ACCESS.west, COURT_Z, EAST_ACCESS.east, COURT_END, 0, 4.8, 'stone');
  across(WEST_ACCESS.west, walkWest, COURT_Z, 0);
  across(walkEast, runEndX - runEdge, COURT_Z, 0);
  across(runEndX + runEdge, EAST_ACCESS.east, COURT_Z, 0);
  across(WEST_ACCESS.west, EAST_ACCESS.east, COURT_END, 0, 'belfry');
  along(WEST_ACCESS.west, COURT_Z, COURT_END, 0, 'belfry');
  along(EAST_ACCESS.east, COURT_Z, COURT_END, 0, 'belfry');

  // Covered dressing shed. Supports, benches, slab blanks and gutters leave
  // a wide open path between the covered work and the downhill runout.
  b.box(3239, 5.55, 258, 15, .44, 7.0, 'iron');
  for (const x of [3225.3, 3252.7]) {
    for (const z of [252.5, 263.3]) b.cyl(x, 5.15, z, .36, 5.15, 'column');
    b.box(x, 5.05, 258, .43, .16, 6.6, 'copper');
  }
  for (const x of [3232, 3246]) {
    b.box(x, .53, 259.7, 2.85, .53, 1.4, 'plank');
    b.cyl(x, 1.19, 259.7, 2.12, .13, 'belfry');
    b.cyl(x, 1.29, 259.7, 1.95, .1, 'stone');
  }

  // End frames mark the aligned freight cradle, raised clear of standing bodies.
  for (const x of [3266.8, 3275.2]) b.box(x, 5.2, 191.7, .28, 2.2, .32, 'iron');
  b.box(3271, 7.36, 191.7, 4.63, .24, .34, 'copper');
  b.prop('shopsign', 3271, 6.78, 191.31, Math.PI, .9, { text: 'TABLE STONE / CRADLE' });
  for (const x of [3258.6, 3269.4]) b.box(x, 2, 244.15, .34, 2, .32, 'iron');
  b.box(3264, 4.08, 244.15, 5.75, .2, .3, 'copper');
  b.prop('shopsign', 3264, 3.63, 243.8, Math.PI, .84, { text: 'DRESSING COURT' });
  b.prop('shopsign', 3216, 3.18, 245.8, 0, .92, { text: 'CASINO / WALK UP' });
  for (const [x, y, z] of [[3279, 3, 189], [3207, 3, 190], [3254, 0, 255], [3222, 0, 255]]) b.prop('lamp', x, y, z);

  sign('freight_board', v3(3278.7, APRON_Y, 192.1), 'Freight cut', [
    'Gravity takes the table blanks down to the dressing court. Fold and follow the stone bed around the bend.',
    'The raised crosswalk leads to the walking ramp. Both ways meet at the shed and come back to the casino.',
  ]);
  sign('walking_board', v3(3223.4, APRON_Y, 195.7), 'Walking ramp', [
    'Keep to this side for the gentle grade. The freight cut and its raised crossing are across the apron.',
  ]);
  sign('court_board', v3(3240, 0, 256.3), 'Dressing court', [
    'The copper frames line up the round table blanks. The benches take the burrs off before the tops go upstairs.',
    'The walking ramp on the west side returns to the casino. The freight bed leads back to the other loading bridge.',
  ]);

  for (const col of b.cols) if (!col.id.startsWith('moon_service_')) col.id = 'moon_service_' + col.id;
  level.colliders.push(...b.cols);
  level.props.push(...b.props);
}
