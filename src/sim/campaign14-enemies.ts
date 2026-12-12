import { SCAREGROUND_PROP_STORE_ENEMIES } from './scareground-prop-stores';
import { sphereBlocked, surfaceBelow } from './colliders';
import { deadEndAt } from './dead-end-region-terrain-anchors';
import type { EnemyState, Game } from './game';
import type { Level } from './level';
import { clamp, dist2, lerp, v3, yawOf, type V3 } from './math';

export type Campaign14EnemyKind = 'heel' | 'hinge';
type Campaign14EnemyStrike = 'poke' | 'backhand' | 'heel_drop' | 'ram';
type ClearLine = (a: V3, b: V3) => boolean;
type Hurt = (x: number, z: number, force: number) => void;

const CAMPAIGN14_ENEMY_CONTACT = {
  heel: { centerY: .43, radius: .48, speed: 7.2, reach: 3.8, tell: .87, recovery: 1.25 },
  hinge: { centerY: .52, radius: .37, reach: 1.22, arc: 1.04, duration: .66, tell: .92, recovery: 1.64 },
} as const;

const encounters: readonly {
  id: string;
  kind: Campaign14EnemyKind;
  group: string;
  point: V3;
  needFlag?: string;
}[] = [
  ...SCAREGROUND_PROP_STORE_ENEMIES,
  { id: 'c14_heel_yard_apron', kind: 'heel', group: 'yard_apron', point: deadEndAt('yardEastApron', 5.5, 0, 1.5) },
  { id: 'c14_hinge_kiln_yard', kind: 'hinge', group: 'kiln_yard', point: deadEndAt('eastKilnCourt', 2.2, 0, -6.8), needFlag: 'rail_unlocked' },
  { id: 'c14_heel_runout', kind: 'heel', group: 'runout', point: v3(219.6, -2, 141.1), needFlag: 'rail_unlocked' },
  { id: 'c14_hinge_runout', kind: 'hinge', group: 'runout', point: v3(226.3, -2, 142), needFlag: 'rail_unlocked' },
  { id: 'c14_hinge_scareground', kind: 'hinge', group: 'scareground', point: v3(2588, -3, 269) },
];

const byId = new Map(encounters.map(encounter => [encounter.id, encounter] as const));
const EARLY_BITERS = new Set(['biter_1', 'biter_2']);

export function campaign14EnemyKind(id: string): Campaign14EnemyKind | undefined {
  return byId.get(id)?.kind;
}

/** Install after terrain, interiors, live districts and Scareground collision are registered. */
export function appendCampaign14Enemies(level: Level): string[] {
  const missing: string[] = [];
  for (const encounter of encounters) {
    if (level.enemies.some(e => e.id === encounter.id)) continue;
    const { x, y, z } = encounter.point;
    const floor = surfaceBelow(level.colliders, x, y + 1, z, 2.5);
    if (floor === null || sphereBlocked(level.colliders, x, floor + .50, z, .38)) {
      missing.push(encounter.id);
      continue;
    }
    level.enemies.push({ id: encounter.id, kind: 'biter', home: v3(x, floor, z), roam: 0, needFlag: encounter.needFlag });
  }
  return missing;
}

interface Tell {
  readonly points: readonly V3[];
  readonly origin: V3;
  readonly duration: number;
  spent: boolean;
}

const tells = new WeakMap<EnemyState, Tell>();
const lastBlock = new WeakMap<EnemyState, number>();
const heelTrails = new WeakMap<EnemyState, V3[]>();
const sweepTips = new WeakMap<EnemyState, V3>();

export function campaign14SweepTip(e: EnemyState): V3 | undefined {
  return e.state === 'lunge' ? sweepTips.get(e) : undefined;
}

export function campaign14EnemyTell(e: EnemyState): readonly V3[] {
  return (e.state === 'tele' || e.state === 'lunge') ? tells.get(e)?.points ?? [] : [];
}

export function resetCampaign14Enemy(e: EnemyState) {
  tells.delete(e);
  lastBlock.delete(e);
  heelTrails.delete(e);
  sweepTips.delete(e);
}

