// B2 candidate only. Positions in a room are local to its separate scene.
import { Collider, makeBox, makeCyl } from '../sim/colliders';
import { V3, v3 } from '../sim/math';

export const INTERIORS_BUILD = 'v0.2B B2 candidate 1';
export type RoomId = 'stiff-upper-lip' | 'borrowed-room';
export interface RoomPoint { pos: V3; yaw: number }
export interface RoomDoor extends RoomPoint { label: string; destination: RoomPoint; rewardRequired?: boolean }
export interface InteriorDef {
  id: RoomId; name: string; subtitle: string; reward: string; rewardName: string;
  entrance: RoomPoint; returnPoint: RoomPoint; spawn: RoomPoint;
  doors: RoomDoor[]; rewardPoint: V3; guide: V3; guideName: string; guideKind: string;
  instructions: string[]; colliders: Collider[];
}
export const PUB_BELLS = [v3(0, 0.7, 1), v3(0, 0.7, -3), v3(0, 0.7, -7)];
const point = (x: number, y: number, z: number, yaw = 0): RoomPoint => ({ pos: v3(x, y, z), yaw });

export function buildInteriors(): InteriorDef[] {
  function shell(id: string, wall: string): Collider[] {
    return [
      makeBox(id + ':floor', 0, -0.5, 0, 10, 0.5, 13, 'plank'),
      makeBox(id + ':left', -10, 6, 0, 0.3, 6, 13, wall),
      makeBox(id + ':right', 10, 6, 0, 0.3, 6, 13, wall),
      makeBox(id + ':back', 0, 6, -13, 10, 6, 0.3, wall),
      makeBox(id + ':front', 0, 6, 13, 10, 6, 0.3, wall),
      makeBox(id + ':ceiling', 0, 12, 0, 10, 0.2, 13, 'plank'),
    ];
  }
  const pubCols = shell('pub', 'brick');
  pubCols.push(
    makeBox('pub:bar', 6.7, 0.65, -5, 1.3, 0.65, 5, 'plank'),
    makeBox('pub:beam1', 0, 1.55, -0.8, 2.2, 0.3, 0.35, 'plank'),
    makeBox('pub:beam2', 0, 1.55, -4.8, 2.2, 0.3, 0.35, 'plank'),
  );
  for (const x of [-2.5, 2.5]) pubCols.push(makeBox('pub:rail' + x, x, 0.75, -3, 0.25, 0.75, 6.5, 'plank'));
  for (const z of [1, 6]) pubCols.push(makeBox('pub:table' + z, -6, 0.65, z, 1.1, 0.65, 0.85, 'plank'));
  const pubReturn = point(40.4, 0, -6.2);
  const houseReturn = point(32.6, 0, 7.9, Math.PI);
  const houseCols = shell('house', 'plaster2');
  // A ramp onto the landing, then a raised attic shelf across a jump. Falling is harmless.
  const rise = 3, run = 7, pitch = -Math.atan2(rise, run);
  houseCols.push(
    makeBox('house:ramp', -6.4, 1.5 - Math.cos(pitch) * 0.2, 1.5 + Math.sin(pitch) * 0.2, 1.8, 0.2, Math.hypot(rise, run) / 2, 'plank', Math.PI, pitch),
    makeBox('house:landing', -6.4, 2.8, -3.55, 1.8, 0.2, 1.4, 'plank'),
    makeBox('house:attic', 0.2, 3.9, -2.8, 3.2, 0.2, 1.7, 'plank'),
    makeBox('house:bridge', 1.5, 3.9, -6.5, 1.1, 0.2, 2, 'plank'),
    makeBox('house:loft', 2.8, 3.9, -10, 3.2, 0.2, 1.5, 'plank'),
    makeBox('house:bed', 6.8, 0.45, 5, 1.1, 0.45, 2, 'plank'),
    makeBox('house:desk', 6.7, 0.6, -2.2, 1.3, 0.6, 0.8, 'plank'),
  );
  const rooms: InteriorDef[] = [
    {
      id: 'stiff-upper-lip', name: 'Stiff Upper Lip', subtitle: 'The Long Pour',
      reward: 'b2:pub:tab', rewardName: 'House Tab',
      entrance: point(40.4, 0, -8.7), returnPoint: pubReturn, spawn: point(0, 0, 8.8, Math.PI),
      doors: [
        { ...point(0, 0, 12.3, Math.PI), label: 'Return to Dead End', destination: pubReturn },
        { ...point(8.8, 0, -11.5), label: 'Delivery door to Yard Road', destination: point(38, 0, 12.2), rewardRequired: true },
      ],
      rewardPoint: v3(4.2, 0, -8.6), guide: v3(-5.5, 0, 8.8), guideName: 'Tapster', guideKind: 'zombie',
      instructions: [
        'House sport: become the barrel. Fold to a torso, line up with the brass bells and release a Rev Roll. Ring all three in order on one run. Start again at the first bell if you miss.',
        'The two low beams are why we do not accept standing orders. Lumbar Support from The Big Finish supplies the rev. The front door is always open.',
        'Earn a House Tab at the counter: free rib refills here and the delivery door to Yard Road. The old Funny Bone cellar next door still has its own rules.',
      ], colliders: pubCols,
    },
    {
      id: 'borrowed-room', name: 'The Borrowed Room', subtitle: 'One room. Considerable attic.',
      reward: 'b2:attic:key', rewardName: 'Latchkey',
      entrance: point(32.6, 0, 9.4, Math.PI), returnPoint: houseReturn, spawn: point(0, 0, 8.8, Math.PI),
      doors: [
        { ...point(0, 0, 12.3, Math.PI), label: 'Return to Dead End', destination: houseReturn },
        { ...point(4.7, 4.1, -10.7), label: 'Linen chute to Pub Lane', destination: pubReturn, rewardRequired: true },
      ],
      rewardPoint: v3(1.2, 4.1, -10), guide: v3(5.4, 0, 8), guideName: 'The Lodger', guideKind: 'ghost',
      instructions: [
        'My latchkey is upstairs. The landlord calls this one room. He measures from outside.',
        'Take the left ramp, stand on the landing, then jump across to the higher attic shelf. Legs from Francis make that jump. A fall lands on the floor; try again or leave through the front door.',
        'Keep the key when you find it. It opens the linen chute straight to Pub Lane. No rent, no new bones, and absolutely no refund on the view.',
      ], colliders: houseCols,
    },
  ];
  for (const r of rooms) {
    const c = makeCyl(r.id + ':guide', r.guide.x, r.guide.y + 0.9, r.guide.z, 0.46, 0.9, 'stone');
    c.hidden = true; c.noCam = true; r.colliders.push(c);
  }
  return rooms;
}
