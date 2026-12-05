// Applicability migration: historical console replay has no byte-bound browser adapter yet.
const requireCurrentReplay = () => { throw new Error('NOT RUN: browser replay needs a reviewed tape/artifact adapter; see docs/TEST_APPLICABILITY.md'); };
// Replays a tape recorded by tests/recorder.ts through the REAL app in a browser, using the debug
// handle `window.__bon3dr`. Every simulation step goes through the app's own event dispatch, so the
// HUD, menus, audio cues and world effects all react as in a real session, and whole frames are
// rendered along the way. Dev server only (nothing in the game imports this file):
//
//   const R = await import('/tests/replay-browser.ts');
//   await R.load('route');          // or 'hundred'
//   R.go(15000);                    // repeat until it reports done, reloading the page when it says so
//
// A tape entry 'R' stands for "close the tab and come back": the driver stops there and the page must
// be reloaded before carrying on, so the real continue-from-save path is what gets tested.
type Entry = (string | number)[];
interface State {
  name: string; entries: Entry[]; i: number; steps: number; frames: number; total: number;
  errors: string[]; diverged: string | null; done: boolean; needReload: boolean;
  log: string[]; lastKey: string; music: Set<string>;
}

const H = () => (window as any).__bon3dr;
const press = (k: string) => ({ up: false, down: false, left: false, right: false, confirm: false, back: false, pause: false, [k]: true });
const KEY = (name: string) => `bon3dr.replay.${name}`;

export function fingerprint(g: any): string {
  const p = g.player;
  return [p.pos.x.toFixed(3), p.pos.y.toFixed(3), p.pos.z.toFixed(3), g.mode, g.zone, p.health, g.collected.size, g.bones.size, g.defeated.size].join('|');
}

/** Fetch a tape. After a page reload this picks up where the previous page stopped. */
export async function load(name: string, restart = false): Promise<string> {
  requireCurrentReplay();
  const res = await fetch(`/tapes/${name}.json`);
  if (!res.ok) throw new Error(`no tape at /tapes/${name}.json (run "npm run tape" first)`);
  return loadEntries(name, await res.json() as Entry[], restart);
}

/** Use the same replay from a packed, offline file when the host already has its tape. */
export function loadEntries(name: string, entries: Entry[], restart = false): string {
  requireCurrentReplay();
  if (restart) sessionStorage.removeItem(KEY(name));
  const saved = JSON.parse(sessionStorage.getItem(KEY(name)) || 'null') as { i: number; steps: number; frames: number; errors: string[]; log: string[]; music: string[] } | null;
  const end = entries[entries.length - 1];
  const st: State = {
    name, entries, i: saved?.i ?? 0, steps: saved?.steps ?? 0, frames: saved?.frames ?? 0, total: end[0] === 'E' ? end[1] as number : 0,
    errors: saved?.errors ?? [], diverged: null, done: false, needReload: false, log: saved?.log ?? [], lastKey: '', music: new Set(saved?.music ?? []),
  };
  (window as any).__replay = st;
  if (!(window as any).__replayHooked) {
    (window as any).__replayHooked = true;
    window.addEventListener('error', e => st.errors.push(`window error: ${e.message} @step ${st.steps}`));
    window.addEventListener('unhandledrejection', e => st.errors.push(`unhandled rejection: ${String((e as PromiseRejectionEvent).reason)} @step ${st.steps}`));
    const ce = console.error.bind(console);
    console.error = (...a: unknown[]) => { st.errors.push(`console.error: ${a.map(String).join(' ').slice(0, 300)} @step ${st.steps}`); ce(...a); };
  }
  H().drive(true);
  return `tape ${name}: ${entries.length} entries, ${st.total} steps, resuming at entry ${st.i}`;
}

/**
 * Run for up to `budgetMs`, rendering a full frame every `frameEvery` steps. Stops early at `untilStep`.
 * Frames are given simulated time (frameEvery / 60 s), so the camera, HUD timers and audio scheduling
 * behave as they would at normal speed even though the replay runs much faster than real time.
 */
