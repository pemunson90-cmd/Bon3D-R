import { appendCoastHeightsPassengerBoards } from './coast-heights-passenger-board';
import { appendChainYard } from './big-finish-chain-yard';
import { appendPubCaskReturn } from './dead-end-pub-cask-return';
import { appendRootwardGrafting } from './forest-rootward-grafting';
import { appendDeadEndHandbarrows } from './dead-end-handbarrow';
import { appendDeadEndFreightWayfinding } from './dead-end-freight-wayfinding';
import { appendCastingsReturn } from './industrial-castings-return';
import { appendResidenceDormer } from './dead-end-residence-dormer';
import { appendForestCanopyHouse } from './forest-canopy-house';
import { appendGuestLaunch } from './coast-guest-launch';
import { appendCoastBathingSteps } from './coast-bathing-steps';
import { appendCoastSpillway } from './coast-service-spillway';
import { appendMoonTableLevel } from './moon-table-level';
import { appendMoonChairShift } from './moon-chair-shift';
import { appendDeadEndWestBank } from './dead-end-west-bank';
import { appendDeadEndCircuit } from './dead-end-circuit';
import { appendOutboardWorks } from './coast-outboard-works';
import { appendDrainCombServiceWalk } from './forest-drain-comb';
import { appendMourningWoodSortingFan } from './forest-sorting-fan';
import { containsSortingFan } from './forest-sorting-fan-terrain';
import { appendDeadEndNeighborhood } from './dead-end-neighborhood';
import { appendDeadEndRailDiscovery } from './dead-end-rail-discovery';
import { appendDeadEndTicketRoom } from './dead-end-ticket-room';
import { appendCampaign14Enemies } from './campaign14-enemies';
// Authored world layout for the opening act. Everything here is plain data built in code:
// colliders double as the visible level geometry, plus decorative props and gameplay objects.
import { Collider, makeBox, makeCyl } from './colliders';
import { V3, v3 } from './math';
import { buildRail, railPos, RailGraph } from './rail';
import type { ActivityDef, DoorDef } from './expansion-types';
import { appendArmsGrove } from './arms-grove';
import { appendForestClinicWaitingRoom, forestClinicZone } from './forest-clinic-waiting-room';
import { appendForestSporeHouse } from './forest-spore-house';
import { appendForestTramTurnout } from './forest-tram-turnout';
import { installWorldsEdgeGatehouse } from './worlds-edge-gatehouse';
import { appendForestIntakePerch } from './forest-intake-perch';
import { appendForestSociety } from './forest-society';
import { appendRootyard } from './forest-rootyard';
import type { GripTarget } from './grip';
import { appendTributary, type RootWalk } from './tributary';
import { appendCryptBookGallery } from './crypt-book-gallery';
import { appendObservatoryPublicNight } from './observatory-public-night';
import { appendBigFinishAfterhouse, bigFinishAfterhouseContains } from './big-finish-afterhouse';
import { appendSightingWalk } from './great-beyond-sighting-walk';
import { appendWingdingRecovery } from './wingding-terrace-recovery';
import { appendOldFlameFightersCorner, oldFlameCornerZone } from './old-flame-fighters-corner';
import { appendBelfryCableShop } from './belfry-cable-shop';
import { appendCountingRoom } from './counting-room';
import { appendIndustrial } from './industrial';
import { towSidingZone } from './heights-tow-siding';
import { appendDeNilePublicChamber, deNilePublicChamberZone } from './de-nile-public-chamber';
import { appendDeNileLinenPress } from './de-nile-linen-press';
import { appendNightCanteen } from './great-beyond-night-canteen';
import { appendHeightsNile, hnZone } from './heights-nile';
import {appendScaregroundIndustrial,siZone} from './scareground-industrial';
import { appendLunarLampWalk, moonLampWalkZone } from './moon-lamp-walk';
import { appendMoonCasinoTable } from './moon-casino-table';
import { appendMoonFreight } from './moon-service-freight';
import { appendTimberMillFreight } from './forest-timber-mill-freight';
import { appendMoonService, moonServiceZone } from './moon-service';
import { appendTimberMill, timberMillZone, TIMBER_MILL_ZONE, TIMBER_MILL_NAME } from './forest-timber-mill';
import { appendAllotmentFittings } from './dead-end-allotment-fittings';
import { appendCoastCliffServicePath } from './coast-cliff-service-path';
import { appendScaregroundPublicAttraction } from './scareground-public-attraction';
import { appendScaregroundPropStores } from './scareground-prop-stores';
import { appendScaregroundBackstage } from './scareground-backstage';
import { appendScaregroundDispatchRoad } from './scareground-dispatch-road';
import { appendFrankenLineKeepsake } from './franken-line-keepsake';
import { appendForestFieldKeepsake } from './forest-field-keepsake';
import { appendCoastShelfKeepsake } from './coast-shelf-keepsake';
import { appendCentralConcourse } from './necropolis-central-concourse';
import { appendNecropolisCourtHousehold } from './necropolis-court-household';
import { appendNecropolisResidenceCourts, NECROPOLIS_HOUSEHOLD_BAY, residenceCourtsZone } from './necropolis-residence-courts';
import { appendNecropolisArchive } from './necropolis-archive';
import { appendNecropolisTrayLatch } from './necropolis-tray-latch';
import { appendNecropolisParcelDepot, parcelDepotZone } from './necropolis-parcel-depot';
import { moonCasinoZone, MOON_CASINO_NAME, MOON_CASINO_ZONE } from './moon-casino';
import { appendGreatBeyond, gbZone } from './great-beyond';
import { appendCivic } from './civic';
import { appendNecropolisReceivingDistrict, receivingDistrictZone } from './necropolis-receiving-district';
import { appendTimberCountry, TIMBER_COUNTRY_NAME, TIMBER_COUNTRY_ZONE, timberCountryZone } from './forest-timber-country';
import { appendNecropolisReturn } from './necropolis-return';
import { appendBoneAppetitPeelStore } from './bone-appetit-peel-store';
import { appendBoneAppetitPlatePass } from './bone-appetit-plate-pass';
import { appendCoastKitchen } from './coast-kitchen';
import { appendInteriors } from './interiors';
import { BIG_FINISH, arenaAt } from './dead-end-region-origin';
import { appendDeadEndArenaRegion, deadEndArenaApproachContains } from './dead-end-region-arena';
import { deadEndAt } from './dead-end-region-terrain-anchors';
import { appendDeadEndRegionTerrain, deadEndTerrainZone } from './dead-end-region-terrain';
import { deadEndLotFoundations } from './dead-end-region-buildings-sites';
import { appendDeadEndArenaReturn, deadEndArenaReturnContains } from './dead-end-region-arena-return';
import { appendDeadEndCartwright } from './dead-end-cartwright';
import { appendDeadEndHousingCourts } from './dead-end-housing-courts';
import { appendDeadEndActiveRevisits } from './dead-end-active-revisits';
import { appendDeadEndDistricts } from './dead-end-districts';
import { appendDeadEndRailPlatform } from './dead-end-rail-platform';
import { appendCommons } from './commons';
import { appendLastBellCommon } from './last-bell-common';

export type CollectType = 'fragment' | 'funny' | 'memo' | 'rib' | 'bone' | 'upgrade';
export interface CollectibleDef {
  id: string; type: CollectType; pos: V3; zone: string; optional: boolean;
  inCrate?: string;   // appears when this crate breaks
  rail?: boolean;     // collected by the cart passing
  ref?: string;       // bone id / lore id
}
export interface CrateDef { id: string; col: Collider; kind: 'crate' | 'rubble' | 'bramble'; home: V3 }
export interface PlateDef { id: string; pos: V3; r: number }
export interface GateRule { flag?: string; plate?: string; fight?: string; needBoss?: string }
export interface GateDef { id: string; cols: Collider[]; rule: GateRule; pos: V3; yaw: number; w: number; h: number; style: string }
export interface GongDef { id: string; pos: V3; flag: string; yaw: number }
export interface LeverDef { id: string; pos: V3; flag: string; yaw: number }
export interface BlockDef { id: string; col: Collider; home: V3; min: V3; max: V3; caged: boolean }
export interface PadDef { id: string; pos: V3; r: number; power: number }
export interface UpdraftDef { id: string; pos: V3; r: number; height: number; needFlag?: string }
export interface CheckpointDef { id: string; pos: V3; yaw: number; name: string; needFlag?: string }
export interface LatchDef { id: string; pos: V3; flag: string; group: string }
export interface SignDef { id: string; pos: V3; yaw: number; title: string; text: string[] }
export interface NpcDef { id: string; kind: string; pos: V3; yaw: number; name: string }
export interface HazardDef {
  id: string; kind: 'steam' | 'crusher'; pos: V3; half: V3;
  period: number; on: number; phase: number; axis?: 'x' | 'z'; amp?: number;
}
export interface EnemyDef { id: string; kind: 'biter' | 'rat'; home: V3; roam: number; needFlag?: string }
export interface PropDef { type: string; x: number; y: number; z: number; yaw: number; s: number; text?: string; a?: number; b?: number }
export interface RailHopDef { id: string; seg: string; s: number; pos: V3; yaw: number }

