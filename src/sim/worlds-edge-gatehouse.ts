import type { Collider } from './colliders';
import type { Game } from './game';
import type { Builder, Level } from './level';
import { approach, hyp, type V3 } from './math';

export const WORLDS_EDGE_GATEHOUSE = {
  floorY: 9.7,
  grade: { x: -81.22, toe: -1.88, head: -6.60, y: 8, width: 2.18 },
  room: { west: -86.1, east: -79.94, north: -6.48, south: -11.92, roof: 13.12 },
  window: { x: -80.10, south: -10.75, north: -7.95, sill: 9.96, lintel: 12.04, travel: 1.26 },
  wheel: { x: -80.74, y: 10.90, z: -11.20 },
  sight: { x: -80.79, z: -9.67 },
  operator: { x: -81.45, y: 9.7, z: -10.86 },
} as const;

const prefix = 'worlds_edge_gatehouse_';
const { grade, room, window, floorY, operator, wheel } = WORLDS_EDGE_GATEHOUSE;

export function installWorldsEdgeGatehouse(builder: Builder) {
  const first = builder.cols.length;
  const wall = (x0: number, x1: number, z0: number, z1: number, bottom: number, top: number, mat = 'gothic') =>
    builder.box((x0 + x1) / 2, (bottom + top) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (top - bottom) / 2, (z1 - z0) / 2, mat);
  const half = grade.width / 2;

  builder.ramp(grade.x, grade.y, grade.toe, grade.x, floorY, grade.head, grade.width, 'deck', .48);
  // Leave the toe open on both sides until the existing landing edge.
  const railStart = -2.58;
  const railY = grade.y + (floorY - grade.y) * (grade.toe - railStart) / (grade.toe - grade.head);
  for (const side of [-1, 1]) {
    const x = grade.x + side * (half + .055);
    builder.ramp(x, railY + .88, railStart, x, floorY + .88, grade.head, .11, 'iron', .88).noCam = true;
  }

  builder.floor(room.west, room.south, room.east, room.north, floorY, .54, 'deck');
  wall(room.west, room.west + .23, room.south, room.north, floorY, room.roof);
  wall(room.west, room.east, room.south, room.south + .22, floorY, room.roof);
  wall(room.west, grade.x - half, room.north - .24, room.north, floorY, room.roof);
  wall(grade.x + half, room.east, room.north - .24, room.north, floorY, room.roof);
  wall(grade.x - half, grade.x + half, room.north - .24, room.north, 12.28, room.roof);
  wall(room.west - .10, room.east + .10, room.south - .10, room.north + .12, room.roof - .22, room.roof, 'iron');

  const east0 = window.x - .12;
  wall(east0, room.east, room.south, window.south, floorY, room.roof);
  wall(east0, room.east, window.north, room.north, floorY, room.roof);
  wall(east0, room.east, window.south, window.north, floorY, window.sill);
  wall(east0, room.east, window.south, window.north, window.lintel, room.roof);
  for (const y of [10.78, 11.59]) {
    wall(east0, room.east, window.south, window.north, y - .045, y + .045, 'iron').noCam = true;
  }
  // The small cabinet includes the wheel column; the floor mark stays clear.
  wall(-80.87, -80.22, -11.68, -10.82, floorY, 10.66, 'iron').noCam = true;

  for (let i = first; i < builder.cols.length; i++) {
    const col = builder.cols[i];
    col.id = prefix + col.id;
    col.hidden = true;
    col.on = false;
  }
}

interface Rig {
  colliders: Collider[];
  gateLeaves: Collider[];
  weight?: Level['blocks'][number];
  plate?: Level['plates'][number];
  aperture: number;
  target: number;
}

const rigs = new WeakMap<Level, Rig>();

function rigFor(level: Level): Rig {
  const cached = rigs.get(level);
  if (cached) return cached;
  const threshold = level.gates.find(gate => gate.id === 'gate_threshold');
  const portcullis = level.gates.find(gate => gate.id === 'gate_world');
  const rig: Rig = {
    colliders: level.colliders.filter(col => col.id.startsWith(prefix)),
    gateLeaves: threshold?.cols.length && portcullis?.cols.length ? [...threshold.cols, ...portcullis.cols] : [],
    weight: level.blocks.find(block => block.id === 'block_world'),
    plate: level.plates.find(plate => plate.id === 'plate_world'),
    aperture: 0,
    target: 0,
  };
  rigs.set(level, rig);
  return rig;
}

export function worldsEdgeGatehouseColliders(level: Level): readonly Collider[] {
  return rigFor(level).colliders;
}

export function syncWorldsEdgeGatehouse(game: Game, dt = 0) {
  const rig = rigFor(game.level);
  const enabled = game.flags.has('latch_gate') && game.flags.has('latch:plate_world')
    && rig.gateLeaves.length > 0 && rig.gateLeaves.every(leaf => !leaf.on);
  for (const col of rig.colliders) col.on = enabled;
  if (!enabled) rig.aperture = rig.target = 0;
  else rig.aperture = approach(rig.aperture, rig.target, dt * 2.1);
}

export function resetWorldsEdgeGatehouse(game: Game) {
  const rig = rigFor(game.level);
  rig.aperture = rig.target = 0;
  syncWorldsEdgeGatehouse(game);
}

export function worldsEdgeGatehouseView(game: Game) {
  const rig = rigFor(game.level);
  const { weight, plate } = rig;
  const at = weight?.col.c;
  // Mirrors the original weight's horizontal and vertical plate contact.
  const seated = !!(at && plate && hyp(at.x - plate.pos.x, at.z - plate.pos.z) < plate.r * .95
    && Math.abs(at.y - .60 - plate.pos.y) < .40);
  return {
    enabled: rig.colliders[0]?.on ?? false,
    aperture: rig.aperture,
    target: rig.target,
    seated,
    gate: game.gateAmt.gate_world ?? 0,
  };
}

type Consider = (pos: V3, range: number, label: string, kind: string, act: () => void) => void;
type ClearLine = (from: V3, to: V3) => boolean;

export function worldsEdgeGatehouseInteract(game: Game, consider: Consider, clearLine: ClearLine) {
  const rig = rigFor(game.level);
  const p = game.player;
  if (!rig.colliders[0]?.on || !p.grounded || rig.aperture !== rig.target
      || Math.abs(p.pos.y - p.r - floorY) > .42 || hyp(p.pos.x - operator.x, p.pos.z - operator.z) >= 1.12
      || !clearLine(p.pos, { ...operator, y: floorY + .70 })) return;
  const lifting = rig.target === 0;
  consider(operator, 1.12, lifting ? 'Open inspection shutters' : 'Close inspection shutters', 'lever', () => {
    rig.target = lifting ? 1 : 0;
    game.sfx('lever', wheel.x, wheel.y, wheel.z);
    if (lifting) {
      game.toast(worldsEdgeGatehouseView(game).seated
        ? 'The weight is pressing the plate. The latch holds the gate up.'
        : 'The weight is off the plate. The latch still holds the gate up.');
    }
  });
}
