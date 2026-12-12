import type { Line } from '../data/defs';
import type { Game } from './game';
import { dist2, v3, type V3 } from './math';
import { SALVAGE_EXPANSION as L, hasOutboardWorks, restoreOutboardWorks } from './coast-outboard-works';

import { OUTBOARD_SHUTTER, outboardShutterLines, outboardShutterOpen } from './coast-outboard-shutter';

type Consider = (pos: V3, range: number, label: string, kind: string, action: () => void) => void;
type ClearLine = (a: V3, b: V3) => boolean;
export type OutboardSheaveState = 'wreck' | 'carried' | 'installed';

export function outboardSheaveState(flags: ReadonlySet<string>): OutboardSheaveState {
  if (flags.has(L.flag)) return 'installed';
  return flags.has(L.carrying) ? 'carried' : 'wreck';
}

const bracketApproach = v3(L.pedestal.x, L.pedestal.y, 236.80);
const sheaveApproach = v3(L.part.x, L.part.y, 208.16);
const forePlate = v3(L.firstRoom.x - .96, L.firstRoom.y, L.firstRoom.z + .65);
const shoreLines: Line[] = [
  { who: 'Outboard works', text: 'Broken iron frame, way down. Pale fork, way out. There is a clear run back east to the old tide walk even when the gangway is up.' },
  { who: 'Outboard works', text: 'The small sheave is still in the wreck’s aft locker. Its square bore fits the dry winch below these boards.' },
];

export function outboardWorksInteract(game: Game, consider: Consider, clearLine: ClearLine) {
  if (!hasOutboardWorks(game.level) || game.activity || game.deadT > 0) return;
  const p = game.player;
  const localDive = p.diveState?.volumeId === L.volume.id;
  const foot = p.pos.y - p.r;
  const state = outboardSheaveState(game.flags);
  const offer = (point: V3, tolerance: number, title: string, kind: 'read' | 'lever', action: () => void) => {
    if (dist2(p.pos, point) >= 1.55 || Math.abs(foot - point.y) > tolerance) return;
    if (!clearLine(p.pos, v3(point.x, point.y + .54, point.z))) return;
    consider(point, 1.55, title, kind, action);
  };

  const shutterOpen = outboardShutterOpen(game.flags);
  if (localDive) {
    offer(OUTBOARD_SHUTTER.wet, .82, shutterOpen ? 'Inspect the open fore shutter' : 'Raise the fore shutter',
      shutterOpen ? 'read' : 'lever', () => {
        if (!shutterOpen) {
          game.flags.add(OUTBOARD_SHUTTER.flag);
          const { x, y, z } = OUTBOARD_SHUTTER.frame;
          game.sfx('lever', x, y, z);
          game.save();
        }
        game.say(outboardShutterLines(true, true));
      });
    offer(forePlate, .82, 'Read the fore winch stamp', 'read', () => game.say([
      { who: 'Fore frame', text: 'One slot for a square shaft. The matching wheel was stowed in the aft locker. Pass through the wide cut in the middle wall.' },
    ]));
    if (state === 'wreck') {
      offer(sheaveApproach, .85, 'Lift the square-bore sheave', 'lever', () => {
        game.flags.add(L.carrying);
        game.sfx('lever', L.part.x, L.part.y + .8, L.part.z);
        game.save();
        game.toast('Sheave recovered. Follow the pale posts up the open east grade to the dry winch.');
      });
    }
    return;
  }

  if (!p.grounded) return;
  offer(OUTBOARD_SHUTTER.dry, .4, 'Inspect the fore mast through the sight', 'read',
    () => game.say(outboardShutterLines(shutterOpen, false)));
  offer(L.shoreView, .4, 'Read the outboard works plate', 'read', () => game.say(state === 'installed'
    ? [{ who: 'Outboard works', text: 'The gangway is down. It joins the tide shelf to this boardwalk. The old tide walk is still open to the east.' }]
    : shoreLines));
  if (state === 'carried') {
    offer(bracketApproach, .4, 'Fit the sheave and lower the gangway', 'lever', () => {
      game.flags.add(L.flag);
      game.flags.delete(L.carrying);
      restoreOutboardWorks(game.level, game.flags);
      game.save();
      game.sfx('unlock', L.pedestal.x, L.pedestal.y + 1, L.pedestal.z);
      game.toast('Gangway down. Walk across to the Receiving boardwalk.');
    });
  } else {
    offer(bracketApproach, .4, state === 'installed' ? 'Inspect the fitted winch' : 'Inspect the empty winch', 'read', () => game.say([
      { who: 'Outboard winch', text: state === 'installed'
        ? 'The square shaft is seated and the landing bars are up. Both ends of the gangway are open.'
        : 'The square shaft is bare. Find its wheel in the aft locker and use the pale grade to get back here.' },
    ]));
  }
}
