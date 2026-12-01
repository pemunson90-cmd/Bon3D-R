import { expect, it } from 'vitest';
import { MeshBasicMaterial } from 'three/webgpu';
import type { Baker } from '../src/render/bake';
import { Batcher } from '../src/render/batch';
import { CameraRig } from '../src/render/camera';
import { sphereVs, surfaceBelow } from '../src/sim/colliders';
import { Game } from '../src/sim/game';
import { LAST_BELL_ROUTES } from '../src/sim/last-bell-common';
import { buildLevel } from '../src/sim/level';
import { TUNE } from '../src/sim/player';
import { MemoryKV } from '../src/sim/save';
import { terrainHeight } from '../src/sim/terrain';
import { Bot } from './bot';

const groundCollider = () => buildLevel().colliders.find(c => c.id === 'b1_ground')!;

it('renders the exact terrain triangles, winding, and normals used for collision', () => {
  const ground = groundCollider();
  const terrain = ground.terrain!;
  const batch = new Batcher();
  batch.addCollider(ground);
  const neutral = (_m: string, _x: number, _y: number, _z: number, _nx: number, _ny: number, _nz: number, _q: number, out: number[]) => out.fill(1);
  const baker = { shade: neutral } as unknown as Baker;
  const meshes = batch.build(() => new MeshBasicMaterial(), baker);
  const expected = terrain.faces.map(f => [f.a, f.b, f.c].map(p =>
    [p.x, p.y, p.z, f.n.x, f.n.y, f.n.z].map(Math.fround).join(',')).join('|')).sort();
  const drawn: string[] = [];
  for (const { geometry, material } of meshes) {
    const index = geometry.getIndex(), positions = geometry.getAttribute('position'), normals = geometry.getAttribute('normal');
    const vertex = (i: number) => {
      const v = index?.getX(i) ?? i;
      return [positions.getX(v), positions.getY(v), positions.getZ(v), normals.getX(v), normals.getY(v), normals.getZ(v)].join(',');
    };
    for (let i = 0; i < (index?.count ?? positions.count); i += 3) drawn.push([vertex(i), vertex(i + 1), vertex(i + 2)].join('|'));
    geometry.dispose();
    (material as MeshBasicMaterial).dispose();
  }
  expect(drawn.sort()).toEqual(expected);
  expect(Math.min(...terrain.faces.filter(f => f.n.y > 0).map(f => f.n.y))).toBeGreaterThan(TUNE.walkNy);
});

it('shares exact heights and ground normals at both town seams and keeps the cliffs solid', () => {
  const ground = groundCollider(), terrain = ground.terrain!;
  const contact = { nx: 0, ny: 0, nz: 0, depth: 0 };
  for (const [x, z] of [[60, 10], [57, 15], [73, 24], [90, 23], [80, 38], [94, 31]]) {
    const normal = { x: 0, y: 1, z: 0 }, surfaceNormal = { ...normal };
    const y = terrainHeight(terrain, x, z, normal)!;
    expect(y).not.toBeNull();
    expect(surfaceBelow([ground], x, y + 1, z, 2, surfaceNormal)).toBeCloseTo(y, 8);
    expect(surfaceNormal).toEqual(normal);
    expect(sphereVs(ground, x, y + 0.38, z, 0.5, contact)).toBe(true);
    expect(contact.ny).toBeGreaterThan(TUNE.walkNy);
    expect(sphereVs(ground, x, y + 3, z, 0.5, contact)).toBe(false);
  }
  expect(terrainHeight(terrain, 110, 27)).toBeNull();
  expect(sphereVs(ground, 103.1, -3, 29, 0.5, contact)).toBe(true);
  expect(contact.nx).toBeGreaterThan(0.5);
  expect(sphereVs(ground, 103.8, -3, 29, 0.5, contact)).toBe(false);
  expect(sphereVs(ground, 80, -9.2, 27, 0.5, contact)).toBe(true);
  expect(contact.ny).toBeLessThan(-0.9);
});

it('retracts the level camera before a rising slope (position fixture)', () => {
  const { game } = fromTown(false);
  const ground = game.cols.find(c => c.id === 'b1_ground')!;
  const floor = terrainHeight(ground.terrain!, 82, 23)!;
  const player = game.player;
  player.teleport(82, floor + player.r, 23, -Math.PI / 2);
  const cam = new CameraRig();
  cam.snapBehind(player.yaw);
  cam.pitch = 0.06;
  const options = { sens: 1, invertX: false, invertY: false, auto: false, lock: false, shakeScale: 0, dist: 5 };
  for (let i = 0; i < 90; i++) cam.update(game, 0, 0, 1 / 60, options, 0, false);
  const lens = cam.cam.position, contact = { nx: 0, ny: 0, nz: 0, depth: 0 };
  expect(lens.x - player.pos.x).toBeGreaterThan(0.9);
  expect(lens.x - player.pos.x).toBeLessThan(4.5);
  expect(sphereVs(ground, lens.x, lens.y, lens.z, 0.24, contact)).toBe(false);
});

function fromTown(standing: boolean) {
  const store = new MemoryKV();
  const game = new Game(store);
  game.newGame();
  // Use a save fixture at Dead End. Every step from town into the terrain uses normal inputs.
  game.checkpointId = 'cp_town';
  game.flags.add('gong_arena');
  game.bones.add('lumbar').add('sword');
  if (standing) game.defeated.add('francis');
  game.repairDerived();
  game.save();
  expect(game.continueGame()).toBe(true);
  const bot = new Bot(game);
  bot.idle(0.3);
  if (standing) bot.press('form');
  return { game, bot, store };
}

it.each([false, true])('navigates both loops and the quiet return from a town save (standing: %s)', standing => {
  const { game, bot, store } = fromTown(standing);
  const walk = (points: [number, number][]) => {
    for (const [x, z] of points) bot.go(x, z, { guard: false });
  };
  let respawns = 0;
  const step = game.step.bind(game);
  game.step = (dt, input) => { step(dt, input); respawns += game.events.filter(e => e.t === 'respawn').length; };

  walk([[39, 3], [49, 3], [50, 6], [56, 7], [58, 9], [62.2, 10.2]]);
  bot.brake();
  expect(game.prompt?.kind).toBe('read');
  bot.press('interact');
  expect(game.dialogue?.lines[0].who).toBe('LAST BELL COMMON');
  bot.settle();
  if (!standing) {
    expect(bot.tryGo(64, 4, { timeout: 3, jumpIf: b => b.p.grounded, guard: false })).toBe(false);
    expect(game.player.pos.x).toBeGreaterThan(60);
    expect(game.player.pos.z).toBeGreaterThan(7);
    expect(game.gateAmt.gate_station).toBe(0);
  }
  walk(LAST_BELL_ROUTES.bowl);
  walk([[64, 10], [69, 15]]);
  walk(LAST_BELL_ROUTES.ridge);
  walk([[77, 29], [81, 36], [88, 36]]);
  walk(LAST_BELL_ROUTES.tucked);
  walk([[60, 21], [57, 16], [57, 9], [56, 7], [50, 6], [49, 3], [39, 3], [32.4, 0]]);
  expect(game.checkpointId).toBe('cp_town');
  expect(game.localFavors()).toBe(0);
  expect(game.player.form).toBe(standing ? 'upright' : 'torso');
  expect(bot.hurt).toBe(0);
  expect(respawns).toBe(0);
  game.save();
  const reloaded = new Game(store);
  expect(reloaded.continueGame()).toBe(true);
  expect(reloaded.checkpointId).toBe('cp_town');
  expect(reloaded.flags).toEqual(game.flags);
});
