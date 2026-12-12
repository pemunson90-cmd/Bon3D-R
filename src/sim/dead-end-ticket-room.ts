import { deadEndArenaReturnSites, SPECTATOR_PLAN } from './dead-end-region-arena-return';
import type { Collider } from './colliders';
import type { Game } from './game';
import { Builder, type Level } from './level';
import { v3, type V3 } from './math';

export const SPECTATOR_TICKETS_SORTED = 'dead_end_spectator_tickets_sorted';
export const TICKET_BATCH = ['bar', 'ring', 'pair', 'bar', 'pair'] as const;
export type TicketMark = typeof TICKET_BATCH[number];
export const TICKET_TRAYS = [
  { mark: 'bar', label: 'Bar', destination: 'BENCH ROWS' },
  { mark: 'ring', label: 'Ring', destination: 'STANDING RAIL' },
  { mark: 'pair', label: 'Two holes', destination: 'PAIRED SEATS' },
] as const;

export interface DeadEndTicketRoom {
  entry: V3;
  trays: ReadonlyArray<{ mark: TicketMark; top: V3; use: V3 }>;
  clip: V3;
  window: Collider;
  windowClosedY: number;
  lowerNotice: V3;
  upperNotice: V3;
}
const rooms = new WeakMap<Level, DeadEndTicketRoom>();
const progress = new WeakMap<Game, number>();
export const deadEndTicketRoom = (level: Level) => rooms.get(level);
export const sortedTicketCount = (game: Game) =>
  game.flags.has(SPECTATOR_TICKETS_SORTED) ? TICKET_BATCH.length : progress.get(game) ?? 0;

export function appendDeadEndTicketRoom(level: Level) {
  const sites = deadEndArenaReturnSites(level);
  if (!sites || rooms.has(level)) return;

  // The room branches off the existing pad on its long edge. The old exterior desk stays outside.
  const { ticketCut } = sites;
  const floorY = ticketCut.y + .035;
  const p = (x: number, y: number, z: number) => v3(ticketCut.x + x, floorY + y, ticketCut.z + z);
  const b = new Builder();
  const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number, mat: string) => {
    const at = p(x, y, z);
    return b.box(at.x, at.y, at.z, hx, hy, hz, mat);
  };
  b.floor(ticketCut.x - 3.72, ticketCut.z + 3.85, ticketCut.x + 1.78, ticketCut.z + 10.25, floorY, .85, 'cobble');
  // Separate window and foot opening across the public frontage.
  for (const [x, width] of [[-3.55, .28], [-1.79, .44], [1.31, .9]]) {
    box(x, 1.19, 4.16, width / 2, 1.19, .13, 'plank');
  }
  box(-.98, 2.51, 4.16, 2.74, .13, .16, 'iron');
  box(-2.68, .44, 4.16, .68, .44, .17, 'plank');
  box(-2.68, .91, 4.16, .74, .045, .32, 'iron');
  box(-2.68, 1.49, 4.16, .7, .04, .047, 'iron');
  box(-3.59, 1.13, 7.2, .13, 1.13, 3.01, 'plank');
  box(1.65, 1.13, 7.2, .13, 1.13, 3.01, 'plank');
  box(-.97, 1.13, 10.12, 2.75, 1.13, .13, 'plank');
  box(-.97, 2.43, 9.81, 2.75, .12, .64, 'iron').noCam = true;

  // Leave the backs of the trays, labels and pegboard above the solid bench.
  box(-.95, .43, 8.99, 2.32, .43, .48, 'plank').noCam = true;
  const trays = TICKET_TRAYS.map(({ mark }, i) => ({
    mark, top: p(-2.63 + i * 1.68, .86, 8.96), use: p(-2.63 + i * 1.68, 0, 7.96),
  }));
  box(1.09, .44, 6.39, .38, .44, .36, 'plank').noCam = true;

  const window = box(-2.68, 1.47, 4.16, .68, .50, .075, 'iron');
  window.hidden = true;
  const lowerNotice = p(-2.68, 0, 3.27);
  const gallery = SPECTATOR_PLAN.overlook;
  const upperNotice = v3(gallery.x + 4.4, gallery.y + .045, gallery.z + 3.04);
  const sign = p(-.4, 2.18, 4.0);
  b.prop('shopsign', sign.x, sign.y, sign.z, Math.PI, .70, { text: 'TICKET SORTING' });
  for (const col of b.cols) col.id = 'dead_end_ticket_room_' + col.id;
  level.colliders.push(...b.cols);
  level.props.push(...b.props);
  rooms.set(level, {
    entry: p(-.43, 0, 4.16), trays, clip: p(1.09, .88, 6.39), window,
    windowClosedY: window.c.y, lowerNotice, upperNotice,
  });
}

