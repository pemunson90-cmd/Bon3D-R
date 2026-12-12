import type { Game } from './game';
import type { Builder, Level } from './level';
import { clamp, lerp, v3, type V3 } from './math';
import { FAN_SKID } from './forest-sorting-fan-terrain';
import { terrainHeight, type Terrain } from './terrain';

export const SORTING_FAN_TIMBER_RECEIVED = 'wood_fan_square_timber_received';

type Consider = (pos: V3, range: number, label: string, kind: string, act: () => void) => void;
type Phase = 'checking-round' | 'checking-square' | 'feeding' | 'gauged' | 'rolling' | 'landed';
type Run = { phase: Phase; progress: number };
type Point = { pos: V3; distance: number };
type Pose = { pos: V3; yaw: number; pitch: number };
type Job = {
  ground: Terrain;
  squareHome: V3;
  roundHome: V3;
  gauge: V3;
  release: V3;
  receipt: V3;
  track: Point[];
  feed: Point[];
  length: number;
};

const jobs = new WeakMap<Level, Job>();
const runs = new WeakMap<Game, Run>();
const GAUGE_TIME = .9;
const RACK_HEIGHT = .32;
const SKID_LIFT = .09;

function sample(ground: Terrain, x: number, z: number): V3 {
  const y = terrainHeight(ground, x, z);
  if (y === null) throw new Error('Sorting timber fixture outside the installed fan at ' + x + ', ' + z);
  return v3(x, y, z);
}

/** Loaded timber uses only the broad road, then peels onto the receiving shoulder. */
function makeTrack(ground: Terrain) {
  const [crest, bend] = FAN_SKID.slice(4, 6);
  const fromX = 604;
  const fromZ = lerp(crest[2], bend[2], (fromX - crest[0]) / (bend[0] - crest[0]));
  const plan: [number, number][] = [
    [fromX, fromZ], ...FAN_SKID.slice(5, 11).map(([x, , z]): [number, number] => [x, z]),
    [676.2, -208.1], [678.2, -207.25], [680.4, -207.25],
  ];
  return measureTrack(plan.map(([x, z]) => sample(ground, x, z)));
}

function measureTrack(positions: V3[]): Point[] {
  let distance = 0;
  return positions.map((pos, i) => {
    if (i > 0) distance += Math.hypot(pos.x - positions[i - 1].x, pos.z - positions[i - 1].z);
    return { pos, distance };
  });
}

function trackPoint(track: Point[], distance: number): V3 {
  const end = track[track.length - 1];
  if (distance >= end.distance) return end.pos;
  const index = Math.max(1, track.findIndex(p => p.distance >= distance));
  const a = track[index - 1], b = track[index];
  const t = Math.max(0, (distance - a.distance) / (b.distance - a.distance));
  return v3(lerp(a.pos.x, b.pos.x, t), lerp(a.pos.y, b.pos.y, t), lerp(a.pos.z, b.pos.z, t));
}

function roadPoint(job: Job, distance: number): V3 {
  const p = trackPoint(job.track, distance);
  return sample(job.ground, p.x, p.z);
}

function feedPose(job: Job, distance: number): Pose {
  const p = trackPoint(job.feed, distance);
  const a = trackPoint(job.feed, distance - .9), b = trackPoint(job.feed, distance + .9);
  const dx = b.x - a.x, dz = b.z - a.z;
  return { pos: p, yaw: Math.atan2(dx, dz), pitch: -Math.atan2(b.y - a.y, Math.hypot(dx, dz)) };
}

function roadPose(job: Job, distance: number): Pose {
  const p = roadPoint(job, distance);
  const a = roadPoint(job, distance - 1.08), b = roadPoint(job, distance + 1.08);
  const dx = b.x - a.x, dz = b.z - a.z;
  const rackBlend = clamp(1 - (job.length - distance) / 2.2, 0, 1);
  const rackY = job.track[job.track.length - 1].pos.y + RACK_HEIGHT;
  return {
    pos: v3(p.x, lerp(p.y + SKID_LIFT, rackY, rackBlend), p.z),
    yaw: Math.atan2(dx, dz),
    pitch: -Math.atan2(b.y - a.y, Math.hypot(dx, dz)) * (1 - rackBlend),
  };
}

const atShed = (pos: V3): Pose => ({ pos, yaw: Math.PI / 2, pitch: 0 });

