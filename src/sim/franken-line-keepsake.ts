import type { LoreDef } from '../data/defs';
import type { Builder, CollectibleDef, Level } from './level';
import { v3 } from './math';

export const FRANKEN_LINE_KEEPSAKE_ID = 'memo_franken_line_order_clip';

export const FRANKEN_LINE_KEEPSAKE_LORE: LoreDef = {
  id: 'lore_franken_line_order_clip',
  title: 'Two-Order Clip',
  text: 'A retired brass clip from the Crypt run. The arch jaw held the bridge order from Receiving. The round jaw held the signal order from the low post. Both slips went to the Dead Letter Office for one clearance. One spring still pinches harder than the other.',
};

export const FRANKEN_LINE_KEEPSAKE = {
  upper: v3(157.24, 0, -65.36),
  lower: v3(167.14, -.76, -66.93),
  rest: v3(171.27, -.76, -66.63),
  restHalf: v3(.53, .29, .36),
  pickup: v3(170.98, .29, -66.62),
  grade: {
    start: v3(165.72, .030, -59.72),
    end: v3(165.72, -.76, -63.60),
    width: 4.70,
  },
  landing: { x0: 163.37, z0: -64.25, x1: 172.0, z1: -63.60 },
  bay: { x0: 166.27, z0: -67.23, x1: 172.0, z1: -64.25 },
} as const;

export const FRANKEN_LINE_KEEPSAKE_COLLECTIBLE: CollectibleDef = {
  id: FRANKEN_LINE_KEEPSAKE_ID,
  ref: FRANKEN_LINE_KEEPSAKE_LORE.id,
  type: 'memo',
  optional: true,
  zone: 'civic',
  pos: FRANKEN_LINE_KEEPSAKE.pickup,
};

export function appendFrankenLineKeepsake(level: Level, b: Builder) {
  const { upper, lower, rest, restHalf, grade, landing, bay } = FRANKEN_LINE_KEEPSAKE;
  if (level.collectibles.some(item => item.id === FRANKEN_LINE_KEEPSAKE_ID)) return;
  const prefix = 'civic_franken_clip_';
  const { start, end, width } = grade;

  // The toe overlaps the old towpath head. The rail-adjacent street stays clear.
  b.ramp(start.x, start.y, start.z, end.x, end.y, end.z, width, 'stone', .35).id = prefix + 'side_grade';
  for (const [id, rect] of [['turn', landing], ['work_bay', bay]] as const) {
    b.floor(rect.x0, rect.z0, rect.x1, rect.z1, end.y, .50, 'stone').id = prefix + id;
  }
  // Retaining piers occupy the tidal shelf beyond the existing stair treads.
  for (const [x, z] of [[168.19, -66.77], [171.42, -66.77], [168.19, -64], [171.42, -64]]) {
    b.box(x, -2.235, z, .28, 1.025, .27, 'brick', 0, prefix + 'pier_' + x + '_' + z);
  }
  const edge = (id: string, x: number, z: number, hx: number, hz: number) =>
    b.box(x, end.y + .34, z, hx, .34, hz, 'iron', 0, prefix + id);
  edge('north_edge', 169.14, -67.14, 2.86, .09);
  edge('east_edge', 171.91, -65.41, .09, 1.73);
  edge('south_edge', 170.19, -63.68, 1.76, .08);
  edge('step_side', 164.95, -64.17, 1.58, .08);

  // The upper marker is on the east edge of the Central street. The lower
  // marker and the rest face the walker's side of the public bay.
  b.box(upper.x, upper.y + .39, upper.z, .18, .39, .25, 'column', 0, prefix + 'roof_post');
  b.box(lower.x, lower.y + .39, lower.z, .23, .39, .15, 'column', 0, prefix + 'signal_post');
  b.box(rest.x, rest.y + restHalf.y, rest.z, restHalf.x, restHalf.y, restHalf.z, 'wood', 0, prefix + 'rest').noCam = true;
  level.signs.push(
    {
      id: prefix + 'roof_order', pos: upper, yaw: -Math.PI / 2, title: 'Crypt clearance: bridge',
      text: [
        'Look north to the copper hoods of Receiving. The bridge order comes off that roof.',
        'The signal slip comes up from under the crossing. Go south to the head of the towpath. Take the narrow stone descent beside it, then turn right at the bottom.',
      ],
    },
    {
      id: prefix + 'signal_order', pos: lower, yaw: 0, title: 'Crypt clearance: signal',
      text: [
        'Look upstream, under the public bridge. The signal order comes from the low culvert on the left bank.',
        'Both slips go to the Dead Letter Office for one clearance. The old two-jawed clip is on the work rest at the far end of this ledge.',
      ],
    },
  );
  level.collectibles.push(FRANKEN_LINE_KEEPSAKE_COLLECTIBLE);
}