export interface Level {
  gripTargets: GripTarget[];
  rootWalks: RootWalk[];
  doors: DoorDef[]; activities: ActivityDef[];
  colliders: Collider[];
  props: PropDef[];
  collectibles: CollectibleDef[];
  crates: CrateDef[]; plates: PlateDef[]; gates: GateDef[]; gongs: GongDef[]; levers: LeverDef[];
  blocks: BlockDef[]; pads: PadDef[]; updrafts: UpdraftDef[]; checkpoints: CheckpointDef[];
  latches: LatchDef[]; signs: SignDef[]; npcs: NpcDef[]; hazards: HazardDef[]; enemies: EnemyDef[];
  railHops: RailHopDef[];
  rail: RailGraph;
  spawn: V3; spawnYaw: number;
}

export const KILL_Y = -14;
export const ARENA = BIG_FINISH;
const arenaApproach = { arenaOrigin: ARENA, causewayTown: deadEndAt('causewayTown') };
export const YARD = v3(38, 0, 32);
export const BELFRY = v3(-30, 20, -50);
export const HOLLOW = v3(-60, 8, 0);
export const OVERLOOK = v3(-86, 8, 0);
const HOLLOW_PORCH = { x0: -56.6, z0: -13.4, x1: -51.4, z1: -8, y: 8 };

export const ZONE_NAMES: Record<string, string> = {
  si_scareground: 'Scareground / Fright Works', si_factory: 'Industrial Reanimation / Seat Dispatch',
  ac_grove: 'Mourning Wood / Graft Beds',
  ac_rootyard: 'Mourning Wood / Root Ward',
  ck_pair: 'Dead Sea Resort / Bone Appetit',
  [TIMBER_MILL_ZONE]: TIMBER_MILL_NAME,
  [TIMBER_COUNTRY_ZONE]: TIMBER_COUNTRY_NAME,
  [MOON_CASINO_ZONE]: MOON_CASINO_NAME,
  gb_observatory: 'The Great Beyond / Night Observatory', gb_final: 'The Great Beyond / Appointment Deck',
  hn_heights: 'Bone Chilling Heights', hn_nile: 'De Nile / Cold Store', hn_linen: 'De Nile / Drying Rooms',
  industrial: 'Industrial Reanimation / Fitting Line',
  counting: 'Financial Crypt / Counting Room',
  tributary: 'Mourning Wood / Tributary',
  civic: 'Necropolis / Civic Afterlife', financial: 'Financial Crypt', office: 'Dead Letter Office',
  pub: 'The Stiff Upper Lip', attic: 'The Longest Attic', commons: 'Last Orders Green',
  arena: 'The Big Finish',
  causeway: 'Sore Loser\'s Causeway',
  town: 'Dead End',
  yard: 'Francis\'s Yard',
  rail: 'The Franken Line',
  works: 'Belfry Works',
  belfry: 'The Belfry',
  terraces: 'Wingding Terraces',
  hollow: 'The Old Flame',
  threshold: 'World\'s Edge',
};

export function zoneAt(p: V3, prev: string): string {
  if (p.x >= 394 && p.x <= 450 && p.z >= -378 && p.z <= -332) return 'ac_rootyard';
  const scareground=siZone(p);if(scareground)return scareground;
  const timber = timberCountryZone(p); if (timber) return timber;
  const mill = timberMillZone(p); if (mill) return mill;
  if (containsSortingFan(p)) return TIMBER_MILL_ZONE;
  const receiving = receivingDistrictZone(p) ?? parcelDepotZone(p) ?? residenceCourtsZone(p); if (receiving) return receiving;
  const casino = moonCasinoZone(p) ?? moonServiceZone(p) ?? moonLampWalkZone(p); if (casino) return casino;
  const beyond = gbZone(p); if (beyond) return beyond;
  if (p.x > 1090 && p.x < 1400 && p.z > 200 && p.z < 450) return 'ck_pair';
  const heightsNile = hnZone(p) ?? deNilePublicChamberZone(p) ?? towSidingZone(p); if (heightsNile) return heightsNile;
  if (p.x > 590 && p.z > -5 && p.z < 45) return 'industrial';
  const clinic = forestClinicZone(p); if (clinic) return clinic;
  if (p.x >= 330 && p.x <= 450 && p.z < -198 && p.z >= -310) return 'ac_grove';
  if (p.x > 275 && p.z < -145) return 'tributary';
  if (p.x > 488 && p.z > 330 && p.z < 365) return 'counting';
  if (p.x > 445 && p.z > 315) return 'office';
  if (p.x > 129 && p.z < -48) return p.x >= 175 ? 'financial' : 'civic';
  if (p.x > 320 && p.z > 310) return p.x < 380 ? 'pub' : 'attic';
  if (p.x > 55 && p.x < 150 && p.z > 5 && p.z < 74 && p.y < 12) return 'town';
  if (p.x > -2 && p.x < 34 && p.z > 17 && p.z < 48 && p.y < 12) return 'commons';
  const d = (c: V3) => Math.hypot(p.x - c.x, p.z - c.z);
  const localX = p.x - ARENA.x, localZ = p.z - ARENA.z;
  if (localX >= 19 && localX <= 30 && Math.abs(localZ) <= 4) return 'causeway';
  if (Math.hypot(localX, localZ) < 23 || (localX >= -29 && localX < -18 && Math.abs(localZ) <= 4)) return 'arena';
  if (deadEndArenaReturnContains(p)) return deadEndTerrainZone(p) ?? 'causeway';
  if (bigFinishAfterhouseContains(p)) return 'causeway';
  if (deadEndArenaApproachContains(p, arenaApproach)
    || (localX > 6 && localX < 53 && localZ > -39 && localZ < -10)) return 'causeway';
  if (p.x >= -102 && p.x < -68.5 && Math.abs(p.z) < 12 && p.y > 4) return 'threshold';
  if (d(HOLLOW) < 11.5 && p.y > 5) return 'hollow';
  const porch = HOLLOW_PORCH;
  if (p.x >= porch.x0 && p.x <= porch.x1 && p.z >= porch.z0 && p.z <= porch.z1 && p.y >= porch.y && p.y < porch.y + 2.5) return 'hollow';
  if (oldFlameCornerZone(p)) return 'hollow';
  if (d(BELFRY) < 10.6 && p.y > 18.5) return 'belfry';
  if (p.x >= -69 && p.x < -35 && p.z < -8 && p.z > -63 && p.y > 9) return 'terraces';
  if (p.y > 12 && p.x > -36 && p.x < 35 && p.z < -30 && p.z > -70) return 'works';
  if (d(YARD) < 10.6) return 'yard';
  if (p.x > 29.5 && p.x < 62 && p.z > -16 && p.z < 23) return 'town';
  if (p.x < -19 && p.x > -51 && Math.abs(p.z) < 5 && p.y < 9.5) return 'hollow';
  return deadEndTerrainZone(p) ?? prev;
}

export class Builder {
  cols: Collider[] = [];
  props: PropDef[] = [];
  n = 0;
  id(p: string) { return `${p}_${this.n++}`; }