export function go(budgetMs = 15000, frameEvery = 6, untilStep = Infinity,
  enter: (action: 'newGame' | 'continueGame') => void = action => H().app[action]()) {
  requireCurrentReplay();
  const st = (window as any).__replay as State, h = H(), g = h.game;
  const t0 = performance.now();
  const fail = (what: string, e: unknown) => { if (st.errors.length < 40) st.errors.push(`${what}: ${(e as Error)?.stack?.split('\n').slice(0, 3).join(' | ') ?? e} @step ${st.steps} mode=${g.mode} zone=${g.zone}`); };
  const tick = () => { try { h.tick(frameEvery / 60); st.frames++; st.music.add(h.audio.wantTrack); } catch (e) { fail('frame', e); } };
  const milestone = () => {
    const b = g.activeBoss(); const key = `${g.mode}/${g.zone}/${b ? b.id + ':' + b.hits : '-'}/${g.bones.size}/${g.defeated.size}`;
    if (key !== st.lastKey) { st.lastKey = key; st.log.push(`${st.steps} ${key}`); }
  };
  st.needReload = false;
  while (st.i < st.entries.length && !st.diverged && st.steps < untilStep && performance.now() - t0 < budgetMs) {
    const e = st.entries[st.i];
    if (typeof e[0] === 'number') {
      const b = e[2] as number;
      const inp = { mx: e[0], mz: e[1] as number, jump: !!(b & 1), jumpHeld: !!(b & 2), attack: !!(b & 4), charge: !!(b & 8), interact: !!(b & 16), ability: !!(b & 32), form: !!(b & 64), skip: !!(b & 128), railX: e[3] as number, menuY: e[4] as number };
      try { h.stepRaw(inp); } catch (err) { fail('step', err); }
      st.steps++; st.i++;
      if (st.steps % frameEvery === 0) { tick(); milestone(); }
      continue;
    }
    switch (e[0]) {
      case 'N': break;
      case 'R':
        // a reload point: stop here unless this page has just been loaded for it
        if (st.i !== 0 && !(window as any).__replayFresh) { st.needReload = true; }
        (window as any).__replayFresh = false;
        break;
      case 'G': enter('newGame'); g.player.pos.y = g.player.prev.y = e[2] as number; break;   // the app drops the torso in from above; the taped run did not
      case 'L': enter('continueGame'); break;
      case 'C': h.tick(); if (!h.ui.menuOpen) fail('choice menu did not open', ''); for (let k = 0; k < (e[1] as number); k++) h.ui.handle(press('down')); h.ui.handle(press('confirm')); if (g.mode === 'choice') { fail('choice menu did not pick', ''); g.pickChoice(e[1]); h.ui.closeAll(); } break;
      case 'X': h.tick(); if (!h.ui.menuOpen) fail('completion screen did not open', ''); h.ui.handle(press('confirm')); if (g.mode === 'complete') { fail('completion screen did not continue', ''); g.continueExploring(); h.ui.closeAll(); } break;
      case 'H': g.hurtPlayer(e[1], e[2], e[3]); break;
      case 'HP': g.player.health = e[1] as number; break;
      case 'F': { const got = fingerprint(g); if (got !== e[1]) st.diverged = `at step ${st.steps}: app ${got} / tape ${e[1]}`; break; }
      case 'E': st.done = true; break;
    }
    if (st.needReload) break;
    st.i++;
  }
  if (st.needReload) (window as any).__replayFresh = false;
  sessionStorage.setItem(KEY(st.name), JSON.stringify({ i: st.i, steps: st.steps, frames: st.frames, errors: st.errors, log: st.log, music: [...st.music] }));
  return {
    done: st.done, needReload: st.needReload, diverged: st.diverged, steps: st.steps, of: st.total, frames: st.frames, errors: st.errors,
    at: `${g.mode}/${g.zone}`, events: [...(h.seen as Set<string>)].sort(), music: [...st.music].sort(),
  };
}

/** Call once on a freshly loaded page before go(), when resuming at a reload point. */
export function fresh() { requireCurrentReplay(); (window as any).__replayFresh = true; }
export function log(): string[] { return ((window as any).__replay as State).log; }
