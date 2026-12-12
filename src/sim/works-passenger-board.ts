import { POSTAL_BOARD } from './civic';
import { surfaceBelow } from './colliders';
import type { DoorDef } from './expansion-types';
import type { Game } from './game';
import type { Level } from './level';
import { v3, type V3 } from './math';
import { CENTRAL_HALL } from './necropolis-central-concourse';
import { STATIONS, TERRACE_SPUR, TERRACE_STATION } from './rail';
import { SI_WORKS } from './scareground-industrial';

export interface WorksPassengerLine {
  readonly label: string;
  readonly from: string;
  readonly to: string;
  readonly departure: string;
  readonly returnHint: string;
  readonly available: boolean;
  readonly kind?: 'foot' | 'service';
}

type Route = {
  id: string;
  label: string;
  from: string;
  to: string;
  track: readonly string[];
  alternate?: readonly string[];
  departure: string;
  returnHint: string;
  postal?: boolean;
  permit?: boolean;
};

const TRAIN: readonly Route[] = [
  { id: 'belfry', label: 'Franken Line to the Works', from: 'stationA', to: 'stationB',
    track: ['seg_a', 'seg_direct', 'seg_b'], alternate: ['seg_a', 'seg_scenic', 'seg_b'],
    departure: 'At Dead End Station choose Ride to Belfry Works. Express is left, Scenic Skull Loop right at the fork.',
    returnHint: 'At Belfry Works choose Ride the line. Scenic is left, Express right on the way back.' },
  { id: 'terrace', label: 'Rail Terrace local', from: 'stationA', to: TERRACE_STATION,
    track: ['seg_post', TERRACE_SPUR],
    departure: 'At Dead End Station choose Ride to Rail Terrace. Keep the local route selected at Postal Points.',
    returnHint: 'Board the local at Rail Terrace for Dead End, or walk down North Roof Street.' },
  { id: 'post', label: 'Necropolis night post', from: 'stationA', to: 'central', postal: true,
    track: ['seg_post', 'seg_post_central'],
    departure: 'Use the separate Night Post sign north of the Dead End station platform. Keep the Central route at Postal Points.',
    returnHint: 'At Last Stop Central choose Ride to Dead End at the main platform.' },
  { id: 'crypt', label: 'Financial Crypt train', from: 'central', to: 'crypt', permit: true,
    track: ['seg_crypt'],
    departure: 'At Last Stop Central choose Ride to Financial Crypt after Mabel clears the bridge and signal orders.',
    returnHint: 'Board at the Financial Crypt station for Last Stop Central.' },
  { id: 'fright', label: 'Scareground attraction', from: 'si_entry', to: 'si_unload',
    track: ['si_approach', 'si_fright', 'si_unload_spur'], alternate: ['si_approach', 'si_drop', 'si_unload_spur'],
    departure: 'Board at the striped platform. At the fork choose Exposed Drop left or Covered Fright House right. Both unload together.',
    returnHint: 'At Unloading, board at the shelter to ride back. At the return fork, Covered Fright House is left and Exposed Drop right. The public footpath also goes to the entrance.' },
];

function tracksJoin(level: Level, from: string, to: string, track: readonly string[]) {
  const graph = level.rail;
  let node = STATIONS[from].node;
  for (const id of track) {
    const segment = graph.segs[id];
    if (!segment || !graph.nodes[node]?.segs.includes(id)) return false;
    if (segment.from === node) node = segment.to;
    else if (segment.to === node) node = segment.from;
    else return false;
  }
  return node === STATIONS[to].node;
}

