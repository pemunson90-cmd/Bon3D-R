import type { Builder, Level } from './level';
import { makeTerrain, type Collider } from './colliders';
import { createTerrain, terrainFace, terrainHeight } from './terrain';
import { v3 } from './math';

export interface RootWalk { flag: string; col: Collider }
export const TREE_WALK = 'wood_root_walk';
export const CITY_WALK = 'wood_quay_walk';
export const SITES = {
  shelf: v3(299, 0, -176), bed: v3(311, 0, -168), sluice: v3(313, 0, -180),
  crown: v3(337, 3.2, -168), quay: v3(176.5, 0, -82.5),
};
export type Site = keyof typeof SITES;
export const SITE_LABEL: Record<Site, string> = {
  shelf: 'seed shelf', bed: 'nursery bed', sluice: 'creek gate', crown: 'crown seed', quay: 'quay planter',
};

export function tributaryObjective(flags: ReadonlySet<string>) {
  if (flags.has(CITY_WALK)) return 'The living root joins the Financial Crypt bank directly to Receiving roof.';
  if (flags.has('wood_crown')) return 'Take the crown seed to the cracked planter at the north end of the Financial Crypt canal.';
  if (flags.has(TREE_WALK)) return 'Cross the grown root to the old tree. Its crown seed can travel.';
  if (flags.has('wood_planted')) return 'The nursery bed needs creek water. Pull the sluice with Heart On.';
  if (flags.has('wood_seed')) return 'Carry the loose seed to the nursery bed beside the creek. Use Heart On there.';
  return flags.has('wood_water') ? 'The furrow is wet. Pull a seed from the shelf, then plant it by the creek.' : 'The creek bed is dry. The seed shelf and the timber sluice both answer Heart On.';
}

// A single pulse acts on the nearest site. Opening the sluice first is a valid solution.
export function tendSite(site: Site, flags: Set<string>): string {
  switch (site) {
    case 'shelf':
      if (flags.has('wood_seed')) return 'The shelf is empty. The seed has already come away.';
      flags.add('wood_seed'); break;
    case 'bed':
      if (!flags.has('wood_seed')) return 'Loose earth. A seed lies on the broad shelf fungus by the entrance.';
      if (flags.has('wood_planted')) return tributaryObjective(flags);
      flags.add('wood_planted'); break;
    case 'sluice':
      if (flags.has('wood_water')) return 'The creek is already feeding the nursery furrow.';
      flags.add('wood_water'); break;
    case 'crown':
      if (!flags.has(TREE_WALK)) return 'The crown is closed. Feed the roots on the opposite bank.';
      flags.add('wood_crown'); break;
    case 'quay':
      if (!flags.has('wood_crown')) return 'Wet soil, nothing growing. Across the water is Receiving roof. The timber landing serves Mourning Wood.';
      flags.add(CITY_WALK); break;
  }
  if (flags.has('wood_planted') && flags.has('wood_water')) flags.add(TREE_WALK);
  return tributaryObjective(flags);
}

// The drag follows the lower edge of the existing footpath. Each station is a
// section of the west bank, shared by the rendered mesh and terrain contacts.
const haulRoad = {
  halfWidth: 2.2,
  shoulder: 2.7,
  stations: [
    { x: 294, centerZ: -167.5, height: 0 },
    { x: 298, centerZ: -165.4, height: -0.85 },
    { x: 302, centerZ: -163.8, height: -1.65 },
    { x: 306, centerZ: -164.8, height: -0.48 },
    { x: 310, centerZ: -167.8, height: 0 },
  ],
};