function group(id: string): string | undefined {
  return EARLY_BITERS.has(id) ? 'yard_gate_original' : byId.get(id)?.group;
}

/** Share one nearby tell at a time, including the two original biters by the Yard Gate. */
export function mayStartCampaign14EnemyTell(game: Game, e: EnemyState, clearLine: ClearLine): boolean {
  const name = group(e.def.id);
  if (!name) return true;
  if (game.activity || game.activeBoss() || game.player.knockT > 0) return false;
  const p = game.player;
  const dx = e.pos.x - p.pos.x, dz = e.pos.z - p.pos.z;
  const d = Math.hypot(dx, dz);
  const forward = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw);
  if (d > 2.1 && forward < -.22 * d) return false;
  if (!clearLine(v3(e.pos.x, e.pos.y + .49, e.pos.z), p.pos)) return false;
  return !game.enemies.some(other => other !== e && other.alive && game.enemyActive(other)
    && group(other.def.id) === name
    && (other.state === 'tele' || other.state === 'lunge' || other.state === 'recover' && other.t > .50));
}

export function campaign14EnemyGuarded(e: EnemyState, kind: Campaign14EnemyKind): boolean {
  return e.state === 'idle' || e.state === 'tele' || kind === 'hinge' && e.state === 'lunge';
}

function isBlocked(e: EnemyState, variant: Campaign14EnemyKind, kind: Campaign14EnemyStrike, from: V3): boolean {
  if (!campaign14EnemyGuarded(e, variant)) return false;
  const dx = from.x - e.pos.x, dz = from.z - e.pos.z;
  const front = dx * Math.sin(e.yaw) + dz * Math.cos(e.yaw);
  const frontal = front >= Math.hypot(dx, dz) * (variant === 'heel' ? .5 : .39);
  if (variant === 'heel') return kind !== 'ram' && kind !== 'heel_drop' && frontal;
  return kind === 'ram' || frontal;
}

/** Resolve the legal candidates together so a clean contact wins over a simultaneous clang. */
export function resolveCampaign14EnemyContact(game: Game, e: EnemyState, ram: boolean,
    swing: Exclude<Campaign14EnemyStrike, 'ram'> | null, origin: V3): boolean {
  const variant = campaign14EnemyKind(e.def.id);
  if (!variant) return ram || swing !== null;
  const p = game.player;
  const newSwing = p.thrustHit.has(e.def.id) ? null : swing;
  if (newSwing !== null) p.thrustHit.add(e.def.id);
  const cleanRam = ram && !isBlocked(e, variant, 'ram', origin);
  const cleanSwing = newSwing !== null && !isBlocked(e, variant, newSwing, origin);
  if (cleanRam || cleanSwing) return true;
  if (!ram && newSwing === null) return false;
  const prior = lastBlock.get(e);
  if (prior === undefined || game.time - prior >= .55 || game.time < prior) {
    lastBlock.set(e, game.time);
    const y = e.pos.y + CAMPAIGN14_ENEMY_CONTACT[variant].centerY;
    game.sfx('clang', e.pos.x, y, e.pos.z);
    game.fx('sparkle', e.pos.x + .45 * Math.sin(e.yaw), y, e.pos.z + .45 * Math.cos(e.yaw));
    game.toast(variant === 'heel' ? 'Heel plate. Rev through it or take the side.' : 'Hinge shut. Turn the flank or wait for it to open.');
  }
  return false;
}

function floorPoint(game: Game, e: EnemyState, x: number, z: number, fromY: number): V3 | null {
  if (Math.hypot(x - e.def.home.x, z - e.def.home.z) > 5.1) return null;
  const normal = v3();
  const floor = surfaceBelow(game.cols, x, fromY + .38, z, .76, normal);
  if (floor === null || normal.y < .67 || Math.abs(floor - fromY) > .26) return null;
  if (game.level.checkpoints.some(cp => Math.abs(floor - cp.pos.y) < 1.25
    && Math.hypot(x - cp.pos.x, z - cp.pos.z) < 3)) return null;
  if (sphereBlocked(game.cols, x, floor + .52, z, .44)) return null;
  return v3(x, floor, z);
}

