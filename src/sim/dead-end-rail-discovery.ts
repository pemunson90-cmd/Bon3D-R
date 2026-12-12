import type { Line } from '../data/defs';
import { deadEndLotPoint } from './dead-end-region-buildings';
import { DEAD_END_LOTS } from './dead-end-region-buildings-sites';
import type { Game } from './game';
import type { Builder, Level } from './level';
import { v3, type V3 } from './math';

export const RAIL_DISCOVERY = {
  read: 'dead_end_rail_discovery_claim_read',
  carrying: 'dead_end_rail_discovery_case_in_hand',
  returned: 'dead_end_rail_discovery_case_returned',
  title: 'Reunited the blue-strapped case with its claim',
} as const;

const clerk = 'Booking clerk';
const clerkId = 'dead_end_resident_booking_clerk';

export type RailDiscoveryStage = 'shelf' | 'carrying' | 'returned';

export function railDiscoveryStage(flags: ReadonlySet<string>): RailDiscoveryStage {
  if (flags.has(RAIL_DISCOVERY.returned)) return 'returned';
  if (flags.has(RAIL_DISCOVERY.carrying)) return 'carrying';
  return 'shelf';
}

const railLot = DEAD_END_LOTS.rail;
const at = (x: number, y: number, z: number) => deadEndLotPoint(railLot, [x, y, z]);
export const RAIL_DISCOVERY_LAYOUT = {
  yaw: railLot.yaw,
  shelf: at(-16.37, .42, -6.75),
  correct: at(-15.48, .84, -6.75),
  wrong: at(-17.27, .84, -6.75),
  claim: at(11.38, 1.23, -12.40),
  counter: at(15.62, 1.23, -12.37),
  counterClaim: at(11.38, 0, -11.17),
  counterReturn: at(15.62, 0, -11.17),
  shelfClaim: at(-15.48, 0, -5.92),
  shelfWrong: at(-17.27, 0, -5.92),
} as const;

const registered = new WeakSet<Level>();

/** Append after the existing rail lot. The shelves sit on the two buildings' common floor datum. */
export function appendDeadEndRailDiscovery(level: Level, b: Builder) {
  if (registered.has(level)) return;
  const { shelf, yaw } = RAIL_DISCOVERY_LAYOUT;
  b.box(shelf.x, shelf.y, shelf.z, 1.71, .42, .47, 'plank', yaw, 'dead_end_rail_discovery_shelf');
  registered.add(level);
}

type Consider = (pos: V3, range: number, label: string, kind: string, action: () => void) => void;
type ClearLine = (a: V3, b: V3) => boolean;

export function deadEndRailDiscoveryInteract(game: Game, consider: Consider, clearLine: ClearLine) {
  if (!registered.has(game.level) || !game.player.grounded || game.activity) return;
  const { flags, player } = game;
  const p = RAIL_DISCOVERY_LAYOUT;
  const stage = railDiscoveryStage(flags);
  const read = flags.has(RAIL_DISCOVERY.read);
  const offer = (point: V3, target: V3, label: string, kind: 'read' | 'lever', action: () => void) => {
    if (Math.abs(player.pos.y - player.r - point.y) > .50
        || Math.hypot(player.pos.x - point.x, player.pos.z - point.z) >= 1.48) return;
    const reach = v3(player.pos.x, player.pos.y + (player.form === 'upright' ? .55 : .23), player.pos.z);
    if (!clearLine(reach, v3(target.x, target.y + .32, target.z))) return;
    consider(point, 1.48, label, kind, action);
  };
  offer(p.counterClaim, p.counterClaim, 'Read the open luggage claim', 'read', () => {
    if (!read) {
      flags.add(RAIL_DISCOVERY.read);
      game.save();
    }
    game.say([{ who: 'Luggage claim', text: 'One short case. Blue strap through the handle. Front right corner missing its brass shoe. Mislaid piled it with a look-alike.' },
      { who: clerk, text: stage === 'returned' ? 'The owner can collect it here. His claim is clipped to the handle.'
        : 'Put it here once you recognize it. The owner asked me to check the corner. He can do the rest of the worrying himself.' }]);
  });
  offer(p.shelfWrong, p.wrong, 'Inspect the brass-cornered case', 'read', () => {
    game.say([{ who: 'Mislaid Luggage', text: stage === 'shelf'
      ? 'Brown strap. All four brass shoes still on. The other case has blue cloth through the handle.'
      : 'Brown strap. All four brass shoes still on. This case is still waiting for its own claim.' }]);
  });
  if (stage === 'shelf') {
    offer(p.shelfClaim, p.correct, read ? 'Lift the case matching the claim' : 'Inspect the blue-strapped case', read ? 'lever' : 'read', () => {
      if (!read) {
        game.say([{ who: 'Mislaid Luggage', text: 'Blue cloth through the handle. The front right corner is bare wood. The owner’s description should be in the booking hall.' }]);
        return;
      }
      flags.add(RAIL_DISCOVERY.carrying);
      game.sfx('lever', p.correct.x, p.correct.y, p.correct.z);
      game.save();
      game.toast('Case recognized. Carry it to the booking counter.');
    });
  }
  if (stage === 'carrying') {
    offer(p.counterReturn, p.counterReturn, 'Set the matched case on the counter', 'lever', () => {
      flags.delete(RAIL_DISCOVERY.carrying);
      flags.add(RAIL_DISCOVERY.returned);
      game.sfx('unlock', p.counter.x, p.counter.y, p.counter.z);
      game.save();
      game.say([{ who: clerk, text: 'Bare corner, blue strap. That’s the one. I’ll clip the claim to it so he only has to describe it once.' }]);
    });
  } else if (stage === 'returned') {
    offer(p.counterReturn, p.counterReturn, 'Inspect the case ready for collection', 'read', () => {
      game.say([{ who: 'Booking counter', text: 'The claim is clipped to the handle. The shelf in Mislaid has an empty space where this case sat.' }]);
    });
  }
}

export function deadEndRailDiscoveryLines(game: Game, id: string): Line[] {
  if (id !== clerkId || !registered.has(game.level)) return [];
  const stage = railDiscoveryStage(game.flags);
  if (stage === 'returned') return [{ who: clerk, text: 'The case can wait here. It’s got a claim attached now, so at least it knows why it’s waiting.' }];
  if (stage === 'carrying') return [{ who: clerk, text: 'There’s room on the counter. Set the case where I can see the bare corner.' }];
  return [{ who: clerk, text: 'The little stand on the counter has a sketch of a case somebody left on the line. Look at it before you choose one out of Mislaid.' }];
}