function setCollectionWindow(game: Game) {
  const room = rooms.get(game.level);
  if (!room) return;
  const open = game.flags.has(SPECTATOR_TICKETS_SORTED);
  room.window.c.y = room.windowClosedY + (open ? 1.15 : 0);
}

export function restoreDeadEndTicketRoom(game: Game) {
  progress.delete(game);
  setCollectionWindow(game);
}

type Consider = (pos: V3, range: number, label: string, kind: string, action: () => void) => void;
export function deadEndTicketRoomInteract(game: Game, consider: Consider) {
  const room = rooms.get(game.level), player = game.player;
  if (!room || !player.grounded) return;
  const count = sortedTicketCount(game);
  const open = count === TICKET_BATCH.length;
  const atFeet = (pos: V3) => Math.abs(player.pos.y - player.r - pos.y) < .55;
  if (atFeet(room.lowerNotice) && player.pos.z < room.entry.z - .19) {
    consider(room.lowerNotice, 1.35, 'Check the collection window', 'read', () => {
      game.toast(open ? 'Window open. The sorted stubs are ready for collection.' : 'Window shut. The sorting room is around the jamb.');
    });
  }
  if (atFeet(room.upperNotice) && player.pos.z < room.upperNotice.z + .12) {
    consider(room.upperNotice, 1.45, 'Read the ticket register', 'read', () => {
      game.say([
        { who: 'Ticket register', text: 'Bar punch: bench rows. Ring punch: standing rail. Two holes: paired seats.' },
        { who: 'Ticket register', text: open ? 'The lower window is open for collection.' : 'The wet batch is waiting at the lower ticket walk on the West Wash road.' },
      ]);
    });
  }
  // The outside approach and back of the room cannot operate the interior trays through walls.
  if (!atFeet(room.entry) || player.pos.z < room.entry.z + .45 || player.pos.z > room.entry.z + 4.65
    || player.pos.x < room.entry.x - 3.0 || player.pos.x > room.entry.x + 1.95) return;
  for (const [i, tray] of room.trays.entries()) {
    const label = TICKET_TRAYS[i].label;
    consider(tray.use, .96, open ? 'Check dry tray: ' + label : 'File stub: ' + label, 'lever', () => {
      if (open) {
        game.toast(TICKET_TRAYS[i].destination + ' stubs are dry and ready for collection.');
        return;
      }
      if (tray.mark !== TICKET_BATCH[count]) {
        game.sfx('deny');
        game.toast('That tray has a different punch. Look at the stub clipped on the side stand.');
        return;
      }
      const next = count + 1;
      progress.set(game, next);
      game.sfx('latch', tray.top.x, tray.top.y, tray.top.z);
      if (next < TICKET_BATCH.length) {
        game.toast(`Stub filed. ${TICKET_BATCH.length - next} still on the clip.`);
        return;
      }
      game.flags.add(SPECTATOR_TICKETS_SORTED);
      setCollectionWindow(game);
      game.sfx('lever', room.window.c.x, room.window.c.y, room.window.c.z);
      game.toast('Batch sorted. The collection window is open and the upper register is marked ready.');
      game.save();
    });
  }
  const clipUse = v3(room.clip.x - .69, room.entry.y, room.clip.z);
  if (!open) consider(clipUse, .9, 'Inspect the clipped stub', 'read', () => {
    const label = TICKET_TRAYS.find(tray => tray.mark === TICKET_BATCH[count])!.label;
    game.toast(`Next punch: ${label}. Match it to a tray on the dry bench.`);
  });
}
