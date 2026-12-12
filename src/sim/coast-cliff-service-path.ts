import type { Builder, Level } from './level';
import { v3, type V3 } from './math';

type Deck = { id: string; west: number; east: number; fromZ: number; toZ: number; fromY: number; toY: number; material: string };
type ShelterPart = { id: string; center: V3; size: V3; material: string; color: number };

export const CLIFF_SERVICE_DECKS: readonly Deck[] = [
  { id: 'beach_landing', west: 1180.5, east: 1188.2, fromZ: 245.5, toZ: 252, fromY: .08, toY: .08, material: 'stone' },
  { id: 'beach_wall_walk', west: 1187.2, east: 1217.1, fromZ: 246.4, toZ: 250.7, fromY: .08, toY: .08, material: 'cobble' },
  { id: 'road_underpass', west: 1216.8, east: 1222.2, fromZ: 246.4, toZ: 267.1, fromY: .08, toY: .08, material: 'stone' },
  { id: 'lower_turn', west: 1208.9, east: 1217.5, fromZ: 265.7, toZ: 268.3, fromY: .08, toY: .08, material: 'cobble' },
  { id: 'first_grade', west: 1217.15, east: 1221.85, fromZ: 267, toZ: 273.75, fromY: .08, toY: 1.7, material: 'stone' },
  { id: 'second_grade', west: 1217.15, east: 1221.85, fromZ: 273.75, toZ: 281, fromY: 1.7, toY: 4.65, material: 'stone' },
  { id: 'wing_shelf', west: 1216.15, east: 1221.85, fromZ: 281, toZ: 284.6, fromY: 4.65, toY: 4.65, material: 'plank' },
  { id: 'court_grade', west: 1217.15, east: 1221.85, fromZ: 284.6, toZ: 288, fromY: 4.65, toY: 6.04, material: 'stone' },
  { id: 'court_threshold', west: 1217.15, east: 1221.85, fromZ: 287.95, toZ: 290.2, fromY: 6.04, toY: 6.04, material: 'cobble' },
  { id: 'catch_walk_foot', west: 1209.5, east: 1213.7, fromZ: 268.2, toZ: 273.7, fromY: .08, toY: .64, material: 'cobble' },
  { id: 'catch_walk_rise', west: 1209.5, east: 1213.7, fromZ: 273.7, toZ: 280.3, fromY: .64, toY: 3.18, material: 'cobble' },
  { id: 'catch_shelf', west: 1204.7, east: 1213.7, fromZ: 280.3, toZ: 283.8, fromY: 3.18, toY: 3.18, material: 'plank' },
];

const railing = (deck: Deck, side: 'east' | 'west') => ({
  id: deck.id + '_' + side, x: deck[side] + (side === 'east' ? -.11 : .11),
  fromZ: deck.fromZ, toZ: deck.toZ, fromY: deck.fromY, toY: deck.toY,
});

export const CLIFF_SERVICE_RAILS = CLIFF_SERVICE_DECKS
  .filter(deck => ['first_grade', 'second_grade', 'wing_shelf', 'court_grade'].includes(deck.id))
  .flatMap(deck => deck.id === 'wing_shelf' ? [railing(deck, 'east')] : [railing(deck, 'east'), railing(deck, 'west')]);

export const CLIFF_SERVICE_GUARD_HEIGHT = .82;
export const CLIFF_SERVICE_GUARD_WIDTH = .19;

export const CLIFF_ROUTE_STRUCTURES: readonly ShelterPart[] = [
  { id: 'lower_buttress', center: v3(1220.16, .74, 273.05), size: v3(2.72, 1.30, 1.1), material: 'stone', color: 0x756e5c },
  { id: 'upper_buttress', center: v3(1220.11, 2.29, 279.65), size: v3(2.83, 2.97, 1.22), material: 'stone', color: 0x756e5c },
  { id: 'wind_wall', center: v3(1228.7, 7.53, 291.55), size: v3(.36, 3.06, 4.66), material: 'wood', color: 0x887452 },
  { id: 'end_wall', center: v3(1227.23, 7.38, 293.7), size: v3(2.60, 2.76, .34), material: 'wood', color: 0x917e5a },
  { id: 'front_post', center: v3(1224.85, 7.54, 289.45), size: v3(.28, 3.08, .28), material: 'wood', color: 0x514b3d },
  { id: 'side_post', center: v3(1224.85, 7.54, 293.7), size: v3(.28, 3.08, .28), material: 'wood', color: 0x514b3d },
  { id: 'roof', center: v3(1226.68, 9.19, 291.55), size: v3(4.25, .30, 5.18), material: 'iron', color: 0x7d9184 },
  { id: 'rope_bench', center: v3(1227.89, 6.45, 291.18), size: v3(.91, .90, 2.40), material: 'wood', color: 0x584832 },
];

const installed = new WeakSet<Level>();
export const hasCoastCliffServicePath = (level: Level) => installed.has(level);

export function appendCoastCliffServicePath(level: Level, b: Builder) {
  if (installed.has(level)) return;
  const prefix = 'ck_cliff_service_';
  for (const d of CLIFF_SERVICE_DECKS) {
    const x = (d.west + d.east) / 2;
    const surface = d.fromY === d.toY
      ? b.floor(d.west, d.fromZ, d.east, d.toZ, d.fromY, .45, d.material)
      : b.ramp(x, d.fromY, d.fromZ, x, d.toY, d.toZ, d.east - d.west, d.material, .45);
    surface.id = prefix + d.id;
  }
  for (const r of CLIFF_SERVICE_RAILS) {
    const rail = b.ramp(r.x, r.fromY + CLIFF_SERVICE_GUARD_HEIGHT, r.fromZ, r.x,
      r.toY + CLIFF_SERVICE_GUARD_HEIGHT, r.toZ, CLIFF_SERVICE_GUARD_WIDTH, 'wood', CLIFF_SERVICE_GUARD_HEIGHT);
    rail.id = prefix + 'rail_' + r.id;
    rail.hidden = true;
  }
  for (const part of CLIFF_ROUTE_STRUCTURES) {
    const { center, size } = part;
    b.box(center.x, center.y, center.z, size.x / 2, size.y / 2, size.z / 2,
      part.material, 0, prefix + part.id).hidden = true;
  }
  const signs = [
    { id: 'shore', pos: v3(1182, .08, 246.25), yaw: 0, title: 'KITCHEN ROPE SHELTER', text: [
      'Follow the white rope pegs along the shore and under the barred road. The stone grade turns back uphill to the kitchen staff court.',
      'The pale plank shelf catches anyone coming down from the high rail. Its cobbled footwalk leads back under the road.',
    ] },
    { id: 'wing', pos: v3(1220.7, 4.65, 283.4), yaw: -Math.PI / 2, title: 'CATCH SHELF', text: [
      'The two white uprights mark the lower landing. With the Wing, cross to it through the gap in the rail. The cobbles run back to the shore.',
      'Keep to the stone grade if you want the kitchen court.',
    ] },
    { id: 'court', pos: v3(1225.2, 6, 290.5), yaw: Math.PI, title: 'ROPE SHELTER / SHORE', text: [
      'Wet rope goes on the pegs to drain before the kitchen crew coils it here.',
      'Take the stone grade down to the shore. The walk runs beneath the barred road and comes out east of the luggage ferry hatch.',
    ] },
  ];
  for (const { id, pos, yaw, title, text } of signs) {
    level.signs.push({ id: prefix + id, pos, yaw, title, text });
    b.prop('sign', pos.x, pos.y, pos.z, yaw, .82, { text: title });
  }
  installed.add(level);
}
