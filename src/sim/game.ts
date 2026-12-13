import { coastHeightsPassengerBoardInteract } from './coast-heights-passenger-board';
import { worksPassengerBoardInteract } from './works-passenger-board';
import { deadEndRailDiscoveryInteract, deadEndRailDiscoveryLines } from './dead-end-rail-discovery';
import { deadEndTicketRoomInteract, restoreDeadEndTicketRoom } from './dead-end-ticket-room';
// Game simulation: progression, interactables, encounters, rail, dialogue and saving.
// No rendering or browser APIs in here, so the whole thing can be stepped headless in tests.
import { Collider, Contact, makeBox, sphereVs, sphereBlocked, surfaceBelow } from './colliders';
import { V3, v3, hyp, dist3, clamp, approach, rng, yawOf, angleApproach } from './math';
import { Player, SimInput, emptyInput, Form, TUNE } from './player';
import { type AimTarget, selectThrustAim, clearThrustPath } from './combat';
import { POKE_CONTACT, strikeLocalToWorld } from './strike-motor';
import { beginCombatAttempt, finishCombatAttempt, noteCombatAim, noteCombatContact, resetCombatFeedback } from './combat-feedback';
import { gbFinaleClaspTarget, gbFinalePokeReceiver } from './great-beyond-finale';
import { resolveCampaign14EnemyContact, resetCampaign14Enemy, stepCampaign14Enemy, mayStartCampaign14EnemyTell } from './campaign14-enemies';
import type { ActivityDef, DoorDef } from './expansion-types';
import {
  Level, buildLevel, KILL_Y, zoneAt, CollectibleDef, GateDef, BlockDef, CheckpointDef, EnemyDef, OVERLOOK, YARD, BELFRY, HOLLOW, ZONE_NAMES,
} from './level';
import { Boss, BossHost, Francis, Bat, Lilith } from './bosses';
import { CITY_WALK, SITES, SITE_LABEL, tendSite, tributaryObjective, type Site } from './tributary';
import { countingRoomStatus, DOCK, DOCKED, tellerLine, TROLLEY } from './counting-room';
import { AIRFLOW, CLUTCH, ROTOR, FREIGHT, SERVICE, SERVICE_CATCH, SOCKET, PRESS, WINCH, conveyor, industrialObjective } from './industrial';
import { BITS, isBit } from '../data/funny-bones';
import { HEART_COOLDOWN } from './anatomy-motion';
import { GripSystem } from './grip';
import type { DiveMode } from './dive';
import { drainCombInteract, syncDrainComb } from './forest-drain-comb';
import { boneAppetitPlatePassInteract, boneAppetitPlatePassGripAvailable } from './bone-appetit-plate-pass';
import { pubCaskReturnGripAvailable } from './dead-end-pub-cask-return';
import { rootwardGraftingInteract, rootwardGraftingLines } from './forest-rootward-grafting';
import { moonTableLevelGripAvailable, syncMoonTableLevel } from './moon-table-level';
import { moonChairShiftInteract, restoreMoonChairShift, stepMoonChairShift } from './moon-chair-shift';
import { castingsReturnContains, castingsReturnBeltAt, resetCastingsReturnFork, stepCastingsReturnFork } from './industrial-castings-return';
import { restoreForestCanopyHouse, stepForestCanopyHouse, forestCanopyHouseInteract } from './forest-canopy-house';
import { guestLaunchDeck } from './coast-guest-launch';
import { forestFieldKeepsakeInteract } from './forest-field-keepsake';
import { withCoastShelfKeepsakeDive } from './coast-shelf-keepsake';
import { withCoastBathingStepsDive, coastBathingStepsInteract, stepCoastBathingSteps, resetCoastBathingSteps } from './coast-bathing-steps';
import { coastSpillwayDiveLookup } from './coast-service-spillway';
import { lunarLampWalkInteract, lunarLampResidentTalk, restoreLunarLampWalk, LUNAR_LAMP_TALK_RANGE } from './moon-lamp-walk';
import { deadEndWestBankInteract, deadEndWestBankResidentLines } from './dead-end-west-bank-interact';
import { resetSortingFanTimber, sortingFanTimberInteract, stepSortingFanTimber } from './forest-sorting-fan-timber';
import { deadEndCircuitInteract, deadEndCircuitResidentLines } from './dead-end-circuit-delivery';
import { outboardWorksInteract } from './coast-outboard-salvage';
import { outboardWithBaselineVolumeAt, restoreOutboardWorks } from './coast-outboard-works';
import { coastDiveVolumeAt } from './coast-ballast-course';
import { armsObjective } from './arms-grove';
import { forestSettle, forestObjective, forestLines, forestHeart, forestInteract } from './forest-society';
import { coastGuestBerthInteract } from './coast-guest-berth';
import { millFreightInteract, resetMillFreight, stepMillFreight, syncMillFreight } from './forest-timber-mill-freight';
import { moonFreightInteract, restoreMoonFreight, stepMoonFreight } from './moon-service-freight';
import { moonCasinoTableInteract } from './moon-casino-table';
import { timberMillObjective, timberMillSync, TIMBER_MILL_ZONE } from './forest-timber-mill';
import { centralConcourseInteract, CENTRAL_CLERK, resetCentralConcourse } from './necropolis-central-concourse';
import { necropolisResidenceCourtsInteract } from './necropolis-residence-courts';
import { necropolisCourtHouseholdInteract, restoreNecropolisCourtHousehold, stepNecropolisCourtHousehold } from './necropolis-court-household';
import { ARCHIVE_RESIDENT, necropolisArchiveInteract, restoreNecropolisArchive, stepNecropolisArchive } from './necropolis-archive';
import { necropolisTrayLatchInteract, resetNecropolisTrayLatch, stepNecropolisTrayLatch } from './necropolis-tray-latch';
import { parcelDepotLines, parcelDepotZone, parcelDispatchInteract, parcelDispatchObjective, PARCEL_DEPOT_DELIVERED, PARCEL_DISPATCH_ACTIVITY_ID, PARCEL_DISPATCHED, settleParcelDepot } from './necropolis-parcel-depot';
import { timberCountryObjective, TIMBER_COUNTRY_ZONE } from './forest-timber-country';
import { rootyardSync, rootyardLines, rootyardObjective } from './forest-rootyard';
import { civicStatus, POSTAL_BOARD, POSTAL_ORDERS } from './civic';
import { CHEF_BASTE_DIALOGUE_FOCUS, coastKitchenObjective, coastKitchenLines, coastKitchenStageReady } from './coast-kitchen';
import { coastHotelInteract } from './coast-hotel';
import { cryptBookGalleryInteract, restoreCryptBookGallery, stepCryptBookGallery } from './crypt-book-gallery';
import { observatoryPublicNightInteract, resetObservatoryPublicNight } from './observatory-public-night';
import { bigFinishAfterhouseGripAvailable } from './big-finish-afterhouse';
import { sightingWalkInteract } from './great-beyond-sighting-walk';
import { isOnWingdingRecovery, syncWingdingRecovery, wingdingRecoveryInteract } from './wingding-terrace-recovery';
import { oldFlameCornerHeart, oldFlameCornerInteract, restoreOldFlameCorner, stepOldFlameCorner } from './old-flame-fighters-corner';
import { belfryCableShopInteract, resetBelfryCableShop, stepBelfryCableShop } from './belfry-cable-shop';
import { dryCaveGalleryInteract, DRY_GALLERY_KEEPER, resetDryCaveGallery } from './heights-dry-cave-gallery';
import { forestSporeHouseInteract, resetForestSporeHouse, stepForestSporeHouse } from './forest-spore-house';
import { forestTramTurnoutInteract, resetForestTramTurnout } from './forest-tram-turnout';
import { resetWorldsEdgeGatehouse, syncWorldsEdgeGatehouse, worldsEdgeGatehouseInteract } from './worlds-edge-gatehouse';
import { forestIntakePerchInteract } from './forest-intake-perch';
import { forestClinicWaitingRoomInteract, stepForestClinicWaitingRoom, resetForestClinicWaitingRoom } from './forest-clinic-waiting-room';
import { resetTowSiding, stepTowSiding } from './heights-tow-siding';
import { resetResidenceDormer, stepResidenceDormer, residenceDormerInteract } from './dead-end-residence-dormer';
import { deNilePublicChamberInteract, stepDeNilePublicChamber, resetDeNilePublicChamber } from './de-nile-public-chamber';
import { deNileLinenPressInteract, stepDeNileLinenPress, syncDeNileLinenPress } from './de-nile-linen-press';
import { nightCanteenInteract } from './great-beyond-night-canteen';
import { hnObjective, hnInteract, hnHeart, HN_SHIFT } from './heights-nile';
import { ALLOTMENT_FITTER_ID, allotmentFittingsInteract, restoreAllotmentFittings } from './dead-end-allotment-fittings';
import { resetScaregroundPublicAttraction, stepScaregroundPublicAttraction, scaregroundPublicAttractionInteract, scaregroundPublicAttractionPokeReceiver } from './scareground-public-attraction';
import { resetScaregroundPropStores, stepScaregroundPropStores, scaregroundPropStoresInteract } from './scareground-prop-stores';
import { resetScaregroundBackstage, scaregroundBackstageInteract, stepScaregroundBackstage } from './scareground-backstage';
import { resetScaregroundDispatchRoad, scaregroundDispatchRoadInteract, stepScaregroundDispatchRoad } from './scareground-dispatch-road';
import {siObjective,siInteract,siStep,siRestore,siStation,siArrive} from './scareground-industrial';
import { gbObjective, gbInteract, gbHeart, gbStep, gbRestore } from './great-beyond';
import { BIG_FINISH } from './dead-end-region-origin';
import { deadEndHandbarrowInteract, resetDeadEndHandbarrows, stepDeadEndHandbarrows } from './dead-end-handbarrow';
import { cartwrightWheelwrightLines, deadEndCartwrightInteract, resetDeadEndCartwright, stepDeadEndCartwright } from './dead-end-cartwright';
import { chainYardInteract, resetChainYard } from './big-finish-chain-yard';
import { deadEndArenaReturnInteract, restoreDeadEndArenaReturn } from './dead-end-region-arena-return';
import { deadEndActiveRevisitInteract, deadEndActiveRevisitLines, observeDeadEndRevisitLanding } from './dead-end-active-revisits';
import { deadEndWorkDirection } from './dead-end-work-rounds';
import { deadEndDiscoveryInteract, isDeadEndRegionalResident, talkToDeadEndResident, deadEndExistingResidentRevisit } from './dead-end-region-residents';
import { RailSeg, railPos, STATIONS, TERRACE_STATION, TERRACE_SPUR } from './rail';
import { CART_COLLISION_BOXES, cartRiderLocal, cartPoint, cartPose } from './cart';
import { KV, MemoryKV, SaveSession, SaveData, SCHEMA, loadSave, writeSave, clearSave, LoadStatus } from './save';
import { BONES, SKILLS, DIALOGUE, LORE, TUTORIALS, Line, SkillDef } from '../data/defs';
import { npcReturnDialogue } from '../data/npc-return-dialogue';
import { defaultLegacyJank, LEGACY_JANK, legacyJankEnabled } from '../data/legacy-jank';

export type Mode = 'play' | 'dialogue' | 'card' | 'cutscene' | 'rail' | 'choice' | 'complete';
export interface SimEvent { t: string; id?: string; x?: number; y?: number; z?: number; a?: number; text?: string; who?: string }
export interface DialogueState { lines: Line[]; i: number; shown: number; onDone?: () => void }
export interface CardState { boneId: string; title: string; boneName: string; skills: SkillDef[]; t: number; onDone?: () => void }
export interface ChoiceState { title: string; options: string[]; i: number; onPick: (i: number) => void; cool: number }
export interface Pickup { def: CollectibleDef; pos: V3; visible: boolean; pull: boolean; bob: number }
export interface Drop { pos: V3; life: number; pull: boolean }
export interface EnemyState { def: EnemyDef; pos: V3; prev: V3; yaw: number; state: string; t: number; alive: boolean; vx: number; vz: number; hop: number }
export interface BlockState { def: BlockDef; col: Collider; pullT: number }
export interface Fork { left: string; right: string; leftLabel: string; rightLabel: string; choice: 'left' | 'right' | null; dist: number }
export interface Cart {
  riding: boolean; at: string; seg: string; dir: number; s: number; speed: number;
  hopY: number; hopV: number; pos: V3; tan: V3; yaw: number; fork: Fork | null; from: string; hopHit: Set<string>;
  prev: V3; prevHop: number;   // one step ago, for the renderer
  pitch: number; prevPitch: number; prevYaw: number;
}

const _c: Contact = { nx: 0, ny: 0, nz: 0, depth: 0 };
const FRAG_TOTAL_NOTE = 'fragments';
const CHECKPOINT_REACH = 2.5;
const CHECKPOINT_SHELTER = 2.6;
const CHECKPOINT_FLOOR_TOLERANCE = 0.7;
const RESPAWN_GRACE = 1.5;
const LANDING_MARGIN = 0.08;

/** Where a saved post resumes when its own flag is not earned: the post outside that area (see placeAtCheckpoint). */
const CHECKPOINT_OUTSIDE: Record<string, string> = {
  cp_crypt: 'cp_central', cp_counting_roof: 'cp_counting', gb_cp_approach: 'gb_cp_upper',
};
/** A saved post that still resumes in place, without its flag, when the player owns this capability (8 Dec 2026).
 * The Crypt platform is reached by Wing before the permit; the canal shelf steps walk back to Central. */
const CHECKPOINT_KEPT_WITH: Record<string, string> = { cp_crypt: 'glide' };

export class Game implements BossHost {
  level: Level;
  cols: Collider[];
  player = new Player();
  grips: GripSystem;
  mode: Mode = 'play';
  time = 0; playTime = 0;
  events: SimEvent[] = [];
  rand = rng(20261130);
  kv: KV;

  // durable progression
  bones = new Set<string>(); skills = new Set<string>(); defeated = new Set<string>(); stations = new Set<string>();
  collected = new Set<string>(); lore = new Set<string>(); tutorials = new Set<string>(); flags = new Set<string>();
  checkpointId = 'cp_spawn'; sliceComplete = false;
  loadStatus: LoadStatus = 'none';
  saveFailed = false;

  // runtime
  dialogue: DialogueState | null = null;
  card: CardState | null = null;
  choice: ChoiceState | null = null;
  cutscene: { id: string; t: number; dur: number } | null = null;
  pickups: Pickup[] = [];
  drops: Drop[] = [];
  enemies: EnemyState[] = [];
  blocks: BlockState[] = [];
  broken = new Set<string>();
  plateDown: Record<string, boolean> = {};
  gateAmt: Record<string, number> = {};
  bosses: { francis: Francis; bat: Bat; lilith: Lilith };
  bossList: Boss[];
  cart: Cart;
  private cartSolids = CART_COLLISION_BOXES.map((b, i) => {
    const col = makeBox(`cart_tub_${i}`, 0, 0, 0, b.w / 2, b.h / 2, b.d / 2, 'iron');
    col.hidden = true; col.noCam = true; col.on = false;
    return col;
  });
  zone = 'arena';
  prompt: { label: string; kind: string; readonly focus?: V3 } | null = null;
  deadT = 0;
  textSpeed = 48;
  aimAssist = true;
  diveAscentMode: DiveMode = 'hold-to-rise';
  legacyJank = defaultLegacyJank();
  activity: { id: string; stage: number; elapsed: number; leftGround?: boolean } | null = null;
  carryingBerthSlats = false;
  hintCool = 0;
  hazardHot: Record<string, boolean> = {};
  crusherOff: Record<string, number> = {};
  bannerZone = '';