function heelTell(game: Game, e: EnemyState): Tell | null {
  const rule = CAMPAIGN14_ENEMY_CONTACT.heel, origin = { ...e.pos }, points: V3[] = [origin];
  let y = origin.y;
  const steps = 16;
  for (let i = 1; i <= steps; i++) {
    const d = rule.reach * i / steps;
    const point = floorPoint(game, e, origin.x + Math.sin(e.yaw) * d, origin.z + Math.cos(e.yaw) * d, y);
    if (!point) break;
    points.push(point);
    y = point.y;
  }
  if (points.length < 5) return null;
  return { points, origin, duration: dist2(origin, points[points.length - 1]) / rule.speed, spent: false };
}

function campaign14SweepPoint(e: EnemyState, progress: number): V3 {
  const rule = CAMPAIGN14_ENEMY_CONTACT.hinge;
  const angle = e.yaw + lerp(-rule.arc, rule.arc, clamp(progress, 0, 1));
  return v3(e.pos.x + Math.sin(angle) * rule.reach, e.pos.y + rule.centerY, e.pos.z + Math.cos(angle) * rule.reach);
}

function hingeTell(game: Game, e: EnemyState, clearLine: ClearLine): Tell | null {
  const rule = CAMPAIGN14_ENEMY_CONTACT.hinge, origin = v3(e.pos.x, e.pos.y + rule.centerY, e.pos.z);
  const points: V3[] = [];
  for (let i = 0; i <= 8; i++) {
    const point = campaign14SweepPoint(e, i / 8);
    if (!clearLine(origin, point)) continue;
    const floor = surfaceBelow(game.cols, point.x, e.pos.y + .36, point.z, .9);
    if (floor !== null) points.push(v3(point.x, floor, point.z));
  }
  if (!points.length) return null;
  return { points, origin, duration: rule.duration, spent: false };
}

function recover(e: EnemyState, seconds: number) {
  e.state = 'recover';
  e.t = seconds;
  e.vx = 0;
  e.vz = 0;
  tells.delete(e);
  sweepTips.delete(e);
}

function returnHeel(game: Game, e: EnemyState, dt: number) {
  const trail = heelTrails.get(e);
  const target = trail && trail[trail.length - 1];
  if (!trail || !target) {
    e.state = 'idle';
    e.t = .55;
    return;
  }
  const dx = target.x - e.pos.x, dz = target.z - e.pos.z;
  const d = Math.hypot(dx, dz);
  const portion = d > .001 ? Math.min(1, dt * 2.6 / d) : 1;
  const point = floorPoint(game, e, e.pos.x + dx * portion, e.pos.z + dz * portion, e.pos.y);
  if (!point) {
    heelTrails.delete(e);
    e.state = 'idle';
    e.t = .7;
    return;
  }
  if (d > .01) e.yaw = yawOf(dx, dz);
  Object.assign(e.pos, point);
  if (portion === 1) trail.pop();
}

function contact(game: Game, t: Tell, e: EnemyState, point: V3, radius: number, clearLine: ClearLine, hurt: Hurt) {
  const p = game.player;
  if (t.spent || p.invuln > 0 || Math.hypot(point.x - p.pos.x, point.y - p.pos.y, point.z - p.pos.z) >= radius + p.r
      || !clearLine(point, p.pos)) return;
  t.spent = true;
  hurt(e.pos.x, e.pos.z, 5);
}

