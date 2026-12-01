import type { Level } from '../sim/level';
import type { V3 } from '../sim/math';

export interface Landmark {
  id: string;
  name: string;
  note: string;
  // Sketch location; arrival separates solid landmarks from walkable observation spots.
  pos: V3;
  arrival?: V3;
  radius: number;
  height: number;
}

/** Anchors come from this actual level. Missing anchors contribute no phantom entries.
 * Expanded areas can supply additional Landmarks without editing geometry or this registry.
 */
export function landmarksFor(level: Level): Landmark[] {
  const result: Landmark[] = [];
  const add = (id: string, name: string, note: string, pos: V3 | undefined, radius = 4, arrival?: V3) => {
    if (pos) result.push({ id, name, note, pos: { ...pos }, arrival, radius, height: 1.6 });
  };
  const cp = (id: string) => level.checkpoints.find(c => c.id === id)?.pos;
  add('crater', 'The Big Finish crater', 'Broken arena walls surround the landing crater.', cp('cp_spawn'));
  const spire = level.colliders.find(c => c.id === 'spire');
  if (spire) add('spire', 'Finale Spire', 'The tall stone needle above the broken arena. Column stumps circle its base.',
    { x: spire.c.x, y: spire.c.y - spire.h.y, z: spire.c.z }, 4.5,
    { x: spire.c.x + 7.2, y: spire.c.y - spire.h.y, z: spire.c.z });
  add('causeway', 'Sore Loser\'s Causeway', 'A narrow stone crossing between the arena and the town.', cp('cp_causeway'), 3);
  add('town', 'Dead End entrance', 'Warm shop fronts and the stone road mark the town entrance.', cp('cp_town'), 3);
  const pub = level.props.find(p => p.type === 'shopsign' && p.text === 'STIFF UPPER LIP');
  if (pub) add('pub', 'Stiff Upper Lip frontage', 'The pub sign faces the town street.', { x: pub.x, y: 0, z: pub.z + 3 }, 3);
  add('station-a', 'Dead End Station', 'The roofed platform beside the Franken Line track.', cp('cp_stationA'), 3);
  add('yard', 'Yard Gate', 'The town road meets the enclosed workshop yard here.', cp('cp_yard'), 3);
  add('station-b', 'Belfry Works Station', 'A roofed rail platform high above the town.', cp('cp_stationB'), 3);
  add('works', 'Works Deck', 'Steel walkways below the tower.', cp('cp_works'), 3);
  add('belfry', 'Belfry Door', 'The high doorway at the tower landing.', cp('cp_bat'), 3);
  add('terrace', 'Wing School terrace', 'An open terrace beside the tower.', cp('cp_terrace'), 3);
  add('perch', 'Halfway Perch', 'A small landing between the high terraces and the lower hollow.', cp('cp_t2'), 2.5);
  add('flame', 'The Old Flame entrance', 'Wine-coloured stone and amber lamps at the hollow entrance.', cp('cp_lilith'), 3);
  add('edge', 'World\'s Edge threshold', 'The stone threshold at the far side of the hollow.', cp('cp_threshold'), 2.5);
  return result;
}
