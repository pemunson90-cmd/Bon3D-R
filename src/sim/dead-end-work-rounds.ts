import type { Builder, Level } from './level';
import { HOUSING_WASH_ROUND } from './dead-end-housing-courts';
import { v3 } from './math';
import { deadEndTerrainHeight } from './dead-end-region-terrain';
import { deadEndLotPoint, type DeadEndBuildingAnchors } from './dead-end-region-buildings';

export const GRADE_ROUND = 'dead_end_cart_grade_clock';
export const GRADE_CLOCKED = 'dead_end_weir_time_taken';
export const ROOF_ROUND = 'dead_end_booking_wallet';
export const ROOF_TICKETS = 'dead_end_booking_tickets_delivered';

const directions: Record<string, readonly string[]> = {
  [HOUSING_WASH_ROUND]: ['Fold and roll down the dirt bend behind the peg room.',
    'Pass the rollers in Mangle Court.', 'Follow the low cart road into Wash Yard. Stop beside the trough inside the wash room.'],
  [GRADE_ROUND]: ['Fold and take the banked dirt bend on the south side of Ridge Crown.',
    'Stay on the cart grade to the stone turns at River Steps.', 'The lower weir clock is west of the steps. Roll past its post.'],
  [ROOF_ROUND]: ['Take the wallet to the open lip on the luggage roof.',
    'Jump across the court. Hold Jump as you descend and glide past the lip of the booking roof.',
    'Leave the wallet on the flat booking roof at the receiving mark.'],
};

export function deadEndWorkDirection(id: string, stage: number) { return directions[id]?.[stage - 1]; }

export function appendDeadEndWorkRounds(level: Level, b: Builder, sites: DeadEndBuildingAnchors) {
  const at = (x: number, z: number) => v3(x, deadEndTerrainHeight(x, z, level)!, z);
  const top = at(215.5, 85.5), bottom = at(158.8, 132.4);
  level.activities.push({
    id: GRADE_ROUND, flag: GRADE_CLOCKED, name: 'Time the empty-cart grade', zone: 'town',
    description: directions[GRADE_ROUND][0], reward: 'The weir has a running time for the empty-cart road.',
    localFavor: false, reportTime: true, stages: [
      { pos: top, radius: 2 }, { pos: at(216, 103), radius: 4, form: 'torso' },
      { pos: at(188, 112), radius: 4, form: 'torso' }, { pos: bottom, radius: 2.2, form: 'torso', grounded: true },
    ],
  });
  for (const [p, name] of [[top, 'CROWN CLOCK'], [bottom, 'WEIR CLOCK']] as const) {
    const post = at(p.x - 1.65, p.z);
    b.box(post.x, post.y + .7, post.z, .23, .7, .23, 'iron');
    b.prop('de_build_grade_clock', post.x, post.y + 1.49, post.z);
    level.signs.push({ id: 'dead_end_' + name.replace(' ', '_'), title: name, pos: post, yaw: 0,
      text: ['The clock at the crown starts the empty-cart time. Take the long bank through River Steps. The post at the weir stops the clock. No time limit.'] });
  }
  const roof = (x: number, y: number, z: number) => deadEndLotPoint(sites.lots.rail, [x, y, z]);
  level.activities.push({
    id: ROOF_ROUND, flag: ROOF_TICKETS, name: 'Carry the roof ticket wallet', zone: 'town', needCapability: 'glide',
    description: directions[ROOF_ROUND][0], reward: 'The booking clerk has the dry tickets.', localFavor: false,
    stages: [
      { pos: roof(-16, 5.85, -7.3), radius: 1.4 },
      { pos: roof(-4.75, 5.85, -11), radius: 1.4, grounded: true },
      { pos: roof(2, 5.85, -11), radius: 2.0, gliding: true },
      { pos: roof(12, 4.35, -7.5), radius: 1.65, grounded: true },
    ],
  });
}
