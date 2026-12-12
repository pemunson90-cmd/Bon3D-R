import { surfaceBelow } from './colliders';
import type { DoorDef } from './expansion-types';
import type { Game } from './game';
import type { Builder, Level } from './level';
import { v3, type V3 } from './math';

type PassengerKind = 'ferry' | 'lift' | 'sled' | 'tow';

const ROUTES = {
  ck_arrive: {
    kind: 'ferry', from: 'Last Stop Central', to: 'Dead Sea Resort',
    departure: 'Use the guest launch post west of Central, or board from the moored launch.',
    returnHint: 'The return launch boards at the Resort guest landing. From there, follow the shore east to the hotel and public cliff road.',
  },
  ck_depart: {
    kind: 'ferry', from: 'Resort Guest Landing', to: 'Last Stop Central',
    departure: 'Use the post beside the arrival deck, or the moored launch at the far end of the pier.',
    returnHint: 'At Central, the quay footway leads back to the concourse. For Bone Appetit on this shore, walk east past the hotel and take the public cliff road.',
  },
  ck_guest_up: {
    kind: 'lift', from: 'Resort Guest Shore', to: 'Bone Appetit',
    departure: 'Board at the lower lift wheel inland from the guest landing.',
    returnHint: 'The down lift boards at the Bone Appetit court wheel. On foot, take the public cliff road by the hotel for the climb or return.',
  },
  ck_guest_down: {
    kind: 'lift', from: 'Bone Appetit Court', to: 'Resort Guest Shore',
    departure: 'Board beside the upper lift wheel on the court edge.',
    returnHint: 'The lower wheel takes guests back up. On foot, descend the public cliff road from the west end of the court.',
  },
  hn_in: {
    kind: 'sled', from: 'Financial Crypt', to: 'Bone Chilling Heights',
    departure: 'Use the thaw sled post on the street side of the Financial Crypt platform.',
    returnHint: 'The city return is beside the Thaw Shelter. From there the broad snow ridge climbs, and the packed grade east reaches the De Nile inlet.',
  },
  hn_city_return: {
    kind: 'sled', from: 'Thaw Shelter', to: 'Financial Crypt',
    departure: 'Use the city sled on the west side of the shelter turnout.',
    returnHint: 'For the summit on foot, climb the broad white ridge. To walk to the De Nile inlet, take the packed grade east. The blue chute descends from the summit.',
  },
  hn_shelter_tow: {
    kind: 'tow', from: 'Thaw Shelter', to: 'Dry Cave Ridge',
    departure: 'Board the shelter tow beside the lower turnout.',
    returnHint: 'The broad ridge footpath leads down to the shelter. The tow leaves from the lower turnout.',
  },
  hn_tray_tow: {
    kind: 'tow', from: 'Tray Runout', to: 'Tray Dispatch Summit',
    departure: 'Use the empty-tray tow beside the De Nile runout.',
    returnHint: 'On foot, take the packed grade west to the Thaw Shelter and climb the broad white ridge. The blue chute only descends from the summit.',
  },
} as const satisfies Record<string, { kind: PassengerKind; from: string; to: string; departure: string; returnHint: string }>;

export type CoastHeightsPassengerLineId = keyof typeof ROUTES;
export interface CoastHeightsPassengerLine {
  readonly id: CoastHeightsPassengerLineId;
  readonly kind: PassengerKind;
  readonly label: string;
  readonly from: string;
  readonly to: string;
  readonly departure: string;
  readonly returnHint: string;
  readonly available: boolean;
  readonly heldReason?: string;
  readonly fromAt: V3;
  readonly toAt: V3;
}
type PassengerAccess = Pick<Level, 'doors'>;
type PassengerFlags = ReadonlySet<string>;
export type CoastHeightsPassengerGame = {
  readonly level: PassengerAccess;
  readonly flags: PassengerFlags;
  readonly player: { readonly caps: PassengerFlags };
};

export function coastHeightsPassengerLine(
  game: CoastHeightsPassengerGame, id: CoastHeightsPassengerLineId,
): CoastHeightsPassengerLine | undefined {
  const door = game.level.doors.find(d => d.id === id);
  if (!door) return;
  const route = ROUTES[id];
  const available = (!door.needFlag || game.flags.has(door.needFlag))
    && (!door.needCapability || game.player.caps.has(door.needCapability));
  return { ...route, id, label: door.label, fromAt: door.at, toAt: door.to, available,
    heldReason: available ? undefined : door.hint ?? 'Service is held.' };
}

export function coastHeightsPassengerGuide(game: CoastHeightsPassengerGame): CoastHeightsPassengerLine[] {
  const lines: CoastHeightsPassengerLine[] = [];
  for (const id of Object.keys(ROUTES) as CoastHeightsPassengerLineId[]) {
    const line = coastHeightsPassengerLine(game, id);
    if (line) lines.push(line);
  }
  return lines;
}

