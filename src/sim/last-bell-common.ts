// Last Bell Common outdoor layout from the Astra terrain candidate preserved by Dot in e71fc67.
import type { Level } from './level';
import { makeBox, makeCyl, makeTerrain } from './colliders';
import { createTerrain, terrainFace, terrainHeight } from './terrain';
import { smooth, v3, type V3 } from './math';
import { appendBellGardens, BELL_GARDEN_ROUTES } from './bell-gardens';

export const LAST_BELL_ROUTES: Record<string, [number, number][]> = {
  bowl: [[58, 9], [64, 10], [69, 15], [72, 22], [77, 29], [73, 34], [65, 29], [60, 21], [57, 16], [57, 9], [58, 9]],
  ridge: [[69, 15], [76, 12], [83, 14], [90, 17], [94, 23], [94, 31], [88, 36], [81, 36], [77, 29], [72, 22], [69, 15]],
  tucked: [[88, 36], [84, 41], [76, 40], [69, 36], [65, 29]],
};

function authoredHeight(x: number, z: number): number {
  const hill = (cx: number, cz: number, rx: number, rz: number, h: number) => h * Math.exp(-(((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2));
  const gardens = smooth((x - 96) / 12) * (hill(134, 46, 16, 18, 6.9) + hill(116, 64, 19, 9, 2.7) - hill(112, 43, 9, 11, 0.8));
  return smooth((x - 62) / 9) * (0.55 + hill(90, 23, 7.8, 13, 5.7) + hill(80, 38, 9, 6, 2.4) - hill(73, 24, 7, 8, 1.65)) + gardens;
}
function pathDistance(x: number, z: number): number {
  let best = Infinity;
  for (const route of [...Object.values(LAST_BELL_ROUTES), ...Object.values(BELL_GARDEN_ROUTES)]) for (let i = 1; i < route.length; i++) {
    const [ax, az] = route[i - 1], [bx, bz] = route[i];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - t * dx, z - az - t * dz));
  }
  return best;
}