function slide(home: V3, gauge: V3, t: number): Pose {
  return atShed(v3(lerp(home.x, gauge.x, t), home.y, lerp(home.z, gauge.z, t)));
}

export function sortingFanTimberView(game: Game) {
  const job = jobs.get(game.level);
  if (!job) return null;

  const run = runs.get(game);
  const phase = run?.phase;
  const time = run?.progress ?? 0;
  const received = game.flags.has(SORTING_FAN_TIMBER_RECEIVED);
  const atRack = received || phase === 'landed';
  const roundTravel = phase === 'checking-round' ? Math.sin(Math.PI * clamp(time / GAUGE_TIME, 0, 1)) : 0;
  const squareTravel = phase === 'checking-square' ? clamp(time / GAUGE_TIME, 0, 1) : 0;
  return {
    gauge: job.gauge, roundTravel,
    round: slide(job.roundHome, v3(job.gauge.x + 2.15, job.gauge.y, job.gauge.z), roundTravel),
    square: atRack ? roadPose(job, job.length)
      : phase === 'rolling' ? roadPose(job, time)
      : phase === 'gauged' ? roadPose(job, 0)
      : phase === 'feeding' ? feedPose(job, time)
      : slide(job.squareHome, job.gauge, squareTravel),
    latch: job.release,
    docket: job.receipt,
    onSkid: atRack || phase === 'feeding' || phase === 'gauged' || phase === 'rolling',
    ready: phase === 'gauged',
    received,
  };
}

export function resetSortingFanTimber(game: Game) {
  runs.delete(game);
}

export function stepSortingFanTimber(game: Game, dt: number) {
  const run = runs.get(game);
  const job = jobs.get(game.level);
  if (!run || !job || game.mode !== 'play') return;

  if (run.phase === 'checking-round' || run.phase === 'checking-square') {
    run.progress += dt;
    if (run.progress < GAUGE_TIME) return;
    if (run.phase === 'checking-square') {
      run.phase = 'feeding';
      run.progress = 0;
      game.sfx('unlock', job.gauge.x, job.gauge.y, job.gauge.z);
      game.toast('Square timber fits. Follow its skid down the stone crossing to the release lever.');
    } else {
      runs.delete(game);
      game.sfx('deny', job.gauge.x, job.gauge.y, job.gauge.z);
      game.toast('The round butt hit the jaws and rolled back. The receiving order calls for the square butt.');
    }
    return;
  }
  if (run.phase === 'feeding') {
    const end = job.feed[job.feed.length - 1];
    run.progress += dt * 5;
    if (run.progress >= end.distance) {
      run.phase = 'gauged';
      run.progress = 0;
      game.sfx('lever', job.release.x, job.release.y, job.release.z);
    }
    return;
  }
  if (run.phase !== 'rolling') return;
  const here = roadPoint(job, run.progress);
  const ahead = roadPoint(job, run.progress + 2);
  const speed = clamp(4.2 + (here.y - ahead.y) * 2.6, 3.2, 6.2);
  run.progress = Math.min(job.length, run.progress + dt * speed);
  if (run.progress < job.length) return;
  run.phase = 'landed';
  game.sfx('lever', job.receipt.x, job.receipt.y, job.receipt.z);
}