export const PASSENGER_BOARD_SIZE = { width: 2.24, height: 1.30, centerY: 1.52, legX: .91, depth: .13 } as const;
const SITES = [
  { primary: 'ck_arrive', offset: [-1.86, 2.82], yaw: Math.PI / 2, footer: 'FOOT: CENTRAL CONCOURSE' },
  { primary: 'ck_depart', offset: [-2.25, 2.84], yaw: Math.PI / 2, footer: 'FOOT: HOTEL / CLIFF ROAD' },
  { primary: 'ck_guest_up', offset: [-3.04, -.37], yaw: 0, footer: 'FOOT: PUBLIC CLIFF ROAD' },
  { primary: 'ck_guest_down', offset: [3.30, 2.11], yaw: Math.PI, footer: 'FOOT: PUBLIC CLIFF ROAD' },
  { primary: 'hn_in', offset: [-2.35, -2.50], yaw: 0, footer: 'AT HEIGHTS: RIDGE UP / CHUTE DOWN' },
  { primary: 'hn_city_return', secondary: 'hn_shelter_tow', offset: [-.91, 2.90], yaw: Math.PI / 2, footer: 'FOOT: WHITE RIDGE / EAST GRADE' },
  { primary: 'hn_tray_tow', offset: [-2.65, -.96], yaw: Math.PI, footer: 'FOOT: WEST TO THAW SHELTER' },
] as const satisfies readonly {
  primary: CoastHeightsPassengerLineId; secondary?: CoastHeightsPassengerLineId;
  offset: readonly [number, number]; yaw: number; footer: string;
}[];

export interface CoastHeightsPassengerBoard {
  readonly primary: CoastHeightsPassengerLineId;
  readonly secondary?: CoastHeightsPassengerLineId;
  readonly pos: V3;
  readonly readAt: V3;
  readonly yaw: number;
  readonly footer: string;
}
const installed = new WeakMap<Level, CoastHeightsPassengerBoard[]>();
export const coastHeightsPassengerBoards = (level: Level): readonly CoastHeightsPassengerBoard[] =>
  installed.get(level) ?? [];

function sitePosition(level: Level, door: DoorDef, dx: number, dz: number) {
  const x = door.at.x + dx, z = door.at.z + dz;
  const y = surfaceBelow(level.colliders, x, door.at.y + .52, z, 1.07);
  return y === null ? undefined : v3(x, y, z);
}

export function appendCoastHeightsPassengerBoards(level: Level, b: Builder) {
  if (installed.has(level)) return;
  const boards: CoastHeightsPassengerBoard[] = [];
  for (const site of SITES) {
    const door = level.doors.find(d => d.id === site.primary);
    if (!door) continue;
    const pos = sitePosition(level, door, site.offset[0], site.offset[1]);
    if (!pos) continue;
    const { yaw } = site, nx = Math.sin(yaw), nz = Math.cos(yaw);
    const readAt = sitePosition(level, door, site.offset[0] + nx * 1.03, site.offset[1] + nz * 1.03);
    if (!readAt || Math.abs(pos.y - readAt.y) > .37) continue;
    const secondary = 'secondary' in site && level.doors.some(d => d.id === site.secondary) ? site.secondary : undefined;
    boards.push({ primary: site.primary, secondary, pos, readAt, yaw, footer: site.footer });
    for (const side of [-1, 1]) {
      b.box(pos.x + nz * side * PASSENGER_BOARD_SIZE.legX, pos.y + .55,
        pos.z - nx * side * PASSENGER_BOARD_SIZE.legX, .074, .60, .09, 'iron', yaw,
        'passenger_panel_' + site.primary + '_leg_' + side).hidden = true;
    }
    const size = PASSENGER_BOARD_SIZE;
    b.box(pos.x, pos.y + size.centerY, pos.z, size.width / 2, size.height / 2, size.depth / 2,
      'wood', yaw, 'passenger_panel_' + site.primary + '_face').hidden = true;
  }
  installed.set(level, boards);
}

type Consider = (pos: V3, range: number, label: string, kind: string, act: () => void) => void;
export function coastHeightsPassengerBoardInteract(game: Game, consider: Consider, clearLine: (a: V3, b: V3) => boolean) {
  const p = game.player;
  if (!p.grounded) return;
  for (const board of coastHeightsPassengerBoards(game.level)) {
    const at = board.readAt;
    if (Math.abs(p.pos.y - p.r - at.y) > .50 || Math.hypot(p.pos.x - at.x, p.pos.z - at.z) >= 1.08) continue;
    if (!clearLine(p.pos, v3(at.x, at.y + .58, at.z))) continue;
    consider(at, 1.08, 'Read passenger board', 'read', () => {
      const main = coastHeightsPassengerLine(game, board.primary);
      if (!main) return;
      const secondary = board.secondary ? coastHeightsPassengerLine(game, board.secondary) : undefined;
      const who = 'Passenger board';
      const text = (line: CoastHeightsPassengerLine) =>
        line.from + ' to ' + line.to + '. ' + (line.heldReason ?? line.departure);
      game.say([
        { who, text: text(main) },
        { who, text: main.returnHint },
        ...(secondary ? [{ who, text: text(secondary) }] : []),
      ]);
    });
  }
}