function trainLine(game: Game, route: Route, reverse = false): WorksPassengerLine | undefined {
  const a = STATIONS[route.from], b = STATIONS[route.to];
  if (!a || !b) return;
  const connected = (path: readonly string[]) => tracksJoin(game.level, route.from, route.to, path)
    && tracksJoin(game.level, route.to, route.from, [...path].reverse());
  if (!connected(route.track) || (route.alternate && !connected(route.alternate))) return;
  const from = reverse ? b.name : a.name, to = reverse ? a.name : b.name;
  let available = game.flags.has('rail_unlocked');
  let reason = available ? '' : 'Francis must reopen the railway.';
  if (available && route.permit && !game.flags.has('civic_permit')) {
    available = false; reason = 'Deliver both orders to Mabel first.';
  }
  if (available && route.postal && !reverse && !game.bones.has('legs')) {
    available = false; reason = 'Night Post boarding requires legs.';
  }
  return { label: route.label, from, to, available, departure: available
    ? reverse ? route.returnHint : route.departure : reason,
  returnHint: reverse && route.postal && !game.bones.has('legs') ? 'The separate Dead End Night Post selector requires legs.'
    : reverse ? route.departure : route.returnHint };
}

const DOORS = [
  { id: 'cityPark', out: 'si_in', back: 'si_out', label: 'Scareground public entrance',
    from: 'Financial Crypt', to: 'Scareground / Public Gate',
    outWhere: 'Use the staffed Scareground public entrance on the west side of the Crypt court.',
    backWhere: 'At the park gate use Return to Financial Crypt beside the footpath.' },
  { id: 'yardFitting', out: 'industrial_in', back: 'industrial_out', label: 'Fitting Line public entrance',
    from: 'Francis’s Yard', to: 'Industrial Reanimation / Fitting Line',
    outWhere: 'Use the supplier doorway beside the Industrial sign in Francis’s Yard.',
    backWhere: 'On the Fitting Line loading floor use Return to Francis’s Yard.' },
  { id: 'yardWorks', out: 'industrial_freight', back: 'industrial_freight_back', label: 'Works freight lift',
    from: 'Francis’s Yard', to: 'Belfry Works',
    outWhere: 'Use the repaired freight winch under Works Freight.',
    backWhere: 'At Belfry Works use Ride freight back to Francis, west of the cart stop.' },
  { id: 'fittingSeat', out: 'si_old_factory_in', back: 'si_old_factory_out', label: 'Public production doorway',
    from: 'Industrial Reanimation / Fitting Line', to: 'Industrial Reanimation / Seat Dispatch',
    outWhere: 'At the east end of the Fitting Line use Enter the new production floor.',
    backWhere: 'At Seat Dispatch use Return to the fitting floor, west of the factory arrival.' },
  { id: 'publicSeat', out: 'si_public_factory', back: 'si_public_park', label: 'Seat Dispatch public doorway',
    from: 'Scareground / Unloading Shelter', to: 'Industrial Reanimation / Seat Dispatch',
    outWhere: 'Use Visit seat dispatch east of the unloading shelter. The signed Seat Works Road also goes there on foot.',
    backWhere: 'Use Return to public unloading beside the factory arrival, or take the signed Works Road back.' },
  { id: 'serviceSeat', out: 'si_service_park', back: 'si_service_factory', label: 'Restored dispatch corridor',
    from: 'Scareground / Unloading Shelter', to: 'Industrial Reanimation / Loading Bridge',
    outWhere: 'Use the marked service opening north of the public unloading shelter.',
    backWhere: 'On the factory loading bridge use the restored park corridor. Public Works Road remains open below.' },
  { id: 'highSeat', out: 'si_high_park', back: 'si_high_factory', label: 'Overhead inspection passage',
    from: 'Industrial Reanimation / Inspection Walk', to: 'Scareground / Overhead Return',
    outWhere: 'Use the passage at the inspection rail. Reach the walk from the running extraction fan with Wing.',
    backWhere: 'At the high park deck use Return along the overhead passage. The public gate is below.' },
] as const;

type DoorRoute = typeof DOORS[number];