export function appendLastBellCommon(level: Level): void {
  const terrain = createTerrain(-9);
  // A radial mesh follows a hand-shaped outline, including the two flush town connections.
  // The western edge never enters the yard or gives access to the locked station.
  const outline: [number, number][] = [[60, 7], [67, 8], [74, 5], [84, 6], [94, 10], [106, 15],
    [124, 20], [140, 31], [147, 45], [143, 58], [132, 68], [115, 72], [99, 65], [88, 53],
    [78, 47], [68, 43], [61, 35], [58, 26], [55, 20], [55, 15], [60, 15]];
  const edge: [number, number][] = [];
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    const steps = Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 1.8);
    for (let j = 0; j < steps; j++) edge.push([a[0] + (b[0] - a[0]) * j / steps, a[1] + (b[1] - a[1]) * j / steps]);
  }
  const centre = v3(80, authoredHeight(80, 27), 27), rings: V3[][] = [];
  const face = (a: V3, b: V3, c: V3) => {
    const x = (a.x + b.x + c.x) / 3, z = (a.z + b.z + c.z) / 3;
    terrainFace(terrain, a, b, c, pathDistance(x, z) < 1.65 ? 'dirt' : 'arena');
  };
  const ringCount = 34;
  for (let r = 1; r <= ringCount; r++) rings.push(edge.map(([ex, ez]) => {
    const x = 80 + (ex - 80) * r / ringCount, z = 27 + (ez - 27) * r / ringCount;
    return v3(x, authoredHeight(x, z), z);
  }));
  for (let i = 0; i < edge.length; i++) {
    const j = (i + 1) % edge.length;
    face(centre, rings[0][j], rings[0][i]);
    for (let r = 1; r < rings.length; r++) {
      const a = rings[r - 1][i], b = rings[r - 1][j], c = rings[r][j], d = rings[r][i];
      face(a, b, c); face(a, c, d);
    }
    const a = rings[ringCount - 1][i], b = rings[ringCount - 1][j], lowA = v3(a.x, -9, a.z), lowB = v3(b.x, -9, b.z);
    terrainFace(terrain, a, b, lowB, 'rock'); terrainFace(terrain, a, lowB, lowA, 'rock');
    terrainFace(terrain, v3(80, -9, 27), lowA, lowB, 'rock');
  }
  level.colliders.push(makeTerrain('b1_ground', terrain));
  const y = (x: number, z: number) => {
    const h = terrainHeight(terrain, x, z);
    if (h === null) throw new Error(`Last Bell Common prop outside terrain: ${x}, ${z}`);
    return h;
  };
  // Keep the new approach from becoming a way around the station's existing locked entrance.
  // Solid and visible together; this is a short retaining fence along the north bank.
  for (const [i, ax, az, bx, bz] of [[0, 59.7, 7, 67, 8], [1, 67, 8, 74, 5]]) {
    const dx = bx - ax, dz = bz - az;
    level.colliders.push(makeBox(`b1_station_boundary_${i}`, (ax + bx) / 2, 1.9, (az + bz) / 2,
      0.22, 1.9, Math.hypot(dx, dz) / 2 + 0.18, 'iron', Math.atan2(dx, dz)));
  }
  const prop = (type: string, x: number, z: number, yaw = 0, s = 1, text?: string) => {
    const h = y(x, z);
    level.props.push({ type, x, y: h, z, yaw, s, text });
    const solid: Record<string, [number, number]> = { tree: [0.34, 3.4], lamp: [0.14, 3.2], bench: [0.75, 0.9], spyglass: [0.2, 1.5] };
    if (solid[type]) {
      const [radius, height] = solid[type];
      const c = makeCyl(`b1_prop_${level.props.length}`, x, h + height * s / 2, z, radius * s, height * s / 2, 'stone');
      c.hidden = true; c.noCam = true; level.colliders.push(c);
    }
  };
  const sign = (id: string, x: number, z: number, title: string, text: string[], yaw = -Math.PI / 2) => {
    level.signs.push({ id: `b1_${id}`, pos: v3(x, y(x, z), z), yaw, title, text });
    prop('sign', x, z, yaw, 1, title);
  };
  sign('entry', 62.2, 8.6, 'PLOT TWIST', [
    'Municipal burial allotments. Residents tend the plots they expect to occupy again. The low path circles the practice bowl; the high road leads to the survey frame.',
    'Both paths return to Dead End. Francis and the Franken Line are still in town.']);
  sign('bowl', 69, 20, 'ROLLING ROOM', [
    'A shallow bowl for rolling, braking and turning. Follow the pale dirt loop back to town whenever you like.',
    'The giant calipers mark the high road. The Finale Spire marks the way home.']);
  sign('ridge', 87, 17, 'THE HIGH ROAD', [
    'Follow the ridge around the giant calipers, then down past the southern knoll. No wing required.',
    'East beyond the survey frame: the Repossession Grounds. The long ridge and short meadow path both return to Quiet Corner.']);
  sign('nook', 77, 41.7, 'QUIET CORNER', [
    'Someone put a bench behind the hill. For once, there is no admission charge.',
    'West takes you back to town. East rejoins the survey loop.']);
  sign('return', 58, 19.5, 'DEAD END / RETURN', ['Through the opening ahead: Dead End. Left through town: the Big Finish. South through town: Francis.'], Math.PI);

  // Giant municipal measuring calipers hang inside the existing open survey frame.
  const by = y(89, 23);
  for (const x of [87.3, 90.7]) level.colliders.push(makeBox(`b1_bell_post_${x}`, x, by + 4.5, 23, 0.38, 4.8, 0.38, 'column'));
  level.colliders.push(makeBox('b1_bell_beam', 89, by + 9.1, 23, 2.2, 0.3, 0.55, 'copper'));
  const bell = makeCyl('b1_bell_solid', 89, by + 7.0, 23, 1.2, 1.4, 'copper'); bell.hidden = true;
  level.colliders.push(bell);
  level.props.push({ type: 'b1_bell', x: 89, y: by + 7, z: 23, yaw: 0, s: 1 });
  prop('spyglass', 91.5, 19.5, -1.85);
  prop('bench', 77.3, 42.8, Math.PI);
  for (const [x, z, s] of [[66, 18, 0.9], [66, 32, 1.1], [71, 40, 0.8], [83, 43, 1.2], [98, 30, 1.0], [96, 16, 1.1], [78, 8, 0.8]]) prop('tree', x, z, x, s);
  for (const [x, z] of [[64, 12.5], [74, 15], [83, 12], [95.8, 26], [87, 38], [66, 27]]) prop('lamp', x, z);
  appendBellGardens(level, terrain);
}
