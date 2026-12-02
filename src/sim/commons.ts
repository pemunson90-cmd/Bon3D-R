import { makeBox, makeCyl } from './colliders';
import type { ActivityDef } from './expansion-types';
import type { Level } from './level';
import { v3, type V3 } from './math';

const BOWL = -0.65;
const WEST_BANK = -0.68;
const CREST = 4.1;
const PERCH = 2.65;

const rally: ActivityDef = {
  id: 'commons_rally',
  name: 'Rib Rally',
  description: 'Roll as a torso around the low circuit, under the arch and back to the start.',
  zone: 'commons',
  flag: 'commons_roll_done',
  reward: 'The Bone Dial lift takes you straight up to the crest.',
  seconds: 32,
  stages: [
    { pos: v3(25.55, BOWL, 22.15), radius: 1.75, form: 'torso' },
    { pos: v3(25.5, BOWL, 28.1), radius: 1.55, form: 'torso' },
    { pos: v3(18.0, BOWL, 28.45), radius: 1.35, form: 'torso' },
    { pos: v3(14.9, WEST_BANK, 24.55), radius: 1.4, form: 'torso' },
    { pos: v3(21.25, BOWL, 20.9), radius: 1.5, form: 'torso' },
    { pos: v3(25.55, BOWL, 22.15), radius: 1.75, form: 'torso' },
  ],
};

const flight: ActivityDef = {
  id: 'commons_flight',
  name: 'Last Flight',
  description: 'Run tall for height or roll for speed. Jump at the west lip. Stand and hold Jump to glide through the second ring.',
  zone: 'commons',
  flag: 'commons_wing_done',
  reward: 'Use the return draft to ride back to the Bone Dial.',
  needCapability: 'glide',
  reportTime: true,
  stages: [
    { pos: v3(15.1, CREST, 36.25), radius: 1.75 },
    { pos: v3(8.35, 5.85, 36.25), radius: 1.65 },
    { pos: v3(4.65, 4.9, 36.25), radius: 1.3, form: 'upright', gliding: true },
    { pos: v3(1.05, PERCH, 36.25), radius: 1.55, form: 'upright', grounded: true },
  ],
};