function doorLine(game: Game, route: DoorRoute, reverse = false): WorksPassengerLine | undefined {
  const out = game.level.doors.find(door => door.id === (reverse ? route.back : route.out));
  const back = game.level.doors.find(door => door.id === (reverse ? route.out : route.back));
  if (!out || !back) return;
  const isOpen = (door: DoorDef) => (!door.needFlag || game.flags.has(door.needFlag))
    && (!door.needCapability || game.player.caps.has(door.needCapability));
  const held = route.id === 'highSeat' ? 'Reach the inspection walk after starting dispatch. Use the public door below.'
    : route.id === 'serviceSeat' ? 'Dispatch must be running. Use the public door or Works Road.'
    : out.hint ?? (out.needFlag === 'rail_unlocked' ? 'Francis must reopen the railway first.' : 'The posted connection is still held.');
  return {
    label: route.label, from: reverse ? route.to : route.from, to: reverse ? route.from : route.to,
    available: isOpen(out), departure: isOpen(out) ? reverse ? route.backWhere : route.outWhere : held,
    returnHint: isOpen(back) ? reverse ? route.outWhere : route.backWhere : 'The far-side connection still has its own posted requirement.',
  };
}

const FOOT: WorksPassengerLine = {
  label: 'Seat Works Road', from: 'Scareground / Unloading Shelter', to: 'Industrial Reanimation / Seat Dispatch',
  available: true, kind: 'foot',
  departure: 'Follow Seat Works Road east of the unloading shelter. The broad shoulder leads down past the sizing bay.',
  returnHint: 'From Seat Dispatch follow Works Road / Unloading down the west grade. The walking route stays open.',
};

export function worksPassengerLines(game: Game, publicGuide = false): WorksPassengerLine[] {
  const passenger: WorksPassengerLine[] = [];
  if (publicGuide && !game.flags.has('rail_unlocked')) return passenger;
  const cityListed = !publicGuide || game.flags.has('civic_permit');
  for (const route of TRAIN) {
    if (!cityListed && route.from !== 'stationA') continue;
    const line = trainLine(game, route);
    if (line) passenger.push(line);
  }
  for (const route of DOORS) {
    if (!cityListed && route.id !== 'yardFitting') continue;
    if (route.id === 'highSeat' && !game.flags.has(SI_WORKS)) continue;
    const line = doorLine(game, route);
    if (line) passenger.push(line);
  }
  if (cityListed && game.level.colliders.some(col => col.id === 'si_dispatch_works_road' && col.on)) passenger.push(FOOT);
  return passenger;
}

type NoticeRow = readonly [id: string, plate: string, reverse?: boolean];
type Notice = {
  id: string;
  title: string;
  mount: V3;
  yaw: number;
  clip: 'post' | 'hanging' | false;
  rows: readonly NoticeRow[];
};

const installedNotices = new WeakMap<Level, Notice[]>();

