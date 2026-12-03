import { BONES, LORE } from './defs';
import type { Level } from '../sim/level';
import { CLUTCH, FREIGHT, SERVICE } from '../sim/industrial';
import { CITY_WALK, TREE_WALK } from '../sim/tributary';
import { DOCKED } from '../sim/counting-room';
import { QUAY_STAIR } from '../sim/quay-stair';
import { PARCEL_REWARD } from '../sim/quay-parcels';

export type JournalRegionId = 'opening' | 'necropolis' | 'mourning-wood' | 'industrial';
type ProgressSet = 'collected' | 'flags' | 'defeated';
export interface JournalState {
  readonly collected: ReadonlySet<string>;
  readonly flags: ReadonlySet<string>;
  readonly defeated: ReadonlySet<string>;
  readonly stations: ReadonlySet<string>;
  readonly checkpointId: string;
}
export interface JournalEntry {
  readonly key: string;
  readonly region: JournalRegionId;
  readonly source: ProgressSet;
  readonly id: string;
  readonly label: string;
  readonly fragment: boolean;
}

const REGIONS = [
  { id: 'opening', name: 'Opening & Dead End' },
  { id: 'necropolis', name: 'Necropolis & Financial Crypt' },
  { id: 'mourning-wood', name: 'Mourning Wood' },
  { id: 'industrial', name: 'Industrial Reanimation' },
] as const;

// Explicit existing zone membership. Unknown future zones are not opening content.
const REGION_BY_ZONE: Readonly<Record<string, JournalRegionId>> = {
  arena: 'opening', causeway: 'opening', town: 'opening', yard: 'opening', rail: 'opening',
  works: 'opening', belfry: 'opening', terraces: 'opening', hollow: 'opening', threshold: 'opening',
  pub: 'opening', attic: 'opening', commons: 'opening',
  civic: 'necropolis', financial: 'necropolis', office: 'necropolis', counting: 'necropolis',
  tributary: 'mourning-wood', industrial: 'industrial',
};
const FOUND_LABELS: Readonly<Record<string, string>> = {
  funny_ledge: 'Funny Bone: Big Finish ledge',
  funny_vault: 'Funny Bone: Big Finish vault',
  funny_rail: 'Funny Bone: Scenic Skull Loop',
  upgrade_rib: 'The Spare Spare Rib',
  quay_bookrest_fragment: 'Bookrest fragment',
  [PARCEL_REWARD]: 'Parcel nook fragment',
};
const CITY_CHECKPOINTS = new Set(['cp_central', 'cp_crypt', 'cp_receiving', 'cp_dead_letter', 'cp_counting', 'cp_counting_roof']);

/** Finite current content only. Neither save arrays nor totals are modified. */
export function regionalRegistry(level: Level): readonly JournalEntry[] {
  const entries = new Map<string, JournalEntry>();
  const add = (region: JournalRegionId, source: ProgressSet, id: string, label: string, fragment = false) => {
    const key = `${source}:${id}`;
    if (!entries.has(key)) entries.set(key, { key, region, source, id, label, fragment });
  };
  for (const item of level.collectibles) {
    const region = REGION_BY_ZONE[item.zone];
    if (!region || item.type === 'rib') continue; // Temporary health is not completion work.
    const label = FOUND_LABELS[item.id]
      ?? (item.type === 'bone' ? BONES[item.ref ?? '']?.displayName : undefined)
      ?? (item.type === 'memo' ? LORE[item.ref ?? '']?.title : undefined)
      ?? ({ fragment: 'Bone fragment', funny: 'Funny Bone', upgrade: 'Health upgrade' } as Record<string, string>)[item.type];
    if (label) add(region, 'collected', item.id, label, item.type === 'fragment');
  }
  for (const activity of level.activities) {
    const region = REGION_BY_ZONE[activity.zone];
    if (region) add(region, 'flags', activity.flag, activity.name);
  }
  // One row per resolved outcome, not its intermediate flags or granted skills.
  add('opening', 'defeated', 'francis', 'Reunited with Francis');
  add('opening', 'defeated', 'bat', 'Reunited with Nose Fur Alpha 2');
  add('opening', 'defeated', 'lilith', 'Reunited with Lilith');
  add('opening', 'flags', FREIGHT, 'Yard freight repaired');
  add('necropolis', 'flags', 'civic_permit', 'Night Post orders filed');
  add('necropolis', 'flags', DOCKED, 'Counting Room trolley docked');
  add('necropolis', 'flags', QUAY_STAIR, 'Porter stair opened');
  add('necropolis', 'flags', CITY_WALK, 'Root return to Receiving grown');
  add('mourning-wood', 'flags', TREE_WALK, 'Nursery root crossing grown');
  add('industrial', 'flags', CLUTCH, 'Magnetic clutch fitted');
  add('industrial', 'flags', SERVICE, 'Maintenance passage opened');
  return [...entries.values()];
}

export interface JournalRegion {
  readonly id: JournalRegionId;
  readonly name: string;
  readonly earned: number;
  readonly entries: readonly JournalEntry[];
}

/** Project current durable state. Unearned entries never reach the view or DOM. */
export function regionalJournal(level: Level, state: JournalState): readonly JournalRegion[] {
  const registry = regionalRegistry(level);
  return REGIONS.flatMap(region => {
    const entries = registry.filter(entry => entry.region === region.id && state[entry.source].has(entry.id));
    const known = region.id === 'opening' || entries.length > 0
      || (region.id === 'necropolis' && (CITY_CHECKPOINTS.has(state.checkpointId) || state.stations.has('central') || state.stations.has('crypt') || state.flags.has('civic_job')))
      || (region.id === 'mourning-wood' && (state.checkpointId === 'cp_tributary' || state.flags.has('wood_seed') || state.flags.has('wood_water')))
      || (region.id === 'industrial' && (state.checkpointId === 'cp_industrial' || state.checkpointId === 'cp_industrial_press'));
    return known ? [{ ...region, earned: entries.length, entries }] : [];
  });
}
