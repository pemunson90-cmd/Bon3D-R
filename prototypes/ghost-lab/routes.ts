import { makeBox, type Collider } from '../../src/sim/colliders';

export interface Gate { id: string; name: string; x: number; y: number; z: number; r: number }
export interface Course {
  id: string; name: string; tagline: string; gates: Gate[]; colliders: Collider[];
  spawn: { x: number; y: number; z: number }; bounds: { x: number; z: number }; length: number;
}
const gate = (id: string, name: string, x: number, z: number): Gate => ({ id, name, x, y: 1.3, z, r: 2.5 });
const spawn = { x: 0, y: .5, z: 20 };
const classicGates = [
  gate('launch', 'Launch lane', 0, 8), gate('bend', 'Left to your own devices', -15, 0),
  gate('tunnel', 'Rib squeeze', -18, -18), gate('north', 'The long way round', 0, -23),
  gate('east', 'Dead right', 20, -14), gate('hop', 'Hop to it', 21, 8),
  gate('home', 'Home stretch', 10, 20), gate('finish', 'Finish', 0, 20),
];
function obstacles(): Collider[] { return [
  makeBox('tunnel-roof', -18, 1.9, -11, 4, .35, 2, 'roof'),
  makeBox('tunnel-west', -22.2, .9, -11, .3, .9, 2, 'stone'),
  makeBox('tunnel-east', -13.8, .9, -11, .3, .9, 2, 'stone'),
  makeBox('hop-bar', 21, .28, 1, 3.8, .28, .35, 'hurdle'),
  makeBox('corner-post', 12, .65, -18, .7, .65, .7, 'stone'),
]; }
function course(id: string, name: string, tagline: string, gates: Gate[], colliders: Collider[], bounds: Course['bounds']): Course {
  let previous = spawn, length = 0;
  for (const g of gates) { length += Math.hypot(g.x - previous.x, g.z - previous.z); previous = { x: g.x, y: g.y, z: g.z }; }
  return { id, name, tagline, gates, colliders, bounds, spawn, length };
}
export const CLASSIC = course('marrow-circuit-1', 'Marrow Circuit', 'The original lap. Squeeze, hop, repeat.', classicGates,
  [makeBox('island', 0, -1, 0, 32, 1, 30, 'floor'), ...obstacles()], { x: 32, z: 30 });
export const LONG = course('long-way-home-2', 'The Long Way Home', 'An outer-island endurance loop with three hop bars and two low tunnels.', [
  ...classicGates.slice(0, 3),
  gate('fork', 'Take the left fork', -32, -25), gate('west-tunnel', 'Second squeeze', -39, -7),
  gate('west-hop', 'West hop', -39, 20), gate('southwest', 'Outside edge', -25, 37),
  gate('south', 'South straight', 0, 40), gate('southeast', 'Keep your momentum', 26, 37),
  gate('east-turn', 'East turn', 39, 22), gate('east-straight', 'Rev country', 39, -3),
  gate('northeast', 'Northbound', 36, -30), gate('north-hop', 'Across the top', 13, -40),
  gate('northwest', 'High-side hop', -12, -40),
  gate('return', 'Back to the inner loop', 0, -28), ...classicGates.slice(4),
], [
  makeBox('island-long', 0, -1, 0, 48, 1, 48, 'floor'), ...obstacles(),
  makeBox('west-roof', -39, 1.9, -18, 4, .35, 2, 'roof'),
  makeBox('west-pillar-a', -43.2, .9, -18, .3, .9, 2, 'stone'),
  makeBox('west-pillar-b', -34.8, .9, -18, .3, .9, 2, 'stone'),
  makeBox('west-hop', -39, .28, 7, 3.8, .28, .35, 'hurdle'),
  makeBox('north-hop', 3, .28, -40, .35, .28, 3.8, 'hurdle'),
], { x: 48, z: 48 });
export const COURSES: Course[] = [CLASSIC, LONG];
export function courseById(id: string): Course {
  const found = COURSES.find(c => c.id === id);
  if (!found) throw new Error('Unknown course.');
  return found;
}