  constructor(kv?: KV) {
    this.kv = kv instanceof SaveSession ? kv : new SaveSession(kv ?? new MemoryKV());
    this.level = buildLevel();
    this.player.diveAdapter = {
      volumeAt: withCoastShelfKeepsakeDive(this.level, withCoastBathingStepsDive(this.level,
        coastSpillwayDiveLookup(this.level, outboardWithBaselineVolumeAt(this.level, coastDiveVolumeAt)))),
      modeForEntry: () => this.diveAscentMode,
    };
    this.grips = new GripSystem(this.level.gripTargets);
    this.cols = [...this.level.colliders, ...this.cartSolids];
    this.bosses = { francis: new Francis(), bat: new Bat(), lilith: new Lilith() };
    this.bossList = [this.bosses.francis, this.bosses.bat, this.bosses.lilith];
    this.cart = {
      riding: false, at: 'stationA', seg: 'seg_a', dir: 1, s: 0, speed: 0, hopY: 0, hopV: 0,
      pos: v3(), tan: v3(0, 0, 1), yaw: 0, fork: null, from: 'stationA', hopHit: new Set(), prev: v3(), prevHop: 0,
      pitch: 0, prevPitch: 0, prevYaw: 0,
    };
    this.resetRuntime();
  }

  // ───────────────────────── setup / persistence ─────────────────────────
  private resetRuntime() {
    restoreLunarLampWalk(this);
    restoreMoonChairShift(this);
    resetCombatFeedback(this);
    const L = this.level;
    // every session starts from the same random sequence, so a second New Game or Continue on the same page
    // plays out exactly like a first one (found when an in-app replay on a used page drifted from its tape)
    this.rand = rng(20261130);
    this.time = 0; this.hintCool = 0; this.talkFlip = 0; this.prompt = null;   // crushers and steam run off this clock
    this.hazardHot = {}; this.crusherOff = {}; this.cart.hopHit.clear();
    this.pickups = L.collectibles.map(def => ({ def, pos: { ...def.pos }, visible: false, pull: false, bob: this.rand() * 6 }));
    this.enemies = L.enemies.map(def => ({ def, pos: { ...def.home }, prev: { ...def.home }, yaw: 0, state: 'idle', t: 1 + this.rand(), alive: true, vx: 0, vz: 0, hop: 0 }));
    this.blocks = L.blocks.map(def => { def.col.c.x = def.home.x; def.col.c.y = def.home.y; def.col.c.z = def.home.z; return { def, col: def.col, pullT: 0 }; });
    this.broken.clear();
    for (const c of L.crates) c.col.on = true;
    for (const g of L.gates) { this.gateAmt[g.id] = 0; for (const c of g.cols) c.on = true; }
    resetWorldsEdgeGatehouse(this);
    for (const p of L.plates) this.plateDown[p.id] = false;
    for (const b of this.bossList) b.reset();
    this.drops.length = 0;
    this.dialogue = null; this.card = null; this.choice = null; this.cutscene = null;
    this.deadT = 0; this.cart.riding = false; this.cart.at = 'stationA'; this.parkCart();
    this.player.resetTransient(); this.fleeT = 0;
    gbRestore(this,true);
    siRestore(this);
    restoreDeadEndArenaReturn(this);
    resetChainYard(this);
    restoreDeadEndTicketRoom(this);
    restoreNecropolisArchive(this);
    resetCentralConcourse(this);
    resetDryCaveGallery(this);
    resetBelfryCableShop(this);
    resetCoastBathingSteps(this);
    resetResidenceDormer(this);
    resetObservatoryPublicNight(this);
    resetCastingsReturnFork(this);
    restoreOldFlameCorner(this);
    restoreCryptBookGallery(this);
    resetForestClinicWaitingRoom(this);
    resetForestSporeHouse(this);
    resetForestTramTurnout(this);
    restoreForestCanopyHouse(this);
    restoreNecropolisCourtHousehold(this);
    restoreAllotmentFittings(this);
    resetScaregroundBackstage(this);
    resetScaregroundPropStores(this);
    resetScaregroundPublicAttraction(this);
    resetScaregroundDispatchRoad(this);
    syncDeNileLinenPress(this);
    resetDeNilePublicChamber(this);
    resetNecropolisTrayLatch(this);
    this.grips.reset(this.flags);
    syncMoonTableLevel(this);
    this.resetCargo();
    this.activity = null;
    this.events.length = 0;
  }

  private resetCargo() {
    resetTowSiding(this);
    this.carryingBerthSlats = false;
    resetMillFreight(this);
    resetSortingFanTimber(this);
    resetDeadEndHandbarrows(this);
    resetDeadEndCartwright(this);
    restoreMoonFreight(this);
  }

  hasSave(): boolean { const r = loadSave(this.kv); this.loadStatus = r.status; return !!r.data; }

  newGame(replace = false) {
    this.bones = new Set(['ribcage', 'pelvis']); this.skills.clear(); this.defeated.clear(); this.stations.clear();
    this.collected.clear(); this.lore.clear(); this.tutorials.clear(); this.flags.clear();
    this.checkpointId = 'cp_spawn'; this.sliceComplete = false; this.playTime = 0;
    this.resetRuntime();
    const p = this.player;
    p.form = 'torso'; p.r = 0.5; p.maxHealth = 4; p.health = 4; p.invuln = 0;
    p.teleport(this.level.spawn.x, this.level.spawn.y, this.level.spawn.z, this.level.spawnYaw);
    this.recomputeCaps();
    this.refreshWorld(true);
    this.zone = 'arena'; this.bannerZone = '';
    this.save(replace);
    this.mode = 'cutscene'; this.cutscene = { id: 'opening', t: 0, dur: 11 };
    this.emit({ t: 'cutscene', id: 'opening' });
  }

  /** Loads the stored save. Returns false if there is none (or it is unusable). */
  continueGame(): boolean {
    const r = loadSave(this.kv);
    this.loadStatus = r.status;
    if (!r.data) return false;
    const d = r.data;
    this.bones = new Set(d.boneIds); this.skills = new Set(d.skillIds); this.defeated = new Set(d.defeatedBossIds);
    this.stations = new Set(d.unlockedStationIds); this.collected = new Set(d.collectedIds); this.lore = new Set(d.loreIds);
    this.tutorials = new Set(d.tutorialIds); this.flags = new Set(d.flags);
    // The old Causeway post shared the town entrance. Resolve it without rotating either save slot.
    const checkpoint = d.checkpointId === 'cp_causeway' ? 'cp_town' : d.checkpointId;
    this.checkpointId = this.level.checkpoints.some(c => c.id === checkpoint) ? checkpoint : 'cp_spawn';
    this.sliceComplete = d.sliceComplete; this.playTime = d.playTime || 0;
    this.bones.add('ribcage'); this.bones.add('pelvis');
    this.resetRuntime();
    const p = this.player;
    p.maxHealth = d.maxHealth;
    this.repairDerived();
    p.health = p.maxHealth;
    this.recomputeCaps();
    this.refreshWorld(true);
    p.form = 'torso'; p.r = TUNE.torsoR;
    this.placeAtCheckpoint();
    // Restore the visible car at the saved platform, including attraction stations.
    const resumedStation = Object.values(STATIONS).find(st => st.checkpoint === this.checkpointId);
    if (resumedStation) {
      this.cart.at = resumedStation.id;
      this.parkCart();
    }
    if (d.form === 'upright' && this.bones.has('legs')) p.setForm('upright', this.cols);
    p.invuln = RESPAWN_GRACE;
    this.mode = 'play';
    this.zone = zoneAt(p.pos, 'arena'); this.bannerZone = '';
    return true;
  }

  /** Re-derives rewards from boss defeats so an interrupted victory can never strand the player (PDD §8.4). */
  repairDerived() {
    gbRestore(this);
    siRestore(this);
    if (this.defeated.has('francis')) { this.grantQuiet('legs'); this.flags.add('rail_unlocked'); this.stations.add('stationA'); }
    if (this.defeated.has('bat')) this.grantQuiet('wing');
    if (this.defeated.has('lilith')) this.grantQuiet('kissmark');
    for (const b of this.bossList) if (this.defeated.has(b.id)) b.makeFriend();
    for (const id of this.bones) { const def = BONES[id]; if (def) for (const s of def.restoresSkillIds) this.skills.add(s); }
    // skills never exist without their bone
    for (const s of [...this.skills]) {
      const owner = Object.values(BONES).find(b => b.restoresSkillIds.includes(s));
      if (!owner || !this.bones.has(owner.id)) this.skills.delete(s);
    }
    if (this.collected.has('upgrade_rib')) this.player.maxHealth = Math.max(this.player.maxHealth, 5);
    if (this.collected.has('bone_lumbar')) this.grantQuiet('lumbar');
    if (this.collected.has('bone_sword')) this.grantQuiet('sword');
    if (this.collected.has('ac_bone_arms')) this.grantQuiet('arms');
    // Region restores read bones (the finale needs every core bone). Run them again after the quiet repairs above.
    gbRestore(this);
  }
  private grantQuiet(id: string) {
    if (!BONES[id]) return;
    this.bones.add(id);
    for (const s of BONES[id].restoresSkillIds) this.skills.add(s);
  }

  recomputeCaps() {
    const caps = new Set<string>();
    for (const id of this.bones) { const d = BONES[id]; if (d) for (const c of d.grantsCapabilityIds) caps.add(c); }
    if (this.collected.has('upgrade_rib')) caps.add('spare_rib');
    this.player.caps = caps;
  }
  /** Capabilities actually usable in the current body configuration (ownership persists regardless). */
  effectiveCaps(): Set<string> {
    const out = new Set<string>();
    const form = this.player.form;
    for (const sid of this.skills) { const s = SKILLS[sid]; if (s && s.forms.includes(form) && s.requiredCapabilityIds.every(c => this.player.caps.has(c))) out.add(sid); }
    return out;
  }

  private refreshWorld(snap: boolean) {
    syncWingdingRecovery(this);
    restoreOutboardWorks(this.level, this.flags);
    forestSettle(this);
    this.settleRegionalLoads();
    syncMillFreight(this);
    for (const c of this.level.crates) {
      if (this.flags.has('broken:' + c.id)) { this.broken.add(c.id); c.col.on = false; }
    }
    for (const p of this.pickups) p.visible = !this.collected.has(p.def.id) && (!p.def.inCrate || this.broken.has(p.def.inCrate));
    for (const { flag, col } of this.level.rootWalks) col.on = this.flags.has(flag);
    this.updateGates(snap ? 99 : 0);
  }

  serialize(): SaveData {
    return {
      schemaVersion: SCHEMA, checkpointId: this.checkpointId,
      boneIds: [...this.bones], skillIds: [...this.skills], defeatedBossIds: [...this.defeated],
      unlockedStationIds: [...this.stations], collectedIds: [...this.collected], loreIds: [...this.lore],
      tutorialIds: [...this.tutorials], flags: [...this.flags], sliceComplete: this.sliceComplete,
      form: this.player.form, maxHealth: this.player.maxHealth, playTime: Math.round(this.playTime),
    };
  }
  save(replace = false): boolean {
    const ok = writeSave(this.kv, this.serialize(), replace);
    this.saveFailed = !ok;
    if (!ok) this.emit({ t: 'toast', text: this.kv instanceof SaveSession && this.kv.conflicted
      ? 'Another tab changed this save. This tab cannot save. Reload to continue the saved progress; unsaved changes here will be lost.'
      : 'Could not save (storage unavailable). Progress lasts until you close the game.' });
    return ok;
  }
  wipeSave() { clearSave(this.kv); }

  // ───────────────────────── small helpers (BossHost) ─────────────────────────
  emit(e: SimEvent) { this.events.push(e); }
  sfx(id: string, x?: number, y?: number, z?: number) { this.events.push({ t: 'sfx', id, x, y, z }); }
  fx(id: string, x: number, y: number, z: number, a?: number) { this.events.push({ t: 'fx', id, x, y, z, a }); }
  bark(who: string, text: string) { this.events.push({ t: 'bark', who, text }); }
  shake(amt: number) { this.events.push({ t: 'shake', a: amt }); }
  toast(text: string) { this.events.push({ t: 'toast', text }); }
  tut(id: string): boolean {
    if (this.tutorials.has(id) || !TUTORIALS[id]) return false;
    this.tutorials.add(id);
    this.events.push({ t: 'hint', id, text: TUTORIALS[id] });
    return true;
  }
  count(type: string): number { let n = 0; for (const p of this.pickups) if (p.def.type === type && this.collected.has(p.def.id)) n++; return n; }
  total(type: string): number { let n = 0; for (const p of this.pickups) if (p.def.type === type) n++; return n; }
  activeBoss(): Boss | null { for (const b of this.bossList) if (b.active) return b; return null; }
  stats() {
    return {
      bosses: this.defeated.size, fragments: this.count('fragment'), fragmentsTotal: this.total('fragment'),
      funny: this.count('funny'), funnyTotal: this.total('funny'), memos: this.lore.size, memosTotal: Object.keys(LORE).length,
      skills: this.skills.size, time: this.playTime, note: FRAG_TOTAL_NOTE,
    };
  }

  knowsNightPost(): boolean {
    return this.stations.has('central') || this.flags.has('civic_job') || this.flags.has('civic_roof') || this.flags.has('civic_canal');
  }

