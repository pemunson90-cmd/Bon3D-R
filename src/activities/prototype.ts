import type { KV } from '../sim/save';
import type { Game } from '../sim/game';
import { ACTIVITIES, ActivityId } from './defs';

// Wrap every key, including settings, backups and corrupt-save preservation. Never read regular slots.
export const PROTOTYPE_PREFIX = 'bon3dr.b3.prototype.';
export function activityStorage(base: KV): KV {
  return {
    getItem: k => base.getItem(PROTOTYPE_PREFIX + k),
    setItem: (k, v) => base.setItem(PROTOTYPE_PREFIX + k, v),
    removeItem: k => base.removeItem(PROTOTYPE_PREFIX + k),
  };
}

/** Explicit title-menu preview fixtures. Real New Game still follows the original route. */
export function previewActivity(g: Game, id: ActivityId) {
  const d = ACTIVITIES.find(d => d.id === id)!;
  g.newGame(); g.cutscene = null; g.mode = 'play';
  if (id !== 'torso') {
    g.bones.add('lumbar'); g.bones.add('sword'); g.defeated.add('francis');
    g.flags.add('gong_arena');
  }
  if (id === 'wing') { g.defeated.add('bat'); g.stations.add('stationB'); g.flags.add('lever_tower'); }
  g.repairDerived(); g.recomputeCaps();
  g.player.setForm(d.form, g.cols);
  g.player.teleport(d.start.x, d.start.y + g.player.r + 0.08, d.start.z, id === 'wing' ? 0 : Math.PI);
  g.checkpointId = id === 'wing' ? 'cp_stationB' : 'cp_spawn';
  g.save();
}