// The two fixed rows tie the shaped strip into the untouched, level bank.
// Across the road the flat bed gives way to a continuous walkable shoulder.
function haulVertex(x: number, z: number) {
  if (z <= -174 || z >= -158) return;
  const station = haulRoad.stations.find(row => row.x === x);
  if (!station) return;
  const { centerZ, height } = station;
  const edge = haulRoad.halfWidth + haulRoad.shoulder;
  switch (z) {
    case -172: return v3(x, 0, centerZ - edge);
    case -170: return v3(x, height, centerZ - haulRoad.halfWidth);
    case -168: return v3(x, height, centerZ);
    case -166: return v3(x, height, centerZ + haulRoad.halfWidth);
    case -164: return v3(x, 0, centerZ + edge);
    default: {
      const outside = centerZ + edge;
      return v3(x, 0, outside + (-158 - outside) * (z + 164) / 6);
    }
  }
}

// Section lines follow the creek. One closed triangulation supplies the banks, streambed and paths.
function carveCreek(level: Level) {
  const ground = createTerrain(-6);
  const section = [280, 285, 290, ...haulRoad.stations.map(station => station.x), 313, 316, 317.5, 322, 326, 329.5, 331, 335, 340, 345, 350, 356];
  const rows = [];
  for (let z = -196; z <= -148; z += 2) {
    const bend = Math.sin((z + 168) * .23) * 1.25;
    const row = section.map(x => {
      const road = haulVertex(x, z);
      if (road) return road;
      const edge = Math.min(1, Math.max(0, (x - 311) / 4), Math.max(0, (336 - x) / 4));
      const px = x + bend * edge;
      const height = x >= 331 ? 3.2 : x > 316 ? -3.15 : 0;
      const rim = Math.max(0, -180-z, z+158) * .22 + Math.max(0, 290-x, x-345) * .25;
      const y = x > 313 && x < 335 ? height : height + rim * (.8 + .35*Math.sin(px*.29 + z*.17));
      return v3(px,y,z);
    });
    rows.push(row);
  }
  for (let j = 1; j < rows.length; j++) for (let i = 1; i < section.length; i++) {
    const a=rows[j-1][i-1], b=rows[j][i-1], c=rows[j][i], d=rows[j-1][i];
    const midX=(a.x+c.x)/2, midZ=(a.z+c.z)/2;
    const pathZ=-168-3*Math.sin((midX-293)*.18);
    const zRow = rows[j - 1][0].z;
    const onDrag = section[i - 1] >= 290 && section[i] <= 313;
    const roadBed = onDrag && zRow >= -170 && zRow < -166;
    const ridge = onDrag && zRow === -174;
    const mat=section[i] > 316 && section[i] <= 331 ? 'rock' : roadBed || ridge || Math.abs(midZ-pathZ) < 2.1 ? 'dirt' : 'grass';
    terrainFace(ground,a,b,c,mat); terrainFace(ground,a,c,d,mat);
  }
  const last = rows.length-1;
  const rim=[...rows[0], ...rows.slice(1).map(r=>r[r.length-1]), ...rows[last].slice(0,-1).reverse(),
    ...rows.slice(1,-1).reverse().map(r=>r[0])];
  for (let i=0;i<rim.length;i++) {
    const a=rim[i], b=rim[(i+1)%rim.length], loA=v3(a.x,-6,a.z), loB=v3(b.x,-6,b.z);
    terrainFace(ground,a,b,loB,'rock'); terrainFace(ground,a,loB,loA,'rock');
    terrainFace(ground,v3(321,-6,-172),loA,loB,'rock');
  }
  level.colliders.push(makeTerrain('tributary_ground',ground));
  return ground;
}

