import { carriesBale } from '../sim/dead-end-handbarrow';
import { Slipstream } from './slipstream';
import { ReadingSigns } from './props';
import { arenaSkyline } from './arena-skyline';
import { DeadEndNeighborhoodView } from './dead-end-neighborhood';
import { AllotmentFittingsView } from './dead-end-allotment-fittings';
import { DeadEndStationPlatformArt } from './dead-end-station-platform-art';
import { DeadEndRailDiscoveryView } from './dead-end-rail-discovery';
import { DeadEndTicketRoomView } from './dead-end-ticket-room';
import { Campaign14EnemyView } from './campaign14-enemies';
import { campaign14EnemyKind } from '../sim/campaign14-enemies';
import { arenaAt } from '../sim/dead-end-region-origin';
import { DeadEndHandbarrowView } from './dead-end-handbarrow';
import { DeadEndPubCaskReturnView } from './dead-end-pub-cask-return';
import { DeadEndCartwrightView } from './dead-end-cartwright';
import { DeadEndHousingCourtsView } from './dead-end-housing-courts';
import { DeadEndActiveRevisitView } from './dead-end-active-revisits';
import { ChainYardView } from './big-finish-chain-yard';
import { DeadEndArenaReturnView } from './dead-end-region-arena-return';
import { DeadEndTicketWallet } from './dead-end-work-rounds';
import { DeadEndArenaView } from './dead-end-region-arena';
// Scene assembly (PDD §7.1, §7.2). The static world is unlit geometry with lighting baked into vertex
// colours (see bake.ts); characters and moving objects are lit by three real lights that follow a
// probe of the same baked data, so everything sits in the same light.
import * as THREE from 'three/webgpu';
import { LILITH_WAVE, LILITH_SWEEP } from '../sim/bosses';
import { box, cyl, sph, cone, torus, at, merge } from './geo';
import { Horizon } from './horizon';
import { BonShadow } from './bon-shadow';
import { Batcher } from './batch';
import { Baker, BakeLight, MOON_DIR } from './bake';
import { worldTexture, skyTexture, mistTexture, foliageTexture } from './paint';
import { moonTexture } from './textures';
import { buildProp, textBoard, PropCtx, Glow, Spinner, Emitter, C } from './props';
import { buildSkirts, dressWorld, scatterFoliage, hangVines, moodLights } from './scenery';
import { Effects, Glows, Shadows } from './effects';
import { bookScale, bookTrolley } from './book-trolley';
import { DOCKED, TROLLEY } from '../sim/counting-room';
import { MoonFreightView } from './moon-service-freight';
import { TimberMillFreightView } from './forest-timber-mill-freight';
import { DispatchParcelView } from './necropolis-dispatch-parcel';
import { guestBerthSlatPair } from './coast-guest-berth';
import { BalanceTableView } from './moon-casino-table';
import { RETURNED_POST_CRATE } from '../sim/necropolis-parcel-depot';
import { MILL_COUNTERWEIGHT } from '../sim/forest-timber-mill';
import { OldFlameFightersCornerView } from './old-flame-fighters-corner';
import { WingdingRecoveryView } from './wingding-terrace-recovery';
import { FrankenLineCartActing } from './franken-line-cart-acting';
import { ForestCanopyHouseView } from './forest-canopy-house';
import { CastingsReturnView } from './industrial-castings-return';
import { BelfryCableShopView } from './belfry-cable-shop';
import { RailRouteIndicatorsView } from './rail-route-indicators';
import { GreatBeyondSightingWalkView } from './great-beyond-sighting-walk';
import { CryptBookGalleryView } from './crypt-book-gallery';
import { CentralConcourseView } from './necropolis-central-concourse';
import { NecropolisResidenceCourtsView } from './necropolis-residence-courts';
import { NecropolisCourtHouseholdView } from './necropolis-court-household';
import { NecropolisArchiveView } from './necropolis-archive';
import { NecropolisTrayLatchView } from './necropolis-tray-latch';
import { NecropolisReceivingView } from './necropolis-receiving-district';
import { RECEIVING_FOREST_VISTA } from '../sim/necropolis-receiving-district';
import { CITY_WALK } from '../sim/tributary';
import { ActivityView } from './activities';
import { RailLandscapeView } from './rail-landscape';
import { BigFinishAfterhouseView } from './big-finish-afterhouse';
import { ObservatoryPublicNightView } from './observatory-public-night';
import { buildFrankenLineKeepsakePickup, FrankenLineKeepsakeView } from './franken-line-keepsake';
import { FRANKEN_LINE_KEEPSAKE_ID } from '../sim/franken-line-keepsake';
import { ForestFieldKeepsakeView } from './forest-field-keepsake';
import { COAST_SHELF_KEEPSAKE_MEMO } from '../sim/coast-shelf-keepsake';
import { coastShelfKeepsakePickup } from './coast-shelf-keepsake';
import { CoastHeightsPassengerBoardView } from './coast-heights-passenger-board';
import { WorksPassengerBoardsView } from './works-passenger-board';
import { BoneAppetitPeelStoreView } from './bone-appetit-peel-store';
import { CoastGuestLaunchView } from './coast-guest-launch';
import { BonSurfaceContactView } from './bon-surface-contact';
import { heightsMaterialTexture } from './heights-materials';
import { MillWorkActingView } from './mill-work-acting';
import { ResidenceDormerView } from './dead-end-residence-dormer';
import { DeNilePublicChamberView } from './de-nile-public-chamber';
import { ScaregroundPublicAttractionView } from './scareground-public-attraction';
import { ScaregroundPropStoresView } from './scareground-prop-stores';
import { buildHeightsDescentCaveView } from './heights-descent-cave';
import { ScaregroundBackstageView } from './scareground-backstage';
import { ScaregroundDispatchRoadView } from './scareground-dispatch-road';
import {ScaregroundIndustrialView} from './scareground-industrial';
import { IndustrialView } from './industrial';
import { ArmsGroveView, armsPickup } from './arms';
import { DrainCombView } from './forest-drain-comb';
import { MoonTableLevelView } from './moon-table-level';
import { MoonChairShiftView } from './moon-chair-shift';
import { LunarLampWalkView } from './moon-lamp-walk';
import { DeadEndWestBankView } from './dead-end-west-bank';
import { SortingFanTimberView } from './forest-sorting-fan-timber';
import { DeadEndCircuitView } from './dead-end-circuit';
import { sortingFanTexture } from './forest-sorting-fan-textures';
import { CoastKitchenView, coastTexture } from './coast-kitchen';
import { HN_DESCENT, HN_SHIFT } from '../sim/heights-nile';
import { DryCaveGalleryView } from './heights-dry-cave-gallery';
import { ForestSporeHouseView } from './forest-spore-house';
import { ForestTramTurnoutView } from './forest-tram-turnout';
import { WorldsEdgeGatehouseView } from './worlds-edge-gatehouse';
import { ForestIntakePerchView } from './forest-intake-perch';
import { ForestClinicWaitingRoomView } from './forest-clinic-waiting-room';
import { HeightsTowSidingView } from './heights-tow-siding';
import { NightCanteenView, poseNightCanteenSeat } from './great-beyond-night-canteen';
import { HeightsNileView, hnTexture } from './heights-nile';
import { GreatBeyondView } from './great-beyond';
import { ForestSocietyView } from './forest-society';
import { RootyardView } from './forest-rootyard';
import { ROOT_CART } from '../sim/forest-rootyard';
import { buildTurnouts, railSpan, RAIL_WIDTH } from './rail-turnouts';
import { PlayerView, FrancisView, BatView, LilithView, EnemyView, Mats, Speech, npcModel, cartModel, villainModel, vulnerableStars, bossTop } from './characters';
import { RAIL_HALF_GAUGE, RAIL_HEIGHT, cartPose } from '../sim/cart';
import { Game, SimEvent } from '../sim/game';
import { legacyJankEnabled } from '../data/legacy-jank';
import { surfaceBelow } from '../sim/colliders';
import { railPos } from '../sim/rail';
import { GateDef, PropDef, YARD, BELFRY, HOLLOW } from '../sim/level';
import { rng, lerp, v3 } from '../sim/math';

interface Zone { fog: number; tint: number; near: number; far: number }
const ZONES: Record<string, Zone> = {
  si_scareground:{fog:0x564753,tint:0xf5dca6,near:55,far:195},
  si_factory:{fog:0x585b57,tint:0xe8d4a4,near:40,far:130},
  moon_casino: { fog: 0x38344b, tint: 0xf1d8c5, near: 50, far: 200 },
  gb_observatory: {fog:0x273b50,tint:0xe2d4b0,near:55,far:225},
  gb_final: {fog:0x343348,tint:0xf0c5a6,near:50,far:200},
  ck_pair: { fog: 0x859fa8, tint: 0xf4e4ba, near: 70, far: 235 },
  hn_heights: { fog: 0x809aa6, tint: 0xf0f1d9, near: 58, far: 180 },
  hn_linen: { fog: 0x706754, tint: 0xf5e3ba, near: 16, far: 80 },
  hn_nile: { fog: 0x58463d, tint: 0xf9dba5, near: 13, far: 70 },
  industrial: { fog: 0x403d36, tint: 0xf4dab3, near: 30, far: 115 },
  arena: { fog: 0x1b2a38, tint: 0xb4cfe6, near: 40, far: 200 },
  town: { fog: 0x2c2238, tint: 0xe6c0c8, near: 38, far: 190 },
  commons: { fog: 0x343729, tint: 0xe2d2a1, near: 33, far: 180 },
  pub: { fog: 0x312221, tint: 0xffc582, near: 8, far: 40 },
  wood_timber_country: { fog: 0x485c50, tint: 0xe3dbb6, near: 62, far: 245 },
  tributary: { fog: 0x334a43, tint: 0xdbe6aa, near: 27, far: 105 },
  civic: { fog: 0x303047, tint: 0xdfbbc1, near: 40, far: 172 },
  financial: { fog: 0x303447, tint: 0xc8c9a6, near: 35, far: 160 },
  office: { fog: 0x30272c, tint: 0xffe4c8, near: 9, far: 42 },
  counting: { fog: 0x302d30, tint: 0xffddb0, near: 11, far: 41 },
  attic: { fog: 0x222936, tint: 0xaac8e6, near: 8, far: 40 },
  yard: { fog: 0x1f3030, tint: 0xb4e4d4, near: 38, far: 190 },
  rail: { fog: 0x1e2446, tint: 0xbcc6f4, near: 46, far: 220 },
  works: { fog: 0x262046, tint: 0xc6baf4, near: 40, far: 200 },
  hollow: { fog: 0x3a1e32, tint: 0xf4b6c0, near: 36, far: 185 },
};
ZONES.wood_split_rock_mill = ZONES.wood_timber_country;
ZONES.ac_grove = ZONES.tributary; ZONES.ac_rootyard = ZONES.tributary;
ZONES.causeway = ZONES.arena; ZONES.belfry = ZONES.works; ZONES.terraces = ZONES.works; ZONES.threshold = ZONES.hollow;

const mk = (parts: THREE.BufferGeometry[], mat: THREE.Material) => new THREE.Mesh(merge(parts), mat);
const damp = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));
const lin = (hex: number): number[] => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };

const TITLE_PROBE = arenaAt(0, .5, 13);   // where the title screen samples its light: the arena floor