  /** One-line nudge toward the next step, shown in the pause menu. Derived from progress, never stored. */
  objective(): string {
    const localRound = this.activity && deadEndWorkDirection(this.activity.id, this.activity.stage);
    if (localRound) return localRound;
    const dispatch = parcelDispatchObjective(this);
    if (dispatch) return dispatch;
    if (this.carryingBerthSlats) return 'Carry the slats east along the tide walk. The parts rack is inside Berth Six.';
    if (this.zone === TIMBER_MILL_ZONE) return timberMillObjective(this.flags);
    if (this.zone === 'civic' && parcelDepotZone(this.player.pos)) return this.flags.has(PARCEL_DEPOT_DELIVERED)
      ? (this.flags.has(PARCEL_DISPATCHED) ? 'Low Yard Repairs has its parcel. The public street and west service ramp are open.'
        : 'A repair parcel waits on the outgoing shelf. Compare its tag with the upstairs Receiving docket.')
      : 'The returns examiner keeps a crate on the sorting rails. From the brass mark, use Heart On to pull it onto the acceptance plate.';
    if (this.zone === TIMBER_COUNTRY_ZONE) return timberCountryObjective(this.flags);
    const scareground=siObjective(this);if(scareground)return scareground;
    if (this.zone === 'ac_rootyard') return rootyardObjective(this.flags);
    if (this.zone === 'moon_casino') return 'Cross the casino floor to the chair beside the house desk for the appointment deck. The exterior landing returns to the Observatory.';
    const beyond = gbObjective(this); if (beyond) return beyond;
    if (this.zone === 'ac_grove') return forestObjective(this.bones,this.flags,this.collected) ?? armsObjective(this.bones,this.flags);
    if (this.zone === 'ck_pair') return coastKitchenObjective(this.flags, this.player.caps);
    const regional = hnObjective(this.zone, this.flags); if (regional) return regional;
    if (this.zone === 'industrial' && this.player.caps.has('glide') && this.flags.has(CLUTCH) && !this.flags.has(AIRFLOW)) return 'Optional: the Wing inspection on the upper edge starts the catch-bay extraction fan. Stay airborne through its three rings.';
    if (this.zone === 'industrial') return industrialObjective(this.flags);
    if (this.zone === 'yard' && this.flags.has('rail_unlocked')) return this.flags.has(FREIGHT)
      ? 'The repaired freight winch now links this Yard directly to the Works. Use either landing to travel.'
      : this.flags.has(CLUTCH) ? 'Fit the magnetic clutch to the freight winch on the east side of Francis\'s Yard.' : 'The fitting line in Industrial Reanimation supplies a clutch for the Yard freight winch. Its entrance is on the west side of this Yard.';
    if (this.zone === 'counting') return countingRoomStatus(this.flags);
    if (this.zone === 'civic' && this.player.caps.has('ac_grip') && !this.flags.has('gb_upper_reached')) return 'With your original arms back, take the night chair near Central to the Great Beyond. The north cart street leads to the repair hall and its two-handed sorting bridge.';
    if (this.zone === 'tributary' && this.player.caps.has('ac_grip')) return 'The timber landing returns to the Crypt. Cross back to Central for the night chair to the Observatory, or climb east from the crown for the Crossed Stems skid road.';
    if (this.zone === 'tributary' || (this.zone === 'financial' && this.flags.has('wood_crown'))) return tributaryObjective(this.flags);
    if (this.zone === 'financial' && this.flags.has('civic_permit') && this.player.caps.has('heart')) return 'A timber run leaves from the Crypt platform for Mourning Wood. Look for the landing south of the bank steps.';
    if (['civic', 'financial', 'office'].includes(this.zone)) return civicStatus(this.flags);
    if (this.sliceComplete && !this.knowsNightPost()) return 'The night post departs from the north end of the Dead End platform for Necropolis.';
    if (this.sliceComplete && !this.flags.has('civic_permit')) return civicStatus(this.flags);
    if (this.sliceComplete && this.flags.has('civic_permit') && !this.flags.has(CITY_WALK)) return 'The attic parcel run returns to Necropolis. Beyond the Crypt crossing, the timber landing serves Mourning Wood.';
    if (this.sliceComplete) return 'The parcel run connects the Dead End residence to Mabel’s counter. Return through either hatch whenever you like.';
    if (!this.bones.has('lumbar')) return 'There is a piece of you up on the rubble in The Big Finish. Take the ramp and bounce the gap.';
    if (!this.flags.has('gong_arena')) return 'Rev up and smash the rubble by the east wall, then ring the bell behind it.';
    if (!this.bones.has('sword')) return 'The east gate is open. Something pointy is stuck in a stone on the causeway.';
    if (!this.defeated.has('francis')) return 'Follow the paved wash road to Dead End. Take the south street out of the old square for Francis’s yard.';
    if (!this.stations.has('stationB')) return 'The Franken Line is running. Board at Dead End station, on the east side of town.';
    if (!this.defeated.has('bat')) return 'Climb Belfry Works: fold up for the pipe, stand up for the step, mind the crushers. Nose Fur Alpha 2 is at the top.';
    if (!this.defeated.has('lilith')) return 'Wing it down the terraces from the Belfry to The Old Flame. Someone there is not happy with you.';
    if (!this.flags.has('latch_gate')) return 'Lilith left a mark. Use Heart On near the heart locks on the gate behind her.';
    return 'Past the heart gate: a button, a caged block, and the edge of the world. Things come when you call.';
  }

  say(idOrLines: string | Line[], onDone?: () => void) {
    const lines = typeof idOrLines === 'string' ? DIALOGUE[idOrLines] : idOrLines;
    if (!lines || !lines.length) { onDone?.(); return; }
    this.dialogue = { lines, i: 0, shown: 0, onDone };
    this.mode = 'dialogue';
    this.emit({ t: 'dialogue' });
  }

  acquireBone(id: string, onDone?: () => void): boolean {
    const def = BONES[id];
    if (!def || this.bones.has(id)) { onDone?.(); return false; }
    this.grips.release();
    this.bones.add(id);
    for (const s of def.restoresSkillIds) this.skills.add(s);
    this.recomputeCaps();
    if (id === 'legs' || id === 'arms') this.player.setForm('upright', this.cols);
    this.save();
    this.sfx('acquire');
    this.emit({ t: 'acquire', id });
    this.card = { boneId: id, title: 'Muscle Memory restored', boneName: def.displayName, skills: def.restoresSkillIds.map(s => SKILLS[s]), t: 0, onDone };
    this.mode = 'card';
    return true;
  }

  hurtPlayer(fromX: number, fromZ: number, power = 6): boolean {
    const p = this.player;
    if (p.invuln > 0 || this.mode !== 'play' || this.deadT > 0) return false;
    finishCombatAttempt(this, true);
    p.cancelPendingPoke();
    p.health--; p.invuln = 1.0; p.hurtFlash = 1;
    p.knock(fromX, fromZ, power);
    this.sfx('hurt'); this.shake(0.6); this.emit({ t: 'rumble', a: 0.6 });
    this.fx('bonehit', p.pos.x, p.pos.y + 0.3, p.pos.z);
    if (p.health <= 0) this.die();
    return true;
  }
  private die() {
    this.deadT = 1.3; this.player.frozen = true;
    this.sfx('death'); this.fx('scatter', this.player.pos.x, this.player.pos.y, this.player.pos.z);
  }
  private placeAtCheckpoint() {
    let cp = this.level.checkpoints.find(c => c.id === this.checkpointId);
    const kept = cp && CHECKPOINT_KEPT_WITH[cp.id] && this.player.caps.has(CHECKPOINT_KEPT_WITH[cp.id]);
    if (cp?.needFlag && !this.flags.has(cp.needFlag) && !kept) {
      // A door can leave the player at a post whose own flag is not earned yet (for example the Crypt platform,
      // reached by Wing before the permit). Resume at that area's own outside post when it is earned; else Dead End.
      const outside = cp.id === 'cp_threshold' ? (this.defeated.has('bat') ? 'cp_lilith' : 'cp_town') : CHECKPOINT_OUTSIDE[cp.id];
      const near = outside ? this.level.checkpoints.find(c => c.id === outside) : undefined;
      cp = near && (!near.needFlag || this.flags.has(near.needFlag)) ? near : this.level.checkpoints.find(c => c.id === 'cp_town');
    }
    const floor = cp ? this.checkpointLanding(cp.pos) : null;
    const p = this.player;
    if (cp && floor !== null) {
      this.checkpointId = cp.id;
      p.teleport(cp.pos.x, floor + p.r + LANDING_MARGIN, cp.pos.z, cp.yaw);
      this.excludeCheckpointEnemies(cp);
      return;
    }
    this.checkpointId = 'cp_spawn';
    const { spawn, spawnYaw } = this.level;
    p.teleport(spawn.x, spawn.y, spawn.z, spawnYaw);
  }
  respawn() {
    resetScaregroundPublicAttraction(this);
    resetDeNilePublicChamber(this);
    resetCastingsReturnFork(this);
    resetCombatFeedback(this);
    this.grips.release();
    this.resetCargo();
    const p = this.player;
    this.activity = null;
    this.deadT = 0;
    const wantUpright = p.form === 'upright';
    p.resetTransient();
    p.health = p.maxHealth; p.invuln = RESPAWN_GRACE;
    p.form = 'torso'; p.r = TUNE.torsoR;
    for (const b of this.bossList) if (b.active) b.reset();
    this.updateGates(99);
    resetWorldsEdgeGatehouse(this);
    for (const e of this.enemies) { e.alive = true; this.resetEnemy(e); }
    this.placeAtCheckpoint();
    if (wantUpright) p.setForm('upright', this.cols);
    this.drops.length = 0;
    if (this.cart.riding) {
      this.cart.riding = false; this.cart.at = this.cart.from; this.parkCart();
    }
    this.mode = 'play';
    this.emit({ t: 'respawn' });
  }

  bossDefeated(id: string) {
    // a hit taken on the very step the winning blow resolves must not respawn the hero after the victory scene
    this.deadT = 0; this.player.frozen = false;
    this.defeated.add(id);
    if (id === 'francis') { this.flags.add('rail_unlocked'); this.stations.add('stationA'); }
    this.save();
    this.sfx('boss_down'); this.emit({ t: 'bossdown', id });
    this.player.health = this.player.maxHealth;
    const b = this.bossList.find(x => x.id === id)!;
    if (id === 'francis') {
      this.say('francis_win', () => this.acquireBone('legs', () => this.say('francis_win2', () => {
        b.makeFriend(); this.save(); this.toast('The Franken Line is open. Station: east side of Dead End.'); this.tut('tut_form');
      })));
    } else if (id === 'bat') {
      this.say('bat_win', () => this.acquireBone('wing', () => this.say('bat_win2', () => { b.makeFriend(); this.save(); this.tut('tut_wing'); })));
    } else {
      this.say('lilith_win', () => this.acquireBone('kissmark', () => this.say('lilith_win2', () => { b.makeFriend(); this.save(); this.tut('tut_heart'); })));
    }
  }

  // ───────────────────────── main step ─────────────────────────
  step(dt: number, inp: SimInput) {
    this.time += dt;
    // where moving things were before this step, so the renderer can draw between two steps (nothing reads these here)
    for (const b of this.bossList) { b.prev.x = b.pos.x; b.prev.y = b.pos.y; b.prev.z = b.pos.z; }
    for (const e of this.enemies) { e.prev.x = e.pos.x; e.prev.y = e.pos.y; e.prev.z = e.pos.z; }
    { const c = this.cart; c.prev.x = c.pos.x; c.prev.y = c.pos.y; c.prev.z = c.pos.z; c.prevHop = c.hopY; c.prevYaw = c.yaw; c.prevPitch = c.pitch; }
    for (const col of this.cartSolids) col.on = !this.cart.riding && this.flags.has('rail_unlocked');
    if (this.mode !== 'play') { this.player.cancelPendingPoke(); resetCombatFeedback(this); }
    if (this.mode === 'rail') { const p = this.player; p.prev.x = p.pos.x; p.prev.y = p.pos.y; p.prev.z = p.pos.z; }
    if (this.hintCool > 0) this.hintCool -= dt;
    this.updateGates(dt);
    this.updateHazardPhases();
    switch (this.mode) {
      case 'cutscene': {
        const c = this.cutscene!;
        c.t += dt;
        this.settle(dt);
        if (c.t >= c.dur || (c.t > 0.6 && (inp.jump || inp.skip || inp.interact))) this.endCutscene();
        break;
      }
      case 'dialogue': this.stepDialogue(dt, inp); this.settle(dt); break;
      case 'card': {
        const c = this.card!;
        c.t += dt; this.settle(dt);
        if (c.t > 0.7 && (inp.jump || inp.interact || inp.skip || inp.attack)) { this.card = null; this.mode = 'play'; this.sfx('ui_ok'); c.onDone?.(); }
        break;
      }
      case 'choice': this.stepChoice(dt, inp); this.settle(dt); break;
      case 'rail': this.playTime += dt; this.stepRail(dt, inp); break;
      case 'complete': this.settle(dt); break;
      case 'play': this.playTime += dt; this.stepPlay(dt, inp); break;
    }
  }

  private idleInput = emptyInput();
  private settle(dt: number) {
    if (this.cart.riding) return;
    const p = this.player;
    const f = p.frozen; p.frozen = true;
    p.step(dt, this.idleInput, this.cols, () => { });
    p.frozen = f;
    p.vel.x *= 0.8; p.vel.z *= 0.8;
  }

  private endCutscene() {
    const id = this.cutscene?.id;
    this.cutscene = null; this.mode = 'play';
    this.emit({ t: 'cutscene_end', id });
    if (id === 'opening') this.tut('tut_roll');
  }

  private stepDialogue(dt: number, inp: SimInput) {
    const d = this.dialogue!;
    const line = d.lines[d.i];
    d.shown = Math.min(line.text.length, d.shown + this.textSpeed * dt);
    const close = () => { this.dialogue = null; this.mode = 'play'; d.onDone?.(); };
    if (inp.skip) { this.sfx('ui_back'); close(); return; }
    if (inp.jump || inp.interact || inp.attack) {
      if (d.shown < line.text.length) d.shown = line.text.length;
      else { d.i++; d.shown = 0; this.sfx('ui_tick'); if (d.i >= d.lines.length) close(); else this.emit({ t: 'dialogue' }); }
    }
  }

  private stepChoice(dt: number, inp: SimInput) {
    const c = this.choice!;
    c.cool -= dt;
    const dir = inp.menuY > 0.5 ? -1 : inp.menuY < -0.5 ? 1 : 0;
    if (dir && c.cool <= 0) { c.i = (c.i + dir + c.options.length) % c.options.length; c.cool = 0.22; this.sfx('ui_tick'); }
    if (!dir) c.cool = 0;
    if (inp.jump || inp.interact) this.pickChoice(c.i);
    else if (inp.skip) this.pickChoice(c.options.length - 1);
  }
  pickChoice(i: number) {
    const c = this.choice; if (!c) return;
    this.choice = null; this.mode = 'play'; this.sfx('ui_ok');
    c.onPick(i);
  }

  showComplete() { this.mode = 'complete'; this.emit({ t: 'complete' }); }
  // (back to the ride if the results were opened from the pause menu while on the cart)
  continueExploring() { if (this.mode === 'complete') this.mode = this.cart.riding ? 'rail' : 'play'; }

  // ───────────────────────── play ─────────────────────────
  private stepPlay(dt: number, inp: SimInput) {
    syncWingdingRecovery(this);
    const p = this.player;
    if (this.deadT > 0) {
      this.deadT -= dt; this.settle(dt);
      if (this.deadT <= 0) this.respawn();
      return;
    }
    // updrafts
    p.inUpdraft = false;
    for (const u of this.level.updrafts) {
      if (u.needFlag && !this.flags.has(u.needFlag)) continue;
      if (hyp(p.pos.x - u.pos.x, p.pos.z - u.pos.z) < u.r && p.pos.y > u.pos.y - 0.2 && p.pos.y < u.pos.y + u.height) {
        p.inUpdraft = true;
        if (p.caps.has('glide')) this.tut('tut_updraft');
      }
    }
    // body configuration
    inp = this.grips.input(p, inp);
    if (inp.form && this.bones.has('legs') && p.knockT <= 0) {
      const next: Form = p.form === 'torso' ? 'upright' : 'torso';
      if (p.setForm(next, this.cols)) { finishCombatAttempt(this, true); this.sfx(next === 'upright' ? 'assemble' : 'collapse'); this.fx('bonehit', p.pos.x, p.pos.y, p.pos.z); }
      else { this.sfx('deny'); this.hint('No room to stand up here.'); }
    }
    const diveBefore = p.diveState;
    p.step(dt, inp, this.cols, id => this.onPlayerSfx(id), (yaw, context) => this.aimThrust(yaw, context.origin),
      probe => this.receivesPoke(probe.origin, probe.manualYaw));
    if (p.landedGliding) observeDeadEndRevisitLanding(this);
    const hauled = this.grips.step(p,dt,this.flags,id=>this.onPlayerSfx(id));
    syncMoonTableLevel(this);
    if (hauled) { this.refreshWorld(false); this.save(); this.toast(hauled.reward); this.emit({t:'rumble',a:.3}); }
    const belt = conveyor(p, inp, this.flags, castingsReturnBeltAt(p, this.flags));
    stepCastingsReturnFork(this, dt, belt);
    if (belt) this.shove(Math.sign(belt), 0, Math.abs(belt) * dt);
    const dive = p.diveState;
    if (dive && !diveBefore) {
      this.toast(dive.mode === 'hold-to-rise'
        ? 'Ballast attached. Hold {jump} to rise. Release to settle.'
        : 'Ballast attached. Tap {jump} to drop it and float up.');
    } else if (diveBefore?.ballastAttached && dive && !dive.ballastAttached) {
      this.toast('Ballast released. Steer toward a marked grade to walk ashore.');
    }

    if (inp.ability && p.caps.has('heart') && p.heartCd <= 0) this.doHeart();
    this.updateBlocks(dt, inp);
    this.updatePlates();
    this.settleRegionalLoads();
    stepMillFreight(this, dt);
    stepSortingFanTimber(this, dt);
    stepNecropolisArchive(this, dt);
    stepNecropolisCourtHousehold(this, dt);
    stepMoonChairShift(this, dt);
    stepForestClinicWaitingRoom(this, dt);
    stepForestSporeHouse(this, dt);
    stepBelfryCableShop(this, dt);
    stepCoastBathingSteps(this, dt);
    stepResidenceDormer(this, dt);
    stepCryptBookGallery(this, dt);
    stepNecropolisTrayLatch(this, dt);
    stepDeadEndHandbarrows(this, dt);
    stepDeadEndCartwright(this, dt);
    stepMoonFreight(this, dt);
    this.hitChecks();
    const attractionHit = stepScaregroundPublicAttraction(this, dt);
    if (attractionHit) noteCombatContact(this, 'hit', attractionHit);
    this.updatePads();
    this.updateHazards();
    this.updateCheckpoints();
    this.updateEnemies(dt);
    for (const b of this.bossList) { b.update(dt, this); this.bossBody(b); }
    this.checkFled(dt);
    this.updatePickups(dt);
    this.updateTriggers();
    this.updateInteract(inp);
    this.updateActivity(dt);
    gbStep(this,dt);
    if (p.thrustT <= 0 && p.heelDescentT <= 0 && p.heelImpactT <= 0) finishCombatAttempt(this);
    stepScaregroundBackstage(this, dt);
    stepScaregroundPropStores(this, dt);
    stepScaregroundDispatchRoad(this, dt);
    siStep(this,dt);
    stepTowSiding(this,dt);
    stepDeNileLinenPress(this,dt);
    stepDeNilePublicChamber(this, dt);
    stepForestCanopyHouse(this, dt);
    stepOldFlameCorner(this, dt);

    if (p.pos.y < KILL_Y) { this.sfx('fall'); this.respawn(); this.toast('Mind the gap.'); }
    const z = castingsReturnContains(this.level, p.pos) ? 'industrial'
      : isOnWingdingRecovery(this) ? 'terraces' : zoneAt(p.pos, this.zone);
    if (this.carryingBerthSlats && (z !== 'ck_pair' || p.diveState || this.mode === 'rail')) {
      this.carryingBerthSlats = false;
      this.toast('The loose slats are back at the Receiving gauge.');
    }
    if (z !== this.zone) { this.zone = z; }
    if (this.zone !== this.bannerZone) { this.bannerZone = this.zone; this.emit({ t: 'zone', id: this.zone, text: ZONE_NAMES[this.zone] }); }
  }

