import type { Builder, Level } from './level';
import type { Collider } from './colliders';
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

export function appendTributary(level: Level, b: Builder) {
  // Two banks, with a lower creek bed and a walk-out downstream for a missed crossing.
  b.floor(287, -190, 316, -155, 0, 5, 'grass');
  b.floor(331, -190, 350, -155, 3.2, 8.2, 'grass');
  b.floor(316, -190, 331, -155, -3.1, 1.9, 'stone');
  b.ramp(324, -3.1, -158.5, 315, 0, -158.5, 4, 'stone');
  for (const [x,z,s] of [[289,-189,2],[296,-188,1.8],[303,-187,1.7],[311,-188,2],
    [288,-164,1.8],[289,-156,2],[302,-156,1.6],[348,-188,2],[344,-157,2],[334,-188,1.8]]) {
    b.prop('tributary_tree', x, x >= 331 ? 3.2 : 0, z, x, s);
    const trunk = b.cyl(x, (x >= 331 ? 3.2 : 0) + 3*s, z, 0.56*s, 3*s, 'wood');
    trunk.hidden = true;
  }
  b.prop('tributary_tree', 340.5, 3.2, -169.5, 1.8, 3.6);
  const trunk = b.cyl(340.5, 14, -169.5, 1.9, 10.8, 'wood'); trunk.hidden = true;
  b.prop('tributary_shelf', 299, 0, -176);
  b.prop('tributary_gate', 313, 0, -180);
  for (const site of [SITES.bed, SITES.quay]) b.prop('tributary_bed', site.x, site.y, site.z);
  b.prop('tributary_stream', 323.5, -3.06, -172.5);
  for (const [x,z,s] of [[296,-181,0.7],[298,-178,0.45],[304,-162,0.7],[332,-174,0.6],[335,-167,.45]]) {
    b.prop('tributary_shelf', x, x >= 331 ? 3.2 : 0, z, x, s);
  }
  // The route's visible footing uses the same ramp transform as player and camera contacts.
  for (const [flag, col] of [
    [TREE_WALK, b.ramp(313, 0.04, -168, 333, 3.24, -168, 3, 'wood', 0.32)],
    [CITY_WALK, b.ramp(177.5, 0.04, -82.5, 156.2, 4.24, -82.5, 2.8, 'wood', 0.32)],
  ] as const) {
    col.hidden = true; col.on = false; level.rootWalks.push({flag, col});
  }
  level.checkpoints.push({id:'cp_tributary', name:'Mourning Wood / Timber Landing', pos:v3(293,0,-168), yaw:Math.PI/2});
  b.prop('shopsign', 189, 2.45, -67.5, 0, 1, {text:'TIMBER LANDING'});
  b.prop('shopsign', 176.5, 1.3, -84, 0, .75, {text:'RECEIVING / QUAY'});
  b.prop('shopsign', 291, 2.1, -170.8, 0, 1, {text:'NECROPOLIS'});
  level.doors.push(
    {id:'wood_in', label:'Take the timber run to Mourning Wood', at:v3(189,0,-66.5), to:v3(293,0,-168),
      checkpoint:'cp_tributary', yaw:Math.PI/2, needFlag:'civic_permit', needCapability:'heart',
      hint:'Mabel clears the Crypt crossing. The creek nursery needs Heart On from Lilith.'},
    {id:'wood_out', label:'Return to the Financial Crypt', at:v3(291,0,-170), to:v3(189,0,-65),
      checkpoint:'cp_crypt', yaw:Math.PI, },
  );
}
