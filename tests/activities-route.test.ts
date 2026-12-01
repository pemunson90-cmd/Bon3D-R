// Reuse the accepted mandatory route unchanged, with B3 enabled through every reload.
import { vi } from 'vitest';
import type { KV } from '../src/sim/save';

vi.mock('../src/sim/game', async importOriginal => {
  const original = await importOriginal<typeof import('../src/sim/game')>();
  return { ...original, Game: class extends original.Game {
    constructor(kv?: KV) { super(kv, { activities: true }); }
  } };
});
await import('./route.test');
