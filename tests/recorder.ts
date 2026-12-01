// Writes down every call that drives a Game during a scripted test run, so that exactly the same run
// can be replayed inside the real app in a browser (tests/replay-browser.ts). That replay exercises
// what the headless tests cannot: event handlers, HUD and menus, audio cues and the renderer.
// Recording is off unless the BON_TAPE environment variable is set (`npm run tape`).
// @ts-ignore: a Node built-in; this project does not install @types/node
import { writeFileSync, mkdirSync } from 'node:fs';
import { Game } from '../src/sim/game';
import { SimInput } from '../src/sim/player';

declare const process: { env: Record<string, string | undefined> } | undefined;
const ON = typeof process !== 'undefined' && !!process.env.BON_TAPE;

/** A short description of where a run has got to. The replay must reproduce it exactly. */
export function fingerprint(g: Game): string {
  const p = g.player;
  return [p.pos.x.toFixed(3), p.pos.y.toFixed(3), p.pos.z.toFixed(3), g.mode, g.zone, p.health, g.collected.size, g.bones.size, g.defeated.size].join('|');
}

/** Tape entries: a step is [mx, mz, buttons, railX, menuY]; anything else starts with a letter. */
export class Tape {
  entries: (string | number)[][] = [];
  private steps = 0;
  private inside = false;   // true while the simulation itself is running (its own calls are not driving calls)
  constructor(public name: string) { }

  /** Wrap a game so every driving call is recorded. `how` says whether this stands for a fresh page or a reload. */
  attach(g: Game, how: 'new' | 'reload') {
    if (!ON) return;
    this.entries.push([how === 'reload' ? 'R' : 'N']);
    const step = g.step.bind(g), pick = g.pickChoice.bind(g), cont = g.continueExploring.bind(g), ng = g.newGame.bind(g), cg = g.continueGame.bind(g), hurt = g.hurtPlayer.bind(g);
    g.step = (dt: number, i: SimInput) => {
      // snapshot the input before the step: the simulation is free to edit the object it is given
      const bits = (i.jump ? 1 : 0) | (i.jumpHeld ? 2 : 0) | (i.attack ? 4 : 0) | (i.charge ? 8 : 0) | (i.interact ? 16 : 0) | (i.ability ? 32 : 0) | (i.form ? 64 : 0) | (i.skip ? 128 : 0);
      this.entries.push([i.mx, i.mz, bits, i.railX, i.menuY]);
      this.inside = true; try { step(dt, i); } finally { this.inside = false; }
      if (++this.steps % 300 === 0) this.entries.push(['F', fingerprint(g)]);
    };
    g.pickChoice = (i: number) => { this.entries.push(['C', i]); pick(i); };
    g.continueExploring = () => { this.entries.push(['X']); cont(); };
    g.newGame = () => { ng(); const p = g.player.pos; this.entries.push(['G', p.x, p.y, p.z]); };
    g.continueGame = () => { this.entries.push(['L']); return cg(); };
    g.hurtPlayer = (x: number, z: number, power?: number) => { if (!this.inside) this.entries.push(['H', x, z, power ?? 6]); return hurt(x, z, power); };
  }
  /** Record something a test did to the game directly, outside the wrapped calls. */
  note(...e: (string | number)[]) { if (ON) this.entries.push(e); }
  /** Close the tape with the final state and write it to tapes/<name>.json. */
  save(g: Game) {
    if (!ON) return;
    this.entries.push(['F', fingerprint(g)], ['E', this.steps]);
    mkdirSync('tapes', { recursive: true });
    writeFileSync(`tapes/${this.name}.json`, JSON.stringify(this.entries));
  }
}
