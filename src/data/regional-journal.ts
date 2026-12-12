import { WEST_BANK_POSTED, WEST_BANK_TITLE } from '../sim/dead-end-west-bank-interact';
import { DRAIN_COMB_CLEARED } from '../sim/forest-drain-comb';
import { SORTING_FAN_TIMBER_RECEIVED } from '../sim/forest-sorting-fan-timber';
import { WEDGE, WEDGE_TITLE } from '../sim/dead-end-circuit-delivery';
import { OUTBOARD_SHUTTER } from '../sim/coast-outboard-shutter';
import { SALVAGE_EXPANSION } from '../sim/coast-outboard-works';
import { RAIL_DISCOVERY } from '../sim/dead-end-rail-discovery';
import { SPECTATOR_TICKETS_SORTED } from '../sim/dead-end-ticket-room';
import { CARTWRIGHT_FLAGS } from '../sim/dead-end-cartwright';
import { DEAD_END_REVISIT_OUTCOMES } from './dead-end-active-revisits';
import { DEAD_END_DISCOVERY_OUTCOMES, DEAD_END_RESIDENT_FINDS } from './dead-end-region-residents';
import { BONES, LORE } from './defs';
import { zoneAt, type Level } from '../sim/level';
import { SI_RIDE, SI_WORKS, SI_HIGH } from '../sim/scareground-industrial';
import { CLUTCH, FREIGHT, SERVICE } from '../sim/industrial';
import { CITY_WALK, TREE_WALK } from '../sim/tributary';
import { DOCKED } from '../sim/counting-room';
import { TIMBER_MILL_OPEN } from '../sim/forest-timber-mill';
import { MILL_BEAM_STAGED } from '../sim/forest-timber-mill-freight';
import { COAST_GUEST_BERTH } from '../sim/coast-guest-berth';
import { CRYPT_DAYBOOK_OPEN } from '../sim/crypt-book-gallery';
import { WINGDING_PENNANTS_SET } from '../sim/wingding-terrace-recovery';
import { COURT_AWNING_SET } from '../sim/necropolis-court-household';
import { TOW_SIDING_STAGED } from '../sim/heights-tow-siding';
import { AFTERHOUSE_RACK_DOCKED } from '../sim/big-finish-afterhouse';
import { DE_NILE_PUBLIC_SILL_SEATED } from '../sim/de-nile-public-chamber';
import { FOREST_FIELD_KEEPSAKE_ID, FOREST_FIELD_LORE } from '../sim/forest-field-keepsake';
import { CANOPY_LOWER_OPEN } from '../sim/forest-canopy-house';
import { DE_NILE_LINEN_PRESSED } from '../sim/de-nile-linen-press';
import { ARCHIVE_INDEX_REPAIRED } from '../sim/necropolis-archive';
import { ALLOTMENT_LEAF_PINNED } from '../sim/dead-end-allotment-fittings';
import { PUB_CASK_PARKED } from '../sim/dead-end-pub-cask-return';
import { ROOTWARD_GRAFTS_SET } from '../sim/forest-rootward-grafting';
import { MOON_TABLE_LEVELED } from '../sim/moon-table-level';
import { MOON_FREIGHT_DRESSED } from '../sim/moon-service-freight';
import { PARCEL_DEPOT_DELIVERED } from '../sim/necropolis-parcel-depot';
import { RECEIVING_BRIDGE_OPEN } from '../sim/necropolis-receiving-district';
import { QUAY_STAIR } from '../sim/quay-stair';
import { PARCEL_REWARD } from '../sim/quay-parcels';
import { AC_PRACTICE, AC_RETURN } from '../sim/arms-grove';
import { AC_NURSERY_WATER, AC_CANOPY_RETURN } from '../sim/forest-society';
import { ROOT_LOADED } from '../sim/forest-rootyard';
import { CK } from '../sim/coast-kitchen';
import { CK_HOTEL } from '../sim/coast-hotel';
import { PLATE_PASS_OPEN } from '../sim/bone-appetit-plate-pass';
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
  wood_split_rock_mill: 'mourning-wood', wood_timber_country: 'mourning-wood', tributary: 'mourning-wood', ac_grove: 'mourning-wood', ac_rootyard: 'mourning-wood', industrial: 'industrial',
  si_scareground: 'scareground', si_factory: 'industrial',
  ck_pair: 'resort-appetit', hn_heights: 'heights', hn_nile: 'de-nile', hn_linen: 'de-nile',
  moon_casino: 'great-beyond', gb_observatory: 'great-beyond', gb_final: 'great-beyond',
};
const FOUND_LABELS: Readonly<Record<string, string>> = {
  ...Object.fromEntries(DEAD_END_RESIDENT_FINDS.map(find => [find.id, find.label])),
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
  for (const outcome of Object.values(DEAD_END_DISCOVERY_OUTCOMES)) add('opening', 'flags', outcome.flag, outcome.title);
  add('opening', 'flags', WEST_BANK_POSTED, WEST_BANK_TITLE);
  add('mourning-wood', 'flags', DRAIN_COMB_CLEARED, 'Cleared the drain comb');
  add('mourning-wood', 'flags', SORTING_FAN_TIMBER_RECEIVED, 'Checked in the square timber');
  add('opening', 'flags', WEDGE.seated, WEDGE_TITLE);
  add('opening', 'flags', RAIL_DISCOVERY.returned, RAIL_DISCOVERY.title);
  add('opening', 'flags', SPECTATOR_TICKETS_SORTED, 'Opened the spectator collection window');
  add('opening', 'flags', CARTWRIGHT_FLAGS.parked, 'Cleared the cartwright crossing');
  for (const { flag, title } of Object.values(DEAD_END_REVISIT_OUTCOMES)) add('opening', 'flags', flag, title);
  add('opening', 'defeated', 'francis', 'Reunited with Francis');
  add('opening', 'defeated', 'bat', 'Reunited with Nose Fur Alpha 2');
  add('opening', 'flags', AFTERHOUSE_RACK_DOCKED, 'Put away the scenery at The Big Finish');
  add('opening', 'flags', WINGDING_PENNANTS_SET, 'Raised the Wing School landing pennants');
  add('opening', 'defeated', 'lilith', 'Reunited with Lilith');
  add('opening', 'flags', FREIGHT, 'Yard freight repaired');
  add('necropolis', 'flags', 'civic_permit', 'Night Post orders filed');
  add('necropolis', 'flags', ARCHIVE_INDEX_REPAIRED, 'Public archive index restored');
  add('necropolis', 'flags', COURT_AWNING_SET, 'Daylight restored to the mending table');
  add('necropolis', 'flags', CRYPT_DAYBOOK_OPEN, 'Opened the retired daybook in its reading cradle');
  add('heights', 'flags', TOW_SIDING_STAGED, 'Recovered the lower tow tray');
  add('mourning-wood', 'collected', FOREST_FIELD_KEEPSAKE_ID, FOREST_FIELD_LORE.title);
  add('mourning-wood', 'flags', CANOPY_LOWER_OPEN, 'Mended the canopy covering and opened the hollow workroom');
  add('de-nile', 'flags', DE_NILE_PUBLIC_SILL_SEATED, 'Seated the stone sill across the public court');
  add('de-nile', 'flags', DE_NILE_LINEN_PRESSED, 'Pressed the linen and opened the public walk');
  add('necropolis', 'flags', DOCKED, 'Counting Room trolley docked');
  add('necropolis', 'flags', PARCEL_DEPOT_DELIVERED, 'Returned crate accepted');
  add('mourning-wood', 'flags', MILL_BEAM_STAGED, 'Inspected beam at the lower tram');
  add('resort-appetit', 'flags', OUTBOARD_SHUTTER.flag, OUTBOARD_SHUTTER.title);
  add('resort-appetit', 'flags', SALVAGE_EXPANSION.flag, 'Lowered the outboard gangway');
  add('resort-appetit', 'flags', COAST_GUEST_BERTH.fitted, 'Guest Berth Six fitted');
  add('great-beyond', 'flags', MOON_TABLE_LEVELED, 'Leveled the fitting table');
  add('great-beyond', 'flags', MOON_FREIGHT_DRESSED, 'Table blank on the dressing bench');
  add('mourning-wood', 'flags', TIMBER_MILL_OPEN, 'Mill inspection room opened');
  add('necropolis', 'flags', RECEIVING_BRIDGE_OPEN, 'Sorting bridge opened to Roof Dispatch');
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
  add('opening', 'flags', ALLOTMENT_LEAF_PINNED, 'Pinned the fitting shed loading leaf');
  add('opening', 'flags', PUB_CASK_PARKED, 'Cleared the counter walk at the Stiff Upper Lip');
  add('mourning-wood', 'flags', ROOTWARD_GRAFTS_SET, 'Seated the graded grafts in the Root Ward trough');
  add('mourning-wood', 'flags', ROOT_LOADED, 'Root ward grafting cart delivered');
  add('resort-appetit', 'flags', CK.return, 'Hotel service road reopened');
  add('resort-appetit', 'flags', CK.cold, 'Cold-store receiving opened');
  add('resort-appetit', 'flags', CK.wreck, 'Luggage ferry net freed');
  add('resort-appetit', 'flags', CK.tow, 'Wreck towpath pinned');
  add('resort-appetit', 'flags', CK_HOTEL.repaired, 'Hotel air services separated');
  add('resort-appetit', 'flags', CK_GALLEY.done, 'Proofing cellar restored');
  add('resort-appetit', 'flags', PLATE_PASS_OPEN, 'Seated the draining rack at the dish pass');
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
