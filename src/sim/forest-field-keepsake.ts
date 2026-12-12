import type { LoreDef } from '../data/defs';
import { FOREST_SPEAKER_HEADS, forestSpeakerLines } from './forest-canopy-house';
import type { Game } from './game';
import type { Builder, CollectibleDef, Level } from './level';
import { v3, type V3 } from './math';
import { terrainHeight } from './terrain';

const TRACE_SEEN = 'ac_field_fork_trace_seen';
export const FOREST_FIELD_KEEPSAKE_ID = 'memo_old_fork_pressing';
export const FOREST_FIELD_LORE: LoreDef = {
  id: 'lore_old_fork_pressing',
  title: 'Old Fork Bark Pressing',
  text: 'Three borer holes sit beside a split that bends twice. The broad end came from above the old fork. The field keeper folded the rough face inward so its grain would survive the walk home.',
};

type Consider = (pos: V3, range: number, label: string, kind: string, act: () => void) => void;
type FieldSite = {
  lower: V3;
  lowerApproach: V3;
  scar: V3;
  scarYaw: number;
  shelf: V3;
  keeper: V3;
  keeperApproach: V3;
  hand: V3;
  memo: CollectibleDef;
};
const sites = new WeakMap<Level, FieldSite>();
export const forestFieldSite = (level: Level) => sites.get(level);

export function appendForestFieldKeepsake(level: Level, builder: Builder) {
  if (sites.has(level)) return;
  const fork = builder.cols.find(c => c.id === 'ac_old_fork');
  const trunk = builder.cols.find(c => c.id === 'ac_old_trunk');
  const hollow = level.colliders.find(c => c.id === 'ac_catch_hollow')?.terrain;
  if (!fork || !trunk || !hollow) return;
  const deckY = fork.c.y + fork.h.y;
  const lowerX = trunk.c.x + 4.82, lowerZ = trunk.c.z - 3.15;
  const lowerY = terrainHeight(hollow, lowerX, lowerZ);
  const walkY = terrainHeight(hollow, lowerX + .45, lowerZ + .94);
  if (lowerY === null || walkY === null) return;

  const shelf = v3(trunk.c.x + 4.45, deckY, trunk.c.z + .12);
  const keeper = v3(trunk.c.x + 4.92, deckY, trunk.c.z + 2.12);
  const scarYaw = 1.76;
  const scarR = trunk.h.x + .035;
  const site: FieldSite = {
    lower: v3(lowerX, lowerY, lowerZ),
    lowerApproach: v3(lowerX + .45, walkY, lowerZ + .94),
    scar: v3(trunk.c.x + Math.sin(scarYaw) * scarR, deckY + 1.22, trunk.c.z + Math.cos(scarYaw) * scarR),
    scarYaw,
    shelf,
    keeper,
    keeperApproach: v3(keeper.x - 1.03, deckY, keeper.z - .06),
    hand: v3(shelf.x - 1.02, deckY, shelf.z + .28),
    // The pressing is handed over from the shelf by Interact. It is never
    // spawned into the automatic proximity or Heart On pickup lists.
    memo: {
      id: FOREST_FIELD_KEEPSAKE_ID, ref: FOREST_FIELD_LORE.id, type: 'memo',
      pos: v3(shelf.x, shelf.y + .99, shelf.z), zone: 'ac_grove', optional: true,
    },
  };
  sites.set(level, site);
  builder.box(shelf.x, deckY + .45, shelf.z, .44, .45, .66, 'wood', 0, 'ac_field_rubbing_shelf').hidden = true;
  const body = builder.cyl(keeper.x, deckY + 1.62, keeper.z, .34, 1.62, 'wood', 'npc_ac_field_keeper_body');
  body.hidden = true;
  body.noCam = true;
}

export function forestFieldKeepsakeState(game: Game) {
  if (game.lore.has(FOREST_FIELD_LORE.id) || game.collected.has(FOREST_FIELD_KEEPSAKE_ID)) return 'kept';
  return game.flags.has(TRACE_SEEN) ? 'traced' : 'unread';
}

export function forestFieldKeepsakeInteract(game: Game, consider: Consider) {
  const site = sites.get(game.level);
  const p = game.player;
  if (!site || game.zone !== 'ac_grove' || !p.grounded) return;
  const state = forestFieldKeepsakeState(game);
  const feet = p.pos.y - p.r;
  const { lowerApproach, keeperApproach, hand, memo } = site;
  if (Math.abs(feet - lowerApproach.y) <= .46) {
    consider(lowerApproach, 1.33, 'Read the split in the fallen bark', 'read', () => {
      if (state === 'unread') { game.flags.add(TRACE_SEEN); game.save(); }
      game.say([{ who: 'Bark in the hollow', text: 'Three pinholes sit on the broad side of a double bend. The break is pale where it came away.' },
        { who: 'Bark in the hollow', text: 'The keeper’s mark points up the old fork. Leave the bark here so the next person can find the same face.' }]);
    });
  }
  if (Math.abs(feet - hand.y) > .48) return;
  consider(keeperApproach, 1.24, 'Talk to the field keeper', 'talk', () => game.say(forestSpeakerLines(game, 'Field keeper', site.keeper, FOREST_SPEAKER_HEADS.keeper, -2.34, [
    state === 'kept'
      ? 'The rough end goes inside the fold. It is surprising how quickly a pocket will sand off a year.'
      : 'The split runs round the trunk at this height. From below you can see the broken face. From here you can see which way it grew.',
    state === 'unread'
      ? 'Look in the hollow on this side of the trunk. See which end takes the three small holes. Either nursery branch still reaches this fork.'
      : 'You saw the holes on the broad side. That matches the split just above this shelf. The loose pressing is yours if you want it.',
  ])));
  if (p.pos.x > site.scar.x + .08 && p.pos.x < site.shelf.x - .35) {
    consider(hand, 1.1, state === 'traced' ? 'Take the old fork pressing' : 'Compare the split above the hollow', 'read', () => {
      if (forestFieldKeepsakeState(game) === 'traced') {
        game.collect({ def: memo, pos: { ...memo.pos }, visible: true, pull: false, bob: 0 });
        return;
      }
      game.say([{ who: 'Old fork', text: state === 'kept'
        ? 'The old face is still here: three pinholes and the forked split. The shelf is empty.'
        : 'The split ends in a wide tongue. Look at the fallen bark below to check what came off this face.' }]);
    });
  }
}