export function appendTributary(level: Level, b: Builder) {
  // Two banks, with a lower creek bed and a walk-out downstream for a missed crossing.
  const ground = carveCreek(level);
  b.ramp(324, -3.1, -158.5, 315, 0, -158.5, 4, 'stone');
  for (const [x,z,s] of [[289,-189,2],[296,-188,1.8],[303,-187,1.7],[311,-188,2],
    [288,-164,1.8],[289,-156,2],[302,-156,1.6],[348,-188,2],[344,-157,2],[334,-188,1.8],
    [351,-185,2.6],[349,-179,1.9],[353,-173,2.5],[346,-180,1.4],[352,-162,2],
    [288,-183,1.2],[301,-191,2],[308,-192,1.4],[294,-154,1.3]]) {
    const y = terrainHeight(ground, x, z)!;
    b.prop('tributary_tree', x, y, z, x, s);
    const trunk = b.cyl(x, y + 3*s, z, 0.56*s, 3*s, 'wood');
    trunk.hidden = true;
  }
  b.prop('tributary_tree', 340.5, 3.2, -169.5, 1.8, 3.6);
  const trunk = b.cyl(340.5, 14, -169.5, 1.9, 10.8, 'wood'); trunk.hidden = true;
  b.prop('tributary_shelf', 299, 0, -176);
  b.prop('tributary_gate', 313, 0, -180);
  b.prop('tributary_bed', SITES.bed.x, SITES.bed.y, SITES.bed.z);
  // Offset the open soil beside the approach, so the standing body does not hide it.
  b.prop('tributary_quay_bed', 175.4, 0, -82.5);
  b.prop('tributary_stream', 323.5, -3.06, -172.5);
  for (const [x,z,s] of [[296,-181,0.7],[298,-178,0.45],[304,-158.5,0.7],[332,-174,0.6],[335,-167,.45]]) {
    b.prop('tributary_shelf', x, x >= 331 ? 3.2 : 0, z, x, s);
  }
  // The route's visible footing uses the same ramp transform as player and camera contacts.
  for (const [flag, col] of [
    [TREE_WALK, b.ramp(313, 0.04, -168, 331.1, 3.36, -168, 3, 'wood', 0.32)],
    [CITY_WALK, b.ramp(177.5, 0.04, -82.5, 157.95, 4.35, -82.5, 2.8, 'wood', 0.32)],
  ] as const) {
    col.hidden = true; col.on = false; level.rootWalks.push({flag, col});
  }
  level.checkpoints.push({id:'cp_tributary', name:'Mourning Wood / Timber Landing', pos:v3(293,0,-168), yaw:Math.PI/2});
  const dragMarker = v3(294, 0, -164);
  level.signs.push({id:'wood_drag_marker', pos:dragMarker, yaw:-2.6, title:'Old log drag',
    text:['Cutters walked the high side. Their logs wore the low bend on the way to the nursery.']});
  b.prop('sign', dragMarker.x, dragMarker.y, dragMarker.z, -2.6, 1, {text:'OLD LOG DRAG'});
  // The freight sits behind the boarding marks. Step the collision in with each row of logs.
  for (const [x, z, yaw, destination] of [
    [189, -70.15, -0.17, 'TO MOURNING WOOD'],
    [287.5, -170.65, Math.PI / 2, 'TO FINANCIAL CRYPT'],
  ] as const) {
    b.prop('timber_load', x, 0, z, yaw, 1, { text: destination });
    for (let row = 0; row < 3; row++) {
      b.box(x, 0.51 + row * 0.91, z, 1.56 - row * 0.53, 0.5, 1.18, 'wood', yaw).hidden = true;
    }
  }
  b.prop('shopsign', 176.5, 1.3, -84, 0, .75, {text:'RECEIVING / QUAY'});
  level.doors.push(
    {id:'wood_in', label:'Take the timber run to Mourning Wood', at:v3(189,0,-66.5), to:v3(293,0,-168),
      checkpoint:'cp_tributary', yaw:Math.PI/2, needFlag:'civic_permit', needCapability:'heart',
      hint:'Mabel clears the Crypt crossing. The creek nursery needs Heart On from Lilith.'},
    {id:'wood_out', label:'Return to the Financial Crypt', at:v3(291,0,-170), to:v3(189,0,-65),
      checkpoint:'cp_crypt', yaw:-Math.PI / 2, },
  );
}
