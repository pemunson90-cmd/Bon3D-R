import {
  DEAD_END_RETURN_ACTS as ACTS, DEAD_END_REVISIT_OUTCOMES as DONE, DEAD_END_REVISIT_POINTS as P,
  DEAD_END_REVISIT_STEPS as STEPS,
} from '../data/dead-end-active-revisits';
import { DEAD_END_DISCOVERY_OUTCOMES } from '../data/dead-end-region-residents';
import type { Line } from '../data/defs';
import { deadEndAt } from './dead-end-region-terrain-anchors';
import { deadEndTerrainHeight } from './dead-end-region-terrain';
import type { Game } from './game';
import type { Builder, Level } from './level';
import { v3, type V3 } from './math';

type Consider = (pos: V3, range: number, label: string, kind: string, action: () => void) => void;
type ClearLine = (from: V3, to: V3) => boolean;
type Act = keyof typeof ACTS;

interface RevisitLayout {
  readonly queueLever: V3;
  readonly waiting: readonly V3[];
  readonly queued: readonly V3[];
  readonly stockDesk: V3;
  readonly stockClip: V3;
  readonly matRoll: V3;
  readonly landing: V3;
  readonly pumpTags: V3;
  readonly weirTags: V3;
}

const layouts = new WeakMap<Level, RevisitLayout>();

export function deadEndRevisitLayout(level: Level): RevisitLayout | undefined {
  return layouts.get(level);
}

/** Run after the installed Dead End terrain and other district floors have been appended. */
export function appendDeadEndActiveRevisits(level: Level, b: Builder) {
  if (layouts.has(level)) return;
  const y = (x: number, z: number, y0 = 0) => deadEndTerrainHeight(x, z, level) ?? y0;
  const ground = ([x, z]: readonly [number, number]) => v3(x, y(x, z), z);
  const [x, z] = P.landing;
  const [halfX, halfZ] = P.landingHalf;
  const top = Math.max(y(x, z), y(x - halfX, z - halfZ), y(x + halfX, z - halfZ),
    y(x - halfX, z + halfZ), y(x + halfX, z + halfZ)) + .055;
  const layout = {
    queueLever: ground(P.queueLever), waiting: P.passengersWaiting.map(ground), queued: P.passengersInLine.map(ground),
    stockDesk: v3(P.stockDesk[0], 0, P.stockDesk[1]), stockClip: ground(P.stockClip),
    matRoll: ground(P.matRoll), landing: v3(x, top, z),
    pumpTags: deadEndAt('pumpYard', P.pumpTags[0], 0, P.pumpTags[1]),
    weirTags: deadEndAt('lowerWeir', P.weirTags[0], 0, P.weirTags[1]),
  };
  for (const point of [layout.pumpTags, layout.weirTags]) point.y = y(point.x, point.z, point.y);
  b.floor(x - halfX, z - halfZ, x + halfX, z + halfZ, top, .25, 'stone').id = 'dead_end_revisit_landing_stones';

  const stand = (id: string, point: V3, hx: number, hz: number, height: number, mat: string) => {
    b.box(point.x, point.y + height / 2, point.z, hx, height / 2, hz, mat, 0, id).noCam = true;
  };
  stand('dead_end_revisit_signal_stand', layout.queueLever, .10, .12, .86, 'iron');
  stand('dead_end_revisit_stock_desk', layout.stockDesk, .39, .26, .66, 'plank');
  stand('dead_end_revisit_pump_tag_bracket', layout.pumpTags, .26, .16, .60, 'iron');
  stand('dead_end_revisit_weir_tag_bracket', layout.weirTags, .26, .16, .60, 'iron');
  layouts.set(level, layout);
}

