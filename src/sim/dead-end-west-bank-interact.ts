import type { Game } from './game';
import { v3, type V3 } from './math';
import { deadEndWestBankSites } from './dead-end-west-bank';

export const WEST_BANK_POSTED = 'dead_end_west_bank_detour_posted';
export const WEST_BANK_TITLE = 'Posted the western bank detour';

type Consider = (pos: V3, range: number, label: string, kind: string, action: () => void) => void;
type ClearLine = (from: V3, to: V3) => boolean;

export function deadEndWestBankInteract(game: Game, consider: Consider, clearLine: ClearLine) {
  const sites = deadEndWestBankSites(game.level);
  const p = game.player;
  if (!sites || game.zone !== 'town' || !p.grounded || game.activity) return;

  const posted = game.flags.has(WEST_BANK_POSTED);
  const offer = (point: V3, label: string, kind: 'read' | 'lever', action: () => void) => {
    if (Math.abs(p.pos.y - p.r - point.y) > .48 || Math.hypot(p.pos.x - point.x, p.pos.z - point.z) >= 1.35) return;
    if (!clearLine(v3(p.pos.x, p.pos.y + (p.form === 'upright' ? .51 : .16), p.pos.z),
      v3(point.x, point.y + .33, point.z))) return;
    consider(point, 1.35, label, kind, action);
  };

  offer(sites.notice, posted ? 'Read the spare route diagram' : 'Put out the detour slats', posted ? 'read' : 'lever', () => {
    if (game.flags.has(WEST_BANK_POSTED)) {
      game.say([{ who: 'Maintenance diagram', text: 'West Wash on the left. Pump on the north branch. Drain Court past the south pavers. The east roof edge looks down onto the pale catch deck.' }]);
      return;
    }
    game.flags.add(WEST_BANK_POSTED);
    game.sfx('lever', sites.bench.x, sites.bench.y, sites.bench.z);
    game.save();
    game.say([{ who: 'Maintenance diagram', text: 'The lower spill cut is fenced while the grating is on the bench. The slats are out now. They point around the south wall to Drain Court.' }]);
  });

  const inspect = () => game.say([{ who: 'Bank post', text: posted
    ? 'Follow the pale slat around the south end of the grille. The deck above it is a landing. The pavers underneath are the walking return.'
    : 'The spill cut is closed. The south pavers go around it. The maintenance room has a pair of slats ready.' }]);
  offer(v3(sites.board.x - .7, sites.board.y, sites.board.z), 'Read the west bank post', 'read', inspect);
  offer(v3(sites.catchBoard.x + .7, sites.catchBoard.y, sites.catchBoard.z), 'Read the catch deck post', 'read', inspect);
}

export function deadEndWestBankResidentLines(game: Game, id: string): { who: string; text: string }[] {
  if (id !== 'dead_end_resident_pump_keeper' || !deadEndWestBankSites(game.level)
      || !game.flags.has(WEST_BANK_POSTED)) return [];
  return [{ who: 'Pump keeper', text: 'You put the slats where people can see them from both ends. Good. I can leave the lower grating out until the runners dry.' }];
}
