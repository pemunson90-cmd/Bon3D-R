// Entry point: boots the renderer, wires input/audio/UI to the simulation and runs the frame loop.
import './ui/style.css';
import { Game, SimEvent } from './sim/game';
import { emptyInput, SimInput, TUNE } from './sim/player';
import { backhandStrike } from './sim/arms-combat';
import { KV, MemoryKV, tributaryStorage } from './sim/save';
import { createGfx, Gfx } from './render/renderer';
import { WorldView } from './render/world';
import { CameraRig } from './render/camera';
import { Input } from './input/input';
import { touchButtons } from './input/touch-layout';
import { AudioSys } from './audio/audio';
import { audioCue } from './audio/mix';
import { UI, App } from './ui/ui';
import { loadSettings, saveSettings } from './ui/settings';
import { showGraphicsRecovery } from './ui/graphics-recovery';

const STEP = 1 / 60;
// Only a failure before the renderer exists is a graphics failure; later boot errors are reported as such.
let rendererStarted = false;

function storage(): KV {
  try { const k = '__bon3dr_probe'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return localStorage; }
  catch { return new MemoryKV(); }
}

const CAPTIONS: [number, number, string][] = [
  [0.4, 3.0, 'BONED II. The final battle.'],
  [3.3, 5.5, 'It went badly. It went badly very quickly.'],
  [5.8, 8.1, 'He took the legs. The wing. The skull. Most of the dignity.'],
  [8.4, 10.8, 'He left the gut. The gut has opinions.'],
];