export function worksPassengerNotices(level: Level): Notice[] {
  const installed = installedNotices.get(level);
  if (installed) return installed;
  const terrace = level.signs.find(s => s.id === 'dead_end_terrace_board')?.pos;
  const postal = v3(POSTAL_BOARD.x - 1.15, POSTAL_BOARD.y, POSTAL_BOARD.z - .55);
  const central = CENTRAL_HALL.platform;
  const notices: Notice[] = [
    { id: 'dead-end', title: 'DEAD END DEPARTURES', mount: postal, yaw: 0, clip: false,
      rows: [['belfry', 'BELFRY WORKS'], ['terrace', 'RAIL TERRACE'], ['post', 'NIGHT POST / CENTRAL']] },
    { id: 'belfry', title: 'BELFRY WORKS', mount: v3(21.4, 14, -46.6), yaw: 0, clip: 'post',
      rows: [['belfry', 'TRAIN / DEAD END', true], ['yardWorks', 'FREIGHT / FRANCIS', true]] },
    { id: 'central', title: 'LAST STOP CENTRAL', mount: v3(central.x - 4.2, .48, central.z - .16), yaw: Math.PI, clip: false,
      rows: [['post', 'TRAIN / DEAD END', true], ['crypt', 'TRAIN / CRYPT']] },
    { id: 'crypt', title: 'FINANCIAL CRYPT', mount: v3(186.1, .48, -58.22), yaw: Math.PI / 2, clip: false,
      rows: [['crypt', 'TRAIN / CENTRAL', true], ['cityPark', 'SCAREGROUND GATE']] },
    { id: 'fright', title: 'FRIGHT BOARDING', mount: v3(2527.2, .03, 237), yaw: 0, clip: false,
      rows: [['fright', 'RIDE / CHOOSE AT FORK'], ['cityPark', 'FOOTPATH / CITY GATE', true]] },
    { id: 'unloading', title: 'UNLOADING SHELTER', mount: v3(2568, 0, 339), yaw: Math.PI / 2, clip: 'hanging',
      rows: [['fright', 'RIDE / FRIGHT BOARDING', true], ['publicSeat', 'PUBLIC / SEAT DISPATCH'], ['serviceSeat', 'DISPATCH CORRIDOR']] },
    { id: 'fitting', title: 'FITTING LINE', mount: v3(640.25, 0, 8.16), yaw: -Math.PI / 2, clip: false,
      rows: [['fittingSeat', 'PUBLIC / SEAT DISPATCH'], ['yardFitting', 'RETURN / FRANCIS', true]] },
    { id: 'seat', title: 'SEAT DISPATCH', mount: v3(2714, 0, 355), yaw: 0, clip: 'hanging',
      rows: [['publicSeat', 'PUBLIC / UNLOADING', true], ['fittingSeat', 'RETURN / FITTING LINE', true], ['serviceSeat', 'DISPATCH CORRIDOR', true]] },
  ];
  if (terrace) notices.push({ id: 'terrace', title: 'RAIL TERRACE', mount: terrace, yaw: 0, clip: 'post',
    rows: [['terrace', 'LOCAL / DEAD END', true]] });
  const grounded = notices.filter(n => surfaceBelow(level.colliders, n.mount.x, n.mount.y + .12, n.mount.z, .55) !== null);
  installedNotices.set(level, grounded);
  return grounded;
}

export function worksPassengerNoticeLines(game: Game, rows: readonly NoticeRow[]) {
  return rows.map(([id, plate, reverse]) => {
    const train = TRAIN.find(r => r.id === id);
    const door = DOORS.find(r => r.id === id);
    const line = train ? trainLine(game, train, reverse) : door ? doorLine(game, door, reverse) : undefined;
    return { plate, line };
  });
}

type Consider = (p: V3, range: number, label: string, kind: string, act: () => void) => void;
type ClearLine = (a: V3, b: V3) => boolean;
export function worksPassengerBoardInteract(game: Game, consider: Consider, clear: ClearLine) {
  const p = game.player;
  if (!p.grounded) return;
  for (const notice of worksPassengerNotices(game.level)) {
    const { mount, yaw, rows, title } = notice;
    const x = mount.x + Math.sin(yaw), z = mount.z + Math.cos(yaw);
    if (Math.hypot(x - p.pos.x, z - p.pos.z) >= 1.28 || Math.abs(p.pos.y - p.r - mount.y) > .78) continue;
    if (!clear(p.pos, v3(x, mount.y + .60, z))) continue;
    consider(v3(x, mount.y, z), 1.28, 'Read passenger board', 'read', () => {
      const lines = worksPassengerNoticeLines(game, rows).flatMap(({ plate, line }) =>
        line ? [{ who: title, text: plate + '\n' + line.departure }] : []);
      if (notice.id === 'unloading') lines.push({ who: title, text: 'For the city, walk back to the public gate. For Seat Dispatch on foot, follow Seat Works Road east.' });
      if (notice.id === 'seat') lines.push({ who: title, text: FOOT.returnHint });
      if (lines.length) game.say(lines);
    });
  }
}