export class WorldView {
  scene = new THREE.Scene();
  private horizon = new Horizon(this.scene);
  private silhouette = new BonShadow();
  private edge = new THREE.DirectionalLight(0xffd697, 1);
  private edgeDirection = new THREE.Vector3();
  detail = true;
  mats: Mats;
  baker: Baker;
  fx = new Effects(); glows = new Glows(130); shadows = new Shadows(40);
  player: PlayerView; francis: FrancisView; bat: BatView; lilith: LilithView;
  stars: THREE.Group;
  villain: THREE.Group;
  cart: THREE.Group;
  private cartWheels: THREE.Mesh;
  private readonly activities: ActivityView;
  private readonly industrial = new IndustrialView();
  private readonly armsGrove: ArmsGroveView;
  private readonly coastKitchen: CoastKitchenView;
  private readonly dryGallery = new DryCaveGalleryView();
  private readonly sporeHouse: ForestSporeHouseView;
  private readonly tramTurnout: ForestTramTurnoutView;
  private readonly worldsEdgeGatehouse: WorldsEdgeGatehouseView;
  private readonly intakePerch: ForestIntakePerchView;
  private readonly forestClinic: ForestClinicWaitingRoomView;
  private readonly towSiding = new HeightsTowSidingView();
  private readonly nightCanteen = new NightCanteenView();
  private readonly heightsNile = new HeightsNileView();
  private readonly greatBeyond:GreatBeyondView;
  private readonly dormer: ResidenceDormerView;
  private readonly publicChamber = new DeNilePublicChamberView();
  private readonly publicAttraction = new ScaregroundPublicAttractionView();
  private readonly propStores = new ScaregroundPropStoresView();
  private readonly backstage: ScaregroundBackstageView;
  private readonly dispatchRoad: ScaregroundDispatchRoadView;
  private readonly scaregroundIndustrial:ScaregroundIndustrialView;
  private readonly moonFreight = new MoonFreightView();
  private readonly millFreight = new TimberMillFreightView();
  private readonly parcel = new DispatchParcelView();
  private readonly berthSlats = new THREE.Mesh(guestBerthSlatPair(), new THREE.MeshBasicMaterial({ vertexColors: true }));
  private readonly moonTableLevel: MoonTableLevelView;
  private readonly chairShift: MoonChairShiftView;
  private readonly lampWalk: LunarLampWalkView;
  private readonly balanceTable = new BalanceTableView();
  private readonly flameCorner = new OldFlameFightersCornerView();
  private readonly terraceRecovery: WingdingRecoveryView;
  private readonly cartActing: FrankenLineCartActing;
  private readonly canopyHouse = new ForestCanopyHouseView();
  private readonly castings = new CastingsReturnView();
  private readonly cableShop: BelfryCableShopView;
  private readonly railIndicators: RailRouteIndicatorsView;
  private readonly sightingWalk: GreatBeyondSightingWalkView;
  private readonly bookGallery = new CryptBookGalleryView();
  private readonly centralConcourse = new CentralConcourseView();
  private readonly residenceCourts: NecropolisResidenceCourtsView;
  private readonly courtHousehold: NecropolisCourtHouseholdView;
  private readonly archive = new NecropolisArchiveView();
  private readonly trayLatch = new NecropolisTrayLatchView();
  private readonly receiving: NecropolisReceivingView;
  private readonly forestSociety: ForestSocietyView;
  private readonly rootyard = new RootyardView();
  private readonly handbarrows: DeadEndHandbarrowView;
  private readonly cartwright: DeadEndCartwrightView;
  private readonly housingCourts: DeadEndHousingCourtsView;
  private readonly pubCask: DeadEndPubCaskReturnView;
  private readonly activeRevisits: DeadEndActiveRevisitView;
  private readonly neighborhood: DeadEndNeighborhoodView;
  private readonly allotment = new AllotmentFittingsView();
  private readonly stationPlatform = new DeadEndStationPlatformArt();
  private readonly luggage: DeadEndRailDiscoveryView;
  private readonly westBank: DeadEndWestBankView;
  private readonly drainComb: DrainCombView;
  private readonly afterhouse: BigFinishAfterhouseView;
  private readonly observingNight = new ObservatoryPublicNightView();
  private readonly forestField: ForestFieldKeepsakeView;
  private readonly coastalBoards: CoastHeightsPassengerBoardView;
  private readonly worksBoards: WorksPassengerBoardsView;
  private readonly peelStore: BoneAppetitPeelStoreView;
  private readonly guestLaunch: CoastGuestLaunchView;
  private readonly surfaceContact = new BonSurfaceContactView();
  private readonly millWorkActing: MillWorkActingView;
  private readonly sortingTimber = new SortingFanTimberView();
  private readonly wedgeCircuit: DeadEndCircuitView;
  private readonly ticketRoom: DeadEndTicketRoomView;
  private readonly chainYard: ChainYardView;
  private readonly spectatorWalk: DeadEndArenaReturnView;
  private readonly ticketWallet: DeadEndTicketWallet;
  private readonly slipstream = new Slipstream();
  private readonly readingSigns = new ReadingSigns();
  private readonly farScenery = new THREE.Group();
  hemi: THREE.HemisphereLight; sun: THREE.DirectionalLight; key: THREE.PointLight;
  sky: THREE.Mesh; moon: THREE.Mesh; mist: THREE.Mesh[] = []; clouds: THREE.Mesh;
  stats = { bakeMs: 0, verts: 0, bakes: 0, foliage: 0, lights: 0 };
  private statMats = new Map<string, THREE.Material>();
  private dynMats = new Map<string, THREE.Material>();
  private fogC = new THREE.Color(0x1b2a38); private tintC = new THREE.Color(0xb4cfe6); private near = 40; private far = 200;
  private readonly colorScratch = new THREE.Color();
  private probe = { sky: [0.5, 0.6, 0.7], ground: [0.2, 0.3, 0.25], sun: [0.5, 0.6, 0.7], key: { x: 0, y: 0, z: 0, r: 0, g: 0, b: 0, k: 0 } };
  private pSky = new THREE.Color(0.5, 0.6, 0.7); private pGround = new THREE.Color(0.2, 0.3, 0.25); private pSun = new THREE.Color(0.5, 0.6, 0.7);
  private spinners: Spinner[] = []; private emitters: Emitter[] = [];
  private gates: { def: GateDef; obj: THREE.Object3D }[] = [];
  private crates: { id: string; obj: THREE.Object3D }[] = [];
  private trolleyBooks?: THREE.Mesh;
  private scalePointer: THREE.Mesh;
  private blocks: { i: number; obj: THREE.Object3D }[] = [];
  private plates: { id: string; btn: THREE.Mesh; mat: THREE.MeshLambertMaterial; y: number }[] = [];
  private gongs: { id: string; flag: string; disc: THREE.Object3D; swing: number }[] = [];
  private levers: { flag: string; arm: THREE.Object3D }[] = [];
  private latches: { flag: string; obj: THREE.Mesh; mat: THREE.MeshBasicMaterial; glow: { on: number; color: number } }[] = [];
  private cps: { id: string; mat: THREE.MeshBasicMaterial; glow: { on: number; color: number } }[] = [];
  private fragMesh!: THREE.InstancedMesh; private fragIdx: number[] = [];
  private items: { i: number; obj: THREE.Object3D; glow?: { on: number; x: number; y: number; z: number } }[] = [];
  private enemies: (EnemyView | Campaign14EnemyView)[] = [];
  private npcs: { obj: THREE.Group; baseY: number; yaw: number; x: number; z: number; kind: string; name: string }[] = [];
  private crushers: { id: string; obj: THREE.Object3D; axis: string; x: number; z: number }[] = [];
  private waves: THREE.Group[] = []; private sparkDecals: THREE.Mesh[] = []; private kisses: THREE.Mesh[] = [];
  private waveCharge: THREE.Group[] = [];
  private readonly openingMark = new THREE.Group();
  private target!: THREE.Mesh; private sweepArc!: THREE.Mesh;
  private chargePath = new THREE.Group();
  private chargeLane!: THREE.Mesh;
  private chargeEnd!: THREE.Mesh;
  private chargeStop!: THREE.Mesh;
  private dashPath = new THREE.Group();
  private dashLane!: THREE.Mesh;
  private dashEnd!: THREE.Mesh;
  private dropMeshes: THREE.Mesh[] = [];
  private updraftRings: THREE.Mesh[] = [];
  private acc = 0; private steamAcc = 0; private r = rng(4242);
  private _n3 = new THREE.Vector3(0, 1, 0);
  private _m = new THREE.Matrix4(); private _q = new THREE.Quaternion(); private _e = new THREE.Euler(); private _p = new THREE.Vector3(); private _s = new THREE.Vector3();
  staticMeshes: THREE.Mesh[] = [];

  constructor(game: Game) {
    const vc = new THREE.MeshLambertMaterial({ vertexColors: true });
    const vc2 = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
    this.mats = { vc, vc2, glow };
    const L = game.level, S = this.scene;
    this.ticketWallet = new DeadEndTicketWallet(game);
    this.handbarrows = new DeadEndHandbarrowView(game);
    S.add(this.handbarrows.group);
    this.cartwright = new DeadEndCartwrightView(game);
    this.housingCourts = new DeadEndHousingCourtsView(game);
    S.add(this.cartwright.group, this.housingCourts.group);
    this.pubCask = new DeadEndPubCaskReturnView(L);
    S.add(this.pubCask.group);
    this.activeRevisits = new DeadEndActiveRevisitView(game, this.mats);
    this.chainYard = new ChainYardView(game);
    S.add(this.chainYard.group);
    this.spectatorWalk = new DeadEndArenaReturnView(L);
    this.neighborhood = new DeadEndNeighborhoodView(game);
    this.luggage = new DeadEndRailDiscoveryView();
    this.ticketRoom = new DeadEndTicketRoomView(game);
    this.westBank = new DeadEndWestBankView(game);
    this.drainComb = new DrainCombView(game.level);
    S.add(this.westBank.group, this.sortingTimber.group, this.drainComb.group);
    this.wedgeCircuit = new DeadEndCircuitView(game);
    S.add(this.stationPlatform.group, this.allotment.group);
    S.add(this.neighborhood.group, this.luggage.group, this.ticketRoom.group, this.wedgeCircuit.group);
    S.add(new DeadEndArenaView(L).group, this.ticketWallet.mesh, this.activeRevisits.group, this.spectatorWalk.group);
    this.activities = new ActivityView(game);
    this.greatBeyond=new GreatBeyondView(game);S.add(this.greatBeyond.group);
    this.afterhouse = new BigFinishAfterhouseView(L);
    S.add(this.afterhouse.group, this.observingNight.group);
    this.forestField = new ForestFieldKeepsakeView(L);
    S.add(this.forestField.group, new FrankenLineKeepsakeView(L).group);
    this.peelStore = new BoneAppetitPeelStoreView(L);
    S.add(this.peelStore.group);
    this.guestLaunch = new CoastGuestLaunchView(L);
    this.coastalBoards = new CoastHeightsPassengerBoardView(L);
    this.worksBoards = new WorksPassengerBoardsView(L);
    S.add(this.guestLaunch.group, this.coastalBoards.group, this.worksBoards.group);
    this.dormer = new ResidenceDormerView(L);
    S.add(this.dormer.group);
    this.backstage = new ScaregroundBackstageView(L);
    S.add(this.publicAttraction.group, this.publicChamber.group, this.backstage.group, this.propStores.group, buildHeightsDescentCaveView(L));
    this.dispatchRoad = new ScaregroundDispatchRoadView(L);
    S.add(this.dispatchRoad.group);
    this.scaregroundIndustrial=new ScaregroundIndustrialView(game);S.add(this.scaregroundIndustrial.group);
    S.add(this.activities.group, this.farScenery);
    this.coastKitchen = new CoastKitchenView(game);
    S.add(this.industrial.group, this.coastKitchen.group, this.heightsNile.group);
    S.add(this.towSiding.group, this.nightCanteen.group);
    this.sporeHouse = new ForestSporeHouseView(L);
    this.tramTurnout = new ForestTramTurnoutView(game);
    S.add(this.sporeHouse.group, this.tramTurnout.group);
    this.worldsEdgeGatehouse = new WorldsEdgeGatehouseView(L);
    S.add(this.worldsEdgeGatehouse.group);
    this.intakePerch = new ForestIntakePerchView(L);
    S.add(this.intakePerch.group);
    this.forestClinic = new ForestClinicWaitingRoomView(L);
    S.add(this.dryGallery.group, this.forestClinic.group);
    this.armsGrove = new ArmsGroveView(game); S.add(this.armsGrove.group);
    this.lampWalk = new LunarLampWalkView(game);
    this.moonTableLevel = new MoonTableLevelView(game);
    S.add(this.moonTableLevel.group);
    this.chairShift = new MoonChairShiftView(game, this.mats);
    S.add(this.chairShift.group);
    S.add(this.lampWalk.group, this.balanceTable.group, this.moonFreight.group, this.millFreight.group, this.parcel.group);
    S.add(this.archive.group, this.trayLatch.group);
    this.railIndicators = new RailRouteIndicatorsView(L);
    this.millWorkActing = new MillWorkActingView(L);
    S.add(new RailLandscapeView(L).group, this.millWorkActing.group);
    this.cableShop = new BelfryCableShopView(L);
    S.add(this.cableShop.group, this.castings.group, this.canopyHouse.group);
    this.terraceRecovery = new WingdingRecoveryView(L);
    S.add(this.flameCorner.group, this.terraceRecovery.group);
    this.sightingWalk = new GreatBeyondSightingWalkView(L);
    S.add(this.railIndicators.group, this.sightingWalk.group, this.bookGallery.group);
    this.residenceCourts = new NecropolisResidenceCourtsView(L);
    this.courtHousehold = new NecropolisCourtHouseholdView(L);
    S.add(this.centralConcourse.group, this.residenceCourts.group, this.courtHousehold.group);
    this.receiving = new NecropolisReceivingView(game); S.add(this.receiving.group);
    this.forestSociety = new ForestSocietyView(game); S.add(this.forestSociety.group, this.rootyard.group);
    const t0 = performance.now();

    // lights for characters and moving objects only (the world itself is baked and unlit)
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x444444, Math.PI);
    this.sun = new THREE.DirectionalLight(0xffffff, Math.PI); this.sun.position.set(MOON_DIR[0] * 60, MOON_DIR[1] * 60, MOON_DIR[2] * 60);
    this.key = new THREE.PointLight(0xffaa55, 0, 0, 0);
    S.add(this.hemi, this.sun, this.key, this.edge, this.silhouette.mesh, this.slipstream.mesh);
    S.fog = new THREE.Fog(0x1b2a38, 40, 200);
    S.background = this.fogC;

