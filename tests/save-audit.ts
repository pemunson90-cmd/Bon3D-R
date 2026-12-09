// Lane C QA helper: checks each save written during simulated play by loading it into a fresh Game.
// Used by tests/save-journey.test.ts. It reads state only; it never grants progress to the live game.
// @ts-ignore Node types are not installed in this project; Vitest runs these helpers in Node.
import { writeFileSync } from 'node:fs';
import { Game } from '../src/sim/game';
import { MemoryKV, SAVE_KEY, SaveData, loadSave } from '../src/sim/save';
import { emptyInput, type SimInput } from '../src/sim/player';

declare const process: { env: Record<string, string | undefined> };

type Sets = 'boneIds' | 'skillIds' | 'defeatedBossIds' | 'unlockedStationIds' | 'collectedIds' | 'loreIds' | 'tutorialIds' | 'flags';
const SETS: Sets[] = ['boneIds', 'skillIds', 'defeatedBossIds', 'unlockedStationIds', 'collectedIds', 'loreIds', 'tutorialIds', 'flags'];

function copy(kv: MemoryKV): MemoryKV { const out = new MemoryKV(); for (const [k, v] of kv.m) out.m.set(k, v); return out; }

/** Flag-derived world state that must look the same after Continue as it did when the save was written. */
export function worldState(g: Game) {
  // Gate colliders animate open over time; compare what each gate wants instead of its moving collider.
  const gateCols = new Set(g.level.gates.flatMap(x => x.cols.map(c => c.id)));
  const solids = g.cols.filter(c => c.on && !c.id.startsWith('cart_tub_') && !gateCols.has(c.id)).map(c => c.id).sort();
  // A plate held down by a pushed block is temporary puzzle state (PDD 8.4); latched plates are durable.
  const gates = g.level.gates.filter(x => !x.rule.plate && g.gateWantsOpen(x)).map(x => x.id).sort();
  const doors = g.level.doors.map(d => d.id).sort();
  const walks = g.level.rootWalks.filter(w => w.col.on).map(w => w.col.id).sort();
  const pickups = g.pickups.filter(p => p.visible).map(p => p.def.id).sort();
  return { solids, gates, doors, walks, pickups };
}

function diff(a: string[], b: string[]) {
  const A = new Set(a), B = new Set(b);
  return { onlyLive: a.filter(x => !B.has(x)), onlyLoaded: b.filter(x => !A.has(x)) };
}

export interface AuditProblem { save: number; time: number; where: string; kind: string; detail: string }

export class SaveAudit {
  saves = 0;
  problems: AuditProblem[] = [];
  private lastRaw: string | null = null;

  /** Patches g.step so that every step which wrote a new save is audited afterwards. */
  watch(g: Game, kv: MemoryKV): Game {
    this.lastRaw = kv.getItem(SAVE_KEY);
    const step = g.step.bind(g);
    g.step = (dt: number, inp: SimInput) => {
      step(dt, inp);
      const raw = kv.getItem(SAVE_KEY);
      if (raw !== this.lastRaw) { this.lastRaw = raw; this.check(g, kv); }
    };
    return g;
  }

  private note(g: Game, kind: string, detail: string) {
    const p = g.player.pos;
    this.problems.push({ save: this.saves, time: +g.playTime.toFixed(1), where: `${g.zone} (${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}) mode=${g.mode}`, kind, detail });
  }

