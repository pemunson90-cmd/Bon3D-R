import { expect, it } from 'vitest';
import { makeBox } from '../src/sim/colliders';
import { emptyInput, Player, TUNE, type Form, type SimInput } from '../src/sim/player';

const DT = 1 / 60;

function track(form: Form = 'torso', pitch = 0) {
  const p = new Player();
  const cols = [makeBox('test-track', 0, -1, 0, 30, 1, 30, 'stone', 0, pitch)];
  const events: string[] = [];
  const run = (frames: number, input: Partial<SimInput> = {}) => {
    for (let i = 0; i < frames; i++) p.step(DT, { ...emptyInput(), ...input }, cols, id => events.push(id));
  };
  p.teleport(0, 1.5, 0);
  p.setForm(form, cols);
  run(30);
  return { p, cols, run, events };
}

it('keeps rolling underneath a thin shelf until a fresh stand press has clearance', () => {
  const { p, cols, run } = track();
  run(30, { mx: 1 });
  const shelf = makeBox('thin shelf', p.pos.x, 1.065, 0, 0.65, 0.02, 2, 'plank');
  cols.push(shelf);
  const feet = p.pos.y - p.r, speed = p.speedH();
  expect(p.setForm('upright', cols)).toBe(false);
  expect(p.form).toBe('torso');
  expect(p.pos.y - p.r).toBe(feet);
  expect(p.speedH()).toBe(speed);
  run(20, { mx: 1 });
  expect(p.form).toBe('torso');
  expect(p.setForm('upright', cols)).toBe(true);
});

it('steers a rolling torso through a right angle without an instant pivot', () => {
  const { p, run } = track();
  run(36, { mx: 1 });
  run(1, { mz: 1 });
  expect(p.vel.x).toBeGreaterThan(5);
  expect(p.vel.z).toBeGreaterThan(0);
  run(12, { mz: 1 });
  expect(Math.abs(p.vel.x)).toBeLessThan(0.25);
  expect(p.vel.z).toBeGreaterThan(3.5);
  run(36, { mz: 1 });
  expect(p.speedH()).toBeCloseTo(TUNE.torsoSpeed);
});

it('lets standing reverse quickly while a torso carries through before reversing', () => {
  const torso = track();
  const standing = track('upright');
  for (const player of [torso, standing]) {
    player.run(36, { mx: 1 });
    player.run(8, { mx: -1 });
  }
  expect(standing.p.vel.x).toBeLessThan(0);
  expect(torso.p.vel.x).toBeGreaterThan(3);
  torso.run(14, { mx: -1 });
  expect(torso.p.vel.x).toBeLessThan(0);
  expect(standing.p.vel.z).toBe(0);
  expect(torso.p.vel.z).toBe(0);
});

it('uses fine post-dead-zone stick input at a proportional walking and rolling speed', () => {
  for (const form of ['torso', 'upright'] as const) {
    const { p, run } = track(form);
    const targetSpeed = form === 'torso' ? TUNE.torsoSpeed : TUNE.uprightSpeed;
    run(30, { mx: 0.025 });
    expect(p.vel.x).toBeCloseTo(targetSpeed * 0.025);
    expect(p.pos.x).toBeGreaterThan(0.05);
    expect(p.pos.x).toBeLessThan(0.1);
    run(1);
    expect(p.speedH()).toBe(0);
  }
});

it('preserves downhill acceleration and an aimed rev launch', () => {
  const slope = track('torso', 0.35);
  slope.run(90, { mz: 1 });
  expect(slope.p.grounded).toBe(true);
  expect(slope.p.vel.z).toBeGreaterThan(TUNE.torsoSpeed + 1);

  const flat = track();
  flat.p.caps.add('charge');
  flat.run(45, { mx: 0.3, charge: true });
  flat.run(1, { mx: 0.3 });
  expect(flat.p.vel.x).toBeGreaterThan(TUNE.chargeMax - 0.1);
  expect(Math.abs(flat.p.vel.z)).toBeLessThan(0.01);
  expect(flat.p.isRamming()).toBe(true);
  expect(flat.events).toContain('rev_go');
});

it('carries a moving standing jump into an ordinary ground roll on collapse', () => {
  const land = (collapse: boolean, brake = false) => {
    const { p, cols, run, events } = track('upright');
    run(30, { mx: 1 });
    run(1, { mx: 1, jump: true, jumpHeld: true });
    for (let frames = 0; p.vel.y > -6 && !p.grounded && frames < 60; frames++) {
      run(1, { mx: 1, jumpHeld: true });
    }
    expect(p.grounded).toBe(false);
    const before = p.speedH();
    if (collapse) p.setForm('torso', cols);
    expect(p.speedH()).toBe(before);
    for (let frames = 0; !p.grounded && frames < 30; frames++) run(1, { mx: 1, charge: brake });
    expect(p.grounded).toBe(true);
    expect(events).toContain('land');
    expect(events).not.toContain('rev_go');
    expect(p.isRamming()).toBe(false);
    return p.speedH();
  };

  expect(land(false)).toBeCloseTo(TUNE.uprightSpeed);
  expect(land(true)).toBeCloseTo(TUNE.torsoSpeed);
  expect(land(true, true)).toBeLessThan(TUNE.torsoSpeed - 0.3);
});

it('meters a rolling jump correction with the post-dead-zone stick throw', () => {
  function crossLaunch(strength: number) {
    const { p, run } = track();
    run(36, { mz: 1 });
    run(1, { mz: 1, jump: true, jumpHeld: true });
    const launchX = p.pos.x;
    run(12, { mx: strength, jumpHeld: true });
    expect(p.grounded).toBe(false);
    return { side: p.pos.x - launchX, facing: p.yaw, forwardSpeed: p.vel.z };
  }
  const coast = crossLaunch(0), fine = crossLaunch(0.025), quarter = crossLaunch(0.25), full = crossLaunch(1);
  expect(coast.side).toBe(0);
  expect(coast.forwardSpeed).toBe(TUNE.torsoSpeed);
  expect(fine.side).toBeGreaterThan(0);
  expect(quarter.side / full.side).toBeGreaterThan(0.15);
  expect(quarter.side / full.side).toBeLessThan(0.35);
  expect(quarter.facing).toBeLessThan(full.facing / 3);
  expect(quarter.forwardSpeed).toBeGreaterThan(full.forwardSpeed);
});