async function boot() {
  const canvas = document.getElementById('game') as HTMLCanvasElement;
  const touchRoot = document.getElementById('touch')!, uiRoot = document.getElementById('ui')!, bootEl = document.getElementById('boot')!;
  const kv = storage();
  const profile = tributaryStorage(kv, 'connected-campaign-04-20261205.', [
    'connected-campaign-03-20261204.',
    'connected-campaign-02-20261203.',
    'connected-campaign-01-20261202.',
    'connected-regions-02-20261202.',
    'connected-regions-01-20261202.',
    'full-game-foundation-20261202.',
    'connected-necropolis-return-20261202.', 'connected-playtest-20261202.',
    'quay-ledger-stair-20261202.', 'industrial-readability-20261202.', 'industrial-air-20261202.',
    'quay-readable-poke-20261202.', 'quay-input-parity-20261202.', 'quay-return-20261202.',
    'feature-review-20261202.', 'tributary.',
  ]);
  // Inherit common preferences until this candidate has its own settings.
  const settings = loadSettings({ ...profile, getItem: key => profile.getItem(key) ?? kv.getItem(key) });
  const params = new URLSearchParams(location.search);
  const forceGL = params.get('gl') === '1';

  const gfx: Gfx = await createGfx(canvas, forceGL);
  rendererStarted = true;
  console.info(`[Bon3D/R] renderer backend: ${gfx.info.backend} | adapter: ${gfx.info.adapter} | three r${gfx.info.three}${gfx.info.note ? ' | ' + gfx.info.note : ''}`);

  const game = new Game(profile);
  const world = new WorldView(game);
  const cam = new CameraRig();
  const input = new Input(canvas, touchRoot);
  const audio = new AudioSys();
  let state: 'title' | 'play' = 'title';
  let fps = 60, time = 0, acc = 0, last = performance.now(), skipNext = false, cutFx = 0;
  let freeCam: number[] | null = null;   // debug: fixed camera for screenshots
  let external = false;                  // debug: an outside driver steps the simulation (tests/replay-browser.ts)
  const seen = new Set<string>();        // debug: event types delivered so far

  const app: App = {
    settings, gfx: gfx.info,
    hasSave: () => game.hasSave(),
    saveNote: () => (game.loadStatus === 'corrupt' ? 'A damaged save was found and set aside. Starting a new game is safe.' : game.loadStatus === 'recovered' ? 'The main save was damaged, so the backup copy will be used.' : game.loadStatus === 'newer' ? 'This save was made by a newer build. It is kept aside, and starting a new game here will not erase it.' : kv instanceof MemoryKV ? 'Browser storage is blocked: progress will not survive closing this tab.' : ''),
    newGame() {
      ui.closeAll(); state = 'play';
      game.newGame();
      game.player.pos.y = 9; game.player.prev.y = 9;
      cam.snapBehind(game.player.yaw); cutFx = 0;
      ui.setHudVisible(false); ui.setFade(true); setTimeout(() => ui.setFade(false), 60);
      input.clearPresses(); acc = 0;
    },
    continueGame() {
      if (!game.continueGame()) { ui.toast('That save could not be loaded.', 'sys'); return; }
      ui.closeAll(); state = 'play'; cam.snapBehind(game.player.yaw);
      ui.setHudVisible(true); ui.setFade(true); setTimeout(() => ui.setFade(false), 60);
      input.clearPresses(); acc = 0;
    },
    resume() { ui.closeAll(); input.clearPresses(); acc = 0; },
    quitToTitle() { game.grips.release(); game.player.cancelPendingPoke(); state = 'title'; ui.setHudVisible(false); ui.setCaption(''); ui.showTitle(); input.lockToggle = false; },
    restartCheckpoint() { ui.closeAll(); game.respawn(); cam.snapBehind(game.player.yaw); input.clearPresses(); },
    applySettings() {
      audio.setVolumes(settings.music, settings.sfx, settings.voice);
      input.bindings = settings.bindings; input.padBindings = settings.padBindings; input.rumbleOn = settings.rumble;
      input.deadzone = settings.deadzone; input.touchSens = settings.touchSens;
      if (input.lockTap !== settings.lockTap) input.lockToggle = false;   // a switch of lock style starts unlocked
      // hints already on screen name the stick's side and the lock style: relabel them when either changes
      const relabel = input.lefty !== settings.leftHanded || input.lockTap !== settings.lockTap;
      input.lockTap = settings.lockTap; input.lefty = settings.leftHanded; touchRoot.classList.toggle('lefty', settings.leftHanded);
      if (relabel) ui.refreshLabels();
      uiRoot.style.setProperty('--sub', String(settings.textSize)); uiRoot.classList.toggle('hc', settings.highContrast);
      gfx.setScale(settings.renderScale, settings.retro);
      touchRoot.style.setProperty('--ts', String(settings.touchScale)); uiRoot.style.setProperty('--ts', String(settings.touchScale));
      game.textSpeed = 48 * settings.textSpeed;
      game.aimAssist = settings.aimAssist;
      game.legacyJank = settings.legacyJank;
      saveSettings(profile, settings);
      resize();
    },
    reloadWith(gl: boolean) { const u = new URL(location.href); if (gl) u.searchParams.set('gl', '1'); else u.searchParams.delete('gl'); location.href = u.toString(); },
    canQuit: () => window.matchMedia?.('(display-mode: standalone)').matches ?? false,
    quit: () => window.close(),
    fps: () => Math.round(fps),
    canFullscreen: () => !!document.documentElement.requestFullscreen && document.fullscreenEnabled !== false,
    isFullscreen: () => !!document.fullscreenElement,
    toggleFullscreen() {
      if (document.fullscreenElement) { void document.exitFullscreen?.(); return; }
      document.documentElement.requestFullscreen?.({ navigationUI: 'hide' } as any)
        .then(() => (screen.orientation as any)?.lock?.('landscape')?.catch?.(() => { /* not supported everywhere */ }))
        .catch(() => ui.toast('Fullscreen was refused by the browser.', 'sys'));
    },
  };
  const ui = new UI(uiRoot, input, audio, app);

  function resize() {
    game.grips.release(); game.player.cancelPendingPoke();
    const { w, h } = gfx.resize(); cam.setAspect(w / h);
    const width = window.innerWidth;
    // On the cover screen the compact action cluster must leave the entire left stick zone free.
    const widthLimit = width <= 560 ? (width * 0.58 - 16) / 208 : (width - 28) / 316;
    const touchSize = Math.min(settings.touchScale, Math.max(0.7, widthLimit), Math.max(0.7, (window.innerHeight - 95) / 302));
    touchRoot.style.setProperty('--ts', String(touchSize)); uiRoot.style.setProperty('--ts', String(touchSize));
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => { game.grips.release(); game.player.cancelPendingPoke(); setTimeout(resize, 120); });
  window.visualViewport?.addEventListener('resize', resize);
  document.addEventListener('fullscreenchange', () => setTimeout(resize, 80));
  app.applySettings();

  // Device labels are presentation, not a gameplay interruption.
  input.onDevice = () => { ui.refreshLabels(); };
  input.onGesture = () => { void audio.unlock(); };
  input.onPad = (on, id, standard) => {
    const name = id.split('(')[0].trim() || 'controller';
    ui.toast(on ? `Controller connected: ${name}${standard === false ? '. Its buttons are not in the standard layout, so prompts may name the wrong buttons; remap them under Controls.' : ''}` : `Controller disconnected: ${name}. Its held buttons were released.`, 'sys', on && standard === false ? 8 : 3.6);
  };
  gfx.onLost = msg => {
    // stop everything under the message: the frame loop, the simulation and the sound
    gfx.renderer.setAnimationLoop(null); audio.suspend(true); input.releaseAll();
    ui.fatal(msg + ' The game needs a reload to get its graphics device back.');
  };

  const unlock = () => { void audio.unlock(); };
  window.addEventListener('pointerdown', unlock, { capture: true });
  window.addEventListener('keydown', unlock, { capture: true });
  window.addEventListener('touchend', unlock, { capture: true });

  const pauseNow = () => { if (state === 'play' && !ui.menuOpen && (game.mode === 'play' || game.mode === 'rail')) { game.grips.release(); game.player.cancelPendingPoke(); input.releaseAll(); input.clearPresses(); ui.showPause(game); } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pauseNow(); audio.suspend(); } else audio.resume(); });
  window.addEventListener('blur', pauseNow);
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== canvas && input.device === 'kbm') pauseNow(); });

  ui.setHudVisible(false);
  ui.showTitle();
  bootEl.remove();

  function onEvent(e: SimEvent) {
    switch (e.t) {
      case 'sfx': {
        let gain = 1;
        if (e.x !== undefined) { const p = game.player.pos; const d = Math.hypot(e.x - p.x, (e.y ?? p.y) - p.y, (e.z ?? p.z) - p.z); gain = Math.max(0, 1 - d / 60) ** 1.4; }
        audio.sfx(e.id!, gain); world.handleEvent(e); break;
      }
      case 'fx': world.handleEvent(e); break;
      case 'toast': ui.toast(e.text!); break;
      case 'hint': ui.toast(e.text!, 'hint', 9); break;
      case 'bark': ui.bark(e.who!, e.text!); break;
      case 'zone': if (e.text) ui.showZone(e.text); break;
      case 'shake': cam.addShake(e.a ?? 0.4); break;
      case 'rumble': input.rumble(e.a ?? 0.4); break;
      case 'acquire': ui.flash(); break;
      case 'pokehit': ui.pokeHit(); break;
      case 'complete': ui.showComplete(game); break;
      case 'arrive': if (e.a !== undefined) cam.snapBehind(e.a); break;
      case 'respawn': cam.snapBehind(game.player.yaw); break;
      case 'transition':
        input.releaseAll(); input.clearPresses(); cam.snapBehind(game.player.yaw);
        ui.travelFade(); if (e.text) ui.showZone(e.text); break;
      case 'cutscene_end': ui.setCaption(''); ui.setHudVisible(true); world.villain.visible = false; cam.snapBehind(game.player.yaw); break;
      case 'bossstart': ui.toast(`${game.activeBoss()?.name ?? 'Boss'} wants a word.`, 'bark', 2.4); break;
    }
  }

  /** Deliver everything the simulation has raised since the last call to the HUD, sound and world. */
  function drain() { if (game.events.length) { for (const e of game.events) { seen.add(e.t); onEvent(e); } game.events.length = 0; } }

  function stageOpening(t: number) {
    // forceful attack, obscured figure, bones over the horizon
    const v = world.villain;
    v.visible = t < 8.6;
    const k = Math.min(1, Math.max(0, (t - 3.4) / 5));
    v.position.set(-6 - k * 26, 0 - k * 1.5, -1 + k * 7);
    v.rotation.y = t < 3.4 ? 0.9 : 0.9 + Math.min(1, (t - 3.4) / 1.2) * 2.6;
    v.scale.setScalar(1 - k * 0.25);
    const skull = v.getObjectByName('skull'); if (skull) skull.position.y = 8.3 + Math.sin(t * 5) * 0.12;
    const p = game.player.pos;
    if (cutFx === 0 && t > 0.15) {
      cutFx = 1; ui.flash(); audio.sfx('crash'); audio.sfx('death'); cam.addShake(1);
      for (let i = 0; i < 46; i++) { const a = Math.random() * 6.283, s = 9 + Math.random() * 16; world.fx.spawn({ shape: 'bone', x: p.x * 0 + 0, y: 2.5, z: 12, vx: Math.cos(a) * s, vy: 9 + Math.random() * 12, vz: Math.sin(a) * s, life: 3.4, size: 0.7, size2: 0.25, color: 0xf2ecd8, grav: 9, spin: 8 }); }
      world.fx.burst('dust', 0, 0.2, 13);
    }
    if (cutFx === 1 && t > 1.0) { cutFx = 2; world.fx.burst('dust', p.x, 0.2, p.z); audio.sfx('land'); }
    let cap = '';
    for (const [a, b, text] of CAPTIONS) if (t >= a && t < b) cap = text;
    ui.setCaption(cap);
  }

  function frame(forceDt?: number) {
    const now = performance.now();
    let dt = (now - last) / 1000; last = now;
    if (typeof forceDt === 'number') dt = forceDt;   // debug: an outside driver supplies the clock
    fps += (1 / Math.max(dt, 1e-4) - fps) * 0.05;   // from the real frame time, before it is clamped for the simulation
    if (dt > 0.1) dt = 0.1; if (dt <= 0) dt = 0.001;
    time += dt;
    input.poll(dt, settings.sens);
    const u = input.takeUi();
    const inGame = state === 'play';

    if (!inGame) {
      ui.handle(u);
      cam.title(time);
      input.clearPresses();
    } else if (ui.menuOpen) {
      ui.handle(u);
      input.clearPresses();
    } else {
      // take the press first: left in the queue it fired again a frame later, so skipping a dialogue with the
      // pause control then popped the pause menu open (or skipped the next dialogue as well)
      const pausePressed = input.take('pause');
      if (u.pause || pausePressed) {
        if (game.mode === 'play' || game.mode === 'rail') pauseNow();
        else skipNext = true;
      }
      if (!ui.menuOpen && !external) {
        acc += dt; let n = 0;
        const [fx, fz] = cam.forward();
        while (acc >= STEP && n < 5) {
          const inp = (game.mode === 'choice' || game.mode === 'complete') ? emptyInput() : input.sim(fx, fz);
          if (skipNext) { inp.skip = true; skipNext = false; }
          game.step(STEP, inp);
          acc -= STEP; n++;
          drain();
        }
        if (n === 5) acc = 0;
      }
      if (game.mode === 'cutscene' && game.cutscene) stageOpening(game.cutscene.t);
      if (game.mode === 'choice' && game.choice && !ui.menuOpen) { input.holdNav(); ui.showChoice(game); }
      if (game.mode === 'complete' && !ui.menuOpen) { input.holdNav(); ui.showComplete(game); }
      cam.update(game, input.lookX, input.lookY, dt, { sens: 1, invertY: settings.invertY, invertX: settings.invertX, auto: settings.autoCam && !(input.device === 'kbm' && document.pointerLockElement === canvas), lock: input.lock, shakeScale: settings.shake, dist: settings.camDist, overhead: settings.overheadCam }, time, input.take('recenter'), external ? 1 : Math.min(1, acc / STEP));
    }

    // events raised outside a step (a menu action, a respawn from the pause menu) are delivered this frame too
    drain();
    if (freeCam) { cam.cam.position.set(freeCam[0], freeCam[1], freeCam[2]); cam.cam.lookAt(freeCam[3], freeCam[4], freeCam[5]); }
    const alpha = inGame && !ui.menuOpen && !external ? Math.min(1, acc / STEP) : 1;
    world.update(game, ui.menuOpen && inGame ? 0 : dt, alpha, time, cam.cam, !inGame);
    // A short line of sparks follows the real hit direction, independent of frame rate.
    if (inGame && !ui.menuOpen && game.player.thrustT > 0 && Math.floor(time * 45) !== Math.floor((time - dt) * 45)) {
      const p = game.player, reach = 0.7 + 1.1 * (1 - p.thrustT / TUNE.thrustDuration);
      const hand = p.strikeKind === 'backhand' ? backhandStrike(p.pos, p.yaw, p.thrustT) : null;
      if (!hand || hand.active) world.fx.spawn({ shape: 'star', x: hand ? hand.center.x : p.pos.x + Math.sin(p.yaw) * reach,
        y: hand ? hand.center.y : p.pos.y + (p.form === 'upright' ? 0.5 : 0.1), z: hand ? hand.center.z : p.pos.z + Math.cos(p.yaw) * reach,
        life: 0.13, size: hand ? .18 : .32, size2: 0.02, color: hand ? 0xd6f0df : 0xffe6a0 });
    }
    if (!inGame) { world.player.root.visible = false; world.cart.visible = false; world.villain.visible = false; }
    ui.update(game, dt, inGame);

    // touch buttons only show what currently does something
    if (input.device === 'touch') { const t = touchButtons(game); input.setTouchVisible(t.show, t.labels); }
    // keep the mouse captured through dialogue and cutscenes; only menus release it
    input.wantPointerLock = inGame && !ui.menuOpen && game.mode !== 'choice' && game.mode !== 'complete';
    if (!input.wantPointerLock && document.pointerLockElement === canvas) document.exitPointerLock();

    const cue = audioCue({ title: state === 'title', menu: ui.menuOpen, mode: game.mode,
      zone: game.zone, boss: game.activeBoss()?.id ?? null, reunited: game.defeated.has('lilith') });
    audio.music(cue.track); audio.setScene(cue.level);
    const p = game.player;
    audio.loops(dt, { charging: inGame && !ui.menuOpen && p.charging, charge: p.charge, gliding: inGame && !ui.menuOpen && p.gliding, rail: inGame && !ui.menuOpen && game.mode === 'rail', railSpeed: game.cart.speed });
    ui.setNotice(audio.waiting && !document.hidden ? 'Sound is waiting for one tap, click or key press.' : '', unlock, inGame);

    gfx.renderer.render(world.scene, cam.cam);
  }
  resize();
  gfx.renderer.setAnimationLoop(() => frame());

  // Debug handle for automated checks and curious people. Not used by the game itself.
  const camOpts = () => ({ sens: 1, invertY: settings.invertY, invertX: settings.invertX, auto: false, lock: input.lock, shakeScale: 0, dist: settings.camDist, overhead: settings.overheadCam });
  (window as any).__bon3dr = {
    game, world, cam, input, audio, gfx, ui, app, get state() { return state; },
    /** Hand the simulation to an outside driver: the frame loop stops stepping it. */
    drive(on: boolean) { external = on; acc = 0; },
    /** One exact simulation step, with its events delivered to UI, audio and world as the frame loop does. */
    stepRaw(inp: SimInput) { game.step(STEP, inp); drain(); },
    /** One whole frame (camera, world, HUD, audio, render) right now; `dt` stands in for the real clock if given. */
    tick(dt?: number) { frame(dt); },
    seen,
    /** Fixed camera for screenshots: view(x, y, z, lookX, lookY, lookZ), or view() to release. */
    view(...v: number[]) { freeCam = v.length === 6 ? v : null; },
    /** Step the simulation directly (the frame loop may be throttled in a background tab). */
    adv(sec: number, inp: Record<string, unknown> = {}) {
      const n = Math.max(1, Math.round(sec * 60));
      for (let i = 0; i < n; i++) {
        const s = { ...emptyInput(), ...inp } as any;
        if (i > 0) { s.jump = false; s.attack = false; s.interact = false; s.ability = false; s.form = false; s.skip = false; }
        game.step(STEP, s);
        if (game.events.length) { for (const e of game.events) onEvent(e); game.events.length = 0; }
      }
      for (let i = 0; i < 40; i++) cam.update(game, 0, 0, 1 / 30, camOpts(), time, false);
      return { mode: game.mode, pos: game.player.pos, zone: game.zone };
    },
    /** Put the player somewhere and aim the camera (debug/screenshot aid only). */
    tp(x: number, y: number, z: number, camYaw?: number, pitch?: number) {
      game.player.teleport(x, y, z);
      if (camYaw !== undefined) cam.yaw = camYaw; if (pitch !== undefined) cam.pitch = pitch;
      for (let i = 0; i < 30; i++) game.step(STEP, emptyInput());
      game.events.length = 0;
      for (let i = 0; i < 60; i++) cam.update(game, 0, 0, 1 / 30, camOpts(), time, false);
    },
  };
}

boot().catch(err => {
  console.error(err);
  showGraphicsRecovery(err instanceof Error ? err.message : String(err), rendererStarted ? 'The game could not start' : undefined);
});