  check(live: Game, kv: MemoryKV) {
    this.saves++;
    const saved: SaveData = JSON.parse(kv.getItem(SAVE_KEY)!);
    const now = live.serialize();
    // 1. The save holds what the live game holds at the end of the step (state that only looks saved).
    for (const k of SETS) {
      const d = diff(now[k], saved[k]);
      if (d.onlyLive.length) this.note(live, 'unsaved-at-step-end', `${k}: ${d.onlyLive.join(', ')}`);
    }
    // 2. A fresh game loads it, keeps everything, and keeps the checkpoint.
    const loaded = new Game(copy(kv));
    if (!loaded.continueGame() || loadSave(copy(kv)).status !== 'ok') { this.note(live, 'load-failed', JSON.stringify(loadSave(copy(kv)).status)); return; }
    const back = loaded.serialize();
    for (const k of SETS) {
      const d = diff(saved[k], back[k]);
      if (d.onlyLive.length) this.note(live, 'lost-on-load', `${k}: ${d.onlyLive.join(', ')}`);
      if (d.onlyLoaded.length) this.note(live, 'added-on-load', `${k}: ${d.onlyLoaded.join(', ')}`);
    }
    if (back.checkpointId !== saved.checkpointId) this.note(live, 'checkpoint-moved', `${saved.checkpointId} -> ${back.checkpointId}`);
    if (back.sliceComplete !== saved.sliceComplete) this.note(live, 'completion-changed', `${saved.sliceComplete} -> ${back.sliceComplete}`);
    if (back.maxHealth !== saved.maxHealth) this.note(live, 'max-health-changed', `${saved.maxHealth} -> ${back.maxHealth}`);
    // 3. Reload is a fixpoint: saving the loaded game and loading again changes nothing.
    const kv2 = new MemoryKV();
    const second = new Game(kv2);
    second.newGame();
    kv2.setItem(SAVE_KEY, JSON.stringify(back));
    const third = new Game(copy(kv2));
    third.continueGame();
    const again = third.serialize();
    for (const k of SETS) {
      const d = diff(back[k], again[k]);
      if (d.onlyLive.length || d.onlyLoaded.length) this.note(live, 'reload-not-stable', `${k}: -${d.onlyLive.join(',')} +${d.onlyLoaded.join(',')}`);
    }
    if (again.checkpointId !== back.checkpointId) this.note(live, 'reload-not-stable', `checkpoint ${back.checkpointId} -> ${again.checkpointId}`);
    // 4. Doors, bridges, gates and pickups derived from durable progress match the live world.
    if (live.mode === 'play' || live.mode === 'rail') {
      // Some solids are set by the region each frame (the hotel bed); let the loaded game take one idle step first.
      // Pickups are read before that step, so a fragment at the resumed post is not collected by the step itself.
      const pickups = worldState(loaded).pickups;
      loaded.step(1 / 60, emptyInput());
      const a = worldState(live), b = { ...worldState(loaded), pickups };
      for (const key of Object.keys(a) as (keyof typeof a)[]) {
        const d = diff(a[key], b[key]);
        if (d.onlyLive.length || d.onlyLoaded.length) this.note(live, 'world-differs', `${key}: live-only [${d.onlyLive.join(', ')}] loaded-only [${d.onlyLoaded.join(', ')}]`);
      }
    }
  }

  /** Load-time additions that PDD 8.4 requires: a boss reward interrupted by its dialogue, and flags derived from progress. */
  unexpected(): AuditProblem[] {
    const reward: Record<string, string[]> = { legs: ['legs', 'stand', 'collapse'], wing: ['wing'], kissmark: ['kissmark', 'heart'] };
    const repaired = new Set(Object.values(reward).flat());
    return this.problems.filter(p => {
      // The hotel bed solid is set from its saved flag on every frame inside the hotel (coast-hotel.ts); outside it is unused.
      if (p.kind === 'world-differs' && p.detail === 'solids: live-only [] loaded-only [ck_hotel_bed_folded]') return false;
      // Tutorial hints are written with the next save; losing one only shows the hint again.
      if (p.kind === 'unsaved-at-step-end' && p.detail.startsWith('tutorialIds:')) return false;
      if (p.kind !== 'added-on-load') return true;
      const [key, list] = p.detail.split(': ');
      const items = list.split(', ');
      if ((key === 'boneIds' || key === 'skillIds') && items.every(x => repaired.has(x))) return false;
      if (key === 'flags' && items.every(x => x === 'gb_final_ready')) return false;
      return true;
    });
  }

  report() {
    const lines = this.problems.map(p => `#${p.save} t=${p.time}s ${p.kind} at ${p.where}: ${p.detail}`);
    const text = `[save-audit] saves checked=${this.saves} problems=${this.problems.length}\n${lines.join('\n')}\n`;
    if (process.env.SAVE_AUDIT_OUT) writeFileSync(process.env.SAVE_AUDIT_OUT, text);
    console.log(text);
    return text;
  }
}