  private onPlayerSfx(id: string) {
    const p = this.player;
    if (id === 'thrust') beginCombatAttempt(this, 'poke');
    if (id === 'ac_backhand') beginCombatAttempt(this, 'backhand');
    if (id === 'heel_drop') beginCombatAttempt(this, 'heel_drop');
    if (id === 'heel_land') this.fx('dust', p.pos.x, p.pos.y - p.r + .1, p.pos.z);
    this.sfx(id, p.pos.x, p.pos.y, p.pos.z);
    if (id === 'land') this.fx('dust', p.pos.x, p.pos.y - p.r + 0.1, p.pos.z);
    if (id === 'rev_go') { this.fx('dust', p.pos.x, p.pos.y - p.r + 0.1, p.pos.z); this.emit({ t: 'rumble', a: 0.3 }); }
    if (id === 'flap') this.fx('feather', p.pos.x, p.pos.y + 0.6, p.pos.z);
  }
  hint(text: string) { if (this.hintCool <= 0) { this.toast(text); this.hintCool = 2.5; } }

  // ───────────────────────── gates / plates / blocks ─────────────────────────
  gateWantsOpen(g: GateDef): boolean {
    const r = g.rule;
    if (r.flag) return this.flags.has(r.flag);
    if (r.plate) return !!this.plateDown[r.plate] || this.flags.has('latch:' + r.plate);
    if (r.fight) return !(this.bosses as any)[r.fight].active;
    if (r.needBoss) return this.defeated.has(r.needBoss) && !(this.bosses as any)[r.needBoss].active;
    return false;
  }
  private updateGates(dt: number) {
    for (const g of this.level.gates) {
      const want = this.gateWantsOpen(g) ? 1 : 0;
      const prev = this.gateAmt[g.id];
      const amt = approach(prev, want, dt * 2.5);
      if (amt !== prev) {
        if ((prev === 0 || prev === 1) && dt < 50) this.sfx(want ? 'gate_open' : 'gate_close', g.pos.x, g.pos.y, g.pos.z);
        this.gateAmt[g.id] = amt;
      }
      const on = amt < 0.6;
      for (const c of g.cols) c.on = on;
    }
    syncWorldsEdgeGatehouse(this, dt);
  }

  private settleRegionalLoads() {
    rootyardSync(this);
    settleParcelDepot(this);
    timberMillSync(this);
    syncDrainComb(this);
  }

  private updatePlates() {
    const p = this.player;
    for (const pl of this.level.plates) {
      let down = false;
      if (p.grounded && hyp(p.pos.x - pl.pos.x, p.pos.z - pl.pos.z) < pl.r && Math.abs(p.pos.y - p.r - pl.pos.y) < 0.5) down = true;
      for (const b of this.blocks) {
        if (hyp(b.col.c.x - pl.pos.x, b.col.c.z - pl.pos.z) < pl.r * 0.95 && Math.abs(b.col.c.y - 0.6 - pl.pos.y) < 0.4) {
          down = true;
          // a block parked on a plate latches its gate open for good, so nothing can shut behind the player later
          if (!this.flags.has('latch:' + pl.id)) { this.flags.add('latch:' + pl.id); this.sfx('unlock', pl.pos.x, pl.pos.y, pl.pos.z); this.toast('Click. That gate is staying open.'); this.save(); }
        }
      }
      if (down !== this.plateDown[pl.id]) {
        this.plateDown[pl.id] = down;
        this.sfx(down ? 'plate_down' : 'plate_up', pl.pos.x, pl.pos.y, pl.pos.z);
      }
    }
  }

  private updateBlocks(dt: number, inp: SimInput) {
    const p = this.player;
    for (const b of this.blocks) {
      const c = b.col.c, d = b.def;
      if (d.id === TROLLEY && this.flags.has(DOCKED)) {
        Object.assign(c, DOCK);
        continue;
      }
      if (b.pullT > 0) {
        b.pullT -= dt;
        const tx = clamp(p.pos.x, d.min.x, d.max.x), tz = clamp(p.pos.z, d.min.z, d.max.z);
        const dx = tx - c.x, dz = tz - c.z; const dl = hyp(dx, dz);
        const gap = hyp(p.pos.x - c.x, p.pos.z - c.z);
        if (dl > 0.02 && (d.caged || gap > 1.5)) {
          const st = Math.min(dl, 5 * dt);
          c.x += dx / dl * st; c.z += dz / dl * st;
        }
        continue;
      }
      if (d.caged) continue;
      const dx = c.x - p.pos.x, dz = c.z - p.pos.z, dy = p.pos.y - c.y;
      if (Math.abs(dy) > 1.0 || !p.grounded) continue;
      const reach = 0.6 + p.r + 0.16;
      let mx = 0, mz = 0;
      if (Math.abs(dx) < reach && Math.abs(dz) < 0.62 && Math.abs(dx) > Math.abs(dz)) { if (inp.mx * Math.sign(dx) > 0.4) mx = Math.sign(dx); }
      else if (Math.abs(dz) < reach && Math.abs(dx) < 0.62) { if (inp.mz * Math.sign(dz) > 0.4) mz = Math.sign(dz); }
      if (mx || mz) {
        const nx = clamp(c.x + mx * 2.4 * dt, d.min.x, d.max.x), nz = clamp(c.z + mz * 2.4 * dt, d.min.z, d.max.z);
        if (nx !== c.x || nz !== c.z) { c.x = nx; c.z = nz; if (Math.floor(this.time * 6) !== Math.floor((this.time - dt) * 6)) this.sfx('scrape', c.x, c.y, c.z); }
        this.tutorials.add('tut_block');
      }
    }
  }

  // ───────────────────────── attacks landing on things ─────────────────────────
  private thrustOrigin(): V3 {
    const p = this.player;
    return v3(p.pos.x, p.pos.y + (p.form === 'upright' ? 0.5 : 0.1), p.pos.z);
  }

  private receivesPoke(origin: V3, manualYaw: number): boolean {
    if (gbFinalePokeReceiver(this, origin, manualYaw) || scaregroundPublicAttractionPokeReceiver(this, origin, manualYaw)) return true;
    const center = strikeLocalToWorld(origin, manualYaw, v3(0, 0, POKE_CONTACT.forward));
    return this.level.crates.some(cr => cr.kind === 'bramble' && !this.broken.has(cr.id)
      && sphereVs(cr.col, center.x, center.y, center.z, POKE_CONTACT.radius, _c)
      && clearThrustPath(this.cols, origin, center, cr.col.id)
      && clearThrustPath(this.cols, origin, cr.col.c, cr.col.id)
      && clearThrustPath(this.cols, center, cr.col.c, cr.col.id));
  }

  private aimThrust(yaw: number, origin: V3): number | undefined {
    const targets: AimTarget[] = [];
    if (!this.aimAssist || this.receivesPoke(origin, yaw)) {
      noteCombatAim(this, undefined);
      return;
    }
    for (const e of this.enemies) if (e.alive && this.enemyActive(e) && e.state !== 'bowled') {
      targets.push({ pos: v3(e.pos.x, e.pos.y + .4, e.pos.z), kind: 'threat' });
    }
    for (const b of this.bossList) if (b.active && b.vulnerable && !('hidden' in b && b.hidden)) {
      targets.push({ pos: v3(b.pos.x, b.pos.y + (b.id === 'bat' ? 0 : 1.1), b.pos.z), kind: 'threat' });
    }
    for (const cr of this.level.crates) if (!this.broken.has(cr.id)) {
      targets.push({ pos: cr.col.c, colliderId: cr.col.id, kind: 'object' });
    }
    for (const g of this.level.gongs) if (!this.flags.has(g.flag)) targets.push({ pos: g.pos, kind: 'object' });
    const clasp = gbFinaleClaspTarget(this);
    if (clasp) targets.push({ pos: clasp.pos, kind: 'object' });
    const aim = selectThrustAim(origin, yaw, targets, this.cols, POKE_CONTACT.forward);
    noteCombatAim(this, aim);
    return aim?.yaw;
  }

  private hitChecks() {
    const p = this.player, strike = p.strikeContact(), ram = p.isRamming();
    if (!strike && !ram && p.speedH() <= 3.5) return;
    const openStrike = !!strike && clearThrustPath(this.cols, strike.origin, strike.center);
    const reaches = (target: V3, radius: number) => openStrike && !!strike && dist3(strike.center, target) < strike.radius + radius
      && clearThrustPath(this.cols, strike.origin, target) && clearThrustPath(this.cols, strike.center, target);
    const bodyReaches = (target: V3, radius: number) => dist3(p.pos, target) < p.r + radius
      && clearThrustPath(this.cols, p.pos, target);
    const speed = p.speedH() || 1;
    const nose = v3(p.pos.x + p.vel.x / speed * .3, p.pos.y, p.pos.z + p.vel.z / speed * .3);
    for (const cr of this.level.crates) {
      if (this.broken.has(cr.id)) continue;
      const blade = strike && (cr.kind !== 'bramble' || strike.kind === 'poke')
        && sphereVs(cr.col, strike.center.x, strike.center.y, strike.center.z, strike.radius, _c)
        && clearThrustPath(this.cols, strike.origin, strike.center, cr.col.id)
        && clearThrustPath(this.cols, strike.origin, cr.col.c, cr.col.id)
        && clearThrustPath(this.cols, strike.center, cr.col.c, cr.col.id);
      const body = ram && sphereVs(cr.col, nose.x, nose.y, nose.z, p.r + .3, _c)
        && clearThrustPath(this.cols, p.pos, cr.col.c, cr.col.id);
      if (blade || (body && cr.kind !== 'bramble')) {
        this.breakCrate(cr.id);
        noteCombatContact(this, 'hit', blade ? strike!.kind : 'ram');
      } else if (body && cr.kind === 'bramble') {
        noteCombatContact(this, 'blocked', 'ram');
        this.hint('Brambles shrug off rolling. Something pointy, perhaps.');
      }
    }
    for (const g of this.level.gongs) {
      if (this.flags.has(g.flag)) continue;
      const blade = reaches(g.pos, .7);
      if (blade || (p.speedH() > 3.5 && bodyReaches(g.pos, .8))) {
        this.ringGong(g.id);
        if (blade || ram) noteCombatContact(this, 'hit', blade ? strike!.kind : 'ram');
      }
    }
    if (!strike && !ram) return;
    for (const e of this.enemies) {
      if (!e.alive || !this.enemyActive(e) || e.state === 'bowled') continue;
      const center = v3(e.pos.x, e.pos.y + .4, e.pos.z);
      const swung = strike && !p.thrustHit.has(e.def.id) && reaches(center, .6) ? strike : null;
      const body = !swung && ram && bodyReaches(center, .75);
      if (!swung && !body) continue;
      const move = swung?.kind ?? 'ram';
      const clean = resolveCampaign14EnemyContact(this, e, body, swung?.kind ?? null, swung?.origin ?? p.pos);
      if (swung) p.thrustHit.add(e.def.id);
      noteCombatContact(this, clean ? 'hit' : 'blocked', move);
      if (clean) {
        if (swung) p.preserveStrikeExit(center, swung.kind);
        if (body && p.speedH() >= 3.5 && e.state === 'stun' && p.caps.has('heart')) this.bowlEnemy(e);
        else this.killEnemy(e);
      } else if (body) {
        p.knock(e.pos.x, e.pos.z, 4);
        p.knockT = .14; p.boostT = 0;
      }
    }
    const lil = this.bosses.lilith;
    if (openStrike && strike && strike.kind !== 'heel_drop' && lil.kisses.length) {
      const count = lil.kisses.length;
      lil.popKisses(strike.center.x, strike.center.y, strike.center.z, strike.radius, this, strike.origin);
      if (lil.kisses.length < count) noteCombatContact(this, 'hit', strike.kind);
    }
    for (const b of this.bossList) {
      if (!b.active || b.state === 'hurt' || ('hidden' in b && b.hidden)) continue;
      const target = v3(b.pos.x, b.pos.y + (b.id === 'bat' ? 0 : 1.1), b.pos.z);
      const weapon = strike && !p.thrustHit.has(b.id) && reaches(target, b.hitR);
      const body = !weapon && ram && p.knockT <= 0 && bodyReaches(target, b.hitR + .15);
      if (!weapon && !body) continue;
      if (weapon) p.thrustHit.add(b.id);
      const result = b.takeHit(this);
      noteCombatContact(this, result === 'hit' ? 'hit' : 'blocked', weapon ? strike!.kind : 'ram', body ? .5 : .32);
      if (body || result === 'block') {
        p.knock(b.pos.x, b.pos.z, body ? 5.5 : 2.1);
        p.vel.y = body ? 4.5 : 1;
        p.knockT = body ? .18 : .10;
        p.boostT = 0;
      } else if (weapon) p.preserveStrikeExit(target, strike!.kind);
      if (result === 'hit') p.invuln = Math.max(p.invuln, .8);
    }
    if (strike && !p.thrustHit.has('solid') && !openStrike && !clearThrustPath(this.cols, strike.origin, strike.center)) {
      p.thrustHit.add('solid');
      noteCombatContact(this, 'blocked', strike.kind);
      this.sfx('clang', strike.origin.x, strike.origin.y, strike.origin.z);
    }
  }

  private ringGong(id: string) {
    const g = this.level.gongs.find(x => x.id === id)!;
    if (this.flags.has(g.flag)) return;
    this.flags.add(g.flag);
    this.sfx('gong', g.pos.x, g.pos.y, g.pos.z); this.fx('ring', g.pos.x, g.pos.y, g.pos.z); this.shake(0.4);
    this.toast('The gate rumbles open.');
    this.save();
  }

