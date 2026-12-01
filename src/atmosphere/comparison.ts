// Candidate access harness only. Exclude this file when adopting the portable module.
import { Game } from '../sim/game';
import { MemoryKV, SCHEMA, writeSave } from '../sim/save';
import { TUTORIALS } from '../data/defs';
import { RegionId } from './regions';

export const COMPARISON_SITES: { id: RegionId; label: string; checkpoint: string }[] = [
  { id: 'starter', label: 'Starter area: Dead End', checkpoint: 'cp_town' },
  { id: 'bowl', label: 'Practice bowl: The Big Finish', checkpoint: 'cp_spawn' },
  { id: 'deeper', label: 'Deeper route: Wingding Terraces', checkpoint: 'cp_terrace' },
];

/** Real baseline simulation with temporary progression, not a new map or a normal save. */
export function prepareComparison(game: Game, site: RegionId): boolean {
  if (!(game.kv instanceof MemoryKV)) throw new Error('B4 comparison requires temporary MemoryKV.');
  const entry = COMPARISON_SITES.find(s => s.id === site);
  if (!entry) return false;
  writeSave(game.kv, {
    schemaVersion: SCHEMA, checkpointId: entry.checkpoint,
    boneIds: ['ribcage', 'pelvis', 'lumbar', 'sword', 'legs', 'wing', 'kissmark'], skillIds: [],
    defeatedBossIds: ['francis', 'bat', 'lilith'], unlockedStationIds: ['stationA', 'stationB'],
    collectedIds: ['bone_lumbar', 'bone_sword'], loreIds: [], tutorialIds: Object.keys(TUTORIALS),
    flags: ['gong_arena', 'lever_west', 'lever_tower', 'rail_unlocked', 'latch_gate', 'latch_gate_l', 'latch_gate_r'],
    sliceComplete: false, form: 'torso', maxHealth: 4, playTime: 0,
  });
  return game.continueGame();
}
