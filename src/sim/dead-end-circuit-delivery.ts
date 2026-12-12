import type { Game } from './game';
import { v3, type V3 } from './math';
import { circuitSites, type CircuitSites } from './dead-end-circuit';

export const WEDGE_TITLE = 'Fit the lower weir wedge';

export const WEDGE = {
  taken: 'dead_end_wedge_taken',
  sized: 'dead_end_wedge_sized',
  seated: 'dead_end_wedge_seated',
  railShoe: 'dead_end_wedge_read_rail_shoe',
  gaugeHood: 'dead_end_wedge_read_gauge_hood',
} as const;

export type WedgeStage = 'market' | 'rough' | 'sized' | 'seated';
export function wedgeStage(flags: ReadonlySet<string>): WedgeStage {
  if (flags.has(WEDGE.seated)) return 'seated';
  if (flags.has(WEDGE.sized)) return 'sized';
  return flags.has(WEDGE.taken) ? 'rough' : 'market';
}

/** Finish writes are monotonic. Save reads from earlier campaigns have an untouched stand. */
export function advanceWedge(flags: Set<string>, stage: Exclude<WedgeStage, 'market'>): boolean {
  const expected = { rough: 'market', sized: 'rough', seated: 'sized' } as const;
  if (wedgeStage(flags) !== expected[stage]) return false;
  flags.add({ rough: WEDGE.taken, sized: WEDGE.sized, seated: WEDGE.seated }[stage]);
  return true;
}

type Consider = (pos: V3, range: number, label: string, kind: string, action: () => void) => void;
type ClearLine = (from: V3, to: V3) => boolean;

export function deadEndCircuitInteract(game: Game, consider: Consider, clearLine: ClearLine) {
  const sites = circuitSites(game.level);
  const p = game.player;
  if (!sites || !p.grounded || game.activity || game.zone !== 'town') return;
  const { points } = sites;
  const stage = wedgeStage(game.flags);
  const offer = (key: keyof CircuitSites['points'], label: string, kind: 'read' | 'lever', action: () => void) => {
    const spot = points[key];
    const range = key === 'crawlRead' ? .94 : 1.36;
    if (Math.hypot(p.pos.x - spot.x, p.pos.z - spot.z) >= range || Math.abs(p.pos.y - p.r - spot.y) > .43) return;
    const eye = v3(p.pos.x, p.pos.y + (p.form === 'upright' ? .57 : .12), p.pos.z);
    if (!clearLine(eye, v3(spot.x, spot.y + .32, spot.z))) return;
    consider(spot, range, label, kind, action);
  };
  const update = (next: Exclude<WedgeStage, 'market'>, spot: V3, text: string) => {
    if (!advanceWedge(game.flags, next)) return;
    game.sfx(next === 'seated' ? 'unlock' : 'lever', spot.x, spot.y, spot.z);
    game.save();
    game.toast(text);
  };
  const read = (who: string, text: string) => game.say([{ who, text }]);
  if (stage === 'market') {
    offer('marketLoad', 'Take the rough gate wedge', 'lever', () => {
      update('rough', points.marketShelf, 'Take the wedge to the fitting cradle below Rail Terrace.');
    });
  }
  offer('railTry', stage === 'rough' ? 'Try the wedge in the cradle' : 'Read the fitting cradle', stage === 'rough' ? 'lever' : 'read', () => {
    if (stage === 'rough') {
      update('sized', points.railCradle, 'The cradle scratched a line along the flat face. Take the wedge to the lower weir.');
    } else {
      read('Fitting cradle', 'The jaws scratch the flat side of a wedge that fits. The far jaw is higher so it leaves the ramp face alone.');
    }
  });
  offer('railShoe', 'Read the old buffer shoe', 'read', () => {
    if (!game.flags.has(WEDGE.railShoe)) {
      game.flags.add(WEDGE.railShoe);
      game.save();
    }
    read('Buffer shoe', 'The scraped edge points south. Loaded barrows used the lower walk to Station Cart Street. The steep old lip went up to the passenger platform.');
  });
  offer('gaugeRead', 'Compare the two gauge notches', 'read', () => {
    read('Gauge shelter', 'The large notch is where a wedge sits while somebody measures it. At the working rack the flat side rests against the bar. The tapered face goes out.');
  });
  if (p.form === 'torso') {
    offer('crawlRead', 'Read the chalk under the hood', 'read', () => {
      if (!game.flags.has(WEDGE.gaugeHood)) {
        game.flags.add(WEDGE.gaugeHood);
        game.save();
      }
      read('Gauge chalk', 'FLAT TO IRON. A small arrow points to the west shelter door and the foot walk. Both ends of the hood are open.');
    });
  }
  offer('weirSeat', {
    market: 'Inspect the empty flat seat', rough: 'Try the rough wedge at the seat',
    sized: 'Seat the marked wedge flat side in', seated: 'Check the fitted wedge',
  }[stage], stage === 'sized' ? 'lever' : 'read', () => {
    if (stage === 'sized') {
      update('seated', points.weirFixture, 'The witness line sits flush. The dry rack has its replacement wedge.');
    } else {
      read('Dry rack', stage === 'seated' ? 'The witness line is flush with the iron. The wedge is staying put.'
        : stage === 'rough' ? 'The blank wedge rocks on this seat. Try the fitting cradle at Rail Terrace first.'
        : 'One flat seat is empty. The market lays out the replacement spares.');
    }
  });
  if (stage === 'rough' || stage === 'sized') {
    offer('weirSteep', 'Try the tapered face against the bar', 'read', () => {
      read('Spare gauge notch', 'The steep face tips away from the bar. Keep the wedge and try the flat seat at the left rack.');
    });
  }
}

export function deadEndCircuitResidentLines(game: Game, resident: string): { who: string; text: string }[] {
  if (!circuitSites(game.level)) return [];
  const stage = wedgeStage(game.flags);
  if (resident === 'dead_end_resident_key_cutter') {
    if (stage === 'seated') return [{ who: 'Key cutter', text: 'Good. That rack took a wedge and somebody finally brought the right side of it.' }];
    if (stage === 'rough') return [{ who: 'Key cutter', text: 'The fitting apron is down from the passenger platform. Leave the blank edge for the cradle to mark.' }];
    return [];
  }
  if (resident === 'dead_end_resident_siding_checker' && game.flags.has(WEDGE.sized)) {
    return [{ who: 'Siding checker', text: stage === 'seated'
      ? 'Tell the pump keeper the cradle is clear for another wedge when he needs one.'
      : 'Follow the scratch, not the taper. You can see how it sits from the little shelter at River Steps.' }];
  }
  if (resident === 'dead_end_resident_pump_keeper' && stage === 'seated') {
    return [{ who: 'Pump keeper', text: game.flags.has(WEDGE.gaugeHood)
      ? 'You read the underside? I wrote that on my back. It seemed easier than taking the hood apart.'
      : 'The spare is in the rack where anybody can find it. I can set the gate without sending someone back to the market.' }];
  }
  return [];
}
