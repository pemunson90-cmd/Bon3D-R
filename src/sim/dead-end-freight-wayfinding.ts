import type { Builder, Level } from './level';
import { v3, type V3 } from './math';
import { deadEndAt } from './dead-end-region-terrain-anchors';
import { deadEndTerrainHeight } from './dead-end-region-terrain';
import { circuitSites } from './dead-end-circuit';
import { SITE } from './dead-end-circuit-plan';
import { deadEndWestBankSites, WEST_BANK } from './dead-end-west-bank';

type XZ = readonly [x: number, z: number];
const pos = ([x, z]: XZ) => v3(x, 0, z);
const offset = ([x, z]: XZ, dx: number, dz: number): XZ => [x + dx, z + dz];

export function deadEndFreightPlaces(level?: Level): readonly { name: string; pos: V3; how: string }[] {
  const circuit = level && circuitSites(level);
  const bank = level && deadEndWestBankSites(level);
  return [
    { name: 'Dead End Station', pos: deadEndAt('stationPlatform'),
      how: 'Find the freight board west of the station. Take Station Cart Street to East Market or North Roof Street toward Rail Terrace. The passenger platform keeps its own gate.' },
    { name: 'East Market wedge shelf', pos: circuit?.points.marketLoad ?? pos(SITE.marketLoad),
      how: 'Collect the rough wedge. Follow North Roof Street back to the fitting apron. After fitting, return here by Station Cart Street and climb Market Lift Street to the ridge.' },
    { name: 'Rail Terrace fitting apron', pos: circuit?.points.railTry ?? pos(SITE.railTry),
      how: 'Use the cradle below the passenger platform. The north ramp leads to North Roof Street. The south ramp leads back to the market by Station Cart Street.' },
    { name: 'Weir gauge shelter', pos: pos(SITE.gaugeWest),
      how: 'Take the banked cart spur from River Steps or use the stone footpath. Either doorway stays open. South pavers lead to the old cart road.' },
    { name: 'Gauge foot return', pos: pos(SITE.footGrade),
      how: 'Use this stone path between the gauge shelter and the original road at River Steps. From the weir, the old Weir Walk Back also climbs to River Steps.' },
    { name: 'Lower Weir dry rack', pos: circuit?.points.weirSeat ?? pos(SITE.weirSeat),
      how: 'Set the marked wedge flat side in. Follow the old cart road west toward Drain Court for the western bank return.' },
    { name: 'Drain Court bank return', pos: pos(WEST_BANK.drainMouth),
      how: 'Leave the old cart road here for the catch deck. Follow the south pavers around the spill grille to the maintenance room.' },
    { name: 'Bank maintenance room', pos: bank?.notice ?? pos(WEST_BANK.notice),
      how: 'The west path goes to West Wash. The north fork climbs to Pump Yard. The south spill detour stays open before the slats are posted.' },
    { name: 'Pump Yard return', pos: pos(WEST_BANK.pumpMouth),
      how: 'Take the north stone fork to Pump Yard and rejoin Low Yards Cart Road to Drain Court or the weir.' },
    { name: 'West Wash return', pos: pos(WEST_BANK.westMouth),
      how: 'The bank path meets West Wash Side Road here. Turn west for West Wash and the spectator walk, or follow the road east toward the cartwright.' },
  ];
}

const installed = new WeakSet<Level>();

export function appendDeadEndFreightWayfinding(level: Level, b: Builder) {
  if (installed.has(level)) return;
  const circuit = circuitSites(level);
  const bank = deadEndWestBankSites(level);
  if (!circuit || !bank) return;

  const board = (id: string, [x, z]: XZ, yaw: number, title: string, text: string[], floor?: number) => {
    const y = floor ?? deadEndTerrainHeight(x, z, level);
    if (y === null) return;
    level.signs.push({ id: 'dead_end_freight_board_' + id, pos: v3(x, y, z), yaw, title, text });
    b.prop('sign', x, y, z, yaw, .93, { text: title });
  };
  board('station', [53.4, -16.55], Math.PI, 'MARKET / RAIL APRON', [
    'Use Station Cart Street for the market. The north road goes to the fitting apron below Rail Terrace.',
    'Passengers use the station gate. Freight can go up the streets while the line is shut.',
  ]);
  board('rail', offset(SITE.railNorthRoad, .95, -1.65), Math.PI, 'FITTING APRON', [
    'Take the short ramp down to the cradle. Leave the other end of the apron by Station Cart Street for the market.',
  ]);
  board('foot', offset(SITE.footGrade, -1.5, 1.1), Math.PI, 'GAUGE FOOT RETURN', [
    'The stone path goes to the west door of the gauge shelter. The wide cart bend above River Steps comes out at the east door.',
  ]);
  board('weir', offset(SITE.weirRoad, -1.2, 1.45), 0, 'DRY RACK / WEST BANK', [
    'The dry rack is up the short spur. For the walking return, follow Low Yards Cart Road west to the Drain Court turn.',
  ]);
  board('room', [56, 116.2], -Math.PI / 2, 'WEST WASH / PUMP', [
    'The west road goes to West Wash. Take the north fork for Pump Yard or the south pavers for Drain Court.',
    'Walk around the spill grille. The roof crossing is available if you have Wing.',
  ], bank.notice.y);
  installed.add(level);
}
