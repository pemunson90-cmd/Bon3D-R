// The orbit camera against the real level's collision shapes. Nothing is drawn: the rig only needs three's
// maths, so this runs headless like the rest. Found in the bug sweep of 1 December 2026: with the hero pressed
// back-first against a wall (or the edge of a boss arena) the boom had no room, the camera ended up 0.9 m from
// their head and the hero was hidden for as long as they stayed there.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three/webgpu';
import { Game } from '../src/sim/game';
import { MemoryKV } from '../src/sim/save';
import { emptyInput, SimInput } from '../src/sim/player';
import { CameraRig, CamOpts } from '../src/render/camera';
import { HOLLOW } from '../src/sim/level';

const DT = 1 / 60;
const OPTS: CamOpts = { sens: 1, invertY: false, invertX: false, auto: true, lock: false, shakeScale: 0, dist: 5, overhead: true };
const run = (g: Game, sec: number, inp: Partial<SimInput> = {}) => { for (let i = 0; i < Math.round(sec * 60); i++) { g.step(DT, { ...emptyInput(), ...inp }); g.events.length = 0; } };
function fresh(): Game { const g = new Game(new MemoryKV()); g.newGame(); run(g, 1); run(g, DT, { skip: true }); run(g, 0.5); return g; }

/** world.ts hides the hero when the camera is closer than this to the middle of their body. */
const HIDE = 1.15;
function bodyDist(g: Game, cam: CameraRig): number {
  const p = g.player, c = cam.cam.position;
  return Math.hypot(c.x - p.pos.x, c.y - (p.pos.y + (p.form === 'upright' ? 1.0 : 0.3)), c.z - p.pos.z);
}
/** Where a point lands on screen, top to bottom: +1 is the top edge, -1 the bottom edge. */
function screenY(cam: CameraRig, x: number, y: number, z: number): number {
  cam.cam.updateMatrixWorld(true);
  return new THREE.Vector3(x, y, z).project(cam.cam).y;
}
/** Step the game and the camera together as the frame loop does, and keep the worst moments. */
function watch(g: Game, cam: CameraRig, sec: number, inp: Partial<SimInput>) {
  let closest = 99, lowestFeet = 9, highestHead = -9, biggestJump = 0, prev: THREE.Vector3 | null = null;
  for (let i = 0; i < Math.round(sec * 60); i++) {
    g.player.health = g.player.maxHealth;                       // (state set directly) a boss must not end the measurement
    g.step(DT, { ...emptyInput(), ...inp }); g.events.length = 0;
    cam.update(g, 0, 0, DT, OPTS, i * DT, false);
    const p = g.player;
    closest = Math.min(closest, bodyDist(g, cam));
    lowestFeet = Math.min(lowestFeet, screenY(cam, p.pos.x, p.pos.y - p.r, p.pos.z));
    highestHead = Math.max(highestHead, screenY(cam, p.pos.x, p.pos.y + (p.form === 'upright' ? 1.45 : 0.5), p.pos.z));
    if (prev) biggestJump = Math.max(biggestJump, prev.distanceTo(cam.cam.position));
    prev = cam.cam.position.clone();
  }
  return { closest, lowestFeet, highestHead, biggestJump };
}
/** Aim the camera from `yaw` and let it settle where the hero stands. */
function settle(g: Game, cam: CameraRig, yaw: number, pitch = 0.36) {
  cam.yaw = yaw; cam.pitch = pitch;
  for (let i = 0; i < 120; i++) cam.update(g, 0, 0, 1 / 30, OPTS, 0, false);
}

describe('camera in the default level style', () => {
  it('backed against a wall it keeps the angle it was given and only comes closer; near enough that the hero is hidden, not filling the screen', () => {
    const g = fresh(), cam = new CameraRig(); cam.setAspect(16 / 9);
    const LEVEL: CamOpts = { ...OPTS, overhead: false };
    const a = 1.05, ux = Math.sin(a), uz = Math.cos(a);
    g.player.teleport(ux * 13.5, g.player.pos.y, uz * 13.5); run(g, 0.3);
    cam.yaw = Math.atan2(-ux, -uz); cam.pitch = 0.36;
    run(g, 3, { mx: ux, mz: uz });                                   // into the wall behind the lens
    for (let i = 0; i < 120; i++) cam.update(g, 0, 0, 1 / 30, LEVEL, 0, false);
    const p = g.player, c = cam.cam.position;
    const angle = Math.atan2(c.y - (p.pos.y + 0.55), Math.hypot(c.x - p.pos.x, c.z - p.pos.z));
    expect(angle).toBeCloseTo(0.36, 1);                              // no swing upwards
    expect(bodyDist(g, cam)).toBeLessThan(HIDE); expect(bodyDist(g, cam)).toBeGreaterThan(0.6);
  });
});