  box(cx: number, cy: number, cz: number, hx: number, hy: number, hz: number, mat: string, yaw = 0, id?: string): Collider {
    const c = makeBox(id ?? this.id('b'), cx, cy, cz, hx, hy, hz, mat, yaw, 0);
    this.cols.push(c); return c;
  }
  /** Flat slab given by min/max corners and its top height. */
  floor(x0: number, z0: number, x1: number, z1: number, top: number, thick: number, mat: string): Collider {
    return this.box((x0 + x1) / 2, top - thick / 2, (z0 + z1) / 2, Math.abs(x1 - x0) / 2, thick / 2, Math.abs(z1 - z0) / 2, mat);
  }
  cyl(cx: number, top: number, cz: number, r: number, thick: number, mat: string, id?: string): Collider {
    const c = makeCyl(id ?? this.id('c'), cx, top - thick / 2, cz, r, thick / 2, mat);
    this.cols.push(c); return c;
  }
  /** Ramp whose top surface centre line runs from A to B. */
  ramp(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, width: number, mat: string, thick = 0.6): Collider {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    const lh = Math.hypot(dx, dz), L = Math.hypot(lh, dy);
    const yaw = Math.atan2(dx, dz);
    const pitch = -Math.atan2(dy, lh);
    // local up after pitch+yaw
    const sp = Math.sin(pitch), cp = Math.cos(pitch);
    const ux = sp * Math.sin(yaw), uy = cp, uz = sp * Math.cos(yaw);
    const mx = (x0 + x1) / 2 - ux * thick / 2, my = (y0 + y1) / 2 - uy * thick / 2, mz = (z0 + z1) / 2 - uz * thick / 2;
    const c = makeBox(this.id('r'), mx, my, mz, width / 2, thick / 2, L / 2, mat, yaw, pitch);
    this.cols.push(c); return c;
  }
  /** Ring of wall segments; `gaps` lists segment indices to leave open (returned so gates can fill them). */
  ring(cx: number, baseY: number, cz: number, R: number, height: number, thick: number, segs: number, gaps: number[], mat: string,
    noCam = false): { x: number; z: number; yaw: number; len: number }[] {
    const out: { x: number; z: number; yaw: number; len: number }[] = [];
    const len = 2 * R * Math.tan(Math.PI / segs) + 0.05;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R;
      const yaw = -a;
      if (gaps.includes(i)) { out.push({ x, z, yaw, len }); continue; }
      const c = makeBox(this.id('w'), x, baseY + height / 2, z, thick / 2, height / 2, len / 2, mat, yaw, 0);
      c.noCam = noCam;
      this.cols.push(c);
    }
    return out;
  }
  prop(type: string, x: number, y: number, z: number, yaw = 0, s = 1, extra: Partial<PropDef> = {}) {
    this.props.push({ type, x, y, z, yaw, s, ...extra });
    // solid props get an invisible collider so nobody walks through furniture
    const solid: Record<string, [number, number, boolean]> = {   // radius, height, camera ignores it
      tree: [0.34, 3.4, true], lamp: [0.14, 3.2, true], torch: [0.16, 2.6, true], tombstone: [0.4, 1.0, true], pumpkin: [0.36, 0.7, true],
      bench: [0.75, 0.9, true], lovebench: [0.8, 1.0, true], dummy: [0.38, 2.3, true], chimney: [0.95, 9, false], spyglass: [0.2, 1.5, true],
      pedestal: [0.6, 0.85, true],
    };
    const d = solid[type];
    if (d) {
      const c = makeCyl(this.id('p'), x, y + d[1] * s / 2, z, d[0] * s, d[1] * s / 2, 'stone');
      c.hidden = true; c.noCam = d[2]; this.cols.push(c);
    }
  }
}