/** The legacy update loop calls this first and keeps its existing branch for every other enemy. */
export function stepCampaign14Enemy(game: Game, e: EnemyState, dt: number, safe: boolean, clearLine: ClearLine, hurt: Hurt): boolean {
  const kind = campaign14EnemyKind(e.def.id);
  if (!kind) return false;
  const rule = CAMPAIGN14_ENEMY_CONTACT[kind], p = game.player;
  const near = dist2(p.pos, e.pos) < (kind === 'heel' ? 4.7 : 3.05) && Math.abs(p.pos.y - p.r - e.pos.y) < 1.15;
  if ((safe || game.activity || game.activeBoss()) && (e.state === 'tele' || e.state === 'lunge')) {
    recover(e, rule.recovery);
    return true;
  }
  if (e.state === 'return') {
    returnHeel(game, e, dt);
    return true;
  }
  if (e.state === 'idle') {
    e.t -= dt;
    if (!safe && near && e.t <= 0 && mayStartCampaign14EnemyTell(game, e, clearLine)) {
      e.yaw = yawOf(p.pos.x - e.pos.x, p.pos.z - e.pos.z);
      const tell = kind === 'heel' ? heelTell(game, e) : hingeTell(game, e, clearLine);
      if (tell) {
        tells.set(e, tell);
        e.state = 'tele';
        e.t = rule.tell;
        game.sfx('enemy_tele', e.pos.x, e.pos.y + .5, e.pos.z);
      } else {
        e.t = .6;
      }
    }
    return true;
  }
  if (e.state === 'recover' || e.state === 'stun') {
    tells.delete(e);
    e.t -= dt;
    if (e.t <= 0) {
      e.state = kind === 'heel' && heelTrails.get(e)?.length ? 'return' : 'idle';
      e.t = .45;
    }
    return true;
  }

  const tell = tells.get(e);
  if (!tell) {
    recover(e, rule.recovery);
    return true;
  }
  if (e.state === 'tele') {
    e.t -= dt;
    if (dist2(p.pos, tell.origin) > 7.5) recover(e, rule.recovery);
    else if (e.t <= 0) {
      e.state = 'lunge';
      e.t = tell.duration;
      if (kind === 'heel') heelTrails.set(e, []);
      else {
        const first = campaign14SweepPoint(e, 0);
        if (clearLine(tell.origin, first)) sweepTips.set(e, first);
      }
      game.sfx('enemy_lunge', e.pos.x, e.pos.y + .5, e.pos.z);
    }
    return true;
  }

  const before = clamp(1 - e.t / tell.duration, 0, 1);
  e.t -= dt;
  const after = clamp(1 - e.t / tell.duration, 0, 1);
  if (kind === 'heel') {
    const last = tell.points.length - 1;
    const portion = after * last, a = tell.points[Math.floor(portion)], b = tell.points[Math.min(last, Math.ceil(portion))];
    const fraction = portion - Math.floor(portion);
    const point = floorPoint(game, e, lerp(a.x, b.x, fraction), lerp(a.z, b.z, fraction), e.pos.y);
    if (!point) {
      recover(e, rule.recovery);
      return true;
    }
    const trail = heelTrails.get(e)!;
    const prevTrail = trail[trail.length - 1];
    if (!prevTrail || dist2(e.pos, prevTrail) >= .22) trail.push({ ...e.pos });
    const old = v3(e.pos.x, e.pos.y + rule.centerY, e.pos.z);
    Object.assign(e.pos, point);
    const newCenter = v3(e.pos.x, e.pos.y + rule.centerY, e.pos.z);
    const dx = newCenter.x - old.x, dy = newCenter.y - old.y, dz = newCenter.z - old.z;
    const moveSq = dx * dx + dy * dy + dz * dz;
    const nearest = moveSq > 0 ? clamp(((p.pos.x - old.x) * dx + (p.pos.y - old.y) * dy + (p.pos.z - old.z) * dz) / moveSq, 0, 1) : 0;
    contact(game, tell, e, v3(old.x + dx * nearest, old.y + dy * nearest, old.z + dz * nearest), rule.radius, clearLine, hurt);
  } else {
    const point = campaign14SweepPoint(e, after);
    const halfway = campaign14SweepPoint(e, (before + after) / 2);
    if (clearLine(tell.origin, halfway)) contact(game, tell, e, halfway, rule.radius, clearLine, hurt);
    if (clearLine(tell.origin, point)) {
      sweepTips.set(e, point);
      contact(game, tell, e, point, rule.radius, clearLine, hurt);
    } else {
      sweepTips.delete(e);
    }
  }
  if (e.t <= 0) recover(e, rule.recovery);
  return true;
}