describe('camera in the optional overhead style, with a wall right behind the hero', () => {
  it('rolling back-first into the arena wall and staying there, the hero is never hidden and never leaves the screen', () => {
    const g = fresh(), cam = new CameraRig(); cam.setAspect(16 / 9);
    const a = 1.05, ux = Math.sin(a), uz = Math.cos(a);              // a plain stretch of the rim wall
    g.player.teleport(ux * 13.5, g.player.pos.y, uz * 13.5); run(g, 0.3);
    settle(g, cam, Math.atan2(-ux, -uz));                            // looking at the middle of the arena: the wall is behind the lens
    const w = watch(g, cam, 3, { mx: ux, mz: uz });                  // towards the camera, into the wall, and keep pushing
    expect(Math.hypot(g.player.pos.x, g.player.pos.z)).toBeGreaterThan(17);   // really against it
    expect(w.closest).toBeGreaterThan(HIDE);
    expect(w.lowestFeet).toBeGreaterThan(-1); expect(w.highestHead).toBeLessThan(1);
    expect(w.biggestJump).toBeLessThan(0.2);                         // and it gets there without lurching
    const back = watch(g, cam, 2, { mx: -ux, mz: -uz });             // walking away again
    expect(back.closest).toBeGreaterThan(HIDE); expect(back.lowestFeet).toBeGreaterThan(-1);
  });

  it('standing at the very edge of a boss arena mid-fight is the same, and the camera stays inside the ring (state set directly)', () => {
    const g = fresh(), cam = new CameraRig(); cam.setAspect(16 / 9);
    for (const id of ['lumbar', 'sword', 'legs', 'wing']) g.bones.add(id);
    g.defeated.add('francis'); g.defeated.add('bat'); g.repairDerived(); g.recomputeCaps();
    g.flags.add('gong_arena'); g.tutorials.add('intro_lilith'); g.activateCheckpoint('cp_lilith', false);
    g.player.setForm('upright', g.cols, true);
    const a = 0.9, ux = Math.sin(a), uz = Math.cos(a);
    g.player.teleport(HOLLOW.x + ux * 6, 8 + g.player.r + 0.05, HOLLOW.z + uz * 6); run(g, 0.4);
    const l = g.bosses.lilith; if (!l.active) l.start();
    expect(g.activeBoss()?.id).toBe('lilith');
    settle(g, cam, Math.atan2(-ux, -uz));
    const w = watch(g, cam, 2.5, { mx: ux, mz: uz });                // back out to the balustrade and lean on it
    expect(g.activeBoss()?.id).toBe('lilith');
    expect(Math.hypot(g.player.pos.x - HOLLOW.x, g.player.pos.z - HOLLOW.z)).toBeGreaterThan(8.5);
    expect(w.closest).toBeGreaterThan(HIDE);
    expect(w.lowestFeet).toBeGreaterThan(-1); expect(w.highestHead).toBeLessThan(1);
    const c = cam.cam.position;
    expect(Math.hypot(c.x - HOLLOW.x, c.z - HOLLOW.z)).toBeLessThanOrEqual(l.arenaR + 0.01);
  });

  it('out in the open nothing changes: the usual distance, the hero in the middle of the picture', () => {
    const g = fresh(), cam = new CameraRig(); cam.setAspect(16 / 9);
    g.player.teleport(0, g.player.pos.y, 6); run(g, 0.3);
    settle(g, cam, Math.PI);
    const p = g.player, c = cam.cam.position;
    expect(Math.hypot(c.x - p.pos.x, c.y - p.pos.y, c.z - p.pos.z)).toBeGreaterThan(4.5);
    expect(Math.abs(screenY(cam, p.pos.x, p.pos.y + 0.55, p.pos.z))).toBeLessThan(0.05);
  });
});
