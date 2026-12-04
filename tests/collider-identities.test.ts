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

  const trees = colliders.filter(c => c.id.startsWith('garden_tree_'));
  expect(trees).toEqual(expect.arrayContaining([
    expect.objectContaining({ id: 'garden_tree_138_38', c: expect.objectContaining({ x: 138, z: 38 }), kind: 'cyl', on: true }),
    expect.objectContaining({ id: 'garden_tree_138_58', c: expect.objectContaining({ x: 138, z: 58 }), kind: 'cyl', on: true }),
  ]));
  for (const tree of trees) {
    expect(tree.id).toBe(`garden_tree_${tree.c.x}_${tree.c.z}`);
  }
});