  breakCrate(id: string) {
    const cr = this.level.crates.find(c => c.id === id)!;
    if (this.broken.has(id)) return;
    this.broken.add(id); cr.col.on = false;
    const durable = cr.kind !== 'crate';
    if (durable) this.flags.add('broken:' + id);
    this.sfx(cr.kind === 'bramble' ? 'slash' : 'smash', cr.home.x, cr.home.y, cr.home.z);
    this.fx(cr.kind === 'bramble' ? 'leaves' : 'debris', cr.home.x, cr.home.y, cr.home.z);
    for (const p of this.pickups) if (p.def.inCrate === id && !this.collected.has(p.def.id)) p.visible = true;
    if (this.player.isRamming()) { this.player.vel.x *= 0.82; this.player.vel.z *= 0.82; }
    if (durable) this.save();
  }

  private killEnemy(e: EnemyState) {
    e.alive = false;
    this.sfx('enemy_die', e.pos.x, e.pos.y, e.pos.z); this.fx('debris', e.pos.x, e.pos.y + 0.4, e.pos.z);
    if (this.player.health < this.player.maxHealth) this.drops.push({ pos: v3(e.pos.x, e.pos.y + 0.7, e.pos.z), life: 12, pull: false });
  }

  private bossBody(b: Boss) {
    if (b.state === 'dormant' && b.id !== 'bat') { /* dormant bosses still stand there */ }
    if ((b as any).hidden) return;
    const p = this.player;
    const dy = p.pos.y - b.pos.y;
    if (dy < -1.2 || dy > 2.6) return;
    const dx = p.pos.x - b.pos.x, dz = p.pos.z - b.pos.z;
    const d = hyp(dx, dz), min = b.bodyR + p.r;
    if (d < min && d > 1e-4) this.shove(dx / d, dz / d, min - d);
  }

  /**
   * Push the player along (ux, uz) by up to `dist`, in small steps, stopping at anything solid. A boss body used to
   * move the player with no collision test at all: Lilith's dash could carry them through the balustrade or a shut
   * gate, out of the fight and onto World's Edge.
   */
  private shove(ux: number, uz: number, dist: number) {
    const p = this.player, n = Math.max(1, Math.ceil(dist / 0.12)), step = dist / n, r = p.r * 0.9;
    for (let i = 0; i < n; i++) {
      const nx = p.pos.x + ux * step, nz = p.pos.z + uz * step;
      if (sphereBlocked(this.cols, nx, p.pos.y + 0.06, nz, r)) return;
      if (p.form === 'upright' && sphereBlocked(this.cols, nx, p.pos.y + 1.0, nz, r)) return;
      p.pos.x = nx; p.pos.z = nz;
    }
  }

  /** Nothing solid on the straight line between two points. */
  private clearLine(a: V3, b: V3, r = 0.08): boolean {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, n = Math.max(1, Math.ceil(Math.hypot(dx, dy, dz) / 0.25));
    for (let i = 1; i < n; i++) { const t = i / n; if (sphereBlocked(this.cols, a.x + dx * t, a.y + dy * t, a.z + dz * t, r)) return false; }
    return true;
  }

  /**
   * Leaving a boss's arena in the middle of the fight (over a low wall, or off the edge) ends the fight: the boss
   * goes back to where they wait and the gates open. It used to stay "on" for good, which switched off every
   * checkpoint, lever, sign and station in the world while sparks and kisses followed the player around.
   */
  private fleeT = 0;
  private checkFled(dt: number) {
    const b = this.activeBoss();
    if (!b || this.deadT > 0) { this.fleeT = 0; return; }
    const p = this.player;
    const out = hyp(p.pos.x - b.center.x, p.pos.z - b.center.z) > b.arenaR + 2.4 || p.pos.y < b.floorY - 3;
    if (!out) { this.fleeT = 0; return; }
    this.fleeT += dt;
    if (this.fleeT > 0.5) { this.fleeT = 0; b.reset(); this.toast(`${b.name} waits. Come back when you are ready.`); }
  }

  private updatePads() {
    const p = this.player;
    for (const pad of this.level.pads) {
      if (hyp(p.pos.x - pad.pos.x, p.pos.z - pad.pos.z) < pad.r && Math.abs(p.pos.y - p.r - pad.pos.y) < 0.35 && p.vel.y <= 0.1) {
        p.vel.y = pad.power; p.grounded = false; p.airJumps = 0;
        this.sfx('boing', pad.pos.x, pad.pos.y, pad.pos.z);
      }
    }
  }

  // ───────────────────────── hazards ─────────────────────────
  private updateHazardPhases() {
    for (const h of this.level.hazards) {
      if (h.kind === 'steam') {
        const ph = (this.time + h.phase) % h.period;
        const hot = ph < h.on;
        if (hot && !this.hazardHot[h.id]) this.sfx('steam', h.pos.x, h.pos.y, h.pos.z);
        this.hazardHot[h.id] = hot;
      } else {
        this.crusherOff[h.id] = Math.sin((this.time + h.phase) * Math.PI * 2 / h.period) * (h.amp ?? 1);
      }
    }
  }
  /** Seconds until a steam jet fires (0 while firing). Used for the telegraph hiss/visual. */
  steamWarn(id: string): number {
    const h = this.level.hazards.find(x => x.id === id)!;
    const ph = (this.time + h.phase) % h.period;
    return ph < h.on ? 0 : h.period - ph;
  }
  private updateHazards() {
    const p = this.player;
    for (const h of this.level.hazards) {
      let cx = h.pos.x, cz = h.pos.z;
      if (h.kind === 'steam') { if (!this.hazardHot[h.id]) continue; }
      else if (h.axis === 'x') cx += this.crusherOff[h.id]; else cz += this.crusherOff[h.id];
      const qx = clamp(p.pos.x, cx - h.half.x, cx + h.half.x), qy = clamp(p.pos.y, h.pos.y - h.half.y, h.pos.y + h.half.y), qz = clamp(p.pos.z, cz - h.half.z, cz + h.half.z);
      if (Math.hypot(p.pos.x - qx, p.pos.y - qy, p.pos.z - qz) < p.r) {
        if (h.kind === 'steam') this.hurtPlayer(cx + (p.pos.x > cx ? -1 : 1) * 0.01, p.pos.z + (p.pos.x > cx ? 0 : 0), 5);
        else this.hurtPlayer(cx, cz, 6);
      }
    }
  }

  // ───────────────────────── enemies ─────────────────────────
  enemyActive(e: EnemyState): boolean { return !e.def.needFlag || this.flags.has(e.def.needFlag); }

  private resetEnemy(e: EnemyState) {
    resetCampaign14Enemy(e);
    e.pos = { ...e.def.home };
    e.prev = { ...e.pos };
    e.state = 'idle'; e.t = 1; e.vx = 0; e.vz = 0; e.hop = 0; e.yaw = 0;
  }

  private insideCheckpointShelter(cp: CheckpointDef, x: number, y: number, z: number): boolean {
    return hyp(x - cp.pos.x, z - cp.pos.z) < CHECKPOINT_SHELTER && Math.abs(y - cp.pos.y) < 1.25;
  }

  private excludeCheckpointEnemies(cp: CheckpointDef) {
    for (const e of this.enemies) {
      if (e.alive && this.insideCheckpointShelter(cp, e.pos.x, e.pos.y, e.pos.z)) this.resetEnemy(e);
    }
  }

  /** A pest may stand here: nothing solid in the way and floor underfoot (they used to walk and lunge through walls, and off edges). */
  private pestCanBe(e: EnemyState, x: number, z: number): boolean {
    const cp = this.level.checkpoints.find(c => c.id === this.checkpointId);
    if (cp && this.insideCheckpointShelter(cp, x, e.pos.y, z)) return false;
    if (sphereBlocked(this.cols, x, e.pos.y + 0.5, z, 0.32)) return false;
    const gy = surfaceBelow(this.cols, x, e.pos.y + 0.4, z, 1.2);
    return gy !== null && Math.abs(gy - e.pos.y) < 0.35;
  }
  private bowlEnemy(e: EnemyState) {
    const p = this.player, speed = p.speedH();
    e.state = 'bowled'; e.t = .48;
    const carry = Math.min(speed, 12) / speed;
    e.vx = p.vel.x * carry; e.vz = p.vel.z * carry;
    e.yaw = yawOf(e.vx, e.vz);
    this.sfx('bone_bowl', e.pos.x, e.pos.y, e.pos.z);
  }

  private stepBowledEnemy(e: EnemyState, dt: number) {
    const travel = Math.min(dt, e.t);
    const steps = Math.max(1, Math.ceil(hyp(e.vx, e.vz) * travel / .18));
    for (let i = 0; i < steps; i++) {
      const x = e.pos.x + e.vx * travel / steps, z = e.pos.z + e.vz * travel / steps;
      if (!this.pestCanBe(e, x, z)) { this.killEnemy(e); return; }
      const floor = surfaceBelow(this.cols, x, e.pos.y + .4, z, 1.2);
      if (floor === null) { this.killEnemy(e); return; }
      e.pos = v3(x, floor, z);
      const center = v3(x, floor + .45, z);
      for (const other of this.enemies) {
        if (other === e || !other.alive || other.state === 'bowled' || !this.enemyActive(other)) continue;
        const target = v3(other.pos.x, other.pos.y + .45, other.pos.z);
        if (dist3(center, target) >= .93 || !clearThrustPath(this.cols, center, target)) continue;
        if (resolveCampaign14EnemyContact(this, other, true, null, center)) this.killEnemy(other);
        this.killEnemy(e); return;
      }
    }
    e.t -= dt;
    if (e.t <= 0) this.killEnemy(e);
  }

