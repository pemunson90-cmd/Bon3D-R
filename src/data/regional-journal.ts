import { BONES, LORE } from './defs';
import { zoneAt, type Level } from '../sim/level';
import { SI_RIDE, SI_WORKS, SI_HIGH } from '../sim/scareground-industrial';
import { CLUTCH, FREIGHT, SERVICE } from '../sim/industrial';
import { CITY_WALK, TREE_WALK } from '../sim/tributary';
import { DOCKED } from '../sim/counting-room';
import { QUAY_STAIR } from '../sim/quay-stair';
import { PARCEL_REWARD } from '../sim/quay-parcels';
import { AC_PRACTICE, AC_RETURN } from '../sim/arms-grove';
import { AC_NURSERY_WATER, AC_CANOPY_RETURN } from '../sim/forest-society';
import { ROOT_LOADED } from '../sim/forest-rootyard';
import { CK } from '../sim/coast-kitchen';
import { CK_HOTEL } from '../sim/coast-hotel';
import { CK_GALLEY } from '../sim/coast-galley';
import { HN_DONE } from '../sim/heights-nile';
import { HN_LINEN_DONE } from '../sim/heights-nile-linen';
import { GB_UPPER, GB_CANTEEN } from '../sim/great-beyond';
import { GB_DEFEATED, GB_RECONCILED } from '../sim/great-beyond-finale';

export type JournalRegionId = 'opening' | 'necropolis' | 'mourning-wood' | 'scareground' | 'industrial' | 'resort-appetit' | 'heights' | 'de-nile' | 'great-beyond';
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
  { id: 'scareground', name: 'Scareground' },
  { id: 'industrial', name: 'Industrial Reanimation' },
  { id: 'resort-appetit', name: 'Dead Sea Resort & Bone Appetit' },
  { id: 'heights', name: 'Bone Chilling Heights' },
  { id: 'de-nile', name: 'De Nile' },
  { id: 'great-beyond', name: 'The Great Beyond' },
] as const;

// Explicit existing zone membership. Unknown future zones are not opening content.
const REGION_BY_ZONE: Readonly<Record<string, JournalRegionId>> = {
  arena: 'opening', causeway: 'opening', town: 'opening', yard: 'opening', rail: 'opening',
  works: 'opening', belfry: 'opening', terraces: 'opening', hollow: 'opening', threshold: 'opening',
  pub: 'opening', attic: 'opening', commons: 'opening',
  civic: 'necropolis', financial: 'necropolis', office: 'necropolis', counting: 'necropolis',
  tributary: 'mourning-wood', ac_grove: 'mourning-wood', ac_rootyard: 'mourning-wood', industrial: 'industrial',
  si_scareground: 'scareground', si_factory: 'industrial',
  ck_pair: 'resort-appetit', hn_heights: 'heights', hn_nile: 'de-nile', hn_linen: 'de-nile',
  gb_observatory: 'great-beyond', gb_final: 'great-beyond',
};
const FOUND_LABELS: Readonly<Record<string, string>> = {
  funny_ledge: 'Funny Bone: Big Finish ledge',
  funny_vault: 'Funny Bone: Big Finish vault',
  funny_rail: 'Funny Bone: Scenic Skull Loop',
  upgrade_rib: 'The Spare Spare Rib',
  quay_bookrest_fragment: 'Bookrest fragment',
  [PARCEL_REWARD]: 'Parcel nook fragment',
  ck_galley_funny: 'Funny Bone: proofing cupboard',
  si_funny_inspection: 'Funny Bone: inspection walk',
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
  add('scareground', 'flags', SI_RIDE, 'Attraction ride completed');
  add('industrial', 'flags', SI_WORKS, 'Seat dispatch restored');
  add('industrial', 'flags', SI_HIGH, 'Overhead return reached');
  add('mourning-wood', 'flags', AC_PRACTICE, 'Graft-bed crossing pinned');
  add('mourning-wood', 'flags', AC_RETURN, 'Branch-store return opened');
  add('mourning-wood', 'flags', AC_NURSERY_WATER, 'High nursery restored');
  add('mourning-wood', 'flags', AC_CANOPY_RETURN, 'Old-fork return opened');
  add('mourning-wood', 'flags', ROOT_LOADED, 'Root ward grafting cart delivered');
  add('resort-appetit', 'flags', CK.return, 'Hotel service road reopened');
  add('resort-appetit', 'flags', CK.cold, 'Cold-store receiving opened');
  add('resort-appetit', 'flags', CK.wreck, 'Luggage ferry net freed');
  add('resort-appetit', 'flags', CK.tow, 'Wreck towpath pinned');
  add('resort-appetit', 'flags', CK_HOTEL.repaired, 'Hotel air services separated');
  add('resort-appetit', 'flags', CK_GALLEY.done, 'Proofing cellar restored');
  add('de-nile', 'flags', HN_DONE, 'Cold storage reopened');
  add('de-nile', 'flags', HN_LINEN_DONE, 'Dry wrapping delivered');
  add('great-beyond', 'flags', GB_UPPER, 'Upper receiving return reached');
  add('great-beyond', 'flags', GB_CANTEEN, 'Canteen chimney working');
  add('great-beyond', 'flags', GB_DEFEATED, 'Skull holder defeated');
  add('great-beyond', 'flags', GB_RECONCILED, 'Friends reunited at the final terrace');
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
  const checkpoint = level.checkpoints.find(cp => cp.id === state.checkpointId);
  const checkpointRegion = checkpoint && REGION_BY_ZONE[zoneAt(checkpoint.pos, '')];
  return REGIONS.flatMap(region => {
    const entries = registry.filter(entry => entry.region === region.id && state[entry.source].has(entry.id));
    const known = region.id === 'opening' || entries.length > 0 || checkpointRegion === region.id
      || level.activities.some(a => REGION_BY_ZONE[a.zone] === region.id && state.flags.has('seen:' + a.id))
      || (region.id === 'necropolis' && (CITY_CHECKPOINTS.has(state.checkpointId) || state.stations.has('central') || state.stations.has('crypt') || state.flags.has('civic_job')))
      || (region.id === 'mourning-wood' && (state.checkpointId === 'cp_tributary' || state.flags.has('wood_seed') || state.flags.has('wood_water')))
      || (region.id === 'industrial' && (state.checkpointId === 'cp_industrial' || state.checkpointId === 'cp_industrial_press'));
    return known ? [{ ...region, earned: entries.length, entries }] : [];
  });
}
