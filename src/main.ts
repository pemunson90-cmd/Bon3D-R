import { OPENING_BONE_IMPACT, OpeningBoneScatterView } from './render/opening-bone-scatter';
import { updateOpeningHolderPerformance } from './render/opening-holder-performance';
import { BIG_FINISH, OPENING_IMPACT_TIME } from './sim/dead-end-region-origin';
// Entry point: boots the renderer, wires input/audio/UI to the simulation and runs the frame loop.
import './ui/style.css';
import { Game, SimEvent } from './sim/game';
import { emptyInput, SimInput } from './sim/player';
import { isCombatResult, resetCombatFeedback } from './sim/combat-feedback';
import { clearThrustPath } from './sim/combat';
import { KV, MemoryKV, SaveSession, SAVE_SLOTS, SaveSlot, loadSave, prefixedStorage, tributaryStorage } from './sim/save';
import { createGfx, Gfx } from './render/renderer';
import { DressRehearsal } from './render/dress-rehearsal';
import { WorldView } from './render/world';
import { CameraRig, bossViewTargetId } from './render/camera';
import { Input } from './input/input';
import { touchButtons } from './input/touch-layout';
import { AudioSys } from './audio/audio';
import { audioCue } from './audio/mix';
import { UI, App } from './ui/ui';
import { loadSettings, saveSettings, SETTINGS_KEY } from './ui/settings';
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
  const campaign = 'connected-campaign-44-20261211.';
  const campaign43 = 'connected-campaign-43-20261211.';
  const campaign42 = 'connected-campaign-42-20261211.';
  const campaign41 = 'connected-campaign-41-20261211.';
  const campaign40 = 'connected-campaign-40-20261211.';
  const campaign39 = 'connected-campaign-39-20261211.';
  const campaign38 = 'connected-campaign-38-20261211.';
  const campaign37 = 'connected-campaign-37-20261211.';
  const campaign36 = 'connected-campaign-36-20261211.';
  const campaign35 = 'connected-campaign-35-20261211.';
  const campaign34 = 'connected-campaign-34-20261211.';
  const campaign33 = 'connected-campaign-33-20261211.';
  const campaign32 = 'connected-campaign-32-20261211.';
  const campaign31 = 'connected-campaign-31-20261211.';
  const campaign30 = 'connected-campaign-30-20261211.';
  const campaign29 = 'connected-campaign-29-20261211.';
  const campaign28 = 'connected-campaign-28-20261211.';
  const campaign27 = 'connected-campaign-27-20261211.';
  const campaign26 = 'connected-campaign-26-20261211.';
  const campaign25 = 'connected-campaign-25-20261211.';
  const campaign24 = 'connected-campaign-24-20261211.';
  const campaign23 = 'connected-campaign-23-20261211.';
  const campaign22 = 'connected-campaign-22-20261211.';
  const campaign21 = 'connected-campaign-21-20261211.';
  const campaign20 = 'connected-campaign-20-20261211.';
  const campaign19 = 'connected-campaign-19-20261211.';
  const campaign18 = 'connected-campaign-18-20261211.';
  const campaign17 = 'connected-campaign-17-20261211.';
  const campaign16 = 'connected-campaign-16-20261211.';
  const campaign15 = 'connected-campaign-15-20261211.';
  const campaign14 = 'connected-campaign-14-20261210.';
  const campaign13 = 'connected-campaign-13-20261210.';
  const campaign12 = 'connected-campaign-12-20261210.';
  const campaign11 = 'connected-campaign-11-20261210.';
  const campaign10 = 'connected-campaign-10-20261210.';
  const campaign09 = 'connected-campaign-09-20261210.';
  const campaign08 = 'connected-campaign-08-20261210.';
  const campaign07 = 'connected-campaign-07-20261210.';
  const campaign06 = 'connected-campaign-06-20261210.';
  const campaign05 = 'connected-campaign-05-20261210.';
  const campaign04 = 'connected-campaign-04-20261205.';
  const profile = prefixedStorage(kv, campaign);
  const firstSlot = tributaryStorage(kv, campaign + 'slot1.', [
    campaign,
    campaign43,
    campaign42,
    campaign41,
    campaign40,
    campaign39,
    campaign38,
    campaign37,
    campaign36,
    campaign35,
    campaign34,
    campaign33,
    campaign32,
    campaign31,
    campaign30,
    campaign29,
    campaign28,
    campaign27,
    campaign26,
    campaign25,
    campaign24,
    campaign23,
    campaign22,
    campaign21,
    campaign20,
    campaign19,
    campaign18,
    campaign17,
    campaign16,
    campaign15,
    campaign14,
    campaign13,
    campaign12,
    campaign11,
    campaign10,
    campaign09,
    campaign08,
    campaign07,
    campaign06,
    campaign05,
    campaign04,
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
  // Read older preferences in order. Options writes still use the current profile.
  const settings = loadSettings(kv, [campaign, campaign43, campaign42, campaign41, campaign40, campaign39, campaign38, campaign37, campaign36, campaign35, campaign34, campaign33, campaign32, campaign31, campaign30, campaign29, campaign28, campaign27, campaign26, campaign25, campaign24, campaign23, campaign22, campaign21, campaign20, campaign19, campaign18, campaign17, campaign16, campaign15, campaign14, campaign13, campaign12, campaign11, campaign10, campaign09, campaign08, campaign07, campaign06, campaign05, campaign04, ''].map(prefix => prefix + SETTINGS_KEY));
  const params = new URLSearchParams(location.search);
  const forceGL = params.get('gl') === '1';

  const gfx: Gfx = await createGfx(canvas, forceGL);
  rendererStarted = true;
  console.info(`[Bon3D/R] renderer backend: ${gfx.info.backend} | adapter: ${gfx.info.adapter} | three r${gfx.info.three}${gfx.info.note ? ' | ' + gfx.info.note : ''}`);

  const slots = SAVE_SLOTS.map(slot => new SaveSession(slot === 1 ? firstSlot : prefixedStorage(profile, `slot${slot}.`)));
  let selected: SaveSlot = 1;
  try {
    const remembered = profile.getItem('selectedSlot');
    selected = SAVE_SLOTS.find(slot => String(slot) === remembered) ?? 1;
  } catch { /* use slot 1 */ }
  const game = new Game(slots[selected - 1]);
  const world = new WorldView(game);
  world.detail = !settings.retro && settings.renderScale > .6;
  const openingScatter = new OpeningBoneScatterView();
  world.scene.add(openingScatter.group);
  const cam = new CameraRig();
  const input = new Input(canvas, touchRoot);
  const audio = new AudioSys();
  let stage: DressRehearsal | undefined;
  let state: 'title' | 'play' = 'title';
  let fps = 60, time = 0, acc = 0, last = performance.now(), skipNext = false, cutFx = 0;
  let freeCam: number[] | null = null;   // debug: fixed camera for screenshots
  let external = false;                  // debug: an outside driver steps the simulation (tests/replay-browser.ts)
  const seen = new Set<string>();        // debug: event types delivered so far

  const app: App = {
    settings, gfx: gfx.info,
    selectedSlot: () => selected,
    slotStatus: slot => loadSave(slots[slot - 1], false).status,
    selectSlot(slot) {
      if (state !== 'title') return;
      selected = slot;
      game.kv = slots[slot - 1];
      game.hasSave();
      try { profile.setItem('selectedSlot', String(slot)); } catch { /* selection still works this session */ }
      return game.loadStatus;
    },
    saveNote: () => (game.loadStatus === 'corrupt' ? 'A damaged save was found and set aside. Starting a new game is safe.' : game.loadStatus === 'recovered' ? 'The main save was damaged, so the backup copy will be used.' : game.loadStatus === 'newer' ? 'This save was made by a newer build. It is kept aside, and starting a new game here will not erase it.' : kv instanceof MemoryKV ? 'Browser storage is blocked: progress will not survive closing this tab.' : ''),
    newGame(slot = selected, replace = false) {
      if (slot !== selected || state !== 'title') return;
      if (!replace && loadSave(game.kv, false).status !== 'none') { ui.showTitle(); return; }
      game.newGame(replace);
      if (replace && game.saveFailed) {
        ui.showTitle();
        ui.toast('Could not replace this slot. Reload to check its saved progress.', 'sys');
        return;
      }
      ui.closeAll(); state = 'play';
      game.player.pos.y = 9; game.player.prev.y = 9;
      cam.snapBehind(game.player.yaw); cutFx = 0;
      ui.setHudVisible(false); ui.setFade(true); setTimeout(() => ui.setFade(false), 60);
      input.clearPresses(); acc = 0;
    },
    continueGame(slot = selected) {
      if (slot !== selected || state !== 'title') return;
      if (!game.continueGame()) { ui.toast('That save could not be loaded.', 'sys'); return; }
      ui.closeAll(); state = 'play'; cam.snapBehind(game.player.yaw);
      ui.setHudVisible(true); ui.setFade(true); setTimeout(() => ui.setFade(false), 60);
      input.clearPresses(); acc = 0;
    },
    resume() { ui.closeAll(); input.clearPresses(); acc = 0; },
    quitToTitle() { game.grips.release(); game.player.cancelPendingPoke(); resetCombatFeedback(game); state = 'title'; ui.setHudVisible(false); ui.setCaption(''); ui.showTitle(); input.clearBossViewLock(); },
    restartCheckpoint() { ui.closeAll(); game.respawn(); cam.snapBehind(game.player.yaw); input.clearPresses(); },
    applySettings() {
      audio.setVolumes(settings.music, settings.sfx, settings.voice);
      input.bindings = settings.bindings; input.padBindings = settings.padBindings; input.rumbleOn = settings.rumble;
      input.deadzone = settings.deadzone; input.touchSens = settings.touchSens;
      if (input.lockTap !== settings.lockTap) input.clearBossViewLock();   // a switch of lock style starts unlocked
      // hints already on screen name the stick's side and the lock style: relabel them when either changes
      const relabel = input.lefty !== settings.leftHanded || input.lockTap !== settings.lockTap;
      input.lockTap = settings.lockTap; input.lefty = settings.leftHanded; touchRoot.classList.toggle('lefty', settings.leftHanded);
      if (relabel) ui.refreshLabels();
      uiRoot.style.setProperty('--sub', String(settings.textSize)); uiRoot.classList.toggle('hc', settings.highContrast);
      gfx.setScale(settings.renderScale, settings.retro);
      world.detail = !settings.retro && settings.renderScale > .6;
      touchRoot.style.setProperty('--ts', String(settings.touchScale)); uiRoot.style.setProperty('--ts', String(settings.touchScale));
      game.textSpeed = 48 * settings.textSpeed;
      game.aimAssist = settings.aimAssist;
      game.player.classicStrikeChain = settings.classicStrikeChain;
      game.diveAscentMode = settings.diveAscentMode;
      game.legacyJank = settings.legacyJank;
      saveSettings(profile, settings);
      cancelContextualInput();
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

  function cancelContextualInput() {
    game.grips.release(); game.player.cancelPendingPoke(); resetCombatFeedback(game);
  }

  function resize() {
    const { w, h } = gfx.resize(); cam.setAspect(w / h);
    const width = window.innerWidth;
    // On the cover screen the compact action cluster must leave the entire left stick zone free.
    const widthLimit = width <= 560 ? (width * 0.58 - 16) / 208 : (width - 28) / 316;
    const touchSize = Math.min(settings.touchScale, Math.max(0.7, widthLimit), Math.max(0.7, (window.innerHeight - 95) / 302));
    touchRoot.style.setProperty('--ts', String(touchSize)); uiRoot.style.setProperty('--ts', String(touchSize));
  }
  input.onViewportInterrupt = cancelContextualInput;
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 120));
  window.visualViewport?.addEventListener('resize', resize);
  document.addEventListener('fullscreenchange', () => setTimeout(() => {
    cancelContextualInput();
    resize();
  }, 80));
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

  const pauseNow = () => { if (state === 'play' && !ui.menuOpen && (game.mode === 'play' || game.mode === 'rail')) { game.grips.release(); game.player.cancelPendingPoke(); resetCombatFeedback(game); input.releaseAll(); input.clearPresses(); ui.showPause(game); } };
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
        if (e.id === 'acquire' && game.card) gain *= .46;
        audio.sfx(e.id!, gain, game.bones); world.handleEvent(e); break;
      }
      case 'fx': world.handleEvent(e); break;
      case 'toast': ui.toast(e.text!); break;
      case 'hint': ui.toast(e.text!, 'hint', 9); break;
      case 'bark': ui.bark(e.who!, e.text!); break;
      case 'zone': if (e.text) ui.showZone(e.text); break;
      case 'shake': cam.addShake(e.a ?? 0.4); break;
      case 'combat-result': if (isCombatResult(e.id)) input.combatRumble(e.id, e.a); break;
      case 'rumble': input.rumble(e.a ?? 0.4); break;
      case 'acquire':
        if (e.id) audio.sfx('fit_' + e.id, 1, game.bones);
        break;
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
    updateOpeningHolderPerformance(world.villain, t, BIG_FINISH, game.level.spawn);
    const p = game.player.pos;
    if (cutFx === 0 && t >= OPENING_IMPACT_TIME) {
      cutFx = 1; ui.flash(); audio.sfx('crash'); audio.sfx('death'); cam.addShake(1);
      world.fx.burst('dust', BIG_FINISH.x, .2, BIG_FINISH.z + 13);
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
      input.clearPresses();
      if (ui.rehearsal) {
        stage ??= new DressRehearsal(audio);
        stage.update(ui.rehearsal,dt,cam.cam.aspect);
        ui.update(game,dt,false);
        ui.setNotice('',unlock,false);
        gfx.renderer.render(stage.scene,stage.camera);
        return;
      }
      stage?.leave();
      cam.title(time);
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
      const recenter = input.take('recenter');
      const lock = input.resolveBossViewLock(ui.menuOpen ? null : bossViewTargetId(game), recenter);
      cam.update(game, input.lookX, input.lookY, dt, { sens: 1, invertY: settings.invertY, invertX: settings.invertX, auto: settings.autoCam && !(input.device === 'kbm' && document.pointerLockElement === canvas), lock, moveX: input.moveX, moveY: input.moveY, shakeScale: settings.shake, dist: settings.camDist, overhead: settings.overheadCam }, time, recenter, external ? 1 : Math.min(1, acc / STEP));
      ui.setBossViewStatus(cam.bossViewStatus);
    }

    // events raised outside a step (a menu action, a respawn from the pause menu) are delivered this frame too
    drain();
    if (freeCam) { cam.cam.position.set(freeCam[0], freeCam[1], freeCam[2]); cam.cam.lookAt(freeCam[3], freeCam[4], freeCam[5]); }
    const alpha = inGame && !ui.menuOpen && !external ? Math.min(1, acc / STEP) : 1;
    openingScatter.update(inGame && game.cutscene?.id === 'opening' ? { time: game.cutscene.t, ...OPENING_BONE_IMPACT } : null);
    world.update(game, ui.menuOpen && inGame ? 0 : dt, alpha, time, cam.cam, !inGame);
    const contact = inGame && !ui.menuOpen ? game.player.strikeContact() : null;
    if (contact && Math.floor(time * 35) !== Math.floor((time - dt) * 35)
      && clearThrustPath(game.cols, contact.origin, contact.center)) {
      const { x, y, z } = contact.center;
      const hand = contact.kind === 'backhand', heel = contact.kind === 'heel_drop';
      world.fx.spawn({ shape: 'star', x, y, z, life: .12, size: hand ? .18 : .28, size2: .02,
        color: hand ? 0xd6f0df : heel ? 0xebc7a4 : 0xffe6a0 });
    }
    if (!inGame) { world.player.root.visible = false; world.cart.visible = false; world.villain.visible = false; }
    ui.update(game, dt, inGame);

    // touch buttons only show what currently does something
    if (input.device === 'touch') { const t = touchButtons(game); input.setTouchVisible(t.show, t.labels); }
    // keep the mouse captured through dialogue and cutscenes; only menus release it
    input.wantPointerLock = inGame && !ui.menuOpen && game.mode !== 'choice' && game.mode !== 'complete';
    if (!input.wantPointerLock && document.pointerLockElement === canvas) document.exitPointerLock();

    const { x, y, z } = game.player.pos;
    const coastGalley = game.zone === 'ck_pair' && (
      (x >= 1243 && x <= 1307 && z >= 270 && z <= 318 && y >= 6) ||
      (x >= 1251 && x <= 1320 && z >= 351 && z <= 433));
    const cue = audioCue({ coastGalley, title: state === 'title', menu: ui.menuOpen, mode: game.mode,
      zone: game.zone, boss: game.activeBoss()?.id ?? null, reunited: game.defeated.has('lilith') });
    audio.music(cue.track); audio.setScene(cue.level);
    const p = game.player;
    const rolling = inGame && !ui.menuOpen && game.mode === 'play' && game.deadT <= 0 && !game.cart.riding
      && !p.frozen && !p.diveState && !p.charging && p.form === 'torso' && p.grounded && p.speedH() > 1.7;
    audio.loops(dt, { bones: game.bones, rolling: rolling ? p.rollPhase : undefined, charging: inGame && !ui.menuOpen && p.charging, charge: p.charge, gliding: inGame && !ui.menuOpen && p.gliding, rail: inGame && !ui.menuOpen && game.mode === 'rail', railSpeed: game.cart.speed });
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