  private updateEnemies(dt: number) {
    const p = this.player;
    const cp = this.level.checkpoints.find(c => c.id === this.checkpointId);
    const safe = !!cp && this.insideCheckpointShelter(cp, p.pos.x, p.pos.y - p.r, p.pos.z);
    const clearLine = (a: V3, b: V3) => this.clearLine(a, b);
    const hurt = (x: number, z: number, power: number) => this.hurtPlayer(x, z, power);
    for (const e of this.enemies) {
      if (!e.alive || !this.enemyActive(e)) continue;
      if (e.state === 'bowled') { this.stepBowledEnemy(e, dt); continue; }
      if (stepCampaign14Enemy(this, e, dt, safe, clearLine, hurt)) continue;
      if (safe && (e.state === 'tele' || e.state === 'lunge')) {
        e.state = 'recover'; e.t = 1.1; e.vx = 0; e.vz = 0;
      }
      const dx = p.pos.x - e.pos.x, dz = p.pos.z - e.pos.z, d = hyp(dx, dz);
      const near = d < 5.5 && Math.abs(p.pos.y - e.pos.y) < 2.2 && !safe;
      e.hop += dt * (e.state === 'idle' ? 6 : 12);
      switch (e.state) {
        case 'idle': {
          e.t -= dt;
          if (near && mayStartCampaign14EnemyTell(this, e, clearLine)) { e.state = 'tele'; e.t = 0.65; this.sfx('enemy_tele', e.pos.x, e.pos.y, e.pos.z); break; }
          if (e.t <= 0) {
            const a = this.rand() * Math.PI * 2;
            e.vx = Math.sin(a) * 1.2; e.vz = Math.cos(a) * 1.2; e.t = 1 + this.rand() * 1.5;
          }
          if (this.pestCanBe(e, e.pos.x + e.vx * dt, e.pos.z + e.vz * dt)) { e.pos.x += e.vx * dt; e.pos.z += e.vz * dt; }
          else { e.vx = -e.vx; e.vz = -e.vz; }
          if (hyp(e.vx, e.vz) > 0.1) e.yaw = angleApproach(e.yaw, yawOf(e.vx, e.vz), 5 * dt);
          break;
        }
        case 'tele': {
          e.t -= dt; e.yaw = angleApproach(e.yaw, yawOf(dx, dz), 9 * dt);
          if (e.t <= 0) { e.state = 'lunge'; e.t = 0.45; e.vx = Math.sin(e.yaw) * 7; e.vz = Math.cos(e.yaw) * 7; this.sfx('enemy_lunge', e.pos.x, e.pos.y, e.pos.z); }
          break;
        }
        case 'lunge': {
          e.t -= dt;
          if (this.pestCanBe(e, e.pos.x + e.vx * dt, e.pos.z + e.vz * dt)) { e.pos.x += e.vx * dt; e.pos.z += e.vz * dt; }
          else { e.t = 0; }   // ran into something: the lunge is over
          if (d < 0.95 && Math.abs(p.pos.y - e.pos.y - 0.4) < 1.2 && this.clearLine({ x: e.pos.x, y: e.pos.y + 0.5, z: e.pos.z }, p.pos)) this.hurtPlayer(e.pos.x, e.pos.z, 5);
          if (e.t <= 0) { e.state = 'recover'; e.t = 1.1; e.vx = e.vz = 0; }
          break;
        }
        case 'recover': e.t -= dt; if (e.t <= 0) { e.state = 'idle'; e.t = 0.6; } break;
        case 'stun': e.t -= dt; if (e.t <= 0) { e.state = 'idle'; e.t = 0.5; } break;
      }
      // leash
      const hx = e.pos.x - e.def.home.x, hz = e.pos.z - e.def.home.z, hd = hyp(hx, hz);
      const leash = e.def.roam + (e.state === 'idle' ? 0 : 2.5);
      if (hd > leash) {
        const lx = e.def.home.x + hx / hd * leash, lz = e.def.home.z + hz / hd * leash;
        if (this.pestCanBe(e, lx, lz)) { e.pos.x = lx; e.pos.z = lz; }
        e.vx = -e.vx; e.vz = -e.vz;
      }
    }
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const dr = this.drops[i];
      dr.life -= dt;
      if (dr.pull) this.magnet(dr.pos, dt);
      if (dist3(dr.pos, p.pos) < 1.1 + p.r) {
        if (p.health < p.maxHealth) { p.health++; this.sfx('rib'); this.fx('sparkle', dr.pos.x, dr.pos.y, dr.pos.z); this.drops.splice(i, 1); continue; }
      }
      if (dr.life <= 0) this.drops.splice(i, 1);
    }
  }
  private magnet(pos: V3, dt: number) {
    const p = this.player.pos;
    const dx = p.x - pos.x, dy = p.y - pos.y, dz = p.z - pos.z, d = Math.hypot(dx, dy, dz) || 1;
    const st = Math.min(d, 13 * dt);
    pos.x += dx / d * st; pos.y += dy / d * st; pos.z += dz / d * st;
  }

  // ───────────────────────── pickups / checkpoints ─────────────────────────
  private updatePickups(dt: number) {
    const p = this.player;
    for (const pk of this.pickups) {
      if (!pk.visible || pk.def.rail) continue;
      if (pk.pull) this.magnet(pk.pos, dt);
      const reach = (pk.def.type === 'fragment' ? 0.75 : pk.def.type === 'bone' ? 1.25 : 0.9) + p.r;
      const dy = pk.pos.y - p.pos.y;
      const top = p.form === 'upright' ? 1.6 : 0;
      const dyy = dy > top ? dy - top : dy < 0 ? dy : 0;
      if (Math.hypot(pk.pos.x - p.pos.x, dyy, pk.pos.z - p.pos.z) < reach) this.collect(pk);
    }
  }

  collect(pk: Pickup) {
    const def = pk.def;
    if (this.collected.has(def.id)) return;
    this.collected.add(def.id); pk.visible = false;
    this.fx('sparkle', pk.pos.x, pk.pos.y, pk.pos.z);
    switch (def.type) {
      case 'fragment': this.sfx('frag'); break;
      case 'funny': {
        this.sfx('funny'); this.emit({ t: 'rumble', a: 0.4 });
        const n = this.count('funny');
        const bit=isBit(def.id) ? ' At rest: ' + BITS[def.id][0] + '.' : '';
        this.toast(`Funny Bone! (${n}/${this.total('funny')})` + bit + (n === 2 && !this.flags.has('cellar_open') ? ' The Stiff Upper Lip cellar wants exactly that many.' : ''));
        break;
      }
      case 'memo': {
        const l = LORE[def.ref!]; this.lore.add(l.id); this.sfx('memo');
        this.save();
        this.say([{ who: 'Memorabilia', text: l.title }, { who: '', text: l.text }]);
        return;
      }
      case 'upgrade': {
        this.recomputeCaps();
        this.player.maxHealth = 5; this.player.health = 5; this.sfx('acquire');
        this.emit({ t:'acquire', id:'spare_rib' });
        this.toast('The Spare Spare Rib! Five ribs. Brake as a hard roll lands to cut the skid.');
        break;
      }
      case 'bone': if (!this.acquireBone(def.ref!, () => this.afterBone(def.ref!))) this.save(); return;
    }
    this.save();
  }
  private afterBone(id: string) {
    if (id === 'arms') { this.tut('ac_tut_grip'); return; }
    if (id === 'lumbar') this.tut('tut_rev');
    if (id === 'sword') this.tut('tut_thrust');
  }

  private checkpointLanding(pos: V3): number | null {
    const floor = surfaceBelow(this.cols, pos.x, pos.y, pos.z, 0.2);
    if (floor === null || Math.abs(floor - pos.y) > 0.2) return null;
    const { torsoR, uprightR, headUp } = TUNE;
    for (const [dx, dz] of [[torsoR, 0], [-torsoR, 0], [0, torsoR], [0, -torsoR]]) {
      const edge = surfaceBelow(this.cols, pos.x + dx, floor, pos.z + dz, 0.2);
      if (edge === null || Math.abs(edge - floor) > 0.2) return null;
    }
    if (sphereBlocked(this.cols, pos.x, floor + torsoR + LANDING_MARGIN, pos.z, torsoR)) return null;
    if (sphereBlocked(this.cols, pos.x, floor + uprightR + headUp + LANDING_MARGIN, pos.z, uprightR)) return null;
    const height = headUp + 2 * uprightR + LANDING_MARGIN;
    for (const h of this.level.hazards) {
      const reachX = h.half.x + (h.axis === 'x' ? h.amp ?? 0 : 0) + torsoR;
      const reachZ = h.half.z + (h.axis === 'z' ? h.amp ?? 0 : 0) + torsoR;
      if (Math.abs(pos.x - h.pos.x) <= reachX && Math.abs(pos.z - h.pos.z) <= reachZ
        && floor + height >= h.pos.y - h.half.y && floor <= h.pos.y + h.half.y) return null;
    }
    return floor;
  }

  private updateCheckpoints() {
    const p = this.player;
    if (!p.grounded || this.deadT > 0 || this.activeBoss()) return;
    let nearest: CheckpointDef | undefined;
    let nearestDistance = CHECKPOINT_REACH;
    for (const cp of this.level.checkpoints) {
      const distance = hyp(p.pos.x - cp.pos.x, p.pos.z - cp.pos.z);
      if (distance >= CHECKPOINT_REACH || Math.abs(p.pos.y - p.r - cp.pos.y) > CHECKPOINT_FLOOR_TOLERANCE) continue;
      if (cp.needFlag && !this.flags.has(cp.needFlag)) continue;
      const floor = this.checkpointLanding(cp.pos);
      if (floor === null || !this.clearLine(p.pos, v3(cp.pos.x, floor + p.r + LANDING_MARGIN, cp.pos.z), p.r * 0.75)) continue;
      // Keep the active post while both are in reach. Leaving its area makes the next post eligible.
      if (cp.id === this.checkpointId) return;
      if (distance < nearestDistance) {
        nearest = cp;
        nearestDistance = distance;
      }
    }
    if (nearest) this.activateCheckpoint(nearest.id, true);
  }
  activateCheckpoint(id: string, announce: boolean) {
    const cp = this.level.checkpoints.find(c => c.id === id);
    if (!cp) return;
    this.checkpointId = id;
    this.excludeCheckpointEnemies(cp);
    this.player.health = this.player.maxHealth;
    const ok = this.save();
    if (announce) {
      this.sfx('checkpoint', cp.pos.x, cp.pos.y, cp.pos.z); this.fx('ring', cp.pos.x, cp.pos.y + 1, cp.pos.z);
      if (ok) this.toast(`Checkpoint: ${cp.name}. Saved.`);
    }
  }

  // ───────────────────────── triggers ─────────────────────────
  private bossTrigger(b: Boss, radius: number) {
    const p = this.player;
    if (this.defeated.has(b.id) || b.state !== 'dormant') return;
    if (hyp(p.pos.x - b.center.x, p.pos.z - b.center.z) > radius || Math.abs(p.pos.y - b.floorY) > 3) return;
    this.sfx('boss_start');
    if (!this.tutorials.has('intro_' + b.id)) {
      this.tutorials.add('intro_' + b.id);
      this.say(b.id + '_intro', () => { b.start(); this.emit({ t: 'bossstart', id: b.id }); this.tut('tut_lock'); });
    } else { b.start(); this.emit({ t: 'bossstart', id: b.id }); }
  }

  private updateTriggers() {
    const p = this.player;
    this.bossTrigger(this.bosses.francis, 8.0);
    this.bossTrigger(this.bosses.bat, 8.2);
    this.bossTrigger(this.bosses.lilith, 8.0);

    if (!this.tutorials.has('tut_bounce') && hyp(p.pos.x - BIG_FINISH.x + 2, p.pos.z - BIG_FINISH.z - 8) < 4) this.tut('tut_bounce');
    if (!this.tutorials.has('tut_block') && hyp(p.pos.x - BIG_FINISH.x + 12, p.pos.z - BIG_FINISH.z - 2.5) < 3) this.tut('tut_block');
    if (this.bones.has('legs')) {
      if (p.form === 'upright' && p.pos.x > 7.6 && p.pos.x < 11 && Math.abs(p.pos.z + 50) < 2.4 && p.pos.y > 13) this.tut('tut_lowpipe');
      if (p.form === 'torso' && p.pos.x > -5 && p.pos.x < -2.6 && p.pos.z < -39 && p.pos.y > 13 && p.pos.y < 15) this.tut('tut_step');
    }
    // Funny Bone turnstile
    if (!this.flags.has('cellar_open') && this.count('funny') >= 2 && hyp(p.pos.x - 32.1, p.pos.z + 9.2) < 4.5) {
      this.flags.add('cellar_open'); this.sfx('unlock', 32.1, 1, -9.2); this.save();
      this.say('barb_open');
    }
    // slice completion: stand at the world marker beyond the gate
    if (!this.sliceComplete && this.defeated.has('lilith') && !this.activeBoss()
      && hyp(p.pos.x - (OVERLOOK.x - 1), p.pos.z - OVERLOOK.z) < 3.4 && Math.abs(p.pos.y - 8.5) < 2 && p.grounded) {
      // the marker wakes only once both gates on the way have been opened with Heart On (decision X12). With the wing
      // it is possible to get here round the outside; that is allowed, but it is not the ending.
      if (this.flags.has('latch_gate') && this.flags.has('latch:plate_world')) {
        this.sliceComplete = true; this.save();
        this.say('ending', () => { this.sfx('complete'); this.showComplete(); });
      } else this.hint('The marker stays dark. It wakes once the heart lock and the World Gate behind you are open.');
    }
    void YARD; void BELFRY; void HOLLOW;
  }

  // ───────────────────────── interact ─────────────────────────
  localFavors(): number { return this.level.activities.filter(a => a.localFavor !== false && this.flags.has(a.flag)).length; }

  private startActivity(def: ActivityDef) {
    // An actual marker interaction remembers this activity, even if its move is not owned yet.
    const discovery = 'seen:' + def.id;
    if (!this.flags.has(discovery)) { this.flags.add(discovery); this.save(); }
    if (def.needCapability && !this.player.caps.has(def.needCapability)) {
      this.hint(def.needCapability === 'glide' ? 'That high route is waiting for the Bone Wing.'
        : def.needCapability === 'stand' ? 'Come back after Francis returns your legs. This round uses both shapes.' : 'Try again after remembering the right move.');
      this.sfx('deny'); return;
    }
    this.activity = { id: def.id, stage: 1, elapsed: 0 };
    this.sfx('ui_ok'); this.toast(def.description);
  }

  private updateActivity(dt: number) {
    const run = this.activity;
    if (!run || this.deadT > 0) return;
    const def = this.level.activities.find(a => a.id === run.id)!;
    if (!this.player.grounded) run.leftGround = true;
    if (def.failOnLanding && run.leftGround && this.player.grounded) {
      this.activity = null; this.sfx('deny');
      this.toast('Inspection stopped on landing. Use the catch-floor ramp and try again from the upper marker.'); return;
    }
    run.elapsed += dt;
    if ((def.seconds && run.elapsed > def.seconds) || this.activeBoss() || zoneAt(this.player.pos, this.zone) !== def.zone) {
      this.activity = null;
      this.toast(def.id === PARCEL_DISPATCH_ACTIVITY_ID ? 'The repair parcel is back on the outgoing shelf.'
        : 'Practice paused. Start at the first marker whenever you like.');
      return;
    }
    if (!coastKitchenStageReady(def.id, run.stage, this.hazardHot)) return;
    const target = def.stages[run.stage], p = this.player;
    const feet = p.pos.y - p.r;
    if (!target || Math.hypot(p.pos.x - target.pos.x, p.pos.z - target.pos.z) > target.radius
      || Math.abs(feet - target.pos.y) > 1.15 || (target.form && target.form !== p.form)
        || (target.capability && !p.caps.has(target.capability)) || (target.gliding && !p.gliding) || (target.grounded && !p.grounded)
      || !this.clearLine(p.pos, v3(target.pos.x, target.pos.y + p.r, target.pos.z), 0.1)) return;
    this.fx('ring', target.pos.x, target.pos.y + 0.5, target.pos.z); this.sfx('frag');
    run.stage++;
    if (run.stage < def.stages.length) {
      const cue = deadEndWorkDirection(def.id, run.stage);
      if (cue) this.toast(cue);
      if (def.id === PARCEL_DISPATCH_ACTIVITY_ID) this.toast(parcelDispatchObjective(this)!);
      return;
    }
    this.activity = null;
    const fresh = !this.flags.has(def.flag);
    this.flags.add(def.flag); p.health = p.maxHealth;
    this.sfx('funny'); this.emit({ t: 'rumble', a: 0.3 });
    const finish = def.reportTime ? `${def.name} (${run.elapsed.toFixed(2)}s)` : def.name;
    this.toast(`${finish}: ${fresh ? def.reward : 'clear again. Ribs restored.'}`);
    if (fresh && def.localFavor !== false && this.localFavors() === 3) this.toast('Three local favors! Your guest badge can bring you back to Dead End from the pause menu.');
    this.save();
  }

  private travelDoor(door: DoorDef): boolean {
    if ((door.needFlag && !this.flags.has(door.needFlag)) || (door.needCapability && !this.player.caps.has(door.needCapability))) { this.hint(door.hint ?? 'Open this shortcut from the other side.'); this.sfx('deny'); return false; }
    if (this.checkpointLanding(door.to) === null) { this.hint('The landing is blocked. Try again once it is clear.'); this.sfx('deny'); return false; }
    const p = this.player, wasStanding = p.form === 'upright';
    this.grips.release();
    this.resetCargo();
    this.activity = null; this.prompt = null; p.resetTransient(); p.form = 'torso'; p.r = TUNE.torsoR;
    this.checkpointId = door.checkpoint;
    resetCombatFeedback(this);
    p.teleport(door.to.x, door.to.y + p.r + LANDING_MARGIN, door.to.z, door.yaw);
    if (wasStanding) p.setForm('upright', this.cols);
    p.invuln = RESPAWN_GRACE;
    this.activateCheckpoint(door.checkpoint, false);
    this.zone = zoneAt(p.pos, this.zone); this.bannerZone = this.zone;
    this.sfx('gate_open'); this.emit({ t: 'transition', text: ZONE_NAMES[this.zone] });
    return true;
  }

  returnToTown(): boolean {
    if (this.localFavors() < 3 || this.activeBoss() || this.mode !== 'play' || this.deadT > 0) return false;
    const cp = this.level.checkpoints.find(c => c.id === 'cp_town')!;
    return this.travelDoor({ id: 'guest_badge', label: '', at: this.player.pos, to: cp.pos, yaw: cp.yaw, checkpoint: cp.id });
  }

  private npcLines(id: string): Line[] {
    if (id === 'moon_house_witch') return [{ who: 'House witch', text: 'Appointment? Chair by my left elbow. Anyone can take the gallery. Only people who say they came for the view ever use it.' }];
    if (id === 'moon_table_witch') return [{ who: 'Table mechanic', text: 'A level table stays upstairs. A table that keeps paying out comes down here. You can see which ones lean from the gallery.' }];
    const depot = parcelDepotLines(id, this.flags); if (depot) return depot;
    const ward = rootyardLines(id,this); if (ward) return [...ward, ...rootwardGraftingLines(id, this.flags)];
    const local=forestLines(id,this);if(local) return local;
    if (id === 'industrial_fitter' && this.flags.has(AIRFLOW)) return [{who:'Shift fitter',text:'Extraction is running. From the marked south lip of the grate, jump and hold Jump toward the upper belt. No more walking the whole ramp after a dropped part. Or a dropped customer.'}];
    if (id === 'industrial_fitter' && this.player.caps.has('glide')) return [{who:'Shift fitter',text:'You brought wings back. The inspection starts on the upper edge: three airborne gauges, no landings between them. Clear it and I can leave extraction running. Miss it and the catch floor will take you safely.'}];
    if (id === 'industrial_fitter') return [{who:'Shift fitter',text:this.flags.has(SERVICE)
      ? 'That passage is for maintenance. You have been dismantled enough to qualify. Both doors are yours now.'
      : this.flags.has(CLUTCH) ? 'The clutch bites when you fold and push against moving steel. Try the RETURNS duct beside the drive. The inside catch has been on the wrong side of that belt all week.'
      : 'I usually test these on a sack of elbows. Fold under the sizing hood, sit in the round drive and use it. Then stand upstairs to release your clutch. No charge for supplying your own test body.'}];
    if (id === 'counting_teller') return [{ who: 'Teller', text: tellerLine(this.flags) }];
    if (id === 'mabel') {
      const who = 'Mabel';
      const first = !this.flags.has('civic_job');
      this.flags.add('civic_job');
      if (!this.flags.has('civic_permit') && this.flags.has('civic_roof') && this.flags.has('civic_canal')) {
        this.flags.add('civic_permit');
        this.save(); this.sfx('unlock');
        return [{ who, text: 'Bridge clearance. Signal order. Two envelopes and half the city can get home.' },
          { who, text: 'The crossing is open and Central can send a car to Financial Crypt. Try the parcel hatch behind my counter. It goes straight to the Lodger in Dead End.' }];
      }
      if (first) this.save();
      return [{ who, text: first ? 'Sorting chute threw the night post across the square. I have a train sitting idle for want of two addresses.' : 'Night collection. What have you got?' },
        { who, text: civicStatus(this.flags) }];
    }
    if (id === 'nell') return [{ who: 'Nell', text: this.flags.has('civic_permit')
      ? 'My sister made the short crossing after her shift. First time in a week we ate at the same table.'
      : 'My sister counts money on the far bank. I can see her window. By the time she walks home my dinner has gone cold.' }];
    if (id === 'ledger' && this.flags.has(CITY_WALK)) return [{who: 'Count Ledger', text: 'They used to carry my ledgers up the west stairs one at a time. Today the porter rolled the whole trolley straight onto Receiving.'}];
    if (id === 'ledger') return [{ who: 'Count Ledger', text: this.flags.has('civic_permit')
      ? 'I can hear the night car again. The tellers have put their walking shoes back under the counter. Counting room is through the columns.'
      : 'You flew over? Lovely. Try getting a cash trolley to do that.' }];
    if (id === 'lodger' && this.flags.has('civic_permit')) return [{ who: 'The Lodger', text: 'My parcels used to come back marked deceased. Now Mabel drops them in the hatch herself. There is room to ride back with the empties.' }, ...DIALOGUE[this.npcDialogueId(id)]];
    const lines = DIALOGUE[this.npcDialogueId(id)];
    const extra = LEGACY_JANK.filter(effect => effect.npcId === id && legacyJankEnabled(this.legacyJank, effect.id))
      .map(effect => effect.line);
    return extra.length ? [...lines, ...extra] : lines;
  }

  private npcDialogueId(id: string): string {
    switch (id) {
      case 'custodian':
        if (!this.tutorials.has('met_custodian')) { this.tutorials.add('met_custodian'); return 'custodian_first'; }
        if (this.defeated.has('lilith')) return 'custodian_done';
        if (this.bones.has('lumbar') && !this.flags.has('gong_arena')) return 'custodian_bone';
        return 'custodian_later';
      case 'mortimer': return this.flags.has('rail_unlocked') ? 'mortimer_rail' : 'mortimer';
      case 'barb': return this.flags.has('cellar_open') ? 'barb_open' : 'barb';
      case 'gourdon': return this.flags.has('rail_unlocked') ? 'gourdon_open' : 'gourdon_closed';
      case 'overdraft': return 'overdraft';
      case 'tapster': return this.flags.has('pub_shift_done') ? 'tapster_shift_done' : 'tapster_shift';
      case 'lodger': return this.flags.has('attic_inventory_done') ? 'lodger_inventory_done' : 'lodger_inventory';
    }
    return 'custodian_later';
  }

  private talkFlip = 0;
  private updateInteract(inp: SimInput) {
    const p = this.player;
    this.prompt = null;
    if (this.activeBoss()) return;
    let focus: V3 | undefined;
    let best = 1e9, act: (() => void) | null = null, label = '', kind = '';
    const consider = (pos: V3, range: number, l: string, k: string, fn: () => void) => {
      const d = Math.hypot(p.pos.x - pos.x, (p.pos.y - pos.y - 0.5) * 0.5, p.pos.z - pos.z);
      if (d < range && d < best) { best = d; act = fn; label = l; kind = k; focus = pos; }
    };
    if (this.grips.hold) {
      this.prompt={label:'Hauling: move along the runners; release handholds',kind:'release'};
      return;
    }
    if (!this.grips.consumedInteract) for (const target of this.level.gripTargets) {
      if (this.flags.has(target.flag) || !moonTableLevelGripAvailable(this, target)
          || !bigFinishAfterhouseGripAvailable(this, target) || !pubCaskReturnGripAvailable(this, target) || !boneAppetitPlatePassGripAvailable(this, target)) continue;
      const h=this.grips.handle(target);
      if (Math.abs(p.pos.y-p.r-target.start.y)<.55) consider(v3(h.x,target.start.y,h.z),this.grips.reach(target),target.label,'grip',()=>{
        const reason=this.grips.take(target,p,this.flags);
        if (reason) { this.hint(reason); this.sfx('deny'); }
        else { this.sfx('ac_grab'); this.toast('Hands on. Move along the runners. Interact or a form change lets go.'); }
      });
    }
    hnInteract(this, consider);
    deNileLinenPressInteract(this, consider);
    boneAppetitPlatePassInteract(this, consider);
    gbInteract(this, consider);
    sightingWalkInteract(this, consider);
    observatoryPublicNightInteract(this, consider);
    cryptBookGalleryInteract(this, consider);
    nightCanteenInteract(this, consider);
    scaregroundBackstageInteract(this, consider);
    scaregroundPropStoresInteract(this, consider);
    scaregroundDispatchRoadInteract(this, consider);
    siInteract(this,consider);
    forestInteract(this,consider);
    forestCanopyHouseInteract(this, consider);
    forestFieldKeepsakeInteract(this, consider);
    oldFlameCornerInteract(this, consider);
    if (this.zone === 'ac_rootyard') rootwardGraftingInteract(this, consider);
    coastHotelInteract(this, consider);
    coastGuestBerthInteract(this, consider);
    if (this.zone === TIMBER_MILL_ZONE || this.zone === TIMBER_COUNTRY_ZONE) millFreightInteract(this, consider);
    if (this.zone === TIMBER_COUNTRY_ZONE) forestTramTurnoutInteract(this, consider);
    if (this.zone === 'moon_casino') moonFreightInteract(this, consider);
    if (this.zone === 'civic') parcelDispatchInteract(this, consider);
    const plantSite = this.nearbyPlantSite();
    const fitting = (pos: V3, label: string, fn: () => void) => {
      if (Math.abs(p.pos.y-p.r-pos.y)<.65) consider(pos,1.8,label,'lever',fn);
    };
    fitting(SERVICE_CATCH, this.flags.has(SERVICE) ? 'Inspect open maintenance catch' : 'Release inside maintenance catch', () => {
      if (!this.flags.has(CLUTCH) || p.form !== 'torso') { this.hint('A folded body with the magnetic clutch can hold this return mechanism.'); this.sfx('deny'); return; }
      if (!this.flags.has(SERVICE)) { this.flags.add(SERVICE); this.sfx('unlock'); this.save(); }
      this.toast('Maintenance passage open. Its loading-floor door now goes straight to the upper release bench, with a return door beside the bench.');
    });
    fitting(SOCKET, this.flags.has(ROTOR) ? 'Inspect seated drive' : 'Seat body drive (folded)', () => {
      if (this.flags.has(ROTOR)) { this.toast(industrialObjective(this.flags)); return; }
      if (p.form !== 'torso') { this.hint('Fold to fit the round drive socket.'); this.sfx('deny'); return; }
      this.flags.add(ROTOR); this.sfx('lever'); this.refreshWorld(false); this.save(); this.toast(industrialObjective(this.flags));
    });
    fitting(PRESS, this.flags.has(CLUTCH) ? 'Inspect release bench' : 'Release magnetic clutch (standing)', () => {
      if (this.flags.has(CLUTCH)) { this.toast(industrialObjective(this.flags)); return; }
      if (!this.flags.has(ROTOR) || p.form !== 'upright') { this.hint('Seat the round drive below, then stand to reach this release.'); this.sfx('deny'); return; }
      this.flags.add(CLUTCH); this.sfx('acquire'); this.emit({t:'rumble',a:.35}); this.save(); this.toast(industrialObjective(this.flags));
    });
    if (!this.flags.has(FREIGHT)) fitting(WINCH,'Fit freight clutch', () => {
      if (!this.flags.has(CLUTCH)) { this.hint('The fitting line on the west side of the Yard supplies a magnetic clutch.'); this.sfx('deny'); return; }
      this.flags.add(FREIGHT); this.sfx('unlock'); this.save(); this.toast('Freight repaired. Use this landing for the Works, and its matching landing to return.');
    });
    if (plantSite) consider(SITES[plantSite], 3.8, 'Inspect ' + SITE_LABEL[plantSite], 'read', () => {
      this.say([{who: SITE_LABEL[plantSite], text: plantSite === 'quay' && !this.flags.has('wood_crown')
        ? 'A root could climb from this wet planter to Receiving. The timber landing brings nursery stock from Mourning Wood.'
        : 'Use Heart On here. ' + tributaryObjective(this.flags)}]);
    });
    for (const order of POSTAL_ORDERS) {
      if (this.flags.has(order.flag) || Math.abs(p.pos.y - p.r - order.pos.y) > 0.85) continue;
      consider(order.pos, 1.5, order.label, 'read', () => {
        if (order.flag === 'civic_roof' && !p.caps.has('glide')) { this.hint('Bring the Bone Wing to the receiving roof.'); return; }
        if (order.flag === 'civic_canal' && p.form !== 'torso') { this.hint('Fold down to reach the signal post.'); return; }
        this.flags.add(order.flag); this.sfx('frag'); this.save();
        this.toast(civicStatus(this.flags));
      });
    }
    for (const door of this.level.doors) {
      if (Math.abs(p.pos.y - p.r - door.at.y) < 1.2) consider(door.at, 1.9, door.label, 'door', () => this.travelDoor(door));
      const deck = guestLaunchDeck(this.level, door.id);
      if (deck && p.grounded && Math.abs(p.pos.y - p.r - deck.y) < .32) {
        consider(deck, 1.35, door.label, 'door', () => this.travelDoor(door));
      }
    }
    for (const activity of this.level.activities) {
      if (activity.id === PARCEL_DISPATCH_ACTIVITY_ID) continue;
      const start = activity.stages[0];
      if (Math.abs(p.pos.y - p.r - start.pos.y) < 1.2) consider(start.pos, 1.8, `${this.flags.has(activity.flag) ? 'Replay' : 'Try'} ${activity.name}`, 'practice', () => this.startActivity(activity));
    }
    consider(POSTAL_BOARD, 1.85, 'Board night post to Necropolis', 'board', () => {
      if (!this.bones.has('legs') || !this.flags.has('rail_unlocked')) { this.hint('Postal service resumes when Francis reopens the line.'); return; }
      this.board('stationA', 'seg_post', 'seg_post_central');
    });
    if (this.zone === 'moon_casino') moonCasinoTableInteract(this, consider);
    const clearLine = (from: V3, to: V3) => this.clearLine(from, to);
    worldsEdgeGatehouseInteract(this, consider, clearLine);
    coastHeightsPassengerBoardInteract(this, consider, clearLine);
    worksPassengerBoardInteract(this, consider, clearLine);
    forestClinicWaitingRoomInteract(this, consider, clearLine);
    forestIntakePerchInteract(this, consider, clearLine);
    forestSporeHouseInteract(this, consider, clearLine);
    coastBathingStepsInteract(this, consider, clearLine);
    belfryCableShopInteract(this, consider, clearLine);
    wingdingRecoveryInteract(this, consider, clearLine);
    scaregroundPublicAttractionInteract(this, consider, clearLine);
    deNilePublicChamberInteract(this, consider, clearLine);
    residenceDormerInteract(this, consider, clearLine);
    dryCaveGalleryInteract(this, consider, clearLine, this.flags.has(HN_SHIFT));
    if (this.zone === 'civic') {
      necropolisArchiveInteract(this, consider, clearLine);
      centralConcourseInteract(this, consider, clearLine);
      necropolisResidenceCourtsInteract(this, consider, clearLine);
      necropolisCourtHouseholdInteract(this, consider);
    }
    necropolisTrayLatchInteract(this, consider, clearLine);
    deadEndDiscoveryInteract(this, consider, clearLine);
    deadEndCircuitInteract(this, consider, clearLine);
    deadEndWestBankInteract(this, consider, clearLine);
    if (this.zone === TIMBER_MILL_ZONE) {
      sortingFanTimberInteract(this, consider);
      drainCombInteract(this, consider);
    }
    outboardWorksInteract(this, consider, clearLine);
    deadEndRailDiscoveryInteract(this, consider, clearLine);
    deadEndTicketRoomInteract(this, consider);
    allotmentFittingsInteract(this, consider, clearLine);
    deadEndHandbarrowInteract(this, consider, clearLine);
    deadEndCartwrightInteract(this, consider, clearLine);
    deadEndActiveRevisitInteract(this, consider, clearLine);
    deadEndArenaReturnInteract(this, consider);
    chainYardInteract(this, consider);
    if (this.zone === 'moon_casino') {
      lunarLampWalkInteract(this, consider);
      moonChairShiftInteract(this, consider);
    }
    for (const n of this.level.npcs) {
      if (n.id === DRY_GALLERY_KEEPER.id || n.id === CENTRAL_CLERK.id || n.id === ARCHIVE_RESIDENT.id || n.id === ALLOTMENT_FITTER_ID) continue;
      const staffTalk = lunarLampResidentTalk(this, n);
      if (staffTalk !== undefined) {
        if (staffTalk) consider(n.pos, LUNAR_LAMP_TALK_RANGE, 'Talk to ' + n.name, 'talk', staffTalk);
        continue;
      }
      if (isDeadEndRegionalResident(n.id) && (!p.grounded || Math.abs(p.pos.y - p.r - n.pos.y) > .75
        || Math.hypot(p.pos.x - n.pos.x, p.pos.z - n.pos.z) >= 2.6
        || !this.clearLine(p.pos, v3(n.pos.x, n.pos.y + 1.15, n.pos.z)))) continue;
      consider(n.pos, 2.6, 'Talk to ' + n.name, 'talk', () => {
        const lines = talkToDeadEndResident(this, n.id) ?? [
          ...npcReturnDialogue(n.id, this.flags), ...this.npcLines(n.id), ...deadEndExistingResidentRevisit(this, n.id),
        ];
        this.say([...lines, ...deadEndActiveRevisitLines(this, n.id), ...deadEndRailDiscoveryLines(this, n.id), ...cartwrightWheelwrightLines(this, n.id), ...deadEndCircuitResidentLines(this, n.id), ...deadEndWestBankResidentLines(this, n.id)]);
      });
    }
    for (const s of this.level.signs) {
      const cook = s.id === 'ck_cook_talk';
      consider(s.pos, 2.1, cook ? 'Talk to Chef Baste' : 'Read', cook ? 'talk' : 'read', () => {
        const words = coastKitchenLines(s.id, this.flags) ?? s.text;
        this.say(words.map(text => ({ who: s.title, text, focus: cook ? CHEF_BASTE_DIALOGUE_FOCUS : undefined })));
      });
    }
    for (const l of this.level.levers) {
      if (this.flags.has(l.flag)) continue;
      consider(l.pos, 2.2, 'Pull lever', 'lever', () => {
        if (p.form !== 'upright') { this.sfx('deny'); if (!this.tut('tut_lever')) this.hint('Levers need someone tall. Stand up first.'); return; }
        this.flags.add(l.flag); this.sfx('lever', l.pos.x, l.pos.y, l.pos.z); this.save();
        this.toast(l.id === 'lever_quay_stair' ? 'Quay stair open. Follow the ledger turn down to the water.' : l.id === 'lever_tower' ? 'The tower gate grinds open.' : 'The rear gate of The Big Finish creaks open.');
      });
    }
    for (const b of this.bossList) {
      if (b.state !== 'friend') continue;
      consider(b.pos, 3.2, `Talk to ${b.name}`, 'talk', () => { this.talkFlip++; this.say(b.id + (this.talkFlip % 2 && DIALOGUE[b.id + '_friend2'] ? '_friend2' : '_friend')); });
    }
    if (this.flags.has('rail_unlocked')) {
      for (const st of Object.values(STATIONS)) {
        if (st.id === 'crypt' && !this.flags.has('civic_permit')) continue;
        consider(st.platform, 3.0, st.id.startsWith('si_') ? 'Board the attraction' : 'Board the Franken Line', 'board', () => this.stationMenu(st.id));
      }
    }
    if (act) {
      this.prompt = { label, kind, focus };
      if (inp.interact) (act as () => void)();
    }
  }

  private stationMenu(id: string) {
    if(siStation(this,id))return;
    if (id === TERRACE_STATION) { this.board(id); return; }
    if (id === 'stationA') {
      const returnTicket = this.stations.has('stationB') && this.stations.has(id);
      const options = ['Ride to Belfry Works', 'Ride to Rail Terrace'];
      if (returnTicket) options.push('Quick travel to Belfry Works');
      options.push('Stay here');
      this.choice = { title: 'Dead End Station', i: 0, cool: .3, options, onPick: i => {
        if (i === 0) this.board(id);
        if (i === 1) this.board(id, 'seg_post', TERRACE_SPUR);
        if (i === 2 && returnTicket) this.quickTravel('stationB');
      } };
      this.mode = 'choice';
      return;
    }
    if (id === 'crypt') { this.board(id); return; }
    if (id === 'central') {
      const cleared = this.flags.has('civic_permit');
      this.choice = { title: 'Last Stop Central', i: 0, cool: 0.3,
        options: ['Ride to Dead End', cleared ? 'Ride to Financial Crypt' : 'Financial Crypt (awaiting orders)', 'Stay here'],
        onPick: i => {
          if (i === 0) this.board(id, 'seg_post');
          if (i === 1 && cleared) this.board(id, 'seg_crypt');
          if (i === 1 && !cleared) this.hint('Deliver the bridge and signal orders to Mabel at the Dead Letter Office.');
        },
      };
      this.mode = 'choice'; return;
    }
    const other = 'stationA';
    if (this.stations.has(other) && this.stations.has(id)) {
      this.choice = {
        title: `${STATIONS[id].name} Station`, i: 0, cool: 0.3,
        options: ['Ride the line', `Quick travel to ${STATIONS[other].name}`, 'Never mind'],
        onPick: i => { if (i === 0) this.board(id); else if (i === 1) this.quickTravel(other); },
      };
      this.mode = 'choice';
    } else this.board(id);
  }

  quickTravel(to: string) {
    const st = STATIONS[to];
    this.cart.at = to; this.parkCart();
    this.placeBesideCart(st);
    this.player.invuln = RESPAWN_GRACE;
    this.activateCheckpoint(st.checkpoint, false);
    this.sfx('whistle'); this.toast(`Quick travel: ${st.name}.`);
    this.emit({ t: 'respawn' });
  }

  // ───────────────────────── Heart On ─────────────────────────
  private nearbyPlantSite(): Site | undefined {
    const p = this.player.pos;
    for (const id of Object.keys(SITES) as Site[]) {
      const point = SITES[id];
      if (Math.abs(p.y - point.y) < 2.8 && Math.hypot(p.x - point.x, p.z - point.z) < 3.5) return id;
    }
  }

  private doHeart() {
    const p = this.player;
    p.heartCd = HEART_COOLDOWN;
    this.sfx('heart', p.pos.x, p.pos.y, p.pos.z); this.fx('heartpulse', p.pos.x, p.pos.y + 0.3, p.pos.z);
    this.emit({ t: 'rumble', a: 0.35 });
    if (hnHeart(this)) return;
    if (gbHeart(this)) return;
    if (forestHeart(this)) { this.refreshWorld(false); this.save(); return; }
    if (oldFlameCornerHeart(this, (a, b) => this.clearLine(a, b))) return;
    const site = this.nearbyPlantSite();
    if (site) {
      const count = this.flags.size;
      const message = tendSite(site, this.flags);
      this.toast(message);
      if (count !== this.flags.size) {
        const growth = this.level.rootWalks.find(w => !w.col.on && this.flags.has(w.flag));
        this.refreshWorld(false);
        const at = SITES[site];
        this.fx('heartpop', at.x, at.y + 0.8, at.z);
        const soundAt = growth ? SITES[growth.flag === CITY_WALK ? 'quay' : 'bed'] : at;
        this.sfx(growth ? 'root_seat' : 'unlock', soundAt.x, soundAt.y, soundAt.z);
        this.save();
      }
    }
    let newly = false;
    for (const l of this.level.latches) {
      if (this.flags.has(l.flag)) continue;
      if (dist3(l.pos, p.pos) < 8.5) { this.flags.add(l.flag); this.fx('heartpop', l.pos.x, l.pos.y, l.pos.z); this.sfx('latch', l.pos.x, l.pos.y, l.pos.z); newly = true; }
    }
    if (newly) {
      const groups = new Set(this.level.latches.map(l => l.group));
      for (const g of groups) {
        if (this.flags.has(g) && this.level.latches.filter(l => l.group === g).length > 1) continue;
        if (this.level.latches.filter(l => l.group === g).every(l => this.flags.has(l.flag))) {
          const fresh = !this.flags.has('done:' + g);
          this.flags.add(g); this.flags.add('done:' + g);
          if (fresh) { this.sfx('unlock'); this.toast(g === 'latch_gate' ? 'The heart lock lets go. The way to World\'s Edge is open.' : 'The cage swings open.'); }
        }
      }
      this.save();
    }
    for (const b of this.blocks) {
      if (hyp(b.col.c.x - p.pos.x, b.col.c.z - p.pos.z) < 10 && Math.abs(b.col.c.y - p.pos.y) < 3) b.pullT = 1.7;
    }
    // only what Heart On can see: a pickup behind a wall or a shut gate stays put (it used to fly out of the cellar)
    for (const pk of this.pickups) if (pk.visible && !pk.def.rail && dist3(pk.pos, p.pos) < 8.5 && this.clearLine(p.pos, pk.pos)) pk.pull = true;
    for (const d of this.drops) if (dist3(d.pos, p.pos) < 8.5) d.pull = true;
    for (const e of this.enemies) {
      if (!e.alive || !this.enemyActive(e)) continue;
      const dx = p.pos.x - e.pos.x, dz = p.pos.z - e.pos.z, d = hyp(dx, dz);
      if (e.state === 'bowled') continue;
      const chest = v3(e.pos.x, e.pos.y + .5, e.pos.z);
      if (dist3(p.pos, chest) >= 7.5 || !clearThrustPath(this.cols, this.thrustOrigin(), chest)) continue;
      const pull = Math.min(2.6, Math.max(0, d - 1.6));
      const steps = Math.ceil(pull / .18);
      let reached = true;
      for (let i = 0; i < steps; i++) {
        const nx = e.pos.x + dx / d * pull / steps, nz = e.pos.z + dz / d * pull / steps;
        if (!this.pestCanBe(e, nx, nz)) { reached = false; break; }
        e.pos.x = nx; e.pos.z = nz;
      }
      if (reached) {
        resetCampaign14Enemy(e);
        e.state = 'stun'; e.t = 2.4; e.vx = e.vz = 0;
        noteCombatContact(this, 'hit', 'heart');
        this.fx('heartpop', e.pos.x, e.pos.y + .8, e.pos.z);
      }
    }
  }

  // ───────────────────────── Franken Line ─────────────────────────
  private parkCart(departure?: string) {
    const st = STATIONS[this.cart.at];
    const node = this.level.rail.nodes[st.node];
    const seg = this.level.rail.segs[departure ?? node.segs[0]];
    const dir = seg.from === node.id ? 1 : -1;
    railPos(seg, dir > 0 ? 0 : seg.length, this.cart.pos, this.cart.tan);
    this.cart.yaw = Math.atan2(this.cart.tan.x * dir, this.cart.tan.z * dir);
    this.cart.seg = seg.id; this.cart.dir = dir; this.cart.s = dir > 0 ? 0 : seg.length;
    this.cart.speed = 0; this.cart.hopY = 0; this.cart.hopV = 0; this.cart.fork = null;
    this.cart.pitch = -Math.asin(clamp(this.cart.tan.y * dir, -1, 1));
    // Parking is a discontinuity (also used for quick travel and recovery), never an old ride frame.
    Object.assign(this.cart.prev, this.cart.pos);
    this.cart.prevHop = 0; this.cart.prevYaw = this.cart.yaw; this.cart.prevPitch = this.cart.pitch;
    const pose = cartPose(this.cart);
    this.cartSolids.forEach((col, i) => {
      cartPoint(pose, CART_COLLISION_BOXES[i], col.c);
      col.yaw = pose.yaw; col.pitch = pose.pitch;
      col.cy = Math.cos(pose.yaw); col.sy = Math.sin(pose.yaw);
      col.cp = Math.cos(pose.pitch); col.sp = Math.sin(pose.pitch);
      col.on = !this.cart.riding && this.flags.has('rail_unlocked');
    });
  }

  private placeBesideCart(st: typeof STATIONS[string]) {
    const p = this.player, normal = v3(0, 1, 0);
    const floor = surfaceBelow(this.cols, st.platform.x, st.platform.y, st.platform.z, 2, normal);
    p.teleport(st.platform.x, floor === null ? st.platform.y + 0.2 : floor + p.r, st.platform.z, st.arrivalYaw);
    p.jumpBuf = 0; p.coyote = 0; p.airTime = 0; p.landSquash = 0;
    p.grounded = floor !== null; p.gnx = normal.x; p.gny = normal.y; p.gnz = normal.z;
  }

  private bookedBranch: string | undefined;
  get railBookedBranch() { return this.bookedBranch; }

  board(stationId: string, departure?: string, bookedBranch?: string) {
    if (!this.flags.has('rail_unlocked')) return;
    const c = this.cart;
    this.bookedBranch = bookedBranch;
    const firstLeg = stationId === 'central' && departure === 'seg_post' ? 'seg_post_central' : departure;
    c.at = stationId; c.from = stationId; this.parkCart(firstLeg);
    c.riding = true; c.hopHit.clear();
    for (const col of this.cartSolids) col.on = false;
    const seat = cartPoint(cartPose(c), cartRiderLocal(this.player.form === 'upright'), v3());
    this.player.teleport(seat.x, seat.y, seat.z, c.yaw);
    this.player.jumpBuf = 0; this.player.coyote = 0; this.player.airTime = 0; this.player.landSquash = 0;
    this.mode = 'rail';
    this.stations.add(stationId);
    this.sfx('whistle'); this.emit({ t: 'board' });
    this.tut('tut_rail');
  }

  /** Segments the cart can continue onto from the end of `seg` without doubling back on itself. */
  private onward(seg: RailSeg, dir: number): { id: string; cross: number }[] {
    const g = this.level.rail;
    const node = g.nodes[dir > 0 ? seg.to : seg.from];
    const tan = v3(), p = v3();
    railPos(seg, dir > 0 ? seg.length : 0, p, tan);
    const hx = tan.x * dir, hz = tan.z * dir;
    const out: { id: string; cross: number }[] = [];
    for (const sid of node.segs) {
      if (sid === seg.id) continue;
      const o = g.segs[sid]; const od = o.from === node.id ? 1 : -1;
      const q = v3(); railPos(o, od > 0 ? Math.min(4, o.length) : Math.max(0, o.length - 4), q);
      const ox = q.x - node.pos.x, oz = q.z - node.pos.z, ol = Math.hypot(ox, oz) || 1;
      if ((hx * ox + hz * oz) / ol < 0.15) continue;       // a reversal, not a route
      out.push({ id: sid, cross: hx * oz - hz * ox });
    }
    return out;
  }

  private forkFor(seg: RailSeg, dir: number): Fork | null {
    const g = this.level.rail;
    const node = g.nodes[dir > 0 ? seg.to : seg.from];
    if (node.station) return null;
    const opts = this.onward(seg, dir);
    if (opts.length !== 2) return null;
    const [a, b] = opts;
    const left = a.cross < b.cross ? a.id : b.id, right = left === a.id ? b.id : a.id;
    return { left, right, leftLabel: g.segs[left].label, rightLabel: g.segs[right].label,
      choice: this.bookedBranch === left ? 'left' : this.bookedBranch === right ? 'right' : null, dist: 0 };
  }

  private stepRail(dt: number, inp: SimInput) {
    const c = this.cart, g = this.level.rail, p = this.player;
    let seg = g.segs[c.seg];
    c.speed = approach(c.speed, seg.speed, 4 * dt);
    c.s += c.dir * c.speed * dt;
    // hop
    if (inp.jump && c.hopY <= 0.001) { c.hopV = 7; this.sfx('jump'); }
    if (c.hopV !== 0 || c.hopY > 0) { c.hopY += c.hopV * dt; c.hopV -= 22 * dt; if (c.hopY <= 0) { c.hopY = 0; c.hopV = 0; this.sfx('clack'); } }
    // fork
    const remaining = c.dir > 0 ? seg.length - c.s : c.s;
    if (!c.fork) c.fork = this.forkFor(seg, c.dir);
    if (c.fork) {
      c.fork.dist = remaining;
      const prev = c.fork.choice;
      if (inp.railX < -0.5) c.fork.choice = 'left'; else if (inp.railX > 0.5) c.fork.choice = 'right';
      if (c.fork.choice !== prev) this.sfx('switch');
    }
    if (remaining <= 0) {
      const node = g.nodes[c.dir > 0 ? seg.to : seg.from];
      if (node.station) { this.arrive(node.station); return; }
      const opts = this.onward(seg, c.dir).map(o => o.id);
      if (!opts.length) { this.arrive(c.from); return; }       // cannot happen on the authored graph; fail safe
      let next = opts[0];
      if (c.fork) next = c.fork.choice === 'left' ? c.fork.left : c.fork.choice === 'right' ? c.fork.right : (opts.includes('seg_direct') ? 'seg_direct' : opts[0]);
      if (c.fork) this.flags.add('rode:' + next);
      seg = g.segs[next];
      c.seg = next; c.dir = seg.from === node.id ? 1 : -1; c.s = c.dir > 0 ? 0 : seg.length;
      c.fork = this.forkFor(seg, c.dir);
      this.sfx('clack');
    }
    railPos(seg, c.s, c.pos, c.tan);
    c.yaw = angleApproach(c.yaw, Math.atan2(c.tan.x * c.dir, c.tan.z * c.dir), 6 * dt);
    c.pitch = -Math.asin(clamp(c.tan.y * c.dir, -1, 1));
    cartPoint(cartPose(c), cartRiderLocal(p.form === 'upright'), p.pos); p.yaw = c.yaw;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.hurtFlash > 0) p.hurtFlash -= dt;
    // pickups on the line
    for (const pk of this.pickups) {
      if (!pk.visible || !pk.def.rail) continue;
      // Keep the authored pickup envelope independent of the corrected body pose.
      if (Math.hypot(pk.pos.x - c.pos.x, (pk.pos.y - c.pos.y - 1 - c.hopY) * 0.9, pk.pos.z - c.pos.z) < 1.5) this.collect(pk);
    }
    // hop barriers on the scenic loop
    for (const h of this.level.railHops) {
      if (h.seg !== c.seg || c.hopHit.has(h.id)) continue;
      if (Math.abs(c.s - h.s) < 0.7) {
        c.hopHit.add(h.id);
        if (c.hopY < 0.75) {
          p.health--; p.invuln = 1; p.hurtFlash = 1; this.sfx('hurt'); this.shake(0.6); this.fx('debris', h.pos.x, h.pos.y + 0.8, h.pos.z);
          if (p.health <= 0) {
            // cart failure: back to the departure station, no harm done
            const from = c.from; c.riding = false; c.at = from; this.parkCart();
            const st = STATIONS[from];
            this.placeBesideCart(st);
            p.invuln = RESPAWN_GRACE;
            this.activateCheckpoint(st.checkpoint, false);
            this.mode = 'play'; this.toast('Derailed. The cart rolls you back to the station.'); this.emit({ t: 'respawn' });
            return;
          }
        } else this.sfx('whoosh');
      }
    }
    this.zone = 'rail';
    if (this.bannerZone !== 'rail') { this.bannerZone = 'rail'; this.emit({ t: 'zone', id: 'rail', text: ZONE_NAMES.rail }); }
  }

  private arrive(stationId: string) {
    const c = this.cart, st = STATIONS[stationId];
    c.riding = false; c.at = stationId; this.parkCart();
    this.stations.add(stationId);
    this.placeBesideCart(st);
    this.player.invuln = RESPAWN_GRACE;
    this.mode = 'play';
    this.activateCheckpoint(st.checkpoint, false);
    this.sfx('arrive'); this.toast(`${st.name}. Mind the gap.${this.saveFailed ? '' : ' Saved.'}`);
    siArrive(this,stationId,c.from);
    this.emit({ t: 'arrive', id: stationId, a: st.arrivalYaw });
  }
}
