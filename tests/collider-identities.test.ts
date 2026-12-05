import { expect, it } from 'vitest';
import { buildLevel } from '../src/sim/level';

it('assigns distinct authored collider IDs, including trees sharing an X coordinate', () => {
  const { colliders } = buildLevel();
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const collider of colliders) {
    if (seen.has(collider.id)) duplicates.add(collider.id);
    seen.add(collider.id);
  }
  expect([...duplicates]).toEqual([]);

});
