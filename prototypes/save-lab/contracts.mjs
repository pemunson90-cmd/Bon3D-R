// Synthetic fixtures use the real Game serializer and ordinary progression identifiers.
// These are arranged states for resilience experiments, not recorded playthroughs.
export const fixtureNames = Object.freeze([
  { id: 'fresh', label: 'Fresh torso | The Big Finish' },
  { id: 'francis', label: 'Francis reunited | Franken Line' },
  { id: 'wing', label: 'Bone Wing | Wing School' },
  { id: 'completed', label: 'Opening complete | World\'s Edge' },
  { id: 'interior', label: 'All favors | Stiff Upper Lip' },
]);

function isolatedMemory() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, String(value)); },
    removeItem: key => { values.delete(key); },
  };
}

function add(target, values) {
  for (const value of values) target.add(value);
}

function collectFragments(game, count) {
  const fragments = game.level.collectibles.filter(item => item.type === 'fragment');
  add(game.collected, fragments.slice(0, count).map(item => item.id));
}

export function makeFixture(Game, id = 'fresh') {
  if (!fixtureNames.some(entry => entry.id === id)) throw new Error(`Unknown fixture: ${id}`);
  const game = new Game(isolatedMemory());
  game.newGame();
  if (id === 'fresh') return game.serialize();

  add(game.collected, ['bone_lumbar', 'bone_sword', 'memo_lunchbox']);
  add(game.lore, ['lore_lunchbox']);
  add(game.flags, ['gong_arena', 'rail_unlocked']);
  add(game.tutorials, ['tut_roll', 'tut_bounce', 'tut_rev', 'tut_thrust', 'tut_form']);
  game.defeated.add('francis');
  game.stations.add('stationA');
  collectFragments(game, 12);
  game.checkpointId = 'cp_stationA';
  game.player.form = 'upright';
  game.playTime = 240;

  if (id !== 'francis') {
    game.defeated.add('bat');
    game.stations.add('stationB');
    game.flags.add('lever_tower');
    add(game.tutorials, ['tut_rail', 'tut_lowpipe', 'tut_step', 'tut_wing']);
    collectFragments(game, 24);
    game.checkpointId = 'cp_terrace';
    game.playTime = 480;
  }

  if (id === 'completed' || id === 'interior') {
    game.defeated.add('lilith');
    for (const item of game.level.collectibles) {
      if (item.type === 'rib') continue;
      game.collected.add(item.id);
      if (item.type === 'memo' && item.ref) game.lore.add(item.ref);
    }
    add(game.flags, [
      'cellar_open', 'lever_west', 'latch_chest', 'done:latch_chest',
      'latch_gate_l', 'latch_gate_r', 'latch_gate', 'done:latch_gate', 'latch:plate_world',
    ]);
    game.tutorials.add('tut_heart');
    game.sliceComplete = true;
    game.checkpointId = 'cp_threshold';
    game.playTime = 773;
  }

  if (id === 'interior') {
    for (const activity of game.level.activities) game.flags.add(activity.flag);
    game.checkpointId = 'cp_pub';
    game.player.form = 'torso';
    game.playTime = 900;
  }

  game.repairDerived();
  game.recomputeCaps();
  return game.serialize();
}
