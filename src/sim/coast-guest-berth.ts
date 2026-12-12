import type { Game } from './game';
import type { Builder, Level } from './level';
import { v3, type V3 } from './math';
import { COAST_SALVAGE } from './coast-salvage';

const floorY = .16;
const ceilingY = 5.45;
export const COAST_GUEST_BERTH = {
  floorY,
  ceilingY,
  bounds: { west: 1124.65, east: 1136, tide: 248, shore: 258 },
  tideOpening: { minX: 1128.55, maxX: 1133.85 },
  shoreOpening: { minZ: 252.3, maxZ: 256.65 },
  dispatch: v3(1096.95, floorY, 251.2),
  fit: v3(1128.35, floorY, 253.3),
  drop: v3(1128.12, floorY, 254.98),
  rack: v3(1126.35, floorY + .76, 254.6),
  bed: v3(1127.58, floorY + .64, 250.73),
  salvage: COAST_SALVAGE.done,
  staged: 'ck_guest_berth_slats_sent',
  fitted: 'ck_guest_berth_slats_fitted',
} as const;

type Consider = (pos: V3, range: number, label: string, kind: string, act: () => void) => void;

/** Register both tasks with Game's ordinary nearest-interaction dispatcher. */
export function coastGuestBerthInteract(game: Game, consider: Consider) {
  const berth = COAST_GUEST_BERTH;
  const p = game.player, flags = game.flags;
  if (game.zone !== 'ck_pair' || !p.grounded || Math.abs(p.pos.y - p.r - berth.floorY) > .45) return;
  if (flags.has(berth.salvage) && !flags.has(berth.staged) && !flags.has(berth.fitted)) {
    consider(berth.dispatch, 1.45, game.carryingBerthSlats ? 'Put the slats back on the gauge' : 'Lift the slats for Berth Six', 'lever', () => {
      game.carryingBerthSlats = !game.carryingBerthSlats;
      game.sfx('lever', berth.dispatch.x, berth.dispatch.y, berth.dispatch.z);
      game.toast(game.carryingBerthSlats ? 'Slats lifted. Walk east on the tide boards to the rack inside Berth Six.'
        : 'The brass pair is back on the gauge.');
    });
  }
  if (game.carryingBerthSlats) {
    consider(berth.drop, 1.5, 'Set the slats on the berth rack', 'lever', () => {
      game.carryingBerthSlats = false;
      flags.add(berth.staged);
      game.sfx('land', berth.rack.x, berth.rack.y, berth.rack.z);
      game.toast('Slats on the rack. Stand beside the bed frame to fit them.');
      game.save();
    });
  }
  const ready = flags.has(berth.salvage) && flags.has(berth.staged);
  const fitted = flags.has(berth.fitted);
  const label = fitted ? 'Inspect the fitted berth' : ready ? 'Fit the recovered brass slats' : 'Inspect the empty slat sockets';
  consider(berth.fit, 1.45, label, ready && !fitted ? 'lever' : 'read', () => {
    if (fitted) {
      game.toast('Berth Six is ready. The brass slats carry the mattress.');
      return;
    }
    if (!ready) {
      game.toast(flags.has(berth.salvage)
        ? (game.carryingBerthSlats ? 'Set the slats on the rack by this frame first.' : 'Lift the measured pair from the Receiving gauge and bring it here.')
        : 'Two brass supports are missing. The crate in the salvage basin holds their replacements.');
      return;
    }
    flags.add(berth.fitted);
    game.sfx('unlock', berth.fit.x, berth.fit.y, berth.fit.z);
    game.toast('The brass ends lock into both sockets. Berth Six can take its mattress again.');
    game.save();
  });
}

