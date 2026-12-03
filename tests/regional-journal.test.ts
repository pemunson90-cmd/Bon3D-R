import { expect, it } from 'vitest';
import { regionalJournal, regionalRegistry } from '../src/data/regional-journal';
import { regionalJournalHtml } from '../src/ui/regional-journal';
import { Game } from '../src/sim/game';
import { MemoryKV } from '../src/sim/save';
import { PARCEL_REWARD } from '../src/sim/quay-parcels';

it('counts the actual Quay reward once in Necropolis through save/reload without journal writes', () => {
  const kv = new MemoryKV();
  let game = new Game(kv);
  game.newGame();
  const reward = game.pickups.find(p => p.def.id === PARCEL_REWARD)!;
  expect(regionalJournalHtml(regionalJournal(game.level, game))).not.toContain('Parcel nook');
  game.collect(reward); // Existing production reward transaction, not a journal grant.
  const source = JSON.stringify([...kv.m]);
  const state = JSON.stringify(game.serialize());
  const first = regionalJournal(game.level, game);
  expect(first.find(r => r.id === 'necropolis')?.earned).toBe(1);
  expect(first.find(r => r.id === 'opening')?.earned).toBe(0);
  for (let i = 0; i < 3; i++) expect(regionalJournal(game.level, game)).toEqual(first);
  expect(JSON.stringify([...kv.m])).toBe(source);
  expect(JSON.stringify(game.serialize())).toBe(state);
  game.collect(reward);
  game = new Game(kv);
  expect(game.continueGame()).toBe(true);
  expect(regionalJournal(game.level, game)).toEqual(first);
  expect([...game.collected].filter(id => id === PARCEL_REWARD)).toHaveLength(1);
});

it('never renders unfound discoveries, future regions or a secret denominator', () => {
  const game = new Game(new MemoryKV());
  game.newGame();
  let html = regionalJournalHtml(regionalJournal(game.level, game));
  expect(html).toContain('Opening &amp; Dead End (0 recorded)');
  for (const hidden of ['Necropolis', 'Mourning Wood', 'Industrial', 'Parcel nook', 'Bookrest', 'Funny Bone', 'Lunchbox', 'Strategy Guide', 'Lilith', 'Scareground']) {
    expect(html).not.toContain(hidden);
  }
  game.collected.add('memo_lunchbox');
  game.lore.add('lore_lunchbox');
  game.flags.add('future_unbuilt_work');
  game.collected.add('future_unbuilt_pickup');
  const regions = regionalJournal(game.level, game);
  expect(regions).toHaveLength(1);
  expect(regions[0].earned).toBe(1); // Lore and its pickup represent one discovery.
  html = regionalJournalHtml(regions);
  expect(html).toContain('Damaged Lunchbox');
  expect(html).not.toContain('Strategy Guide');
  expect(html).not.toMatch(/\d+\s*\/\s*\d+/);
});

it('deduplicates registered IDs and assigns cross-region returns to one place', () => {
  const game = new Game(new MemoryKV());
  const level = { ...game.level, collectibles: [...game.level.collectibles, game.level.collectibles[0]], activities: [...game.level.activities, game.level.activities[0]] };
  const entries = regionalRegistry(level);
  expect(new Set(entries.map(e => e.key)).size).toBe(entries.length);
  expect(entries).toEqual(regionalRegistry(game.level));
  expect(entries.filter(e => e.fragment)).toHaveLength(42);
  game.flags.add('wood_root_walk');
  game.flags.add('wood_quay_walk');
  game.flags.add('industrial_airflow');
  const regions = regionalJournal(level, game);
  expect(regions.find(r => r.id === 'mourning-wood')?.earned).toBe(1);
  expect(regions.find(r => r.id === 'necropolis')?.earned).toBe(1);
  expect(regions.find(r => r.id === 'industrial')?.earned).toBe(1);
});
