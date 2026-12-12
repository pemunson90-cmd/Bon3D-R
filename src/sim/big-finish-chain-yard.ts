import type { Collider } from './colliders';
import { makeBox } from './colliders';
import { deadEndArenaSites } from './dead-end-region-arena';
import type { Game } from './game';
import type { Level } from './level';
import { v3, type V3 } from './math';
import { terrainHeight } from './terrain';

const SIGN_ID = 'dead_end_arena_chain_yard';
const GROUND_ID = 'dead_end_arena_approach_ground';

export const CHAIN_YARD = {
  benchYaw: .19,
  benchTop: .65,
  linkPitch: .24,
  measuredIntervals: 7,
  datumX: -2.14,
  rulerZ: -1.00,
  board: { length: 2.44, height: 1.50, depth: .24, lift: .13 },
} as const;

interface ChainYardSite {
  bench: V3;
  hinge: V3;
  pin: V3;
  chalk: V3;
  latch: V3;
  aisle: readonly V3[];
  across: Collider;
  edge: Collider;
}

type BenchStage = 'loose' | 'pinned' | 'marked';
interface Work {
  stage: BenchStage;
  edgeOn: boolean;
}
type Consider = (point: V3, range: number, label: string, kind: string, action: () => void) => void;

const sites = new WeakMap<Level, ChainYardSite>();
const work = new WeakMap<Game, Work>();
const idle: Readonly<Work> = { stage: 'loose', edgeOn: false };
export const chainYardSite = (level: Level) => sites.get(level);
export const chainYardWork = (game: Game): Readonly<Work> => work.get(game) ?? idle;

export function chainYardBoardYaw(edgeOn: boolean) {
  return edgeOn ? -Math.PI / 2 : Math.PI;
}

function boardSolid(id: string, hinge: V3, edgeOn: boolean) {
  const { length, lift, height, depth } = CHAIN_YARD.board;
  const yaw = chainYardBoardYaw(edgeOn), reach = length / 2;
  const col = makeBox(id,
    hinge.x + Math.sin(yaw) * reach, hinge.y + lift + height / 2, hinge.z + Math.cos(yaw) * reach,
    depth / 2, height / 2, reach, 'iron', yaw);
  col.hidden = true;
  return col;
}

export function appendChainYard(level: Level) {
  const bench = deadEndArenaSites(level)?.chainYard;
  const terrain = level.colliders.find(c => c.id === GROUND_ID)?.terrain;
  const sign = level.signs.find(s => s.id === SIGN_ID);
  if (!bench || !terrain || !sign || sites.has(level)) return;
  const foot = (dx: number, dz: number) => {
    const x = bench.x + dx, z = bench.z + dz;
    return v3(x, terrainHeight(terrain, x, z) ?? bench.y, z);
  };
  const hinge = foot(-.55, -1.87);
  const across = boardSolid('dead_end_chain_board_across', hinge, false);
  const edge = boardSolid('dead_end_chain_board_edge', hinge, true);
  edge.on = false;
  level.colliders.push(across, edge);
  sites.set(level, {
    bench, hinge, across, edge,
    pin: foot(-2.24, -2.48),
    chalk: foot(.74, -2.45),
    latch: foot(2.46, -3.56),
    aisle: [foot(-4.26, -3.84), foot(-2.76, -3.55), foot(-.55, -3.55), foot(1.27, -3.74), foot(3.5, -4.55)],
  });
  sign.text.push('Use the cut end at the bench. Seat its pin, mark the free end, then turn the board at the far catch.',
    'The paved road bends around either way. With the board edge-on, the chalked aisle follows the shoulder straight through.');
}

export function resetChainYard(game: Game) {
  work.delete(game);
  const site = chainYardSite(game.level);
  if (!site) return;
  site.across.on = true;
  site.edge.on = false;
}

function workAt(game: Game) {
  let state = work.get(game);
  if (!state) {
    state = { ...idle };
    work.set(game, state);
  }
  return state;
}

export function chainYardInteract(game: Game, consider: Consider) {
  const site = chainYardSite(game.level);
  const p = game.player;
  if (!site || !p.grounded || p.health <= 0 || game.cart.riding
      || Math.abs(p.pos.x - site.bench.x) > 5 || Math.abs(p.pos.z - site.bench.z) > 5) return;

  const { stage, edgeOn } = chainYardWork(game);
  const footY = p.pos.y - p.r;
  const atWork = (pos: V3, label: string, action: () => void) => {
    if (Math.abs(footY - pos.y) <= .48) consider(pos, 1.28, label, 'use', action);
  };
  const sound = (pos: V3) => game.sfx('lever', pos.x, pos.y + .68, pos.z);

  atWork(site.pin, stage === 'loose' ? 'Pin the cut end' : 'Lift the pin and release the chain', () => {
    workAt(game).stage = stage === 'loose' ? 'pinned' : 'loose';
    sound(site.pin);
    game.toast(stage === 'loose' ? 'The first link sits under the pin. Walk around by the paved road to the chalk end.'
      : 'The chain lies loose on the plank again.');
  });
  atWork(site.chalk, stage === 'pinned' ? 'Chalk the last link' : 'Read the measuring plank', () => {
    if (stage === 'pinned') {
      workAt(game).stage = 'marked';
      sound(site.chalk);
      game.toast('Short length: ' + CHAIN_YARD.measuredIntervals + ' link spaces. Use the catch to turn the board.');
      return;
    }
    game.say([{ who: 'Measuring plank', text: stage === 'marked'
      ? CHAIN_YARD.measuredIntervals + ' spaces from the pin to the last link. The longer length lies beside it for comparison.'
      : 'Put the cut end under the pin. The short piece can then lie straight on the marks.' }]);
  });
  atWork(site.latch, edgeOn ? 'Set the board across the aisle' : stage === 'marked' ? 'Turn the board edge-on' : 'Check the board catch', () => {
    if (!edgeOn && stage !== 'marked') {
      game.toast('Pin the short chain and chalk where its last link lands before working the catch.');
      return;
    }
    // Both stops and the entire swing lie to the west of the east-hand catch.
    // A discrete stop change keeps the board and both physics poses in agreement.
    const next = !edgeOn;
    workAt(game).edgeOn = next;
    site.across.on = !next;
    site.edge.on = next;
    sound(site.latch);
    game.toast(next ? 'The board faces along the bench. Follow the chalk stones through the shoulder.'
      : 'The board sits across the shoulder again. The paved bend stays open.');
  });
}
