// B3 candidate content. Names, copy and badges are provisional, not predecessor canon.
import { V3, v3 } from '../sim/math';
import type { Form } from '../sim/player';

export type ActivityId = 'torso' | 'standing' | 'wing';
export interface Target {
  pos: V3; radius: number; action: 'roll' | 'brake' | 'land' | 'glide'; label: string;
}
export interface ActivityDef {
  id: ActivityId; name: string; badge: string; flavor: string; instructions: string;
  start: V3; form: Form; needs: string[]; locked: string; seconds: number; targets: Target[];
}
const target = (x: number, y: number, z: number, action: Target['action'], label: string, radius = 1): Target =>
  ({ pos: v3(x, y, z), radius, action, label });

export const ACTIVITIES: readonly ActivityDef[] = [
  {
    id: 'torso', name: 'Loose Rib Circuit', badge: 'Careful Cargo',
    flavor: 'Delivery standard: arrive with most of yourself.',
    instructions: 'Roll through 1, 2 and 3 in order, then stop inside STOP. Hold REV/BRAKE to slow down. No Rev Roll upgrade needed.',
    start: v3(3, 0, 3), form: 'torso', needs: [], locked: 'Use FORM to fall to pieces.', seconds: 45,
    targets: [target(4, 0, -1, 'roll', 'Roll through 1'), target(0, 0, -3, 'roll', 'Turn through 2'),
      target(-3, 0, 0, 'roll', 'Roll through 3'), target(0, 0, 3, 'brake', 'Stop inside STOP', 1.25)],
  },
  {
    id: 'standing', name: 'A Leg Up', badge: 'Standing Ovation',
    flavor: 'Five steps. Zero excuses about having no legs.',
    instructions: 'Stand up and jump onto each numbered stump around the Finale Spire. Land on every top in order. Finish on the ledge. Falling means you can try the jump again.',
    start: v3(-13, 0, -1), form: 'upright', needs: ['legs'], locked: 'Return with legs from Francis, then stand up.', seconds: 75,
    targets: [
      ...[2.5, 1.85, 1.2, 0.55, -0.1].map((a, i) => target(-7 + Math.cos(a) * 5.2, 0.6 * (i + 1), -7 + Math.sin(a) * 5.2, 'land', `Land on stump ${i + 1}`, 1.05)),
      target(-4, 3.6, -8.4, 'land', 'Land on the spire ledge', 0.85),
    ],
  },
  {
    id: 'wing', name: 'Return to Sender', badge: 'Air Mail',
    flavor: 'The address is familiar. The landing is your problem.',
    instructions: 'From the Works overlook, jump toward the rings and hold JUMP to glide through both. Release over the north ledge to land, then return to the arena floor at HOME.',
    start: v3(0, 14, -38), form: 'upright', needs: ['legs', 'wing'], locked: 'Return with the Bone Wing from Nose Fur Alpha 2, standing up.', seconds: 40,
    targets: [target(0, 14, -32, 'glide', 'Glide through ring 1', 2), target(0, 12.5, -25, 'glide', 'Glide through ring 2', 2),
      target(0, 7, -19.5, 'land', 'Release JUMP and land on the north ledge', 2),
      target(4, 0, -12, 'land', 'Land inside HOME in the arena', 1.5)],
  },
];
export const ACTIVITY_BUILD = 'v0.2B B3 candidate 1';
export const badgeFlag = (id: ActivityId) => `b3:badge:${id}`;