export function sortingFanTimberInteract(game: Game, consider: Consider) {
  const job = jobs.get(game.level);
  if (!job || !game.player.grounded) return;

  const phase = runs.get(game)?.phase;
  const received = game.flags.has(SORTING_FAN_TIMBER_RECEIVED);
  const offer = (p: V3, label: string, kind: string, act: () => void) => {
    const feet = game.player.pos.y - game.player.r;
    if (Math.abs(feet - p.y) < 1.25) consider(p, 2.1, label, kind, act);
  };

  if (!received && phase === undefined) {
    offer(v3(job.squareHome.x, job.squareHome.y - .32, -255.05), 'Gauge square timber', 'lever', () => {
      runs.set(game, { phase: 'checking-square', progress: 0 });
      game.sfx('lever', job.gauge.x, job.gauge.y, job.gauge.z);
    });
    offer(v3(job.roundHome.x, job.roundHome.y - .32, -255.05), 'Gauge round timber', 'lever', () => {
      runs.set(game, { phase: 'checking-round', progress: 0 });
      game.sfx('lever', job.gauge.x, job.gauge.y, job.gauge.z);
    });
  }

  if (phase === 'gauged') {
    offer(job.release, 'Release gauged timber', 'lever', () => {
      runs.set(game, { phase: 'rolling', progress: 0 });
      game.sfx('lever', job.release.x, job.release.y, job.release.z);
      game.toast('Meet the square timber at the receiving rack. The empty-skid turn also leads there.');
    });
  } else if (!received && phase === 'feeding') {
    offer(job.release, 'Read release plate', 'read', () => game.toast('Wait for the skid to reach the latch.'));
  } else if (!received && phase === undefined) {
    offer(job.release, 'Read release plate', 'read', () => game.toast('Gauge the timber at the head shed first. Take the stone crossing uphill.'));
  }

  if (phase === 'landed') {
    offer(job.receipt, 'Check in square timber', 'lever', () => {
      game.flags.add(SORTING_FAN_TIMBER_RECEIVED);
      resetSortingFanTimber(game);
      game.sfx('unlock', job.receipt.x, job.receipt.y, job.receipt.z);
      if (game.save()) game.toast('Square timber checked in. The rack and stamped docket will stay here.');
    });
  } else {
    offer(job.receipt, 'Read receiving docket', 'read', () => {
      game.toast(received ? 'Received: one square timber. Stock remains on the rack.'
        : phase === 'rolling' ? 'Square timber is on the road. Check it in once the skid reaches this rack.'
        : 'Receiving order: one square butt. The round butt is too wide for this order.');
    });
  }
}

export function appendSortingFanTimberJob(level: Level, b: Builder, ground: Terrain, floorY: number) {
  const track = makeTrack(ground);
  const end = track[track.length - 1];
  const release = sample(ground, 603.45, -215.15);
  const receipt = sample(ground, 678.75, -208.95);
  const squareHome = v3(593.02, floorY + RACK_HEIGHT, -255.95);
  const roundHome = v3(596.31, floorY + RACK_HEIGHT, -255.95);
  const gauge = v3(594.63, floorY + RACK_HEIGHT, -256.62);

  const fit = (id: string, p: V3, hx: number, hy: number, hz: number, mat: string) =>
    b.box(p.x, p.y, p.z, hx, hy, hz, mat, 0, 'mw_fan_job_' + id);

  for (const [id, p] of [['square', squareHome], ['round', roundHome]] as const) {
    fit(id + '_cradle', v3(p.x, floorY + .15, p.z), 1.22, .16, .44, 'plank');
    fit(id + '_mark', v3(p.x, floorY + .22, p.z + .45), .42, .075, .055, id === 'square' ? 'copper' : 'iron');
  }
  for (const side of [-1, 1]) {
    fit('gauge_jaw_' + side, v3(gauge.x + .99, gauge.y + .19, gauge.z + side * .29), .1, .25, .06, 'iron');
  }

  fit('release_post', v3(release.x, release.y + .45, release.z), .19, .52, .18, 'wood');
  fit('docket_post', v3(receipt.x, receipt.y + .43, receipt.z), .17, .49, .18, 'wood');
  for (const [i, dx] of [-.72, .72].entries()) {
    const foot = sample(ground, end.pos.x + dx, end.pos.z);
    const top = end.pos.y + RACK_HEIGHT;
    const half = Math.max(.12, (top - foot.y + .06) / 2);
    fit('rack_sleeper_' + i, v3(foot.x, top - half, foot.z), .16, half, .63, 'wood');
  }

  const slideStart = v3(gauge.x, gauge.y, gauge.z);
  const toe = sample(ground, 598, -247.5);
  const starter = track[0].pos;
  const feed = measureTrack([
    slideStart, v3(598, gauge.y, -255.9), v3(598, floorY + SKID_LIFT, -252.2),
    v3(toe.x, toe.y + SKID_LIFT, toe.z),
    ...[[598, -241], [599, -231], [599.1, -224.2], [601, -220.6]].map(([x, z]) => {
      const p = sample(ground, x, z);
      return v3(p.x, p.y + SKID_LIFT, p.z);
    }),
    v3(starter.x, starter.y + SKID_LIFT, starter.z),
  ]);
  jobs.set(level, { ground, squareHome, roundHome, gauge, release, receipt, track, feed, length: end.distance });
}