    // sky: painted panorama, moon, drifting cloud deck, and a sea of mist under the islands
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 16), new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, fog: false, depthWrite: false }));
    this.sky.renderOrder = -10; this.sky.frustumCulled = false; S.add(this.sky);
    this.moon = new THREE.Mesh(new THREE.PlaneGeometry(92, 92), new THREE.MeshBasicMaterial({ map: moonTexture(), transparent: true, fog: false, depthWrite: false }));
    this.moon.renderOrder = -8; this.moon.frustumCulled = false; S.add(this.moon);
    const mistTex = mistTexture();
    const layer = (y: number, size: number, rep: number, opacity: number, order: number) => {
      const g = new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2);
      const uv = g.getAttribute('uv') as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * rep, uv.getY(i) * rep);
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: mistTex, color: 0x1b2a38, transparent: true, opacity, depthWrite: false }));
      m.position.y = y; m.renderOrder = order; m.frustumCulled = false; S.add(m); return m;
    };
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1b2a38 }));
    floor.position.y = -17; floor.frustumCulled = false; S.add(floor); this.mist.push(floor);
    this.mist.push(layer(-13.2, 1200, 10, 0.85, 1), layer(-10.4, 1200, 7, 0.5, 1));
    this.clouds = layer(118, 1600, 5, 0.32, -7); (this.clouds.material as THREE.MeshBasicMaterial).fog = false; (this.clouds.material as THREE.MeshBasicMaterial).side = THREE.DoubleSide;

    // ── static world: geometry first, then lights, then one bake ──
    this.baker = new Baker(L.colliders);
    const b = new Batcher();
    for (const c of L.colliders) b.addCollider(c);
    const glowDefs: Glow[] = [];
    const ctx: PropCtx = { b, signs: this.readingSigns, scene: S, glows: glowDefs, spinners: this.spinners, emitters: this.emitters, vcMat: vc };
    for (const p of L.props) { if (p.type === 'puddle') this.buildPuddle(p); else buildProp(ctx, p); }
    this.buildRail(b, game, ctx);
    this.farScenery.add(arenaSkyline());
    for (const h of L.hazards) {
      if (h.kind !== 'steam') continue;
      b.add('vc', merge([at(cyl(0.18, 0.24, 0.5, 6, C.copper), 0, -h.half.y + 0.1, -h.half.z - 0.2, 0.4), at(cyl(0.18, 0.24, 0.5, 6, C.copper), 0, -h.half.y + 0.1, h.half.z + 0.2, -0.4),
        at(box(0.7, 0.05, h.half.z * 2, 0x2a2940), 0, -h.half.y - 0.37, 0)]), h.pos.x, h.pos.y, h.pos.z, 0, 1);
    }
    const lights: BakeLight[] = moodLights();
    for (const g of glowDefs) { const c = lin(g.color), k = 0.95; lights.push({ x: g.x, y: g.y, z: g.z, r: c[0] * k, g: c[1] * k, b: c[2] * k, radius: Math.max(4, g.size * 2.5) }); }
    buildSkirts(L, b);
    dressWorld(L, b, lights);
    this.baker.setLights(lights);
    this.stats.foliage = scatterFoliage(L, b, this.baker);
    hangVines(L, b);
    this.staticMeshes = b.build(k => this.staticMat(k), this.baker);
    this.baker.releaseCache();
    for (const m of this.staticMeshes) S.add(m);
    for (const g of glowDefs) this.glows.add(g.x, g.y, g.z, g.color, g.size, g.flicker);
    this.stats.bakeMs = Math.round(performance.now() - t0); this.stats.verts = b.verts; this.stats.bakes = this.baker.bakes; this.stats.lights = lights.length;

    // ── dynamic views ──
    for (const g of L.gates) { const obj = this.gateView(g); S.add(obj); this.gates.push({ def: g, obj }); }
    for (const c of L.crates) {
      let obj: THREE.Object3D;
      const hx = c.col.h.x, hy = c.col.h.y;
      if (c.kind === 'crate') obj = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, hy * 2, hx * 2), this.dynMat('crate'));
      else if (c.kind === 'rubble') {
        const parts: THREE.BufferGeometry[] = [];
        for (let i = 0; i < 6; i++) parts.push(at(new THREE.DodecahedronGeometry(0.42 + this.r() * 0.22, 0), (this.r() - 0.5) * 0.6, -hy + 0.3 + i * 0.2, (this.r() - 0.5) * 0.6, this.r() * 3, this.r() * 3, this.r(), 1, 0.8, 1));
        obj = new THREE.Mesh(merge(parts), this.dynMat('rubble'));
      } else {
        const g = new THREE.Group(); g.add(new THREE.Mesh(at(new THREE.IcosahedronGeometry(hx * 1.05, 1), 0, 0, 0, 0, 0, 0, 1, 0.9, 1), this.dynMat('bramble')));
        const th: THREE.BufferGeometry[] = [];
        for (let i = 0; i < 18; i++) { const a = this.r() * 6.28, e = (this.r() - 0.3) * 1.4; th.push(at(cone(0.07, 0.5, 4, 0x8a6444, 0x34442a), Math.cos(a) * Math.cos(e) * hx, Math.sin(e) * hy, Math.sin(a) * Math.cos(e) * hx, Math.PI / 2 - e, -a + Math.PI / 2, 0)); }
        g.add(mk(th, vc)); obj = g;
      }
      obj.position.set(c.home.x, c.home.y, c.home.z); S.add(obj); this.crates.push({ id: c.id, obj });
    }
    const scale = bookScale(vc);
    scale.dial.position.set(498, 3.12, 344.35);
    S.add(scale.dial);
    this.scalePointer = scale.pointer;
    L.blocks.forEach((block, i) => {
      if (block.id === ROOT_CART) return;
      let obj: THREE.Mesh;
      if (block.id === TROLLEY) {
        const trolley = bookTrolley(vc);
        obj = trolley.obj;
        this.trolleyBooks = trolley.books;
      } else if (block.id === RETURNED_POST_CRATE) {
        obj = mk([
          box(1.17, 1.17, 1.17, 0x936849),
          ...[-.38, .38].map(x => at(box(.09, 1.2, 1.2, 0x6b584a), x)),
          at(box(.42, .29, .018, 0xe7cf9b), 0, .1, .59),
        ], vc);
      } else if (block.id === MILL_COUNTERWEIGHT) {
        obj = mk([
          ...[-.4, 0, .4].map(y => at(box(1.18, .36, 1.16, 0x54606a), 0, y)),
          at(box(.21, 1.2, 1.19, 0xb69454), 0),
        ], vc);
      } else obj = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.2), this.dynMat('block'));
      S.add(obj);
      this.blocks.push({ i, obj });
    });
    for (const pl of L.plates) {
      S.add(this.place(mk([at(cyl(pl.r, pl.r + 0.12, 0.1, 16, 0x565a68), 0, 0.05, 0), at(torus(pl.r * 0.92, 0.05, 0xb26c3c, Math.PI * 2, 4, 16), 0, 0.1, 0, Math.PI / 2)], vc), pl.pos.x, pl.pos.y, pl.pos.z));
      const mat = new THREE.MeshLambertMaterial({ color: 0xc23a3a });
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(pl.r * 0.78, pl.r * 0.82, 0.16, 16), mat);
      btn.position.set(pl.pos.x, pl.pos.y + 0.14, pl.pos.z); S.add(btn);
      this.plates.push({ id: pl.id, btn, mat, y: pl.pos.y });
    }
    for (const g of L.gongs) {
      const frameM = mk([at(cyl(0.07, 0.09, 2.2, 6, C.dwood), 0, 0, -0.95), at(cyl(0.07, 0.09, 2.2, 6, C.dwood), 0, 0, 0.95), at(box(0.14, 0.14, 2.2, C.dwood), 0, 1.1, 0)], vc);
      const disc = mk([at(cyl(0.72, 0.72, 0.07, 16, C.gold, 0x9a7020), 0, -0.85, 0, 0, 0, Math.PI / 2), at(cyl(0.2, 0.2, 0.1, 8, 0xf2d27a), 0, -0.85, 0, 0, 0, Math.PI / 2),
        at(cyl(0.015, 0.015, 0.3, 3, C.iron), 0, -0.1, -0.4), at(cyl(0.015, 0.015, 0.3, 3, C.iron), 0, -0.1, 0.4)], vc);
      disc.position.y = 1.1;
      const grp = new THREE.Group(); grp.add(frameM, disc); grp.position.set(g.pos.x, g.pos.y, g.pos.z); grp.rotation.y = g.yaw + Math.PI / 2; S.add(grp);
      this.gongs.push({ id: g.id, flag: g.flag, disc, swing: 0 });
    }
    for (const l of L.levers) {
      const arm = new THREE.Group(); arm.add(mk([at(cyl(0.04, 0.05, 1.0, 5, 0x9aa0a8), 0, 0.5, 0), at(sph(0.12, C.red, 0x7a2020), 0, 1.02, 0)], vc)); arm.position.y = 0.55;
      const grp = new THREE.Group(); grp.add(mk([at(box(0.5, 0.55, 0.36, 0x565a68), 0, 0.28, 0), at(box(0.56, 0.08, 0.42, C.copper), 0, 0.55, 0)], vc), arm);
      grp.position.set(l.pos.x, l.pos.y, l.pos.z); grp.rotation.y = l.yaw; S.add(grp);
      this.levers.push({ flag: l.flag, arm });
    }
    for (const l of L.latches) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xff5a8a });
      const obj = new THREE.Mesh(merge([at(new THREE.SphereGeometry(0.26, 10, 8), -0.17, 0.1, 0), at(new THREE.SphereGeometry(0.26, 10, 8), 0.17, 0.1, 0), at(new THREE.ConeGeometry(0.4, 0.55, 4), 0, -0.28, 0, Math.PI, Math.PI / 4, 0, 1, 1, 0.6)]), mat);
      obj.position.set(l.pos.x, l.pos.y, l.pos.z); obj.rotation.y = Math.PI / 2; S.add(obj);
      this.latches.push({ flag: l.flag, obj, mat, glow: this.glows.add(l.pos.x, l.pos.y, l.pos.z, 0xff5a8a, 2.4, 0.5) });
    }
    for (const cp of L.checkpoints) {
      if (cp.id === 'cp_spawn') continue;
      const mat = new THREE.MeshBasicMaterial({ color: 0x445066 });
      const grp = new THREE.Group();
      grp.add(mk([at(cyl(0.3, 0.4, 0.2, 8, C.dstone), 0, 0.1, 0), at(cyl(0.06, 0.08, 1.9, 6, C.bone, 0xb9ad8c), 0, 1.1, 0), at(sph(0.1, C.bone), 0, 2.08, -0.07), at(sph(0.1, C.bone), 0, 2.08, 0.07),
        at(box(0.06, 0.06, 0.7, C.bone), 0, 1.75, 0.3), at(cyl(0.012, 0.012, 0.3, 3, 0x9aa0a8), 0, 1.58, 0.58)], vc));
      const lan = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.26), mat); lan.position.set(0, 1.32, 0.58); grp.add(lan);
      const ox = Math.cos(cp.yaw) * 1.25, oz = -Math.sin(cp.yaw) * 1.25;
      grp.position.set(cp.pos.x + ox, cp.pos.y, cp.pos.z + oz); grp.rotation.y = cp.yaw; S.add(grp);
      const lx = cp.pos.x + ox + Math.sin(cp.yaw) * 0.58, lz = cp.pos.z + oz + Math.cos(cp.yaw) * 0.58;
      const glow2 = this.glows.add(lx, cp.pos.y + 1.32, lz, 0x7dffb0, 2.6, 0.3); glow2.on = 0;
      this.cps.push({ id: cp.id, mat, glow: glow2 });
    }
    // pickups
    const fragGeo = merge([at(cyl(0.045, 0.045, 0.3, 6, 0xfff9da, 0xc49d76), 0, 0, 0, 0, 0, -0.6), at(sph(0.07, C.bone, 0xc9bf9c, 6, 5), 0.085, 0.125, 0), at(sph(0.07, C.bone, 0xc9bf9c, 6, 5), -0.085, -0.125, 0),
      at(sph(0.06, C.bone, 0xc9bf9c, 6, 5), 0.12, 0.07, 0), at(sph(0.06, C.bone, 0xc9bf9c, 6, 5), -0.12, -0.07, 0)]);
    game.pickups.forEach((pk, i) => { if (pk.def.type === 'fragment') this.fragIdx.push(i); });
    this.fragMesh = new THREE.InstancedMesh(fragGeo, glow, this.fragIdx.length);
    this.fragMesh.frustumCulled = false; this.fragMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); S.add(this.fragMesh);
    game.pickups.forEach((pk, i) => {
      if (pk.def.type === 'fragment') return;
      const obj = this.itemView(pk.def.type, pk.def.id, pk.def.ref);
      S.add(obj);
      const it: { i: number; obj: THREE.Object3D; glow?: { on: number; x: number; y: number; z: number } } = { i, obj };
      if (pk.def.type !== 'memo') it.glow = this.glows.add(pk.pos.x, pk.pos.y, pk.pos.z, pk.def.type === 'funny' ? 0xffd04a : 0xfff0c0, 2.6, 0.4);
      this.items.push(it);
    });
    for (let i = 0; i < 6; i++) { const m = mk([at(torus(0.22, 0.05, 0xfff4d0, Math.PI * 1.2, 4, 8), 0, 0, 0)], glow); m.visible = false; S.add(m); this.dropMeshes.push(m); }
    for (const e of game.enemies) {
      const kind = campaign14EnemyKind(e.def.id);
      const view = kind ? new Campaign14EnemyView(kind, this.mats) : new EnemyView(e.def.kind, this.mats);
      S.add(view.root); this.enemies.push(view);
    }
    for (const n of L.npcs) {
      if (ForestSocietyView.ownsNpc(n.id) || RootyardView.ownsNpc(n.id)) continue;
      const obj = npcModel(n.kind, this.mats);
      const baseY = n.pos.y + (n.kind === 'vampire' ? 0.12 : 0);
      obj.position.set(n.pos.x, baseY, n.pos.z); obj.rotation.y = n.yaw; S.add(obj);
      this.npcs.push({ obj, baseY, yaw: n.yaw, x: n.pos.x, z: n.pos.z, kind: n.kind, name: n.name });
    }
    for (const h of L.hazards) {
      if (h.kind !== 'crusher') continue;
      const obj = new THREE.Group();
      obj.add(new THREE.Mesh(new THREE.BoxGeometry(h.half.x * 2, h.half.y * 2, h.half.z * 2), this.dynMat('iron')));
      obj.add(new THREE.Mesh(new THREE.BoxGeometry(h.half.x * 2.04, 0.3, h.half.z * 2.04).translate(0, h.half.y - 0.15, 0), this.dynMat('hazard')));
      obj.add(new THREE.Mesh(new THREE.BoxGeometry(h.half.x * 2.04, 0.3, h.half.z * 2.04).translate(0, -h.half.y + 0.15, 0), this.dynMat('hazard')));
      obj.add(mk([at(cyl(0.16, 0.16, 3.4, 8, 0x9aa0a8), 0, 0, -h.half.z - 1.7, Math.PI / 2)], vc));
      obj.position.set(h.pos.x, h.pos.y, h.pos.z); S.add(obj);
      this.crushers.push({ id: h.id, obj, axis: h.axis ?? 'z', x: h.pos.x, z: h.pos.z });
    }
    for (const u of L.updrafts) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(u.r * 0.7, u.r, 18).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide }));
      ring.position.set(u.pos.x, u.pos.y + 0.06, u.pos.z); S.add(ring); this.updraftRings.push(ring);
    }

    // characters
    // A narrow satin highlight on the hero, including all of his moving joints.
    const enamel = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x574733, shininess: 24 });
    const membrane = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x39344d, shininess: 16, side: THREE.DoubleSide });
    this.player = new PlayerView({vc: enamel, vc2: membrane, glow}); S.add(this.player.root);
    this.berthSlats.rotation.set(.16, 0, .92);
    this.berthSlats.visible = false;
    this.player.root.add(this.berthSlats);
    this.francis = new FrancisView(this.mats); this.bat = new BatView(this.mats); this.lilith = new LilithView(this.mats);
    S.add(this.francis.root, this.bat.root, this.lilith.root);
    this.stars = vulnerableStars(this.mats); this.stars.visible = false; S.add(this.stars);
    this.villain = villainModel(this.mats); this.villain.visible = false; S.add(this.villain);
    const cartArt = cartModel(this.mats);
    const { cart, wheels } = cartArt;
    this.cartActing = new FrankenLineCartActing(cartArt);
    this.cart = cart; this.cartWheels = wheels; S.add(this.cart);

    // Two contracting charges announce the two pending pulses, not a safe zone.
    for (let i = 0; i < 2; i++) {
      const charge = new THREE.Group();
      const outline = new THREE.Mesh(new THREE.RingGeometry(.76, 1.08, 48).rotateX(-Math.PI/2),
        new THREE.MeshBasicMaterial({color:0x17121c,side:THREE.DoubleSide,depthWrite:false}));
      const face = new THREE.Mesh(new THREE.RingGeometry(.83, 1, 48).rotateX(-Math.PI/2),
        new THREE.MeshBasicMaterial({color:i===0?0xff7aa8:0xffe6cf,side:THREE.DoubleSide,depthWrite:false}));
      face.position.y=.012;charge.add(outline,face);charge.visible=false;S.add(charge);this.waveCharge.push(charge);
    }
    // boss telegraph helpers
    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.55, 48, 1, true), mat));
      const flat = new THREE.Mesh(new THREE.RingGeometry(0.93, 1.0, 48).rotateX(-Math.PI / 2), mat); flat.position.y = -0.24; g.add(flat);
      g.visible = false; S.add(g); this.waves.push(g);
    }
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.0, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb04a, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
      m.visible = false; S.add(m); this.sparkDecals.push(m);
    }
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(merge([at(new THREE.SphereGeometry(0.2, 8, 6), -0.13, 0.08, 0), at(new THREE.SphereGeometry(0.2, 8, 6), 0.13, 0.08, 0), at(new THREE.ConeGeometry(0.31, 0.42, 4), 0, -0.2, 0, Math.PI, Math.PI / 4, 0, 1, 1, 0.6)]),
        new THREE.MeshBasicMaterial({ color: 0xff5a8a }));
      const lipRing = new THREE.Mesh(new THREE.TorusGeometry(.44, .055, 5, 14),
        new THREE.MeshBasicMaterial({ color: 0xffefb8 }));
      lipRing.visible = false; m.add(lipRing);
      m.visible = false; S.add(m); this.kisses.push(m);
    }
    this.target = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.0, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7dffff, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
    this.target.visible = false; S.add(this.target);
    // Two boot prints mark openings. A forward bar gives the blink footprint its bearing.
    const chalk = new THREE.MeshBasicMaterial({ color: 0xe5f1b7 });
    for (const side of [-1, 1]) {
      const print = new THREE.Mesh(new THREE.BoxGeometry(.23, .035, .64), chalk);
      print.position.set(side * .27, 0, side * .12); this.openingMark.add(print);
    }
    const bearing = new THREE.Mesh(new THREE.BoxGeometry(.11, .035, 1.1), chalk);
    bearing.position.z = .68; this.openingMark.add(bearing);
    this.openingMark.visible = false; S.add(this.openingMark);
    const chargePaint = new THREE.MeshBasicMaterial({ color: 0xec8652, transparent: true, opacity: 0.48, depthWrite: false });
    this.chargeLane = new THREE.Mesh(new THREE.PlaneGeometry(2, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), chargePaint);
    this.chargeEnd = new THREE.Mesh(new THREE.CircleGeometry(1, 10, Math.PI, Math.PI).rotateX(-Math.PI / 2), chargePaint);
    this.chargeStop = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.18).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffe5a4 }));
    const chargeHeel = new THREE.Mesh(new THREE.CircleGeometry(1, 10, 0, Math.PI).rotateX(-Math.PI / 2), chargePaint);
    chargeHeel.scale.setScalar(game.bosses.francis.chargeReach);
    this.chargePath.add(chargeHeel, this.chargeLane, this.chargeEnd, this.chargeStop);
    this.chargePath.visible = false; S.add(this.chargePath);
    this.sweepArc = new THREE.Mesh(new THREE.RingGeometry(0.6, LILITH_SWEEP.reach, 24, 1, Math.PI / 2 - LILITH_SWEEP.halfAngle, LILITH_SWEEP.halfAngle * 2).rotateX(Math.PI / 2) /* centred on +Z, her forward: it used to lie behind her */, new THREE.MeshBasicMaterial({ color: 0xff5a8a, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }));
    this.sweepArc.visible = false; S.add(this.sweepArc);
    // Lilith's blink dash is a straight rush, so it gets a lane like Francis's charge instead of the sweep arc.
    const dashPaint = new THREE.MeshBasicMaterial({ color: 0xff5a8a, transparent: true, opacity: 0.4, depthWrite: false });
    this.dashLane = new THREE.Mesh(new THREE.PlaneGeometry(2, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), dashPaint);
    this.dashEnd = new THREE.Mesh(new THREE.CircleGeometry(1, 10, Math.PI, Math.PI).rotateX(-Math.PI / 2), dashPaint);
    const dashHeel = new THREE.Mesh(new THREE.CircleGeometry(1, 10, 0, Math.PI).rotateX(-Math.PI / 2), dashPaint);
    dashHeel.scale.setScalar(game.bosses.lilith.dashReach);
    this.dashPath.add(dashHeel, this.dashLane, this.dashEnd);
    this.dashPath.visible = false; S.add(this.dashPath);

    S.add(this.surfaceContact.group, this.shadows.mesh, this.glows.mesh, this.fx.group);
  }

  private place<T extends THREE.Object3D>(o: T, x: number, y: number, z: number, ry = 0): T { o.position.set(x, y, z); o.rotation.y = ry; return o; }

  /** Unlit, baked materials for the static world. */
  private staticMat(key: string): THREE.Material {
    let m = this.statMats.get(key);
    if (!m) {
      if (key === 'vc' || key === 'glow') m = new THREE.MeshBasicMaterial({ vertexColors: true });
      else if (key === 'foliage') m = new THREE.MeshBasicMaterial({ map: foliageTexture(), vertexColors: true, alphaTest: 0.5, side: THREE.DoubleSide });
      else m = new THREE.MeshBasicMaterial({ map: coastTexture(key) ?? heightsMaterialTexture(key) ?? hnTexture(key) ?? sortingFanTexture(key) ?? worldTexture(key), vertexColors: true });
      this.statMats.set(key, m);
    }
    return m;
  }
  /** Lit, textured materials for things that move. */
  private dynMat(key: string): THREE.Material {
    let m = this.dynMats.get(key);
    if (!m) { m = new THREE.MeshLambertMaterial({ map: worldTexture(key) }); this.dynMats.set(key, m); }
    return m;
  }

  private gateView(g: GateDef): THREE.Object3D {
    const grp = new THREE.Group();
    const ir = 0x565a68, parts: THREE.BufferGeometry[] = [];
    const bars = (w: number, h: number, x: number, z: number, alongZ: boolean) => {
      const n = Math.max(2, Math.round(w / 0.42));
      for (let i = 0; i <= n; i++) {
        const d = -w / 2 + (i / n) * w;
        parts.push(at(cyl(0.05, 0.05, h, 6, ir, 0x2e3038), x + (alongZ ? 0 : d), h / 2, z + (alongZ ? d : 0)));
        if (g.style === 'portcullis') parts.push(at(cone(0.08, 0.22, 4, ir), x + (alongZ ? 0 : d), 0.05, z + (alongZ ? d : 0), Math.PI));
        else parts.push(at(cone(0.07, 0.2, 4, 0xb26c3c), x + (alongZ ? 0 : d), h + 0.08, z + (alongZ ? d : 0)));
      }
      for (const f of [0.2, 0.55, 0.88]) parts.push(at(box(alongZ ? 0.1 : w + 0.1, 0.1, alongZ ? w + 0.1 : 0.1, ir, 0x2e3038), x, h * f, z));
    };
    if (g.style === 'cage') {
      bars(2.2, 2.2, 0, -1.1, false); bars(2.2, 2.2, 0, 1.1, false); bars(2.2, 2.2, -1.1, 0, true); bars(2.2, 2.2, 1.1, 0, true);
      parts.push(at(box(2.4, 0.1, 2.4, ir), 0, 2.25, 0));
    } else bars(g.w, g.h, 0, 0, true);
    grp.add(mk(parts, this.mats.vc));
    if (g.style === 'heartgate') grp.add(mk([at(sph(0.42, 0xff5a8a, 0xc02a5a), 0.02, g.h * 0.6, -0.27), at(sph(0.42, 0xff5a8a, 0xc02a5a), 0.02, g.h * 0.6, 0.27), at(cone(0.62, 0.8, 4, 0xff5a8a, 0xc02a5a), 0.02, g.h * 0.6 - 0.55, 0, Math.PI, 0, 0, 0.5, 1, 1)], this.mats.glow));
    if (g.style === 'funnygate') grp.add(mk([at(cyl(0.07, 0.07, 0.8, 6, 0xffd04a), 0, g.h * 0.55, -0.6, 0.6), at(cyl(0.07, 0.07, 0.8, 6, 0xffd04a), 0, g.h * 0.55, 0.6, -0.6),
      at(sph(0.11, 0xffd04a), 0, g.h * 0.55 + 0.33, -0.83), at(sph(0.11, 0xffd04a), 0, g.h * 0.55 - 0.33, -0.37), at(sph(0.11, 0xffd04a), 0, g.h * 0.55 + 0.33, 0.83), at(sph(0.11, 0xffd04a), 0, g.h * 0.55 - 0.33, 0.37)], this.mats.glow));
    grp.position.set(g.pos.x, g.pos.y, g.pos.z); grp.rotation.y = g.yaw;
    return grp;
  }

  private itemView(type: string, id: string, ref?: string): THREE.Object3D {
    const { vc, glow } = this.mats;
    if (type === 'funny') return mk([at(cyl(0.07, 0.07, 0.62, 8, 0xffd04a, 0xd99a20), 0, 0, 0, 0, 0, 0.5), at(sph(0.12, 0xffe27a, 0xd99a20, 8, 6), 0.2, 0.27, 0), at(sph(0.12, 0xffe27a, 0xd99a20, 8, 6), 0.1, 0.33, 0),
      at(sph(0.12, 0xffe27a, 0xd99a20, 8, 6), -0.2, -0.27, 0), at(sph(0.12, 0xffe27a, 0xd99a20, 8, 6), -0.1, -0.33, 0)], glow);
    if (type === 'upgrade') return mk([at(torus(0.34, 0.06, 0xfff4d0, Math.PI * 1.15, 6, 12), 0, 0, 0), at(sph(0.08, 0xfff4d0), 0.34, 0, 0)], glow);
    if (type === 'memo') {
      if (id === FRANKEN_LINE_KEEPSAKE_ID) return buildFrankenLineKeepsakePickup(vc);
      if (id === COAST_SHELF_KEEPSAKE_MEMO.id) return coastShelfKeepsakePickup(vc);
      if (id === 'memo_lunchbox') return mk([at(box(0.55, 0.34, 0.3, 0xb83a3a, 0x7a2222), 0, 0, 0), at(torus(0.12, 0.025, 0x9aa0a8, Math.PI, 4, 6), 0, 0.17, 0), at(box(0.3, 0.18, 0.02, 0xe6dcb8), 0, 0, 0.16), at(box(0.12, 0.08, 0.03, 0x8a5a3a), 0, 0, 0.17)], vc);
      return mk([at(box(0.5, 0.64, 0.03, C.paper, 0xc9bd92), 0, 0, 0, 0.2, 0, 0.1), at(box(0.34, 0.04, 0.04, 0x3a3340), 0, 0.18, 0.02, 0.2, 0, 0.1), at(box(0.34, 0.03, 0.04, 0x6a6a78), 0, 0.05, 0.02, 0.2, 0, 0.1), at(box(0.3, 0.03, 0.04, 0x6a6a78), -0.02, -0.06, 0.02, 0.2, 0, 0.1)], vc);
    }
    if (ref === 'arms') return armsPickup(vc);
    if (ref === 'sword') {
      const steel = 0xd3dbe6;
      const m = mk([at(cone(0.075, 1.15, 4, steel, 0x8f9aab), 0, -0.4, 0, Math.PI, 0, 0, 1, 1, 0.28), at(box(0.38, 0.07, 0.08, C.gold, 0x8a6424), 0, 0.2, 0),
        at(cyl(0.035, 0.04, 0.32, 6, 0x5a2a1a), 0, 0.38, 0), at(sph(0.07, C.gold), 0, 0.57, 0)], vc);
      m.rotation.z = 0.5;
      return m;
    }
    return mk([0, 1, 2].map(i => at(cyl(0.13, 0.14, 0.12, 8, C.bone, 0xb9ad8c), 0, -0.17 + i * 0.17, 0)).concat([at(box(0.08, 0.5, 0.06, C.bone), 0, 0, -0.14)]), vc);
  }

  private buildPuddle(p: PropDef) {
    // The one deliberately high-fidelity thing in the game.
    const cv = document.createElement('canvas'); cv.width = cv.height = 512;
    const c = cv.getContext('2d')!;
    const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#0a0d2a'); g.addColorStop(0.6, '#2a2f6a'); g.addColorStop(1, '#6a4a7a');
    c.fillStyle = g; c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.7})`; c.fillRect(Math.random() * 512, Math.random() * 380, 1.6, 1.6); }
    const mg = c.createRadialGradient(330, 170, 6, 330, 170, 90); mg.addColorStop(0, 'rgba(255,246,210,1)'); mg.addColorStop(0.42, 'rgba(255,246,210,1)'); mg.addColorStop(0.46, 'rgba(255,240,190,0.35)'); mg.addColorStop(1, 'rgba(255,240,190,0)');
    c.fillStyle = mg; c.fillRect(200, 40, 260, 260);
    c.fillStyle = '#120e1c'; c.beginPath(); c.moveTo(0, 512); c.lineTo(0, 400); c.lineTo(70, 350); c.lineTo(140, 400); c.lineTo(140, 440); c.lineTo(200, 440); c.lineTo(200, 380); c.lineTo(230, 330); c.lineTo(260, 380); c.lineTo(260, 512); c.fill();
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.CircleGeometry(1.7, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex, fog: false }));
    m.position.set(p.x, p.y, p.z); m.scale.set(1.15, 1, 0.8); this.scene.add(m);
    const rim = new THREE.Mesh(new THREE.RingGeometry(1.66, 1.82, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2a2530 }));
    rim.position.set(p.x, p.y + 0.004, p.z); rim.scale.set(1.15, 1, 0.8); this.scene.add(rim);
    this.emitters.push({ x: p.x, y: p.y + 0.1, z: p.z, kind: 'glint', rate: 1.6, acc: 0 });
  }

  private buildRail(b: Batcher, game: Game, ctx: PropCtx) {
    const rail = game.level.rail, p0 = { x: 0, y: 0, z: 0 }, p1 = { x: 0, y: 0, z: 0 };
    const t0 = v3(), t1 = v3();
    const turnouts = buildTurnouts(rail);
    for (const turnout of turnouts) b.add('vc', turnout.geometry, turnout.centre.x, turnout.centre.y, turnout.centre.z, 0, 1);
    for (const seg of Object.values(rail.segs)) {
      // The cart's axle spacing extends beyond a station's stopping point.
      const [start, end] = railSpan(rail, turnouts, seg.id);
      const sample = (s: number, p: typeof p0, t: typeof t0) => {
        const at = Math.min(seg.length, Math.max(0, s));
        railPos(seg, at, p, t);
        p.x += (s - at) * t.x; p.y += (s - at) * t.y; p.z += (s - at) * t.z;
      };
      const stepLen = 0.7; let sleeper = 0;
      for (let s = start; s < end; s += stepLen) {
        sample(s, p0, t0); sample(Math.min(end, s + stepLen), p1, t1);
        const dx = p1.x - p0.x, dy = p1.y - p0.y, dz = p1.z - p0.z, lh = Math.hypot(dx, dz), len = Math.hypot(lh, dy);
        if (len < 0.01) continue;
        const yaw = Math.atan2(dx, dz), pitch = -Math.atan2(dy, lh);
        // Adjacent slices share the same cross section. The old overlapping boxes put two top
        // faces on the same plane along straight runs, and left seams on sharper bends.
        const a = Math.hypot(t0.x, t0.z) || 1, d = Math.hypot(t1.x, t1.z) || 1;
        const rails = [-RAIL_HALF_GAUGE, RAIL_HALF_GAUGE].map(side => {
          const piece = box(RAIL_WIDTH, RAIL_HEIGHT, 1, 0xa8aebc, 0x565a68);
          const pos = piece.getAttribute('position');
          for (let i = 0; i < pos.count; i++) {
            const end = pos.getZ(i) > 0;
            const offset = side + pos.getX(i), height = pos.getY(i);
            const p = end ? p1 : p0, t = end ? t1 : t0, h = end ? d : a;
            pos.setXYZ(i, (p.x - p0.x) + t.z / h * offset, (p.y - p0.y) + height, (p.z - p0.z) - t.x / h * offset);
          }
          piece.computeVertexNormals();
          return piece;
        });
        b.add('vc', merge(rails), p0.x, p0.y, p0.z, 0, 1);
        if (sleeper++ % 2 === 0) b.add('vc', at(box(1.5, 0.1, 0.24, 0x6b4a2a, 0x3d2a18), 0, -0.1, 0, pitch, 0, 0), p0.x, p0.y, p0.z, yaw, 1);
      }
    }
    for (const h of game.level.railHops) {
      b.add('vc', merge([at(cyl(0.3, 0.3, 1.7, 10, 0xd9b23c, 0x9a7a20), 0, 0.42, 0, 0, 0, Math.PI / 2), at(cyl(0.31, 0.31, 0.3, 10, 0x16141c), -0.5, 0.42, 0, 0, 0, Math.PI / 2), at(cyl(0.31, 0.31, 0.3, 10, 0x16141c), 0.5, 0.42, 0, 0, 0, Math.PI / 2),
        at(box(0.14, 0.5, 0.14, C.dwood), -0.95, 0.2, 0), at(box(0.14, 0.5, 0.14, C.dwood), 0.95, 0.2, 0)]), h.pos.x, h.pos.y, h.pos.z, h.yaw, 1);
    }
    // fork signage at the junction (names destinations, not track numbers)
    // A gantry square across the track a few metres before the points, boards hung high enough to ride under.
    // (The signs used to stand on two posts, one of them 0.56 m from the centre of the track: it passed through the cart.)
    const j = rail.nodes.junction.pos, segA = rail.segs.seg_a, tp = v3(), tt = v3();
    let bs = 0, bd = 1e9;
    for (let s = 0; s <= segA.length; s += 0.25) { railPos(segA, s, tp); const d = Math.abs(tp.z - (j.z + 5)); if (d < bd) { bd = d; bs = s; } }
    railPos(segA, bs, tp, tt);
    const tl = Math.hypot(tt.x, tt.z) || 1, tx = tt.x / tl, tz = tt.z / tl;       // direction of travel towards the fork
    const gyaw = Math.atan2(-tx, -tz), rx = -tz, rz = tx;                         // boards face the oncoming cart; (rx, rz) is the rider's right
    b.add('vc', merge([at(cyl(0.11, 0.14, 7.0, 6, C.dwood), -3.75, 2.1, 0), at(cyl(0.11, 0.14, 7.0, 6, C.dwood), 3.75, 2.1, 0), at(box(7.9, 0.22, 0.22, C.dwood), 0, 5.5, 0),
      at(box(0.08, 0.5, 0.08, C.dwood), -3.2, 5.2, 0), at(box(0.08, 0.5, 0.08, C.dwood), -0.7, 5.2, 0), at(box(0.08, 0.5, 0.08, C.dwood), 0.6, 5.2, 0), at(box(0.08, 0.5, 0.08, C.dwood), 3.3, 5.2, 0)]), tp.x, tp.y, tp.z, gyaw, 1);
    textBoard(ctx, '<< BELFRY EXPRESS', tp.x - rx * 1.95, tp.y + 4.72, tp.z - rz * 1.95, gyaw, 3.2, 0.5, { tw: 384, th: 60, bg: '#1f2a24', fg: '#f1e2b8', border: '#d9a441' });
    textBoard(ctx, 'SCENIC SKULL LOOP >>', tp.x + rx * 1.95, tp.y + 4.72, tp.z + rz * 1.95, gyaw, 3.4, 0.5, { tw: 384, th: 56, bg: '#3a1c2c', fg: '#f1e2b8', border: '#d9a441' });
  }

  handleEvent(e: SimEvent) {
    if (e.t === 'fx' && e.id) this.fx.burst(e.id, e.x ?? 0, e.y ?? 0, e.z ?? 0);
    if (e.t === 'sfx' && e.id === 'gong') for (const g of this.gongs) g.swing = 1;
  }

  /** Fog, sky tint and the lights that fall on characters, all following where the player is. */
  private atmosphere(game: Game, dt: number, time: number, cam: THREE.Camera, title: boolean) {
    // the title screen flies round the arena, so it takes the arena's air whatever zone the saved game is in
    const z = title ? ZONES.arena : (ZONES[game.zone] ?? ZONES.arena), k = 1 - Math.exp(-1.6 * dt);
    const tmp = this.colorScratch;
    this.fogC.lerp(tmp.setHex(z.fog), k); this.tintC.lerp(tmp.setHex(z.tint), k);
    // The crossed trunks are actual timber-country geometry beyond the bank.
    const vista = RECEIVING_FOREST_VISTA.approach, eye = game.player.pos;
    const atVista = !title && game.zone === 'civic' && Math.abs(eye.x - vista.x) < 6
      && Math.abs(eye.z - vista.z) < 7 && eye.y > vista.y;
    this.near += (z.near - this.near) * k;
    this.far += ((atVista ? 425 : z.far) - this.far) * k;
    const fog = this.scene.fog as THREE.Fog; fog.color.copy(this.fogC); fog.near = this.near; fog.far = this.far;
    const exterior = title || (game.zone !== 'pub' && game.zone !== 'attic' && game.zone !== 'office' && game.zone !== 'hn_nile' && game.zone !== 'hn_linen');
    const lunarSurface = !title && game.zone === 'moon_casino';
    this.sky.visible = exterior;
    this.horizon.update(cam, title ? 'arena' : game.zone, this.detail && exterior, dt, this.tintC);
    this.moon.visible = this.clouds.visible = this.farScenery.visible = exterior && !lunarSurface;
    (this.sky.material as THREE.MeshBasicMaterial).color.copy(this.tintC);
    // the sea of mist: the floor matches the fog, the drifting layers catch a little moonlight
    this.mist.forEach((m, i) => { m.visible = exterior && !lunarSurface; const c = (m.material as THREE.MeshBasicMaterial).color; c.copy(this.fogC); if (i > 0) c.lerp(this.tintC, 0.3 + i * 0.08); });
    (this.clouds.material as THREE.MeshBasicMaterial).color.copy(this.tintC).multiplyScalar(0.55);
    this.sky.position.copy(cam.position); this.sky.rotation.y = time * 0.002;
    this.moon.position.set(cam.position.x + MOON_DIR[0] * 380, cam.position.y + MOON_DIR[1] * 380, cam.position.z + MOON_DIR[2] * 380); this.moon.lookAt(cam.position);
    // scroll the mist and clouds by sliding the (tiling) planes; no texture animation needed
    const tile = [1400, 120, 171.4], sp = [0, 1.1, -0.7];
    this.mist.forEach((m, i) => { m.position.x = cam.position.x - ((cam.position.x - time * sp[i]) % tile[i]); m.position.z = cam.position.z - ((cam.position.z - time * sp[i] * 0.6) % tile[i]); });
    this.clouds.position.x = cam.position.x - ((cam.position.x - time * 2.2) % 320); this.clouds.position.z = cam.position.z - ((cam.position.z - time * 0.9) % 320);

    const p = title ? TITLE_PROBE : game.player.pos;
    this.baker.probe(p.x, p.y, p.z, this.probe);
    const pr = this.probe, kl = 1 - Math.exp(-7 * dt);
    this.pSky.lerp(tmp.setRGB(pr.sky[0], pr.sky[1], pr.sky[2]), kl); this.pGround.lerp(tmp.setRGB(pr.ground[0], pr.ground[1], pr.ground[2]), kl); this.pSun.lerp(tmp.setRGB(pr.sun[0], pr.sun[1], pr.sun[2]), kl);
    this.hemi.color.copy(this.pSky); this.hemi.groundColor.copy(this.pGround); this.sun.color.copy(this.pSun);
    this.sun.position.set(p.x + MOON_DIR[0] * 60, p.y + MOON_DIR[1] * 60, p.z + MOON_DIR[2] * 60); this.sun.target.position.set(p.x, p.y, p.z); this.sun.target.updateMatrixWorld();
    // Keep the silhouette legible against dark roofs even with the lamp behind the camera.
    // Side bias keeps the two shoulders distinct. Interior light is picked up from the walls.
    this.edgeDirection.set(-.48,.48,-1).applyQuaternion(cam.quaternion);
    this.edgeDirection.y = Math.max(.17, this.edgeDirection.y);
    this.edge.position.copy(this.edgeDirection);
    this.edge.color.copy(this.tintC).lerp(tmp.setHex(exterior ? 0xbbebff : 0xffac63), .58);
    this.edge.intensity = this.detail ? .73 + .68*this.pSun.b : 0;
    const key = pr.key;
    if (key.k > 0.02) {
      this.key.position.lerp(this._p.set(key.x, key.y, key.z), this.key.intensity < 0.05 ? 1 : kl);
      this.key.color.lerp(tmp.setRGB(key.r, key.g, key.b), kl);
      this.key.intensity += (Math.min(1.4, key.k) * Math.PI * 0.8 - this.key.intensity) * kl;
    } else this.key.intensity += (0 - this.key.intensity) * kl;
  }

  update(game: Game, dt: number, alpha: number, time: number, cam: THREE.Camera, title = false) {
    const L = game.level, p = game.player, fx = this.fx;
    this.atmosphere(game, dt, time, cam, title);
    this.activities.group.visible = !title;
    if (!title) this.activities.update(game, time);
    this.armsGrove.group.visible = !title;
    if (!title) this.armsGrove.update(game);
    this.forestSociety.group.visible = !title;
    if (!title) this.forestSociety.update(game,time);
    this.moonTableLevel.update(game, title);
    this.chairShift.update(game, dt, title);
    this.lampWalk.group.visible = !title && game.zone === 'moon_casino';
    if (this.lampWalk.group.visible) this.lampWalk.update(game);
    this.balanceTable.update(game, title);
    this.moonFreight.update(game, title);
    this.millFreight.group.visible = !title && (game.zone === 'wood_split_rock_mill' || game.zone === 'wood_timber_country');
    if (this.millFreight.group.visible) this.millFreight.update(game);
    this.archive.update(game, title);
    this.railIndicators.update(game, dt, title, game.railBookedBranch);
    this.cableShop.update(game, title);
    this.castings.update(game, dt, title);
    this.canopyHouse.update(game, time, title);
    this.forestField.update(game, title);
    this.flameCorner.update(game, time, title);
    this.terraceRecovery.update(game, time, title);
    this.sightingWalk.update(game, title);
    this.bookGallery.update(game, time, title);
    this.centralConcourse.update(game, title, time);
    this.courtHousehold.update(game, time, title);
    this.trayLatch.update(game, title);
    if (title) this.receiving.group.visible = false; else this.receiving.update(game);
    this.rootyard.group.visible = !title;
    if (!title) this.rootyard.update(game,time);
    this.industrial.group.visible = !title;
    if (!title) this.industrial.update(game, time);
    this.greatBeyond.group.visible=!title;
    this.nightCanteen.update(game, title);
    this.observingNight.update(game, title);
    this.afterhouse.update(game);
    this.dryGallery.update(game, title, game.flags.has(HN_SHIFT));
    this.forestClinic.update(game, title);
    this.intakePerch.update(game, title);
    this.sporeHouse.update(game, time, title);
    this.worldsEdgeGatehouse.update(game, title);
    this.tramTurnout.group.visible = !title && game.zone === 'wood_timber_country';
    if (this.tramTurnout.group.visible) this.tramTurnout.update(game);
    this.towSiding.update(game, title, game.flags.has(HN_DESCENT));
    if(!title)this.greatBeyond.update(game,time);
    this.backstage.update(game, title);
    this.propStores.update(game, title);
    this.publicAttraction.update(game, time, title);
    this.publicChamber.update(game, time, title);
    this.dormer.update(game, title);
    this.guestLaunch.update(game, title);
    this.peelStore.update(game, title);
    this.coastalBoards.update(game, title);
    this.worksBoards.update(game, title);
    this.dispatchRoad.update(game, title);
    this.scaregroundIndustrial.group.visible=!title;
    if(!title)this.scaregroundIndustrial.update(game,time);
    this.heightsNile.group.visible = !title;
    if (!title) this.heightsNile.update(game, time);
    for (const s of this.spinners) (s.obj.rotation as unknown as Record<string, number>)[s.axis] += s.speed * dt;
    for (const em of this.emitters) {
      if ((em.x - cam.position.x) ** 2 + (em.z - cam.position.z) ** 2 > 250 ** 2) continue;
      em.acc += dt * em.rate;
      while (em.acc > 1) {
        em.acc -= 1;
        if (em.kind === 'smoke') fx.spawn({ shape: 'puff', x: em.x + fx.rand(0.3), y: em.y, z: em.z + fx.rand(0.3), vx: 0.6 + fx.rand(0.3), vy: 1.6, vz: fx.rand(0.3), life: 3.2, size: 1.2, size2: 4.5, color: 0x4a4458 });
        else if (em.kind === 'flame') fx.spawn({ shape: 'soft', x: em.x + fx.rand(0.08), y: em.y, z: em.z + fx.rand(0.08), vy: 1.3 + this.r() * 0.6, life: 0.4, size: 0.55, size2: 0.08, color: this.r() < 0.5 ? 0xffb04a : 0xff7a2a });
        else fx.spawn({ shape: 'star', x: em.x + fx.rand(1.4), y: em.y, z: em.z + fx.rand(0.9), vy: 0.3, life: 0.5, size: 0.05, size2: 0.5, color: 0xffffff });
      }
    }

    // gates, crates, blocks, plates
    for (const g of this.gates) g.obj.position.y = g.def.pos.y - game.gateAmt[g.def.id] * (g.def.h + 0.4);
    for (const c of this.crates) c.obj.visible = !game.broken.has(c.id);
    const docked = game.flags.has(DOCKED), loaded = docked && game.flags.has(CITY_WALK);
    if (this.trolleyBooks) this.trolleyBooks.visible = loaded;
    this.scalePointer.rotation.z = damp(this.scalePointer.rotation.z, loaded ? -1.18 : docked ? 0 : 1.18, 9, dt);
    for (const bl of this.blocks) { const c = game.blocks[bl.i].col.c; bl.obj.position.set(c.x, c.y, c.z); }
    for (const pl of this.plates) { const d = game.plateDown[pl.id]; pl.btn.position.y = damp(pl.btn.position.y, pl.y + (d ? 0.05 : 0.14), 18, dt); pl.mat.color.setHex(d ? 0x4fd87a : 0xc23a3a); }
    for (const g of this.gongs) { if (g.swing > 0) g.swing = Math.max(0, g.swing - dt * 0.5); g.disc.rotation.z = Math.sin(time * 11) * 0.5 * g.swing; }
    for (const l of this.levers) l.arm.rotation.z = damp(l.arm.rotation.z, game.flags.has(l.flag) ? -0.7 : 0.7, 10, dt);
    for (const l of this.latches) {
      const open = game.flags.has(l.flag);
      l.mat.color.setHex(open ? 0xffe27a : 0xff5a8a);
      const s = open ? 0.6 : 1 + Math.sin(time * 5) * 0.08;
      l.obj.scale.setScalar(damp(l.obj.scale.x, s, 10, dt)); l.obj.rotation.y += dt * (open ? 0.4 : 1.4);
      l.glow.on = open ? 0.3 : 1; l.glow.color = open ? 0xffe27a : 0xff5a8a;
    }
    for (const c of this.cps) { const on = c.id === game.checkpointId; c.mat.color.setHex(on ? 0x9dffc8 : 0x445066); c.glow.on = damp(c.glow.on, on ? 1 : 0, 6, dt); }

    // pickups
    const m = this._m, q = this._q, e = this._e, pp = this._p, ss = this._s;
    let drawnFragments = 0;
    for (let k = 0; k < this.fragIdx.length; k++) {
      const pk = game.pickups[this.fragIdx[k]];
      if (!pk.visible || cam.position.distanceToSquared(pk.pos) > (this.far + 2)**2) continue;
      e.set(0.4, time * 2.4 + pk.bob, 0); q.setFromEuler(e);
      pp.set(pk.pos.x, pk.pos.y + Math.sin(time * 2.2 + pk.bob) * 0.1, pk.pos.z); ss.setScalar(1.25);
      m.compose(pp, q, ss); this.fragMesh.setMatrixAt(drawnFragments++, m);
    }
    this.fragMesh.count = drawnFragments;
    this.fragMesh.instanceMatrix.needsUpdate = true;
    for (const it of this.items) {
      const pk = game.pickups[it.i];
      it.obj.visible = pk.visible;
      if (it.glow) { it.glow.on = pk.visible ? 1 : 0; it.glow.x = pk.pos.x; it.glow.y = pk.pos.y; it.glow.z = pk.pos.z; }
      if (!pk.visible) continue;
      const still = pk.def.ref === 'sword';
      it.obj.position.set(pk.pos.x, pk.pos.y + (still ? 0 : Math.sin(time * 2 + pk.bob) * 0.12), pk.pos.z);
      if (!still) it.obj.rotation.y = time * 1.6 + pk.bob;
      if (pk.def.type === 'funny' && this.r() < dt * 3) fx.spawn({ shape: 'star', x: pk.pos.x + fx.rand(0.4), y: pk.pos.y + fx.rand(0.4), z: pk.pos.z + fx.rand(0.4), vy: 0.6, life: 0.5, size: 0.4, size2: 0.05, color: 0xffe27a });
    }
    for (let i = 0; i < this.dropMeshes.length; i++) {
      const d = game.drops[i], mm = this.dropMeshes[i];
      mm.visible = !!d && (d.life > 3 || Math.floor(time * 8) % 2 === 0);
      if (d) { mm.position.set(d.pos.x, d.pos.y + Math.sin(time * 3 + i) * 0.1, d.pos.z); mm.rotation.y = time * 2; }
    }

    // hazards and updrafts
    this.acc += dt;
    const tick = this.acc > 0.04; if (tick) this.acc = 0;
    this.steamAcc = (this.steamAcc % 1) + dt * 170;
    for (const h of L.hazards) {
      if (h.kind !== 'steam') continue;
      if (game.hazardHot[h.id]) {
        // so many puffs a second, whatever the frame rate (and none while paused): three a frame used to fill
        // the whole particle pool on fast displays and whenever the game was paused beside a jet
        let nP = Math.floor(this.steamAcc); if (nP > 6) nP = 6;
        for (let i = 0; i < nP; i++) fx.spawn({ shape: 'puff', x: h.pos.x + fx.rand(0.3), y: h.pos.y - h.half.y + 0.2, z: h.pos.z + fx.rand(h.half.z), vx: fx.rand(0.5), vy: 4 + this.r() * 2, vz: fx.rand(0.5), life: 0.45, size: 0.6, size2: 1.5, color: 0xf2f2ff });
      } else if (tick && game.steamWarn(h.id) < 0.7) {
        fx.spawn({ shape: 'soft', x: h.pos.x + fx.rand(0.2), y: h.pos.y - h.half.y + 0.15, z: h.pos.z + (this.r() < 0.5 ? -1 : 1) * (h.half.z + 0.1), vy: 1.2, life: 0.3, size: 0.5, size2: 0.1, color: 0xffb04a });
      }
    }
    for (const c of this.crushers) { const off = game.crusherOff[c.id] ?? 0; if (c.axis === 'x') c.obj.position.x = c.x + off; else c.obj.position.z = c.z + off; }
    L.updrafts.forEach((u, i) => {
      const active = !u.needFlag || game.flags.has(u.needFlag);
      this.updraftRings[i].visible = active;
      if (!active) return;
      this.updraftRings[i].rotation.y = time * 2;
      if (tick) { const a = this.r() * 6.28, rr = this.r() * u.r; fx.spawn({ shape: 'soft', x: u.pos.x + Math.cos(a) * rr, y: u.pos.y + this.r() * 2, z: u.pos.z + Math.sin(a) * rr, vy: 7, life: 1.2, size: 0.5, size2: 0.15, color: 0x9fd8ff }); }
    });

    // enemies and townsfolk
    game.enemies.forEach((en, i) => {
      const view = this.enemies[i];
      view.update(en, game.enemyActive(en), time, alpha);
      view.root.rotation.x = en.state === 'bowled' ? (.48 - en.t) * 18 : 0;
    });
    // who is talking, and is their mouth open this instant (PDD §7.3: simple facial movement)
    const dlg = game.mode === 'dialogue' ? game.dialogue : null;
    const line = dlg ? dlg.lines[dlg.i] : null;
    const speech: Speech | null = line ? { who: line.who, open: dlg!.shown < line.text.length && Math.floor(dlg!.shown / 3) % 2 === 0 } : null;
    for (const n of this.npcs) {
      (n.obj.userData.talk as ((open: boolean) => void) | undefined)?.(!!speech && speech.who === n.name && speech.open);
      const dx = p.pos.x - n.x, dz = p.pos.z - n.z;
      const near = dx * dx + dz * dz < 49;
      const want = near ? Math.atan2(dx, dz) : n.yaw;
      let d = want - n.obj.rotation.y; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      if (n.kind !== 'vampire') n.obj.rotation.y += d * Math.min(1, dt * 4);
      n.obj.position.y = n.baseY + (n.kind === 'ghost' ? 0.25 + Math.sin(time * 1.8) * 0.12 : Math.abs(Math.sin(time * 2 + n.x)) * 0.03);
    }

    // characters
    const c = game.cart;
    const pose = cartPose(c, alpha);
    this.cart.position.set(pose.x, pose.y, pose.z);
    this.cart.rotation.set(pose.pitch, pose.yaw, 0, 'YXZ');
    this.cart.visible = game.flags.has('rail_unlocked') || c.riding;
    const looseWheels = c.riding && c.hopY <= 0 && legacyJankEnabled(game.legacyJank, 'looseCartWheels');
    const wobble = looseWheels ? Math.sin(game.time * 7) : 0;
    this.cartWheels.rotation.z = wobble * 0.055;
    this.cartWheels.position.y = looseWheels ? -0.04 + wobble * 0.02 : 0;
    this.cartWheels.scale.x = looseWheels ? 1.16 : 1;
    this.cartActing.update(game, title, alpha);
    this.player.update(game, dt, alpha, time, speech, title || !!game.activity || game.carryingBerthSlats
      || !!game.activeBoss() || (game.zone === 'town' && carriesBale(game)));
    this.slipstream.update(game, this.player, dt, this.detail && !title);
    this.readingSigns.update(cam.position, this.player.root.position, !title && game.mode==='play', dt, this.far);
    poseNightCanteenSeat(game, this.player);
    const r = this.player.root.position, upright = p.form === 'upright';
    this.cartActing.posePassenger(this.player, upright);
    const cameraDistance = Math.hypot(cam.position.x - r.x, cam.position.y - r.y - (upright ? 1 : 0.3), cam.position.z - r.z);
    this.player.fadeNearCamera(cameraDistance, upright, legacyJankEnabled(game.legacyJank, 'closeHeroPop'));
    const B = game.bosses;
    if (title) this.player.root.visible = false;
    this.parcel.update(game, this.player.root, title);
    this.ticketWallet.update(game, this.player.root, title);
    this.westBank.update(game, title);
    this.drainComb.update(game, !title);
    if (title) this.sortingTimber.group.visible = false;
    else this.sortingTimber.update(game);
    this.millWorkActing.update(game, title);
    this.wedgeCircuit.update(game, this.player.root, title);
    this.pubCask.update(game, title);
    this.activeRevisits.update(game, title);
    this.neighborhood.update(game, this.player.root, title);
    this.luggage.update(game, title);
    this.allotment.update(game, title);
    this.stationPlatform.update(game, title);
    this.ticketRoom.group.visible = !title;
    this.ticketRoom.update(game);
    this.handbarrows.update(game, this.player.root, title);
    this.cartwright.update(game, title);
    this.housingCourts.update(game, title);
    this.spectatorWalk.update();
    this.chainYard.update(game);
    this.berthSlats.visible = game.carryingBerthSlats && !c.riding;
    this.berthSlats.position.set(upright ? .4 : .22, upright ? .55 : .42, .16);
    if (title) this.coastKitchen.group.visible = false;
    else {
      const ballast = this.player.ballastActing.bundlePose(game, this.player);
      this.coastKitchen.update(game, time, ballast);
    }
    this.industrial.followPlayer(this.player.root, game, cameraDistance);
    this.heightsNile.followPlayer(this.player.root, game, cameraDistance);
    this.francis.update(B.francis, dt, time, speech, alpha); this.bat.update(B.bat, dt, time, speech, alpha); this.lilith.update(B.lilith, dt, time, speech, alpha);
    const ab = game.activeBoss();
    this.stars.visible = !!ab && ab.vulnerable;
    if (ab && ab.vulnerable) { this.stars.position.set(ab.pos.x, ab.pos.y + bossTop(ab), ab.pos.z); this.stars.rotation.y = time * 5; }
    // telegraphs
    let wi = 0;
    const waveColor: Record<string, number> = { francis: 0xffd27a, bat: 0x7dffff, lilith: 0xff7aa8 };
    for (const boss of game.bossList) for (const w of boss.waves) {
      if (wi >= this.waves.length) break;
      const g = this.waves[wi++]; g.visible = true; g.position.set(w.x, w.y + 0.3, w.z); g.scale.set(w.r, 1, w.r);
      ((g.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).color.setHex(waveColor[boss.id]);
    }
    for (; wi < this.waves.length; wi++) this.waves[wi].visible = false;
    for (let i = 0; i < this.sparkDecals.length; i++) {
      const s = B.bat.sparks[i], d = this.sparkDecals[i];
      d.visible = !!s;
      if (s) { d.position.set(s.x, BELFRY.y + 0.07, s.z); const k = s.r * (0.35 + 0.65 * Math.min(1, s.t / 1.2)); d.scale.set(k, 1, k); (d.material as THREE.MeshBasicMaterial).opacity = 0.5 + 0.5 * Math.abs(Math.sin(time * 18)); }
    }
    this.target.visible = B.bat.state === 'sonar';
    if (this.target.visible) { const k = 0.9 + 1.4 * Math.max(0, B.bat.t / (B.bat.sonarT || 1)); this.target.position.set(B.bat.target.x, BELFRY.y + 0.09, B.bat.target.z); this.target.scale.set(k, 1, k); this.target.rotation.y = time * 4; }
    const fr = B.francis;
    this.chargePath.visible = fr.state === 'teleCharge';
    if (this.chargePath.visible) {
      this.chargePath.position.set(fr.pos.x, YARD.y + 0.08, fr.pos.z);
      this.chargePath.rotation.y = fr.yaw;
      this.chargeLane.scale.set(fr.chargeReach, 1, fr.chargeTravel);
      this.chargeEnd.position.z = fr.chargeTravel;
      this.chargeEnd.scale.set(fr.chargeReach, 1, fr.chargeReach);
      this.chargeStop.visible = fr.aimLocked;
      this.chargeStop.position.set(0, 0.012, fr.chargeTravel);
      this.chargeStop.scale.x = fr.chargeReach;
    }
    const li = B.lilith;
    const bat = B.bat;
    const coil = (fr.aimLocked || fr.state === 'charge') && fr.chargeCoil ? fr.chargeRecovery : null;
    const skid = bat.state === 'sonar' || bat.state === 'swoop' || bat.state === 'stall' ? bat.recoveryMark : null;
    const blink = li.state === 'blinkOut' || li.state === 'blinkTele' ? li.blinkArrival : null;
    const mark = coil ?? skid ?? blink;
    this.openingMark.visible = !!mark;
    if (mark) {
      this.openingMark.position.set(mark.x, (coil ? fr.floorY : skid ? bat.floorY : li.floorY) + .10, mark.z);
      this.openingMark.rotation.y = blink ? li.blinkYaw : skid ? Math.atan2(skid.x - bat.target.x, skid.z - bat.target.z) : fr.yaw;
      this.openingMark.children[2].visible = !!blink;
    }
    const winding = li.active && li.state === 'waveTele';
    for (let i=0;i<this.waveCharge.length;i++) {
      const cue=this.waveCharge[i];
      cue.visible=li.active && (winding || (i===1 && li.wave2>0));
      if (!cue.visible) continue;
      // Both cues share the emitted wave origin/floor. The second remains during
      // recovery until its real delayed wave is emitted, despite vulnerability.
      cue.position.set(li.pos.x,LILITH_WAVE.floorY+.07,li.pos.z);
      const remaining=winding ? li.t+(i===1?LILITH_WAVE.followup:0) : li.wave2;
      const radius=.6+1.4*Math.max(0,remaining)/LILITH_WAVE.windup;
      cue.scale.set(radius,1,radius);
    }

    this.sweepArc.visible = li.state === 'sweepTele';
    this.dashPath.visible = li.state === 'blinkTele';
    if (this.dashPath.visible) {
      this.dashPath.position.set(li.pos.x, HOLLOW.y + 0.08, li.pos.z);
      this.dashPath.rotation.y = li.yaw;
      this.dashLane.scale.set(li.dashReach, 1, li.dashTravel);
      this.dashEnd.position.z = li.dashTravel;
      this.dashEnd.scale.set(li.dashReach, 1, li.dashReach);
    }
    if (this.sweepArc.visible) { this.sweepArc.position.set(li.pos.x, HOLLOW.y + 0.08, li.pos.z); this.sweepArc.rotation.y = li.yaw; }
    for (let i = 0; i < this.kisses.length; i++) {
      const k = li.kisses[i], mm = this.kisses[i]; mm.visible = !!k;
      if (k) { mm.children[0].visible = !!k.opensGuard; mm.position.set(k.x, k.y, k.z); mm.rotation.y = time * 4; mm.scale.setScalar(1 + Math.sin(time * 10 + i) * 0.12); }
    }
    if (fr.state === 'stunned' && tick) fx.spawn({ shape: 'soft', x: fr.pos.x + fx.rand(1), y: fr.pos.y + 1 + this.r() * 2.5, z: fr.pos.z + fx.rand(1), life: 0.25, size: 0.6, size2: 0.1, color: 0x8fd0ff });
    if ((B.bat.state === 'stall' || B.bat.state === 'overheat') && tick) fx.spawn({ shape: 'puff', x: B.bat.pos.x + fx.rand(0.6), y: B.bat.pos.y + 0.6, z: B.bat.pos.z + fx.rand(0.6), vy: 1.6, life: 0.7, size: 0.4, size2: 1.2, color: B.bat.state === 'overheat' ? 0xffa060 : 0x8a88a8 });

    // cart
    if (c.riding && tick && c.hopY <= 0) fx.spawn({ shape: 'soft', x: c.pos.x + fx.rand(0.5), y: c.pos.y - 0.2, z: c.pos.z + fx.rand(0.5), vy: 1 + this.r() * 2, vx: fx.rand(2), vz: fx.rand(2), life: 0.3, size: 0.3, size2: 0.05, color: 0xffb04a, grav: 8 });

    // player trails
    if (game.mode === 'play' && game.deadT <= 0) {
      if (p.charging && tick) fx.spawn({ shape: 'puff', x: p.pos.x - Math.sin(p.yaw) * 0.4 + fx.rand(0.2), y: p.pos.y - p.r + 0.1, z: p.pos.z - Math.cos(p.yaw) * 0.4 + fx.rand(0.2), vx: -Math.sin(p.yaw) * 3, vy: 1, vz: -Math.cos(p.yaw) * 3, life: 0.4, size: 0.4, size2: 1.0, color: 0xc8c0b0 });
      if (p.isRamming() && p.grounded && tick) fx.spawn({ shape: 'puff', x: p.pos.x + fx.rand(0.2), y: p.pos.y - p.r + 0.1, z: p.pos.z + fx.rand(0.2), vy: 0.8, life: 0.35, size: 0.4, size2: 0.9, color: 0xb8b0a0 });
      if (p.gliding && tick) fx.spawn({ shape: 'soft', x: p.pos.x + fx.rand(0.8), y: p.pos.y + 0.9, z: p.pos.z + fx.rand(0.8), life: 0.45, size: 0.3, size2: 0.05, color: 0xe9e2c8 });
      if (p.heartCd > 0.9 && tick) fx.spawn({ shape: 'heart', x: p.pos.x + fx.rand(0.5), y: p.pos.y + 0.6, z: p.pos.z + fx.rand(0.5), vy: 1.5, life: 0.5, size: 0.3, size2: 0.05, color: 0xff5a8a });
    }

    this.surfaceContact.update(game, title);

    // blob shadows
    const cols = L.colliders, sh = this.shadows;
    sh.begin();
    // shadows go where things are drawn (between steps), lie on the slope under them, and the hero has none on the title screen
    const N = this._n3;
    if (title || game.deadT > 0) this.silhouette.mesh.visible = false;
    if (!title && game.deadT <= 0) {
      const hp = this.player.root.position, gy = surfaceBelow(cols, hp.x, hp.y, hp.z, 40, N);
      const height = gy === null ? 0 : hp.y - p.r - gy;
      this.silhouette.update(this.player.root, gy, height, N, this.pSun, dt,
        this.detail && !game.cart.riding && !p.diveState);
      sh.put(hp.x, gy, hp.z, this.silhouette.mesh.visible && p.grounded ? .94 : 1.25, height, N.x, N.y, N.z);
    }
    const bossRoot: Record<string, THREE.Object3D> = { francis: this.francis.root, bat: this.bat.root, lilith: this.lilith.root };
    for (const boss of game.bossList) {
      if ((boss as unknown as { hidden?: boolean }).hidden) continue;
      const bp = bossRoot[boss.id].position, gy = surfaceBelow(cols, bp.x, bp.y + 0.5, bp.z, 40, N);
      sh.put(bp.x, gy, bp.z, boss.id === 'francis' ? 3.0 : boss.id === 'bat' ? 2.6 : 1.3, gy === null ? 0 : Math.max(0, bp.y - gy - 0.9), N.x, N.y, N.z);
    }
    game.enemies.forEach((en, i) => { if (en.alive && game.enemyActive(en)) { const ep = this.enemies[i].root.position; sh.put(ep.x, en.pos.y, ep.z, 1.0, 0); } });
    for (const n of this.npcs) sh.put(n.x, n.baseY, n.z, 1.2, 0);
    sh.end();
    this.glows.update(time, cam);
    fx.update(dt, cam);
  }
}