export function deadEndActiveRevisitInteract(game: Game, consider: Consider, clearLine: ClearLine) {
  const layout = deadEndRevisitLayout(game.level);
  const { player: p, flags } = game;
  if (!layout || !p.grounded || game.activity) return;
  function offer(point: V3, act: Act, apply?: () => void) {
    if (Math.abs(p.pos.y - p.r - point.y) > .5 || Math.hypot(p.pos.x - point.x, p.pos.z - point.z) >= 1.55) return;
    if (!clearLine(p.pos, v3(point.x, point.y + .96, point.z))) return;
    const { label, speech } = ACTS[act];
    consider(point, 1.55, label, apply ? 'lever' : 'read', () => {
      if (apply) {
        apply();
        game.sfx('lever', point.x, point.y, point.z);
        game.save();
      }
      game.say([...speech]);
    });
  }
  if (flags.has('rail_unlocked') && !flags.has(DONE.queue.flag)) {
    offer(layout.queueLever, 'queue', () => flags.add(DONE.queue.flag));
  }
  if (flags.has('pub_shift_done') && !flags.has(DONE.stock.flag)) {
    if (flags.has(STEPS.stockInPocket)) offer(layout.stockClip, 'stockClip', () => flags.add(DONE.stock.flag));
    else offer(layout.stockDesk, 'stockPickup', () => flags.add(STEPS.stockInPocket));
  }
  if (p.caps.has('glide') && !flags.has(STEPS.matUnrolled)) {
    offer(layout.matRoll, 'mat', () => flags.add(STEPS.matUnrolled));
  }
  if (flags.has(DEAD_END_DISCOVERY_OUTCOMES.washwater.flag)) {
    if (!flags.has(STEPS.pumpTagged)) offer(layout.pumpTags, 'outlets', () => flags.add(STEPS.pumpTagged));
    else if (!flags.has(DONE.outlets.flag)) offer(layout.weirTags, 'weirFit', () => flags.add(DONE.outlets.flag));
    else offer(layout.weirTags, 'outletRead');
  }
}

/** Observe the landing in the same simulation step that advanced Player. */
export function observeDeadEndRevisitLanding(game: Game) {
  const { player: p, flags } = game;
  if (!p.grounded || p.form !== 'upright' || game.activity
      || !flags.has(STEPS.matUnrolled) || flags.has(DONE.landing.flag)) return;
  const target = deadEndRevisitLayout(game.level)?.landing;
  if (!target) return;
  const [halfX, halfZ] = P.landingHalf;
  if (Math.abs(p.pos.x - target.x) > halfX - .10 || Math.abs(p.pos.z - target.z) > halfZ - .10
      || Math.abs(p.pos.y - p.r - target.y) > .16) return;
  flags.add(DONE.landing.flag);
  game.sfx('memo', target.x, target.y, target.z);
  game.save();
  game.toast('Dry landing. Overdraft has his answer.');
}

export function deadEndActiveRevisitLines(game: Game, id: string): Line[] {
  if (!layouts.has(game.level)) return [];
  const flags = game.flags;
  switch (id) {
    case 'gourdon':
      if (flags.has(DONE.queue.flag)) return [{ who: 'Gourdon', text: "They've left room to board. Now they can argue about whose turn it is where it doesn't matter." }];
      if (flags.has('rail_unlocked')) return [{ who: 'Gourdon', text: "Passengers again. Turn the low arrow by the queue, would you? They're waiting on the wrong side of it." }];
      break;
    case 'tapster':
      if (flags.has(STEPS.stockInPocket) && !flags.has(DONE.stock.flag))
        return [{ who: 'Tapster', text: 'The signed slip goes in the clip by Barb. If a barrel comes through, let it go first.' }];
      break;
    case 'barb':
      if (flags.has(DONE.stock.flag)) return [{ who: 'Barb', text: 'That count is still up. Two customers read it and one put his glasses on. Best shift we’ve had.' }];
      if (flags.has(STEPS.stockInPocket)) return [{ who: 'Barb', text: "Your count goes in the empty clip to my left. The wind's been reading it long enough." }];
      if (flags.has('pub_shift_done')) return [{ who: 'Barb', text: 'Tapster signed your count. It is on the low desk in the stockroom if you want it kept.' }];
      break;
    case 'overdraft':
      if (flags.has(DONE.landing.flag)) return [{ who: 'Count Overdraft', text: "Dry as a bone. Sorry. Keep using the mat, although I'd prefer you brought the same number of feet every time." }];
      if (flags.has(STEPS.matUnrolled)) return [{ who: 'Count Overdraft', text: 'Land on the middle of the canvas with your wings still out. Come in along the dry side.' }];
      if (game.player.caps.has('glide')) return [{ who: 'Count Overdraft', text: 'I have canvas by my bench. If you can land on it without touching the water, I can stop paying to have the ripples redrawn.' }];
      break;
    case 'dead_end_resident_pump_keeper':
      if (flags.has(DONE.outlets.flag)) return [{ who: 'Pump keeper', text: 'Same tags at both ends. The fellow at the weir left the right spanner this time.' }];
      if (flags.has(STEPS.pumpTagged)) return [{ who: 'Pump keeper', text: 'The matching tags are in the low plate at the weir. Fit them the same way and we can call it done.' }];
      if (flags.has(DEAD_END_DISCOVERY_OUTCOMES.washwater.flag))
        return [{ who: 'Pump keeper', text: "I've a round tag and a strip under the pump bracket. Since you’ve seen both pipes, would you set them straight?" }];
      break;
  }
  return [];
}