export function appendCommons(level: Level) {
  const { colliders, props, signs, checkpoints, activities, doors } = level;
  const disk = (id: string, x: number, top: number, z: number, r: number, depth: number, mat: string, skirt = 0) => {
    const col = makeCyl('commons_' + id, x, top - depth / 2, z, r, depth / 2, mat);
    col.skirt = skirt;
    colliders.push(col);
  };
  const ramp = (id: string, a: V3, b: V3, width: number, mat: string) => {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const yaw = Math.atan2(dx, dz), pitch = -Math.atan2(dy, Math.hypot(dx, dz));
    const h = 0.35;
    // The authored endpoints are the top surface; shift the box down along its local normal.
    colliders.push(makeBox('commons_' + id,
      (a.x + b.x) / 2 - Math.sin(pitch) * Math.sin(yaw) * h,
      (a.y + b.y) / 2 - Math.cos(pitch) * h,
      (a.z + b.z) / 2 - Math.sin(pitch) * Math.cos(yaw) * h,
      width / 2, h, Math.hypot(dx, dy, dz) / 2, mat, yaw, pitch));
  };
  const prop = (type: string, x: number, y: number, z: number, yaw = 0, s = 1, text?: string) =>
    props.push({ type, x, y, z, yaw, s, text });
  const sign = (id: string, x: number, y: number, z: number, yaw: number, title: string, text: string[]) => {
    signs.push({ id: 'commons_' + id, pos: v3(x, y, z), yaw, title, text });
    prop('sign', x, y, z, yaw, 1, title);
  };

  // The road entrance opens into two shallow bowls, with an easy roll around the Dial.
  ramp('approach', v3(34.42, -0.02, 19.55), v3(26.7, BOWL, 22.05), 3.75, 'stone');
  disk('green', 22.25, BOWL, 25.3, 7.2, 3.5, 'dirt', 6.25);
  disk('west_bank', 16.9, WEST_BANK, 26.7, 5.4, 2.9, 'dirt', 5.7);
  disk('dial_foot', 21.4, -0.45, 25.05, 1.45, 0.4, 'stone');
  disk('dial_pedestal', 21.4, 4.6, 25.05, 0.63, 5.05, 'copper');
  disk('dial_collar', 21.4, 4.75, 25.05, 0.85, 0.32, 'iron');
  prop('gear', 21.4, 5.75, 25.05, 0.8, 2.7);
  prop('torch', 21.4, 3.15, 25.05, 0, 1);
  prop('bench', 24.05, BOWL, 24.9, 1.25);
  prop('lamp', 28.05, BOWL, 25.4, 0, 0.86);
  prop('tree', 14.1, WEST_BANK, 23.4, -0.4, 0.86);
  prop('pumpkin', 24.15, BOWL, 19.8, 0, 0.9);
  prop('lamp', 24, BOWL, 29.65, 0, 0.8);

  // A low stone arch naturally teaches returning to torso form after the Legs are recovered.
  colliders.push(
    makeBox('commons_arch_cap', 18.1, 0.7, 28.45, 0.55, 0.22, 1.7, 'ruin'),
    makeBox('commons_arch_north', 18.1, -0.09, 26.94, 0.58, 0.59, 0.22, 'ruin'),
    makeBox('commons_arch_south', 18.1, -0.09, 29.96, 0.58, 0.59, 0.22, 'ruin'),
  );
  const bank = (name: string, x: number, y: number, z: number, radius: number, angles: number[]) => {
    for (const [i, a] of angles.entries()) {
      const rail = makeBox('commons_' + name + i, x + Math.cos(a) * radius, y + 0.44, z + Math.sin(a) * radius,
        0.2, 0.44, 0.94, 'stone', -a);
      rail.noCam = true;
      colliders.push(rail);
    }
  };
  bank('outer_wall_', 22.25, BOWL, 25.3, 6.88, [-0.16, 0.095, 0.35, 0.605, 0.86, -1.92, -1.665, -1.41, -1.155]);
  bank('west_wall_', 16.9, WEST_BANK, 26.7, 5.2, [3.47, 3.81, 4.15, 4.49, 4.83]);

  // The south climb and west descent form a second circuit around the hill.
  // Slightly overlap the high end of each incline so the sphere clears the landing's round edge.
  ramp('rise', v3(24.75, BOWL, 29.65), v3(23.02, 1.29, 32.88), 3.5, 'dirt');
  disk('turn_one', 22.1, 1.18, 34.6, 2.2, 3.4, 'stone', 5.8);
  ramp('turn', v3(22.05, 1.18, 34.9), v3(20.46, 2.8, 38.27), 3.55, 'dirt');
  disk('turn_two', 19.45, 2.69, 40.4, 2.46, 3.8, 'dirt', 6.8);
  ramp('last_rise', v3(19.4, 2.69, 40.42), v3(17.35, CREST + 0.11, 38.42), 3.5, 'stone');
  disk('crest', 15.1, CREST, 36.25, 3.25, 4.4, 'stone', 8.2);
  ramp('west_descent', v3(13.82, CREST + 0.11, 33.43), v3(12.25, 2.17, 30), 3.2, 'dirt');
  disk('descent_turn', 12.25, 2.17, 30, 1.95, 3.2, 'dirt', 5.4);
  ramp('west_return', v3(12.36, 2.28, 28.18), v3(12.55, WEST_BANK, 24.65), 3.15, 'dirt');
  prop('lamp', 23.5, 1.18, 34.8, 0, 0.76);
  prop('bench', 15.3, CREST, 38.1, Math.PI / 2);

  // There is no lower connection to the perch, and its 8.5 m air gap is visible from the wing sign.
  disk('perch', 1.05, PERCH, 36.25, 2.35, 3.2, 'column', 8);
  prop('torch', -0.22, PERCH, 36.8, 0, 0.85);
  prop('pedestal', 0.05, PERCH, 35.2, 0, 0.75);
  sign('entrance_sign', 32.1, -0.19, 19.35, 1.25, 'Last Orders Green',
    ['Bone Dial ahead. Take the low track for Rib Rally or follow the stone climb to the lookout.']);
  sign('rally_sign', 27.7, BOWL, 22.4, 0.55, 'Rib Rally',
    ['Start at the brass ring. Roll through the low arch and back around the Dial. Brake at the tight turns.', 'One lap gets the lift running. Limbs may be folded and stored in the usual place.']);
  sign('flight_sign', 16.6, CREST, 36.95, 1.6, 'Last Flight',
    ['No jumping the gap without a Bone Wing. The far perch has a return draft.', 'Jump twice from the west lip. Tall legs give you height. A rolling start gets you across faster: press {form} in the air to unfold. Hold {jump} for the glide ring, then let go above the perch.']);
  sign('lift_sign', 23.05, BOWL, 25.8, 1.4, 'Bone Dial lift',
    ['Rib Rally finishers ride straight up to the crest. Everyone else gets to appreciate the landscaping.']);

  checkpoints.push(
    { id: 'cp_commons', pos: v3(26, BOWL, 25.1), yaw: 1.25, name: 'Last Orders Green' },
    { id: 'cp_commons_crest', pos: v3(16.15, CREST, 35.15), yaw: -Math.PI / 2, name: 'Bone Dial Crest' },
  );
  doors.push(
    { id: 'commons_lift', label: 'Ride the Bone Dial lift', at: v3(23.2, BOWL, 25.1), to: v3(16.15, CREST, 35.15),
      yaw: -Math.PI / 2, checkpoint: 'cp_commons_crest', marker: 'lift', needFlag: rally.flag, hint: 'Finish Rib Rally to start the lift.' },
    { id: 'commons_draft', label: 'Ride the return draft', at: v3(1.05, PERCH, 36.25), to: v3(26, BOWL, 25.1),
      yaw: 1.25, checkpoint: 'cp_commons', marker: 'draft', needFlag: flight.flag, hint: 'Fly both air rings and land here to catch the return draft.' },
  );
  activities.push(rally, flight);
}