export function buildLevel(): Level {
  const B = new Builder();
  const rail = buildRail();
  const collectibles: CollectibleDef[] = [];
  const crates: CrateDef[] = [];
  const plates: PlateDef[] = [];
  const gates: GateDef[] = [];
  const gongs: GongDef[] = [];
  const levers: LeverDef[] = [];
  const blocks: BlockDef[] = [];
  const pads: PadDef[] = [];
  const updrafts: UpdraftDef[] = [];
  const checkpoints: CheckpointDef[] = [];
  const latches: LatchDef[] = [];
  const signs: SignDef[] = [];
  const npcs: NpcDef[] = [];
  const hazards: HazardDef[] = [];
  const enemies: EnemyDef[] = [];
  const railHops: RailHopDef[] = [];

  let fragN = 0;
  const frag = (x: number, y: number, z: number, zone = '', extra: Partial<CollectibleDef> = {}) => {
    collectibles.push({ id: `frag_${String(++fragN).padStart(2, '0')}`, type: 'fragment', pos: v3(x, y, z), zone, optional: true, ...extra });
  };
  const item = (id: string, type: CollectType, x: number, y: number, z: number, zone: string, optional: boolean, extra: Partial<CollectibleDef> = {}) => {
    collectibles.push({ id, type, pos: v3(x, y, z), zone, optional, ...extra });
  };
  const crate = (id: string, x: number, y: number, z: number, half: number, kind: CrateDef['kind'], hy = half) => {
    const col = makeBox(id, x, y + hy, z, half, hy, half, kind);
    col.tag = kind; col.hidden = true;
    B.cols.push(col);
    crates.push({ id, col, kind, home: v3(x, y + hy, z) });
    return col;
  };
  const gate = (id: string, x: number, baseY: number, z: number, yaw: number, w: number, h: number, rule: GateRule, style: string, thick = 0.35) => {
    const col = makeBox(id, x, baseY + h / 2, z, thick, h / 2, w / 2, 'gate', yaw, 0);
    col.tag = 'gate'; col.hidden = true;
    B.cols.push(col);
    gates.push({ id, cols: [col], rule, pos: v3(x, baseY, z), yaw, w, h, style });
  };
  const sign = (id: string, x: number, y: number, z: number, yaw: number, title: string, text: string[]) => {
    signs.push({ id, pos: v3(x, y, z), yaw, title, text });
    B.prop('sign', x, y, z, yaw, 1, { text: title });
  };
  const checkpoint = (id: string, x: number, y: number, z: number, yaw: number, name: string, needFlag?: string) => {
    checkpoints.push({ id, pos: v3(x, y, z), yaw, name, needFlag });
  };
  const block = (id: string, x: number, y: number, z: number, min: V3, max: V3, caged = false) => {
    const col = makeBox(id, x, y + 0.6, z, 0.6, 0.6, 0.6, 'block');
    col.tag = 'block'; col.hidden = true;
    B.cols.push(col);
    blocks.push({ id, col, home: v3(x, y + 0.6, z), min, max, caged });
  };

  // ───────────────────────── Zone A: The Big Finish (ruined final-boss arena) ─────────────────────────
  { const c = B.cyl(0, 0, 0, 19, 8, 'arena'); c.uv = 0.25; c.skirt = 11; }
  // rim wall: 28 segments, east (0) and west (14) left open for gates
  const rimGaps = B.ring(0, 0, 0, 18.5, 5, 1.2, 28, [0, 14], 'ruin');
  gate('gate_east', rimGaps[0].x, 0, rimGaps[0].z, rimGaps[0].yaw, rimGaps[0].len, 4.2, { flag: 'gong_arena' }, 'portcullis');
  gate('gate_west', rimGaps[1].x, 0, rimGaps[1].z, rimGaps[1].yaw, rimGaps[1].len, 4.2, { flag: 'lever_west' }, 'heartgate');
  // gate lintels
  B.box(18.5, 4.6, 0, 0.7, 0.4, 2.4, 'ruin').noCam = true;
  B.box(-18.5, 4.6, 0, 0.7, 0.4, 2.4, 'ruin').noCam = true;
  // the Finale Spire: the landmark you can see from everywhere
  B.cyl(-7, 24, -7, 2.2, 24, 'spire', 'spire');
  B.prop('spiretop', -7, 24, -7, 0, 1);
  // spiral of broken column stumps up to the spire ledge (challenging optional loop, torso-friendly steps)
  const stumpAngles = [2.5, 1.85, 1.2, 0.55, -0.1];
  stumpAngles.forEach((a, i) => {
    B.cyl(-7 + Math.cos(a) * 5.2, 0.6 * (i + 1), -7 + Math.sin(a) * 5.2, 1.25, 0.6 * (i + 1) + 0.4, 'column');
  });
  // spire ledge ring (thin disc around the spire) at 3.6
  B.cyl(-7, 3.6, -7, 4.1, 0.5, 'ruin', 'spire_ledge');
  frag(-7 + Math.cos(-0.9) * 3.2, 4.4, -7 + Math.sin(-0.9) * 3.2, 'arena');
  frag(-7 + Math.cos(-2.2) * 3.2, 4.4, -7 + Math.sin(-2.2) * 3.2, 'arena');
  frag(-7 + Math.cos(2.9) * 3.2, 4.4, -7 + Math.sin(2.9) * 3.2, 'arena');
  sign('sign_ledge', -7 + Math.cos(-1.55) * 3.3, 3.6, -7 + Math.sin(-1.55) * 3.3, 0, 'Scenic view',
    ['A plaque: "NORTH LEDGE — access by wing only. Management is not responsible for skeletons who remember having wings."',
      '*Your ribs itch in a way that suggests flapping.*']);

  // north high ledge (wing revisit) on pillars above the rim
  B.box(0, 6.6, -19.5, 3.6, 0.4, 2.3, 'ruin', 0, 'north_ledge');
  B.box(-2.8, 3.1, -19.6, 0.5, 3.1, 0.5, 'column').noCam = true;
  B.box(2.8, 3.1, -19.6, 0.5, 3.1, 0.5, 'column').noCam = true;
  item('funny_ledge', 'funny', 0, 8.1, -19.5, 'arena', true);
  frag(-2.2, 7.8, -19.5, 'arena'); frag(2.2, 7.8, -19.5, 'arena');
  B.prop('scoreboard', 0, 5.2, -17.6, 0, 1);
  B.prop('banner', 9.5, 5.0, -15.6, -0.55, 1, { text: 'THE BIG FINISH' });

  // tutorial debris causeway: ramp, platform, 2 m gap, platform with the first bone, ramp down
  B.ramp(-2.4, 0, 8, 2, 1.2, 8, 3.2, 'ruin');
  B.floor(2, 6, 6, 10, 1.2, 1.2, 'ruin');
  B.floor(8, 6, 12, 10, 1.2, 1.2, 'ruin');
  B.ramp(10, 1.2, 6, 10, 0, 2, 3.2, 'ruin');
  item('bone_lumbar', 'bone', 10, 2.2, 8.4, 'arena', false, { ref: 'lumbar' });
  B.prop('pedestal', 10, 1.2, 8.4, 0, 1);
  frag(-4, 0.7, 9.5, 'arena'); frag(-0.5, 0.9, 8, 'arena'); frag(4, 2.0, 8, 'arena'); frag(7, 2.7, 8, 'arena');
  checkpoint('cp_arena', 13, 0, 2.5, -1.2, 'The Big Finish');
  sign('sign_brake', 3.2, 1.2, 9.4, 0, 'Mind the gap',
    ['Scratched into the stone: "ROLL with the stick. BOUNCE with Jump. Hold the Rev button to BRAKE."',
      '"If you can read this you still have eyes, and we should talk." — The Custodian']);

  // gong alcove: solid rubble walls, breakable front (needs the Rev Roll)
  B.box(10.5, 1.5, -10.4, 2.3, 1.5, 0.4, 'ruin');
  B.box(10.5, 1.5, -5.6, 2.3, 1.5, 0.4, 'ruin');
  B.box(12.4, 1.5, -8, 0.4, 1.5, 2.8, 'ruin');
  crate('rubble_a1', 8.6, 0, -9.3, 0.62, 'rubble', 0.75);
  crate('rubble_a2', 8.6, 0, -8.0, 0.62, 'rubble', 0.75);
  crate('rubble_a3', 8.6, 0, -6.7, 0.62, 'rubble', 0.75);
  gongs.push({ id: 'gong_arena', pos: v3(11.4, 1.1, -8), flag: 'gong_arena', yaw: -Math.PI / 2 });
  sign('sign_gong', 7.2, 0, -4.6, 0.6, 'Ring for final boss',
    ['"RING BELL FOR FINAL BOSS." Underneath, in fresh paint: "OUT OF ORDER. HE WON. GO HOME."',
      'Smaller still: "Bell also opens east gate. Hit it like you mean it. — Custodian"']);
  frag(15, 0.7, -3, 'arena'); frag(16.2, 0.7, 0, 'arena');

  // optional vault: pressure plate + pushable block (first Funny Bone)
  B.box(-12.4, 1.6, 10.4, 0.4, 1.6, 1.9, 'ruin');
  B.box(-9.1, 1.6, 10.4, 0.4, 1.6, 1.9, 'ruin');
  B.box(-10.75, 1.6, 12.2, 2.05, 1.6, 0.4, 'ruin');
  B.box(-10.75, 3.4, 10.5, 2.05, 0.25, 2.1, 'ruin'); // roof so nobody bounces in (solid to the camera too, or it looks down at the roof instead of at the hero inside)
  gate('gate_vault', -10.75, 0, 8.7, Math.PI / 2, 2.9, 3.0, { plate: 'plate_vault' }, 'bars');
  plates.push({ id: 'plate_vault', pos: v3(-6, 0, 4.5), r: 1.1 });
  block('block_vault', -12, 0, 2.5, v3(-14.5, 0, 0.5), v3(-4.2, 0, 6.8));
  item('funny_vault', 'funny', -10.75, 1.1, 10.6, 'arena', true);
  frag(-10.75, 0.7, 9.6, 'arena');
  sign('sign_vault', -8.2, 0, 7.4, -0.4, 'Evidence locker',
    ['"EVIDENCE LOCKER: opens while the floor button is held down."', '"Buttons do not care WHO is heavy. Hint hint. — Custodian"']);

  npcs.push({ id: 'custodian', kind: 'ghoul', pos: v3(-5.5, 0, 12.5), yaw: 1.2, name: 'The Custodian' });
  // evidence of the loss
  B.prop('crater', 0, 0.03, 13, 0, 1);
  B.prop('chalk', 1.2, 0.04, 14.6, 0.5, 1);
  B.prop('throne', 0, 0, -13.5, 0, 1);
  B.box(0, 1.0, -13.5, 2.2, 1.0, 1.4, 'ruin', 0).hidden = true; // throne collision
  for (let i = 0; i < 9; i++) {
    const a = 0.7 + i * 0.66; const r = 12 + (i % 3) * 1.8;
    if (Math.abs(Math.cos(a) * r) < 3 && Math.sin(a) * r > 0) continue;
    B.prop('debris', Math.cos(a) * r * 0.9, 0, Math.sin(a) * r * 0.9, a * 3, 0.7 + (i % 3) * 0.3);
  }
  B.prop('torch', 16.6, 0, 3.6, 0, 1); B.prop('torch', 16.6, 0, -3.6, 0, 1);
  B.prop('torch', -16.6, 0, 3.6, 0, 1); B.prop('torch', -16.6, 0, -3.6, 0, 1);

  // ───────────────────────── Causeway ─────────────────────────
  B.floor(18.6, -3.6, 30, 3.6, 0, 6, 'stone').slab = 1.1;
  B.box(24.3, 0.45, -3.4, 5.7, 0.45, 0.25, 'ruin').noCam = true;
  B.box(24.3, 0.45, 3.4, 5.7, 0.45, 0.25, 'ruin').noCam = true;
  item('bone_sword', 'bone', 22, 1.0, 0, 'causeway', false, { ref: 'sword' });
  B.cyl(22, 0.7, 0, 0.72, 0.7, 'column', 'swordstone');
  B.prop('swordstone', 22, 0, 0, 0, 1);
  crate('bramble_1', 26, 0, -2.2, 1.12, 'bramble', 1.0);
  crate('bramble_2', 26, 0, 0, 1.12, 'bramble', 1.0);
  crate('bramble_3', 26, 0, 2.2, 1.12, 'bramble', 1.0);
  frag(20, 0.7, -2); frag(24, 0.7, 2);

  // ───────────────────────── Town: Dead End ─────────────────────────
  // Everything built above belongs to the original ring and its sword bridge.
  // Move collider centers once; the crate and gate records refer to those same colliders.
  const placeCore = (point: V3) => Object.assign(point, arenaAt(point.x, point.y, point.z));
  for (const col of B.cols) placeCore(col.c);
  for (const prop of B.props) placeCore(prop);
  for (const def of [...collectibles, ...plates, ...gates, ...gongs, ...checkpoints, ...signs, ...npcs]) placeCore(def.pos);
  for (const def of crates) placeCore(def.home);
  for (const def of blocks) { placeCore(def.home); placeCore(def.min); placeCore(def.max); }
  // The continuous street mesh supplies the old town square and the south approach.
  // boundary walls (leave openings: west causeway, south road, east station)
  B.box(30.3, 1.2, -9.3, 0.3, 1.2, 5.7, 'brick'); B.box(30.3, 1.2, 9.3, 0.3, 1.2, 5.7, 'brick');
  B.box(36, 1.2, -14.7, 6, 1.2, .3, 'brick');
  B.box(52.5, 1.2, -14.7, 7.5, 1.2, .3, 'brick');
  B.box(32.4, 1.2, 14.7, 2.4, 1.2, 0.3, 'brick'); B.box(52.5, 1.2, 14.7, 2.5, 1.2, 0.3, 'brick');
  B.box(59.7, 1.2, -10, 0.3, 1.2, 5, 'brick');
  B.box(59.7, 1.2, 6, 0.3, 1.2, 1, 'brick'); B.box(59.7, 1.2, 14, 0.3, 1.2, 1, 'brick');
  // buildings
  B.box(38, 2.1, -11.6, 4, 2.1, 2.6, 'plaster'); B.prop('roof', 38, 4.2, -11.6, 0, 1, { a: 4.4, b: 3.0 });
  B.prop('shopsign', 38, 3.0, -8.9, 0, 1, { text: 'STIFF UPPER LIP' });
  B.box(48.5, 2.1, -11.6, 3.5, 2.1, 2.6, 'plaster2'); B.prop('roof', 48.5, 4.2, -11.6, 0, 1, { a: 3.9, b: 3.0 });
  B.prop('shopsign', 48.5, 3.0, -8.9, 0, 1, { text: 'GRAVE MISTAKES' });
  B.box(50, 2.1, 11.6, 4, 2.1, 2.6, 'plaster'); B.prop('roof', 50, 4.2, 11.6, 0, 1, { a: 4.4, b: 3.0 });
  B.prop('shopsign', 50, 3.0, 8.9, Math.PI, 1, { text: 'MARROW TOMORROW' });
  B.box(32.6, 1.8, 11.9, 2.0, 1.8, 2.4, 'plaster2'); B.prop('roof', 32.6, 3.6, 11.9, 0, 1, { a: 2.4, b: 2.8 });
  // pub cellar nook (Funny Bone turnstile)
  B.box(33.7, 1.6, -11.6, 0.3, 1.6, 2.6, 'brick');
  gate('gate_cellar', 32.1, 0, -9.2, Math.PI / 2, 3.0, 2.6, { flag: 'cellar_open' }, 'funnygate');
  B.box(32.0, 2.85, -11.7, 1.75, 0.15, 2.75, 'brick');   // roof so nobody hops the turnstile (and the camera stays under it)
  item('upgrade_rib', 'upgrade', 32, 1.0, -12.2, 'town', true);
  sign('sign_cellar', 34.4, 0, -8.2, 0, 'Members only',
    ['"STIFF UPPER LIP — CELLAR. Admission: TWO Funny Bones. No bones, no service."',
      '"House special: the Spare Spare Rib. One per customer. We counted yours."']);
  // well + lamp posts + the single ray-traced puddle
  B.cyl(42, 1.0, -1, 1.2, 1.0, 'stone', 'well'); B.prop('wellroof', 42, 1.0, -1, 0, 1);
  B.prop('puddle', 46, 0.03, 5, 0, 1);
  sign('sign_puddle', 47.6, 0, 6.4, -0.5, 'RTX ON',
    ['"THE PUDDLE — Dead End\'s only ray-traced reflection. Do not splash."',
      '"Paid for in full by Count Overdraft, formerly of Castle Overdraft, currently of this bench."']);
  B.prop('bench', 44.2, 0, 7.6, 2.6, 1);
  for (const [x, z] of [[33, -4], [33, 4.5], [41, 8], [52, -4], [52, 6.5], [44, -7.5]] as number[][]) B.prop('lamp', x, 0, z, 0, 1);
  for (const [x, z, s] of [[35.5, 7.5, 1], [55.5, -12.5, 1.2], [57.5, 12.5, 0.9], [31.5, -1.8, 0.8]] as number[][]) B.prop('pumpkin', x, 0, z, x, s);
  B.prop('tree', 56, 0, -11, 0, 1.2); B.prop('tree', 43.5, 0, 12.6, 1, 1.0); B.prop('tree', 31.8, 0, 6.2, 2, 0.8);
  for (const [x, z] of [[53, 11.5], [55, 12.2], [57, 10.6], [54.4, 9.6]] as number[][]) B.prop('tombstone', x, 0, z, x * 0.7, 1);
  // heart-locked cage (Heart On revisit)
  const cage: Collider[] = [];
  for (const [dx, dz, hx, hz] of [[0, -1.1, 1.1, 0.1], [0, 1.1, 1.1, 0.1], [-1.1, 0, 0.1, 1.1], [1.1, 0, 0.1, 1.1]] as number[][]) {
    const c = makeBox(`cage_${cage.length}`, 53 + dx, 1.1, -7 + dz, hx, 1.1, hz, 'gate'); c.tag = 'gate'; c.hidden = true; c.noCam = true;
    B.cols.push(c); cage.push(c);
  }
  const cageLid = makeBox('cage_lid', 53, 2.3, -7, 1.2, 0.1, 1.2, 'gate'); cageLid.tag = 'gate'; cageLid.hidden = true; cageLid.noCam = true;
  B.cols.push(cageLid); cage.push(cageLid);
  gates.push({ id: 'gate_chest', cols: cage, rule: { flag: 'latch_chest' }, pos: v3(53, 0, -7), yaw: 0, w: 2.2, h: 2.2, style: 'cage' });
  latches.push({ id: 'latch_chest', pos: v3(53, 2.9, -7), flag: 'latch_chest', group: 'latch_chest' });
  frag(52.6, 0.7, -7.3, 'town'); frag(53.4, 0.7, -6.7, 'town'); frag(53, 1.3, -7, 'town');
  frag(40, 0.7, 3, 'town'); frag(46, 0.7, -5, 'town'); frag(36, 0.7, -5.5, 'town');
  npcs.push({ id: 'mortimer', kind: 'ghost', pos: v3(34.5, 0, 2.6), yaw: -1.4, name: 'Mortimer' });
  npcs.push({ id: 'barb', kind: 'zombie', pos: v3(38, 0, -8.2), yaw: 0, name: 'Barb' });
  npcs.push({ id: 'gourdon', kind: 'pumpkin', pos: v3(52.6, 0, 3.4), yaw: -1.9, name: 'Gourdon' });
  npcs.push({ id: 'overdraft', kind: 'vampire', pos: v3(44.2, 0, 7.6), yaw: 2.6, name: 'Count Overdraft' });
  checkpoint('cp_town', 32.4, 0, 0, Math.PI / 2, 'Dead End');

  // station A
  B.floor(54, -5, 60, 5, 0.5, 0.5, 'plank');
  B.ramp(51.6, 0, 0, 54, 0.5, 0, 3.2, 'plank', 0.3);
  B.box(54.15, 1.3, -3.3, 0.15, 1.3, 1.7, 'iron').noCam = true;
  B.box(54.15, 1.3, 3.3, 0.15, 1.3, 1.7, 'iron').noCam = true;
  gate('gate_station', 54.15, 0.2, 0, 0, 3.2, 2.4, { flag: 'rail_unlocked' }, 'bars', 0.15);
  B.prop('stationroof', 57, 0.5, 0, 0, 1, { text: 'DEAD END' });
  sign('sign_stationA', 55.2, 0.5, 3.9, -Math.PI / 2, 'Franken Line',
    ['"FRANKEN LINE — Dead End Station. Next stop: Belfry Works."',
      '"Service suspended until the proprietor stops sulking. — F."']);
  checkpoint('cp_stationA', 56.8, 0.5, -0.9, Math.PI / 2, 'Dead End Station', 'rail_unlocked');

  // road south + crate nook
  // Cartwrights share the level southern street up to the yard gate.
  B.box(34.2, 0.6, 16.25, 0.2, 0.6, 1.45, 'brick').noCam = true;
  B.box(34.2, 0.6, 22.0, 0.2, 0.6, 0.4, 'brick').noCam = true;
  B.box(41.8, 0.6, 18.6, 0.2, 0.6, 3.8, 'brick').noCam = true;
  crate('crate_road1', 40.6, 0, 16.3, 0.6, 'crate'); crate('crate_road2', 40.6, 0, 17.6, 0.6, 'crate');
  item('memo_lunchbox', 'memo', 40.6, 0.7, 17.6, 'town', true, { inCrate: 'crate_road2', ref: 'lore_lunchbox' });
  frag(40.6, 0.7, 16.3, 'town', { inCrate: 'crate_road1' });
  enemies.push({ id: 'biter_1', kind: 'biter', home: v3(36.3, 0, 16.6), roam: 2.2 });
  enemies.push({ id: 'biter_2', kind: 'biter', home: v3(38.9, 0, 17.4), roam: 2.2 });
  checkpoint('cp_yard', 38, 0, 20.4, 0, 'Yard Gate');
  sign('sign_yard', 35.4, 0, 16, 0.5, 'Keep out',
    ['"F. STEIN-ISH — RAIL WORKS. No trespassing. No rolling. NO ROLLING."',
      'Someone has added: "biters bite. poke them with something pointy."']);

  // ───────────────────────── Francis's yard ─────────────────────────
  { const c = B.cyl(YARD.x, 0, YARD.z, 10.6, 6, 'yard'); c.uv = 0.3; c.skirt = 10; }
  const yardGaps = B.ring(YARD.x, 0, YARD.z, 10.1, 3, 0.8, 20, [15], 'iron');
  gate('gate_yard', yardGaps[0].x, 0, yardGaps[0].z, yardGaps[0].yaw, yardGaps[0].len, 2.8, { fight: 'francis' }, 'bars');
  for (const a of [Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6]) {
    const c = B.cyl(YARD.x + Math.cos(a) * 6.5, 3.2, YARD.z + Math.sin(a) * 6.5, 0.8, 3.2, 'copper');
    c.tag = 'coil';
    B.prop('coiltop', c.c.x, 3.2, c.c.z, 0, 1);
  }
  B.floor(33.5, 42, 42.5, 48, 0, 6, 'dirt').skirt = 7;
  B.prop('shed', 38, 0, 45.2, Math.PI, 1);
  B.prop('gear', 28.6, 1.2, 36, 0.4, 1.4); B.prop('gear', 47.2, 1.0, 37, -0.5, 1.1);

  // ───────────────────────── Franken Line decoration + pickups ─────────────────────────
  const p = v3(), t = v3();
  const railFrag = (seg: string, f: number, dy: number, zone = 'rail') => {
    const s = rail.segs[seg]; railPos(s, s.length * f, p, t);
    frag(p.x, p.y + 1.3 + dy, p.z, zone, { rail: true });
  };
  railFrag('seg_direct', 0.25, 0); railFrag('seg_direct', 0.45, 0); railFrag('seg_direct', 0.65, 0);
  railFrag('seg_scenic', 0.2, 1.3); railFrag('seg_scenic', 0.62, 1.3); railFrag('seg_scenic', 0.82, 0);
  {
    const s = rail.segs.seg_scenic; railPos(s, s.length * 0.42, p, t);
    item('funny_rail', 'funny', p.x, p.y + 1.5, p.z, 'rail', true, { rail: true });
    B.prop('skullrock', p.x, p.y, p.z, Math.atan2(t.x, t.z), 1);
    for (const f of [0.3, 0.52, 0.72]) {
      railPos(s, s.length * f, p, t);
      railHops.push({ id: `hop_${railHops.length}`, seg: 'seg_scenic', s: s.length * f, pos: { ...p }, yaw: Math.atan2(t.x, t.z) });
    }
  }

  // ───────────────────────── Belfry Works plateau ─────────────────────────
  { const c = B.floor(-14, -64, 28, -36, 14, 26, 'works'); c.uv = 0.25; c.skirt = 22; }
  // south parapet with the overlook opening, north + east parapets
  B.box(-9.5, 14.5, -36.25, 4.5, 0.5, 0.25, 'iron').noCam = true;
  B.box(11.5, 14.5, -36.25, 6.5, 0.5, 0.25, 'iron').noCam = true;
  B.box(7, 14.5, -63.75, 21, 0.5, 0.25, 'iron').noCam = true;
  B.box(27.75, 14.5, -58.5, 0.25, 0.5, 5.5, 'iron').noCam = true;
  // station B
  B.prop('stationroof', 18, 14, -52.6, Math.PI / 2, 1, { text: 'BELFRY WORKS' });
  sign('sign_stationB', 21.4, 14, -46.6, 0, 'Franken Line',
    ['"FRANKEN LINE — Belfry Works. Mind Nose Fur Alpha 2. He is doing his best."',
      '"Low pipe ahead: tall customers must fold. Step ahead: short customers must unfold."']);
  checkpoint('cp_stationB', 17, 14, -46.2, Math.PI / 2, 'Belfry Works Station');
  enemies.push({ id: 'rat_1', kind: 'rat', home: v3(11, 14, -57), roam: 3 });
  enemies.push({ id: 'rat_2', kind: 'rat', home: v3(12.5, 14, -44.5), roam: 2.5 });
  frag(12, 14.7, -52); frag(9, 14.7, -50);
  // two-solution pen: block on plate, or over the wall with the wing from the signal box
  B.box(23.6, 16.1, -42.3, 4.1, 2.1, 0.3, 'tower');
  B.box(19.7, 16.1, -39.3, 0.3, 2.1, 3.3, 'tower');
  B.box(27.7, 16.1, -39.3, 0.3, 2.1, 3.3, 'tower').noCam = true;
  B.box(23.7, 16.1, -36.3, 4.3, 2.1, 0.3, 'tower').noCam = true;
  // gate sits in the west wall
  gates.push((() => {
    const col = makeBox('gate_pen', 19.7, 15.4, -39.3, 0.32, 1.4, 1.2, 'gate'); col.tag = 'gate'; col.hidden = true; B.cols.push(col);
    return { id: 'gate_pen', cols: [col], rule: { plate: 'plate_pen' }, pos: v3(19.7, 14, -39.3), yaw: 0, w: 2.4, h: 2.8, style: 'bars' } as GateDef;
  })());
  // (carve: the west wall is two pieces around the gate)
  B.cols.splice(B.cols.findIndex(c => c.c.x === 19.7 && c.mat === 'tower'), 1);
  B.box(19.7, 16.1, -41.3, 0.3, 2.1, 0.8, 'tower'); B.box(19.7, 16.1, -37.3, 0.3, 2.1, 0.8, 'tower');
  B.box(19.7, 17.5, -39.3, 0.3, 0.7, 1.2, 'tower');
  plates.push({ id: 'plate_pen', pos: v3(15.5, 14, -39.3), r: 1.1 });
  block('block_pen', 9.8, 14, -39.3, v3(9.4, 14, -41.4), v3(17, 14, -38.4));   // bounds leave room to get behind it on every side
  item('memo_guide', 'memo', 24.5, 14.8, -39, 'works', true, { ref: 'lore_guide' });
  frag(22.2, 14.7, -40.5); frag(26, 14.7, -37.8);
  // signal box steps (wing alternative)
  B.box(17.2, 14.55, -43.6, 0.9, 0.55, 0.9, 'crate'); B.box(18.4, 15.1, -44.8, 0.9, 1.1, 0.9, 'crate');
  B.box(20.7, 16.125, -43.4, 0.8, 2.125, 0.8, 'crate');   // tall crate: only the extra jump reaches it, and from it the wall top
  sign('sign_pen', 17.4, 14, -37.4, 0, 'Lost property',
    ['"LOST PROPERTY PEN. Gate opens while the floor button is held. Block provided. You\'re welcome."',
      'Scrawled below: "or just fly over it, show-off."']);
  // overlook
  sign('sign_overlook', 3.4, 14, -37.2, 0, 'Overlook',
    ['"SCENIC OVERLOOK: The Big Finish. NO DIVING. (Gliding is fine. Falling is your business.)"']);
  B.prop('spyglass', -2.6, 14, -37.2, 0, 1);

  // dividing wall with the low pipe (torso only)
  B.box(7, 17, -57.5, 0.6, 3, 6.5, 'tower'); B.box(7, 17, -42.5, 0.6, 3, 6.5, 'tower');
  B.box(7, 17.63, -50, 0.6, 2.37, 1.0, 'tower');
  B.box(7, 15.4, -50, 2.0, 0.14, 1.0, 'pipe').noCam = true;          // pipe roof (clearance 1.26)
  B.box(7, 14.63, -51.12, 2.0, 0.63, 0.12, 'pipe').noCam = true; B.box(7, 14.63, -48.88, 2.0, 0.63, 0.12, 'pipe').noCam = true;
  sign('sign_pipe', 10.4, 14, -47.6, Math.PI / 2, 'Low pipe',
    ['"STAFF SHORTCUT. Clearance: one ribcage. Legs not included."']);
  // steam corridor
  hazards.push({ id: 'steam_1', kind: 'steam', pos: v3(2.6, 14.9, -50), half: v3(0.5, 0.9, 2.6), period: 3.2, on: 1.2, phase: 0 });
  hazards.push({ id: 'steam_2', kind: 'steam', pos: v3(-1.0, 14.9, -50), half: v3(0.5, 0.9, 2.6), period: 3.2, on: 1.2, phase: 1.6 });
  B.box(0.2, 14.6, -53, 4.8, 0.6, 0.3, 'pipe').noCam = true; B.box(0.2, 14.6, -47, 4.8, 0.6, 0.3, 'pipe').noCam = true;
  frag(0.8, 14.7, -50);
  // raised deck (needs legs): 1.3 m step
  B.floor(-14, -64, -5, -38, 15.3, 1.3, 'deck').uv = 0.4;
  B.box(-9.5, 14.4, -37.6, 4.5, 0.4, 0.4, 'iron').noCam = true;
  checkpoint('cp_works', -8, 15.3, -50, Math.PI / 2, 'Works Deck');
  levers.push({ id: 'lever_tower', pos: v3(-8, 15.3, -55.4), flag: 'lever_tower', yaw: 0 });
  sign('sign_step', -3.4, 14, -46, Math.PI / 2, 'Step up',
    ['"DECK ACCESS: step. Yes, a step. We built a railway but not a ramp. Take it up with Francis."']);
  frag(-9, 16, -42); frag(-12, 16, -45);
  // crusher corridor to the tower ramps (north strip of the deck)
  B.box(-10.5, 16.3, -58.9, 3.5, 1.0, 0.25, 'iron').noCam = true;      // fence: all the way to the deck's west edge
  hazards.push({ id: 'crusher_1', kind: 'crusher', pos: v3(-8.6, 16.2, -61.5), half: v3(0.7, 0.9, 0.8), period: 2.6, on: 0, phase: 0, axis: 'z', amp: 1.5 });
  hazards.push({ id: 'crusher_2', kind: 'crusher', pos: v3(-11.6, 16.2, -61.5), half: v3(0.7, 0.9, 0.8), period: 2.6, on: 0, phase: 1.3, axis: 'z', amp: 1.5 });
  gate('gate_tower', -14, 15.3, -61.5, 0, 4.4, 2.6, { flag: 'lever_tower' }, 'bars');
  B.ramp(-14, 15.3, -61.5, -21, 18, -61.5, 4.6, 'deck');
  // side walls up the first ramp: without them one jump off the deck corner landed behind the shut gate
  B.ramp(-13.8, 15.3 + 2.9, -59.05, -21, 18 + 2.9, -59.05, 0.3, 'iron', 2.9);
  B.ramp(-13.8, 15.3 + 2.9, -63.95, -21, 18 + 2.9, -63.95, 0.3, 'iron', 2.9);
  B.floor(-25, -64, -21, -59, 18, 0.8, 'deck');
  B.ramp(-25, 18, -61.5, -30, 20, -61.5, 4.6, 'deck');
  B.floor(-34.5, -64, -30, -59.2, 20, 0.8, 'deck');
  B.box(-23, 8, -61.5, 0.6, 9.6, 0.6, 'iron').noCam = true;
  checkpoint('cp_bat', -32, 20, -62, Math.PI, 'Belfry Door');
  for (const [x, z, s] of [[-11, -40.5, 1.0], [0.5, -61, 1.2], [12, -38.6, 0.9]] as number[][]) B.prop('gear', x, 14 + (x < -5 ? 1.3 : 0) + 1, z, x, s);
  B.prop('chimney', -1, 14, -40, 0, 0.8);

  // ───────────────────────── The Belfry (bat arena) ─────────────────────────
  B.cyl(BELFRY.x, 20, BELFRY.z, 10, 2, 'belfry').uv = 0.3;
  B.cyl(BELFRY.x, 18, BELFRY.z, 7, 30, 'tower').noCam = true;
  // parapet: 20 segments; north entry (15) and south-west exit (7.5 -> use 7 and 8 merged as one wide gate at 135°)
  const batGaps = B.ring(BELFRY.x, 20, BELFRY.z, 10, 0.9, 0.5, 20, [15, 7], 'iron', true);
  gate('gate_bat_entry', batGaps.find(g => Math.abs(g.z - (-60)) < 0.5)!.x, 20, -60, batGaps[1].yaw, batGaps[0].len, 2.6, { fight: 'bat' }, 'bars');
  {
    const g = batGaps[0]; // index 7: angle 126°
    gate('gate_bat_exit', g.x, 20, g.z, g.yaw, g.len, 2.6, { needBoss: 'bat' }, 'bars');
  }
  B.cyl(-26, 23, -45.5, 0.9, 3, 'copper').tag = 'pillar';
  B.cyl(-34.5, 23, -54, 0.9, 3, 'copper').tag = 'pillar';
  B.prop('belfryarch', BELFRY.x, 20, BELFRY.z, 0, 1);

  // ───────────────────────── Wingding Terraces ─────────────────────────
  // T0 hugs the exit gate (angle 126°): edge point ≈ (-35.9, -41.9)
  B.floor(-40.6, -42.4, -35.2, -37, 20, 1.2, 'deck');
  checkpoint('cp_terrace', -38, 20, -39.8, 2.4, 'Wing School');
  sign('sign_wing1', -36.4, 20, -37.8, 2.6, 'Wing school',
    ['"LESSON 1: Jump. Then jump AGAIN, in the air, like the ground was only ever a suggestion."',
      '"LESSON 2: Stand up tall and HOLD Jump to glide. — Nose Fur Alpha 2, flight instructor (unpaid)"']);
  // T1: 2.1 m step (needs the extra jump)
  B.floor(-45.4, -40, -40.6, -34.4, 22.1, 5, 'deck');
  frag(-43, 23, -37.2, 'terraces');
  // T2: glide target
  B.floor(-51.6, -24.6, -46.4, -19.4, 16, 1.2, 'deck');
  B.box(-49, 8, -22, 0.7, 7.4, 0.7, 'iron').noCam = true;
  checkpoint('cp_t2', -49, 16, -22, 2.8, 'Halfway Perch');
  updrafts.push({ id: 'updraft_t2', pos: v3(-50.4, 16, -20.6), r: 1.6, height: 9.5 });
  B.floor(-57.2, -25.6, -54, -22.4, 23, 0.8, 'deck');
  B.box(-55.6, 15, -24, 0.5, 7.6, 0.5, 'iron').noCam = true;
  frag(-56.2, 23.8, -24, 'terraces'); frag(-54.9, 23.8, -24, 'terraces');
  sign('sign_updraft', -47.4, 16, -20.4, 2.4, 'Hot air',
    ['"UPDRAFT. Glide into it. It is the only thing in this town that will lift you up without wanting something."']);

  // ───────────────────────── The Old Flame (Lilith) ─────────────────────────
  { const c = B.cyl(HOLLOW.x, 8, HOLLOW.z, 9.8, 3, 'hollow'); c.uv = 0.3; c.skirt = 13; }
  { const c = B.cyl(HOLLOW.x, 5, HOLLOW.z, 6, 20, 'tower'); c.noCam = true; c.hidden = true; }
  // balustrade: 24 segs; east (0), west (12), porch (segment 20 ≈ -60°)
  const lilGaps = B.ring(HOLLOW.x, 8, HOLLOW.z, 9.6, 1.1, 0.5, 24, [0, 11, 12, 13, 20], 'gothic', true);
  gate('gate_lil_east', lilGaps[0].x, 8, lilGaps[0].z, lilGaps[0].yaw, lilGaps[0].len, 2.6, { fight: 'lilith' }, 'bars');
  gate('gate_threshold', lilGaps[2].x, 8, lilGaps[2].z, lilGaps[2].yaw, lilGaps[2].len, 3.4, { flag: 'latch_gate' }, 'heartgate');
  gate('gate_lil_porch', lilGaps[4].x, 8, lilGaps[4].z, lilGaps[4].yaw, lilGaps[4].len, 2.6, { fight: 'lilith' }, 'bars');
  // the wall either side of the heart gate is as tall as the gate (it was a 1.1 m balustrade you could simply hop)
  // (solid to the camera as well: a camera allowed behind them would have its view filled by the wall)
  for (const g of [lilGaps[1], lilGaps[3]]) B.box(g.x, 8 + 1.7, g.z, 0.25, 1.7, g.len / 2, 'gothic', g.yaw);
  latches.push({ id: 'latch_gate_l', pos: v3(-69.4, 10.6, -2.6), flag: 'latch_gate_l', group: 'latch_gate' });
  latches.push({ id: 'latch_gate_r', pos: v3(-69.4, 10.6, 2.6), flag: 'latch_gate_r', group: 'latch_gate' });
  B.box(-69.5, 9.6, -2.6, 0.45, 1.6, 0.45, 'gothic').noCam = true; B.box(-69.5, 9.6, 2.6, 0.45, 1.6, 0.45, 'gothic').noCam = true;
  // porch (segment 20: angle 300° -> (-55.2, -8.3))
  B.floor(HOLLOW_PORCH.x0, HOLLOW_PORCH.z0, HOLLOW_PORCH.x1, HOLLOW_PORCH.z1, HOLLOW_PORCH.y, 1.2, 'hollow');
  B.box(-54, 2, -11.4, 0.6, 5.4, 0.6, 'gothic').noCam = true;
  checkpoint('cp_lilith', -54, 8, -11.2, 2.7, 'The Old Flame');
  // east ramp down to the arena's west gate, with a lever on the low connector
  B.ramp(-50.4, 8, 0, -24, 0, 0, 5, 'hollow', 0.8);
  // low kerbs so a rolling torso does not drift off the long ramp
  B.ramp(-50.4, 8.45, -2.65, -24, 0.45, -2.65, 0.3, 'gothic', 0.5).noCam = true;
  B.ramp(-50.4, 8.45, 2.65, -24, 0.45, 2.65, 0.3, 'gothic', 0.5).noCam = true;
  B.floor(-24, -2.7, -18.2, 2.7, 0, 5, 'stone').slab = 1.1;
  B.box(-18.28, .52, 0, .13, .52, 2.7, 'iron');
  levers.push({ id: 'lever_west', pos: v3(-21, 0, 1.9), flag: 'lever_west', yaw: Math.PI });
  sign('sign_west', -22.4, 0, -1.9, 0, 'Shortcut',
    ['"THE BIG FINISH (rear entrance). Pull lever. Tall customers only."']);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.39;
    B.prop('arch', HOLLOW.x + Math.cos(a) * 9.7, 8, HOLLOW.z + Math.sin(a) * 9.7, -a + Math.PI / 2, 1);
  }
  B.prop('dummy', -64.5, 8, 5.2, 0.8, 1); B.prop('dummy', -55.5, 8, 5.6, -0.6, 1);
  B.prop('lovebench', -60, 8, 7.6, Math.PI, 1);
  sign('sign_flame', -52.2, 8, -9.2, 2.2, 'The Old Flame',
    ['"THE OLD FLAME — sparring ground. Est. two adventures ago."',
      'Carved into the post, inside a heart: "L + ???". The second name has been angrily scratched out. Recently.']);
  frag(-64.5, 8.7, 6.6, 'hollow'); frag(-36, 4.5, 0, 'hollow');

  // ───────────────────────── World's Edge (threshold) ─────────────────────────
  B.floor(-79, -5, -69.9, 3, 8, 1.4, 'hollow');
  B.box(-74.5, 8.7, -2.7, 4.5, 0.7, 0.12, 'iron').noCam = true;      // cage fence
  B.box(-74.5, 8.4, 3.05, 4.5, 0.4, 0.12, 'gothic').noCam = true;
  B.box(-74.5, 8.4, -5.05, 4.5, 0.4, 0.12, 'gothic').noCam = true;
  B.prop('track', -74.3, 8.02, -3.9, Math.PI / 2, 1, { a: 6.6 });
  plates.push({ id: 'plate_world', pos: v3(-77.6, 8, -3.9), r: 0.9 });
  block('block_world', -71.2, 8, -3.9, v3(-77.6, 8, -3.9), v3(-71.2, 8, -3.9), true);
  gate('gate_world', -79, 8, -1, 0, 6.2, 3.2, { plate: 'plate_world' }, 'portcullis');
  B.box(-79, 9.6, -4.6, 0.35, 1.6, 0.5, 'gothic'); B.box(-79, 9.6, 2.6, 0.35, 1.6, 0.5, 'gothic');
  enemies.push({ id: 'biter_3', kind: 'biter', home: v3(-76.5, 8, -1.6), roam: 2.2, needFlag: 'latch_gate' });
  enemies.push({ id: 'biter_4', kind: 'biter', home: v3(-77.7, 8, 0), roam: 2.2, needFlag: 'latch_gate' });
  enemies.push({ id: 'biter_5', kind: 'biter', home: v3(-76.7, 8, 1.8), roam: 2.2, needFlag: 'latch_gate' });
  checkpoint('cp_threshold', -71, 8, 0.6, -Math.PI / 2, 'World\'s Edge', 'latch_gate');
  sign('sign_world', -71.6, 8, -1.6, Math.PI / 2, 'Heart lock',
    ['"WORLD GATE. Weight on the button opens it. The weight is in the cage. The cage is not for you."',
      '"If only something could tug at it from a distance. — L."']);
  B.cyl(OVERLOOK.x, 8, OVERLOOK.z, 6.4, 2, 'hollow').skirt = 9;
  B.box(-80.4, 7.3, 0, 1.6, 0.7, 2.6, 'hollow');
  B.prop('worldarch', -91.4, 8, 0, Math.PI / 2, 1);
  B.prop('marker', OVERLOOK.x - 2, 8, 0, Math.PI / 2, 1);
  frag(-84, 8.7, 3.4, 'threshold');
  installWorldsEdgeGatehouse(B);

  // rail supports + far scenery
  for (const sid of ['seg_a', 'seg_direct', 'seg_scenic']) {
    const s = rail.segs[sid];
    for (let d = 6; d < s.length - 3; d += 7) {
      railPos(s, d, p, t);
      if (p.y > 13.9 && p.x < 28) continue;
      B.prop('trestle', p.x, p.y, p.z, Math.atan2(t.x, t.z), 1, { a: p.y + 14 });
    }
  }
  for (const [x, y, z, s] of [[96, -10, 185, 9], [-54, -10, 132, 12], [-110, -4, -60, 10], [60, -8, -110, 11], [110, -5, -40, 8], [-70, -9, 130, 10], [-132, -6, 143, 12]] as number[][])
    B.prop('farrock', x, y, z, x, s);

  checkpoint('cp_spawn', ARENA.x, ARENA.y, ARENA.z + 13, Math.PI, 'The Big Finish');
  for (const n of npcs) { const c = makeCyl('npc_' + n.id, n.pos.x, n.pos.y + 0.9, n.pos.z, 0.46, 0.9, 'stone'); c.hidden = true; c.noCam = true; B.cols.push(c); }
  for (const cp of checkpoints) {
    if (cp.id === 'cp_spawn') continue;
    const c = makeCyl('post_' + cp.id, cp.pos.x + Math.cos(cp.yaw) * 1.25, cp.pos.y + 1.0, cp.pos.z - Math.sin(cp.yaw) * 1.25, 0.2, 1.0, 'stone');
    c.hidden = true; c.noCam = true; B.cols.push(c);
  }
  for (const c of collectibles) if (!c.zone) c.zone = zoneAt(c.pos, 'works');
  const level: Level = {
    colliders: B.cols, props: B.props, collectibles, crates, plates, gates, gongs, levers, blocks, pads, updrafts,
    checkpoints, latches, signs, npcs, hazards, enemies, railHops, rail, spawn: arenaAt(0, .6, 13), spawnYaw: Math.PI,
    doors: [], activities: [], rootWalks: [], gripTargets: [],
  };
  appendInteriors(level);
  appendResidenceDormer(level, B);
  appendPubCaskReturn(level);
  appendCommons(level);
  appendLastBellCommon(level);
  appendDeadEndArenaRegion(level, arenaApproach);
  appendChainYard(level);
  appendDeadEndRegionTerrain(level, B, deadEndLotFoundations());
  appendAllotmentFittings(level, B);
  appendDeadEndRailPlatform(level, B);
  appendDeadEndDistricts(level, B);
  appendDeadEndArenaReturn(level);
  appendBigFinishAfterhouse(level);
  appendDeadEndHousingCourts(level, B);
  appendDeadEndCartwright(level, B);
  appendDeadEndActiveRevisits(level, B);
  appendDeadEndNeighborhood(level, B);
  appendDeadEndRailDiscovery(level, B);
  appendDeadEndTicketRoom(level);
  appendDeadEndCircuit(level, B);
  appendDeadEndWestBank(level, B);
  appendDeadEndFreightWayfinding(level, B);
  appendDeadEndHandbarrows(level, B);
  appendCivic(level, B);
  appendNecropolisReceivingDistrict(level, B);
  appendNecropolisArchive(level, B);
  appendCentralConcourse(level, B);
  appendFrankenLineKeepsake(level, B);
  appendNecropolisResidenceCourts(level, B);
  appendNecropolisCourtHousehold(level, B, { ...NECROPOLIS_HOUSEHOLD_BAY.origin, yaw: NECROPOLIS_HOUSEHOLD_BAY.yaw });
  appendNecropolisParcelDepot(level, B);
  appendNecropolisTrayLatch(level, B);
  appendNecropolisReturn(level, B);
  appendTributary(level, B);
  appendTimberCountry(level, B);
  appendTimberMill(level, B);
  appendTimberMillFreight(level, B);
  appendForestTramTurnout(level);
  appendMourningWoodSortingFan(level, B);
  appendDrainCombServiceWalk(level, B);
  appendArmsGrove(level, B);
  appendForestSociety(level, B);
  appendForestIntakePerch(level, B);
  appendForestFieldKeepsake(level, B);
  appendForestCanopyHouse(level, B);
  appendForestClinicWaitingRoom(level, B);
  appendForestSporeHouse(level, B);
  appendRootyard(level, B);
  appendRootwardGrafting(B);
  appendCountingRoom(level, B);
  appendBelfryCableShop(level, B);
  appendWingdingRecovery(level);
  appendOldFlameFightersCorner(level, B);
  appendCryptBookGallery(level, B);
  appendIndustrial(level, B);
  appendCastingsReturn(level, B);
  appendCoastKitchen(level, B);
  appendCoastBathingSteps(level, B);
  appendGuestLaunch(level, B);
  appendBoneAppetitPlatePass(level, B);
  appendBoneAppetitPeelStore(level, B);
  appendOutboardWorks(level, B);
  appendCoastSpillway(level, B);
  appendCoastCliffServicePath(level, B);
  appendCoastShelfKeepsake(level, B);
  appendHeightsNile(level);
  appendDeNileLinenPress(level, B);
  appendDeNilePublicChamber(level, B);
  appendGreatBeyond(level);
  appendSightingWalk(level);
  appendNightCanteen(level);
  appendObservatoryPublicNight(level);
  appendMoonService(level);
  appendMoonFreight(level);
  appendMoonCasinoTable(level);
  appendLunarLampWalk(level);
  appendMoonChairShift(level);
  appendMoonTableLevel(level);
  appendScaregroundIndustrial(level);
  appendScaregroundBackstage(level);
  appendScaregroundDispatchRoad(level);
  appendScaregroundPropStores(level, B);
  appendScaregroundPublicAttraction(level, B);
  appendCampaign14Enemies(level);
  appendCoastHeightsPassengerBoards(level, B);
  return level;
}
