// A continuous extension of Last Bell Common, using the same ground, favors and return markers.
import type { Level } from './level';
import { makeBox, makeCyl } from './colliders';
import { terrainHeight, type Terrain } from './terrain';
import { v3 } from './math';

export const BELL_GARDEN_ROUTES: Record<string, [number, number][]> = {
  ridge: [[94, 31], [104, 32], [113, 34], [126, 39], [136, 47], [132, 57], [121, 62], [109, 60], [98, 53], [88, 43], [84, 41]],
  meadow: [[94, 31], [100, 37], [102, 45], [98, 53], [88, 43], [84, 41]],
  crosswalk: [[113, 34], [116, 38], [113, 43], [108, 44], [102, 45]],
};

export function appendBellGardens(level: Level, ground: Terrain) {
  const y = (x: number, z: number) => {
    const h = terrainHeight(ground, x, z);
    if (h === null) throw new Error(`Bell Gardens outside shared ground: ${x}, ${z}`);
    return h;
  };
  const at = (x: number, z: number) => v3(x, y(x, z), z);
  const prop = (type: string, x: number, z: number, yaw = 0, s = 1) => {
    level.props.push({ type, x, y: y(x, z), z, yaw, s });
    if (type === 'bench' || type === 'lamp') {
      const radius = type === 'bench' ? 0.75 : 0.14, height = type === 'bench' ? 0.9 : 3.2;
      const body = makeCyl(`garden_${type}_${x}_${z}`, x, y(x, z) + height * s / 2, z, radius * s, height * s / 2, 'stone');
      body.hidden = true; body.noCam = true; level.colliders.push(body);
    }
  };
  const sign = (id: string, x: number, z: number, title: string, text: string[], yaw = -Math.PI / 2) => {
    level.signs.push({ id: 'garden_' + id, pos: at(x, z), yaw, title, text });
    level.props.push({ type: 'sign', x, y: y(x, z), z, yaw, s: 1, text: title });
  };

  // One local checkpoint, outside the activity start and every prop's solid envelope.
  level.checkpoints.push({ id: 'cp_bell_gardens', pos: at(110, 32), yaw: 1.1, name: 'Repossession Grounds' });
  const post = makeCyl('post_cp_bell_gardens', 110 + Math.cos(1.1) * 1.25, y(110, 32) + 1,
    32 - Math.sin(1.1) * 1.25, 0.2, 1, 'stone');
  post.hidden = true; post.noCam = true; level.colliders.push(post);
  prop('lamp', 110, 30.7, 0, 0.8);
  sign('fork', 99, 33, 'REPOSSESSION GROUNDS', [
    'Left: the long ridge, surveyor and inspection mast. Right: the short meadow path to Quiet Corner.',
    'Both ways are public. Follow the pale soil back to the giant calipers and Dead End.']);

  // A mechanical keeper and a readable route card, without introducing another NPC dialogue system.
  prop('bell_tender', 111, 36.5, -1.0);
  const tender = makeCyl('garden_tender_body', 111, y(111, 36.5) + 1.0, 36.5, 0.55, 1, 'copper');
  tender.hidden = true; level.colliders.push(tender);
  sign('tender', 110, 37.7, 'PLOT INSPECTOR', [
    'The municipal surveyor holds a clipboard: "We measure graves while the occupants are still available for fitting."',
    'The start ring is just north of me. After Francis returns your legs, inspect the boundaries: roll under the low survey frame, stand at the inspection mast, collapse for the low plot markers, then stand to file your report.',
    'A completed survey restores your ribs, earns a local favor and opens the inspection return draft to Dead End. Three local favors earn the guest badge.']);

  // Low pruning arch spans the crosswalk. The main ridge is a clear standing bypass.
  const archFloor = y(116, 38);
  level.colliders.push(
    makeBox('garden_arch_top', 116, archFloor + 1.40, 38, 2.35, 0.22, 0.5, 'wood'),
    makeBox('garden_arch_left', 113.8, archFloor + 0.6, 38, 0.22, 0.6, 0.55, 'wood'),
    makeBox('garden_arch_right', 118.2, archFloor + 0.6, 38, 0.22, 0.6, 0.55, 'wood'),
  );
  // Offset the target beyond the arch so the visible ceiling cannot obscure its ring.
  const stage = (x: number, z: number, form: 'torso' | 'upright') => ({ pos: at(x, z), radius: 1.6, form, grounded: true });
  level.activities.push({
    id: 'bell_garden_round', name: "Plot Inspection", zone: 'town', flag: 'bell_garden_round_done', needCapability: 'stand', seconds: 85,
    description: 'Roll under the survey frame. Stand at the inspection mast, collapse at the low plot markers, then stand to file the report. Follow the gold rings.',
    reward: 'Local favor earned. Ribs restored; the inspection return draft to Dead End is open.',
    stages: [stage(113, 34, 'upright'), stage(116, 39.2, 'torso'), stage(126, 39, 'torso'),
      stage(136, 47, 'upright'), stage(132, 57, 'upright'), stage(121, 62, 'torso'),
      stage(109, 60, 'torso'), stage(102, 45, 'upright'), stage(113, 34, 'upright')],
  });
  level.doors.push({ id: 'garden_return', label: 'Catch the inspection return draft', at: at(136, 50.5), to: v3(32.4, 0, 0),
    yaw: Math.PI / 2, checkpoint: 'cp_town', marker: 'draft', needFlag: 'bell_garden_round_done',
    hint: 'Finish Plot Inspection to open this return to Dead End. The meadow path is always open.' });
  sign('lookout', 134, 48.5, 'INSPECTION MAST', [
    'The giant calipers are west. Quiet Corner is southwest, down the allotment ridge. The nearer meadow cuts the walk in half.',
    'The mast catches wind. Inspectors with completed paperwork may use the return draft. Everyone else can walk.']);
  prop('wind_harp', 139.5, 47, -0.6);
  const harp = makeCyl('garden_harp_base', 139.5, y(139.5, 47) + 3.8, 47, 0.5, 3.8, 'wood');
  harp.hidden = true; level.colliders.push(harp);
  prop('bench', 133.8, 44.5, -1.2);
  sign('meadow', 98.8, 48, 'QUIET CORNER / SURVEY FRAME', [
    'Southwest: the free bench at Quiet Corner. North: the giant calipers. East: the plot inspector and the long ridge.',
    'Short path, long view. Please do not sit on an occupied plot.'], Math.PI);

  for (const [x, z, s] of [[107, 28, 1], [122, 30, 1.2], [138, 38, 0.9], [138, 58, 1.1], [119, 67, 1.2], [103, 60, 0.9]]) {
    prop('tree', x, z, x, s);
    const tree = makeCyl(`garden_tree_${x}_${z}`, x, y(x, z) + 1.7 * s, z, 0.34 * s, 1.7 * s, 'wood');
    tree.hidden = true; tree.noCam = true; level.colliders.push(tree);
  }
  for (const [x, z] of [[106, 34], [123, 37], [134, 52], [126, 61], [107, 56], [100, 41]]) prop('lamp', x, z, 0, 0.75);
  for (const [x, z] of [[119, 59], [123, 64], [114, 58], [108, 47], [129, 43], [117, 32], [101, 51]]) {
    prop('bell_flowers', x, z, x, 1.1);
  }
}
