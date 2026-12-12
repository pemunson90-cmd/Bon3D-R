import {
  DEAD_END_DISCOVERIES, DEAD_END_DISCOVERY_OUTCOMES, DEAD_END_EXISTING_REVISITS,
  DEAD_END_RESIDENT_FINDS, DEAD_END_RESIDENTS, residentLine,
  type DeadEndResidentAnchor, type DiscoveryId, type Placement,
} from '../data/dead-end-region-residents';
import type { Line } from '../data/defs';
import type { Game } from './game';
import { GRADE_CLOCKED, ROOF_TICKETS } from './dead-end-work-rounds';
import { FREIGHT } from './industrial';
import type { Builder, Level } from './level';
import { v3, type V3 } from './math';

interface ResidentPoint {
  readonly pos: V3;
  readonly yaw: number;
}

export type DeadEndResidentPlacement = (anchor: DeadEndResidentAnchor, x: number, z: number) => ResidentPoint | undefined;

type Discovery = typeof DEAD_END_DISCOVERIES[number];
type Observation = Discovery['observations'][number];
type Consider = (pos: V3, range: number, label: string, kind: string, action: () => void) => void;
type ClearLine = (from: V3, to: V3) => boolean;

interface RegisteredObservation {
  readonly point: ResidentPoint;
  readonly observation: Observation;
  readonly discovery: Discovery;
}

const registrations = new WeakMap<Level, readonly RegisteredObservation[]>();
const residentById = new Map(DEAD_END_RESIDENTS.map(resident => [resident.id, resident] as const));

function knows(game: Game, condition: DiscoveryId | 'grade-clocked' | 'roof-tickets' | 'rail' | 'wing' | 'freight' | 'francis' | 'pub-shift' | 'attic-count'): boolean {
  switch (condition) {
    case 'grade-clocked': return game.flags.has(GRADE_CLOCKED);
    case 'roof-tickets': return game.flags.has(ROOF_TICKETS);
    case 'rail': return game.flags.has('rail_unlocked');
    case 'wing': return game.player.caps.has('glide');
    case 'freight': return game.flags.has(FREIGHT);
    case 'francis': return game.defeated.has('francis');
    case 'pub-shift': return game.flags.has('pub_shift_done');
    case 'attic-count': return game.flags.has('attic_inventory_done');
    default: return game.flags.has(DEAD_END_DISCOVERY_OUTCOMES[condition].flag);
  }
}

export function isDeadEndRegionalResident(id: string): boolean {
  return residentById.has(id);
}

/** Called only when a resident is selected by the normal interaction dispatcher. */
export function talkToDeadEndResident(game: Game, id: string): Line[] | undefined {
  const resident = residentById.get(id);
  if (!resident) return undefined;
  const met = id + '_met';
  const firstVisit = !game.flags.has(met);
  const response = resident.responses?.find(([condition]) => knows(game, condition))?.[1];
  const repeated = response ?? (game.player.form === 'torso' ? resident.folded : undefined) ?? resident.again;
  if (!firstVisit) return [residentLine(resident.name, repeated)];
  game.flags.add(met);
  game.save();
  const lines = response ? [...resident.first, response] : resident.first;
  return lines.map(text => residentLine(resident.name, text));
}

export function deadEndExistingResidentRevisit(game: Game, id: string): Line[] {
  if (!registrations.has(game.level)) return [];
  const revisit = DEAD_END_EXISTING_REVISITS[id];
  if (!revisit || !knows(game, revisit[1])) return [];
  return [residentLine(revisit[0], revisit[2])];
}

function observationFlag(discovery: Discovery, observation: Observation): string {
  return 'dead_end_residents_seen_' + discovery.id + '_' + observation.id;
}

/** Capture the local surface and layout once. Durable progress lives in Game.flags. */
export function appendDeadEndResidents(level: Level, b: Builder, place: DeadEndResidentPlacement): string[] {
  if (registrations.has(level)) return [];
  const stops = DEAD_END_DISCOVERIES.flatMap(discovery =>
    discovery.observations.map(observation => ({ discovery, observation })));
  const missing: string[] = [];
  const points = new Map<Placement, ResidentPoint>();
  const resolve = (id: string, at: Placement) => {
    const [anchor, x, z] = at;
    const point = place(anchor, x, z);
    if (point) points.set(at, point);
    else missing.push(id + '@' + anchor);
  };
  for (const resident of DEAD_END_RESIDENTS) resolve(resident.id, resident.at);
  for (const { discovery, observation } of stops) resolve(observationFlag(discovery, observation), observation.at);
  for (const find of DEAD_END_RESIDENT_FINDS) resolve(find.id, find.at);
  if (missing.length) return missing;

  for (const resident of DEAD_END_RESIDENTS) {
    const { pos, yaw } = points.get(resident.at)!;
    level.npcs.push({ id: resident.id, name: resident.name, kind: resident.kind, pos, yaw });
  }
  for (const find of DEAD_END_RESIDENT_FINDS) {
    const { pos } = points.get(find.at)!;
    level.collectibles.push({
      id: find.id, type: 'fragment', optional: true, zone: 'town', pos: v3(pos.x, pos.y + .65, pos.z),
    });
  }

  const registered = stops.map(({ discovery, observation }) => {
    const point = points.get(observation.at)!;
    buildFixture(b, point, observation.fixture, observationFlag(discovery, observation));
    return { discovery, observation, point };
  });
  registrations.set(level, registered);
  return [];
}