export function appendCoastGuestBerth(level: Level, b: Builder) {
  const berth = COAST_GUEST_BERTH;
  const { west, east, tide, shore } = berth.bounds;
  const { minX, maxX } = berth.tideOpening;
  const { minZ, maxZ } = berth.shoreOpening;
  const slab = (id: string, x0: number, z0: number, x1: number, z1: number, y: number, depth: number, mat: string) => {
    b.floor(x0, z0, x1, z1, y, depth, mat).id = 'ck_berth_' + id;
  };
  const solid = (id: string, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, mat: string) =>
    b.box((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, (x1 - x0) / 2,
      (y1 - y0) / 2, (z1 - z0) / 2, mat, 0, 'ck_berth_' + id);
  const alongX = (id: string, x0: number, x1: number, z: number, y0: number, y1: number, mat = 'plaster2') =>
    solid(id, x0, y0, z - .13, x1, y1, z + .13, mat);
  const alongZ = (id: string, z0: number, z1: number, x: number, y0: number, y1: number) =>
    solid(id, x - .13, y0, z0, x + .13, y1, z1, 'plaster2');

  slab('floor', west, tide, east, shore, floorY, .58, 'plank');
  slab('shore_step', east, minZ, east + 2.4, maxZ, floorY, .46, 'plank');
  alongZ('west_wall', tide, shore, west, floorY, ceilingY);
  alongZ('shore_south_jamb', tide, minZ, east, floorY, ceilingY);
  alongZ('shore_north_jamb', maxZ, shore, east, floorY, ceilingY);
  alongZ('shore_header', minZ, maxZ, east, 3.5, ceilingY);
  alongX('tide_west_jamb', west, minX, tide, floorY, ceilingY);
  alongX('tide_east_jamb', maxX, east, tide, floorY, ceilingY);
  alongX('tide_header', minX, maxX, tide, 3.5, ceilingY);
  alongX('back_sill', west, east, shore, floorY, 2.85, 'ck_cave');
  alongX('back_header', west, east, shore, 4.45, ceilingY);
  for (const [i, x] of [west + .22, 1128.3, 1132.2, east - .22].entries()) {
    alongX('window_mullion_' + i, x - .22, x + .22, shore, 2.85, 4.45, 'plank');
  }
  slab('roof', west - .17, tide - .25, east + .28, shore + .22, ceilingY + .3, .3, 'iron');
  const { bed, rack } = berth;
  // The bed frame is a real obstacle in both states. Its painted rails and mattress follow these bounds.
  solid('bed_frame', bed.x - 1.7, floorY, bed.z - 1.08, bed.x + 1.7, bed.y + .26, bed.z + 1.08, 'plank').hidden = true;
  solid('parts_rack', rack.x - .92, floorY, rack.z - 1.27, rack.x + .92, rack.y + .03, rack.z + 1.27, 'plank').hidden = true;
  solid('headboard', bed.x - 1.64, bed.y - .075, bed.z - 1.08,
    bed.x - 1.46, bed.y + .755, bed.z + 1.08, 'plank').hidden = true;
  for (const [i, x] of [minX + .28, maxX - .28].entries()) {
    b.cyl(x, floorY + .75, tide + .24, .16, .75, 'plank', 'ck_berth_tide_post_' + i).hidden = true;
  }

  b.prop('shopsign', (minX + maxX) / 2, 3.86, tide - .18, Math.PI, .9, { text: 'BERTH SIX / TIDE WALK' });
  b.prop('shopsign', east + .19, 3.86, (minZ + maxZ) / 2, Math.PI / 2, .85, { text: 'BERTH SIX / SHORE' });
  const sign = v3(1134.5, floorY, 250.05);
  level.signs.push({ id: 'ck_berth_width_label', pos: sign, yaw: Math.PI, title: 'BERTH SIX / FITTINGS',
    text: ['The tide walk runs past the south porch. The other opening leads back to the beach.',
      'Two brass slats belong across the pale sockets. Receiving measures them before they go in.'] });
  b.prop('sign', sign.x, sign.y, sign.z, Math.PI, .68, { text: 'BERTH SIX / FITTINGS' });
}
