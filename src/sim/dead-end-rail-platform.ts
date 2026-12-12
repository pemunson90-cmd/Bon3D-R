import type { Builder, Level } from './level';
import { deadEndTerrainHeight } from './dead-end-region-terrain';
import { deadEndAt } from './dead-end-region-terrain-anchors';
import { TERRACE_PLATFORM, TERRACE_STOP, TERRACE_SPUR, railPos } from './rail';
import { v3 } from './math';

export function appendDeadEndRailPlatform(level: Level, b: Builder) {
  const berth = TERRACE_PLATFORM, rail = TERRACE_STOP;
  b.floor(berth.x - 4.7, rail.z + 1.07, berth.x + 4.7, berth.z + .93, berth.y, .55, 'plank').id = 'dead_end_terrace_platform';
  const street = deadEndAt('eastRailTerrace', .55, 0, 0);
  street.y = deadEndTerrainHeight(street.x, street.z, level) ?? street.y;
  b.ramp(street.x, street.y, street.z, berth.x, berth.y, berth.z + .94, 4.6, 'cobble', .42).id = 'dead_end_terrace_access';
  for (const end of [-1, 1]) {
    b.box(berth.x + end * 4.4, berth.y + 1.85, berth.z + .68, .11, 1.85, .11, 'iron');
  }
  b.box(berth.x, berth.y + 3.82, berth.z + .26, 4.8, .13, 1.04, 'iron');
  b.prop('shopsign', berth.x, berth.y + 3.36, berth.z + 1.27, 0, .78, { text: 'RAIL TERRACE / OLD TOWN' });
  const local = level.rail.segs[TERRACE_SPUR], pos = v3(), tangent = v3();
  for (let s = 5; s < local.length - 3; s += 7) {
    railPos(local, s, pos, tangent);
    const yaw = Math.atan2(tangent.x, tangent.z);
    b.prop('trestle', pos.x, pos.y, pos.z, yaw, 1, { a: pos.y + 7 });
  }
  level.checkpoints.push({ id: 'cp_dead_end_rail_terrace', name: 'Dead End / Rail Terrace',
    pos: { ...berth }, yaw: 0, needFlag: 'rail_unlocked' });
  const sign = deadEndAt('eastRailTerrace', .9, 0, -3.8);
  sign.y = deadEndTerrainHeight(sign.x, sign.z, level) ?? sign.y;
  level.signs.push({ id: 'dead_end_terrace_board', pos: sign, yaw: 0, title: 'Rail Terrace',
    text: ['The local runs downhill to Dead End Station. Walk back on North Roof Street if the trains are off.',
      'From this stop the market is east along the cobbles. The longer climb beyond the square leads to the ridge.'] });
  b.prop('sign', sign.x, sign.y, sign.z, 0, .8, { text: 'RAIL TERRACE' });
}