function buildFixture(b: Builder, point: ResidentPoint, shape: Observation['fixture'], id: string) {
  const { pos, yaw } = point;
  const add = (part: string, x: number, y: number, z: number, hx: number, hy: number, hz: number, mat: string) => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    b.box(pos.x + x * c + z * s, pos.y + y, pos.z - x * s + z * c, hx, hy, hz, mat, yaw, id + '_' + part).noCam = true;
  };
  switch (shape) {
    case 'fitting':
      add('foot', 0, .11, 0, .54, .11, .32, 'ruin');
      add('iron', -.20, .33, 0, .18, .18, .21, 'iron');
      add('copper', .22, .28, 0, .13, .14, .24, 'copper');
      break;
    case 'stamp':
      add('post', 0, .31, 0, .13, .31, .13, 'iron');
      add('plate', 0, .62, 0, .32, .05, .27, 'copper');
      break;
    case 'sight':
      add('post', 0, .36, 0, .10, .36, .10, 'iron');
      add('beam', 0, .72, 0, .38, .035, .13, 'copper');
      add('left', -.28, .82, 0, .065, .09, .11, 'iron');
      add('right', .28, .82, 0, .065, .09, .11, 'iron');
      break;
    case 'seat':
      add('leg_left', -.31, .22, 0, .085, .22, .24, 'iron');
      add('leg_right', .31, .22, 0, .085, .22, .24, 'iron');
      add('slat', 0, .46, 0, .46, .045, .29, 'plank');
      add('back', 0, .70, -.24, .46, .22, .05, 'plank');
      break;
  }
}

function readObservation(game: Game, { discovery, observation, point }: RegisteredObservation) {
  const unmet = observation.need && !knows(game, observation.need);
  if (unmet) {
    game.say([residentLine(observation.label, observation.need === 'rail'
      ? 'The last return date was crossed out when the line closed. Check the stamp when Francis has the trains running.'
      : 'The bracket is here, but the full sightline is a flying approach. Come back with the Bone Wing to read the high mark.')]);
    return;
  }

  const seen = observationFlag(discovery, observation);
  const lines = [residentLine(observation.label, observation.text)];
  if (!game.flags.has(seen)) {
    game.flags.add(seen);
    const outcome = DEAD_END_DISCOVERY_OUTCOMES[discovery.id];
    if (discovery.observations.every(stop => game.flags.has(observationFlag(discovery, stop)))) {
      game.flags.add(outcome.flag);
      game.sfx('memo', point.pos.x, point.pos.y, point.pos.z);
      lines.push(residentLine(outcome.title, discovery.finished));
    } else {
      game.sfx('lever', point.pos.x, point.pos.y, point.pos.z);
    }
    game.save();
  }
  game.say(lines);
}

/** Use the same blocker query as the normal Game interactions, including active gates. */
export function deadEndDiscoveryInteract(game: Game, consider: Consider, clearLine: ClearLine) {
  const p = game.player;
  if (!p.grounded) return;
  for (const entry of registrations.get(game.level) ?? []) {
    const { pos } = entry.point;
    if (Math.abs(p.pos.y - p.r - pos.y) > .55 || Math.hypot(p.pos.x - pos.x, p.pos.z - pos.z) >= 1.85) continue;
    // Aim at the face toward the reader so a fixture cannot occlude its own inscription.
    const dx = p.pos.x - pos.x, dz = p.pos.z - pos.z;
    const distance = Math.max(.01, Math.hypot(dx, dz));
    const reach = Math.min(distance, .65) / distance;
    if (!clearLine(p.pos, v3(pos.x + dx * reach, pos.y + .97, pos.z + dz * reach))) continue;
    consider(pos, 1.85, entry.observation.label, 'read', () => readObservation(game, entry));
  }
}
