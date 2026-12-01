// Generated actual Bon3D simulation. No browser storage or game entry point.
const __modules = Object.create(null);
const __cache = Object.create(null);
function __require(id) {
  if (__cache[id]) return __cache[id];
  const result = __cache[id] = {};
  if (!__modules[id]) throw new Error('Missing bundled module ' + id);
  __modules[id](result);
  return result;
}
__modules["src/sim/game.ts"] = function(__exports) {
// Game simulation: progression, interactables, encounters, rail, dialogue and saving.
// No rendering or browser APIs in here, so the whole thing can be stepped headless in tests.
const { Collider, Contact, sphereVs, sphereBlocked, surfaceBelow } = __require("src/sim/colliders.ts");
const { V3, v3, hyp, dist3, clamp, approach, rng, yawOf, angleApproach } = __require("src/sim/math.ts");
const { Player, SimInput, emptyInput, Form, TUNE } = __require("src/sim/player.ts");
const { AimTarget, assistedThrustYaw, clearThrustPath } = __require("src/sim/combat.ts");
const { Level, buildLevel, KILL_Y, zoneAt, CollectibleDef, GateDef, BlockDef, CheckpointDef, EnemyDef, OVERLOOK, YARD, BELFRY, HOLLOW, ZONE_NAMES } = __require("src/sim/level.ts");
const { Boss, BossHost, Francis, Bat, Lilith } = __require("src/sim/bosses.ts");
const { RailSeg, railPos, STATIONS } = __require("src/sim/rail.ts");
const { KV, MemoryKV, SaveData, SCHEMA, loadSave, writeSave, clearSave, LoadStatus } = __require("src/sim/save.ts");
const { BONES, SKILLS, DIALOGUE, LORE, TUTORIALS, Line, SkillDef } = __require("src/data/defs.ts");
const { defaultLegacyJank, LEGACY_JANK, legacyJankEnabled } = __require("src/data/legacy-jank.ts");
const _c          = { nx: 0, ny: 0, nz: 0, depth: 0 };
const FRAG_TOTAL_NOTE = 'fragments';
const CHECKPOINT_REACH = 2.5;
const CHECKPOINT_SHELTER = 2.6;
const CHECKPOINT_FLOOR_TOLERANCE = 0.7;
const RESPAWN_GRACE = 1.5;
const LANDING_MARGIN = 0.08;

class Game                     {
  level       ;
  cols            ;
  player = new Player();
  mode       = 'play';
  time = 0; playTime = 0;
  events             = [];
  rand = rng(20261130);
  kv    ;

  // durable progression
  bones = new Set        (); skills = new Set        (); defeated = new Set        (); stations = new Set        ();
  collected = new Set        (); lore = new Set        (); tutorials = new Set        (); flags = new Set        ();
  checkpointId = 'cp_spawn'; sliceComplete = false;
  loadStatus             = 'none';
  saveFailed = false;

  // runtime
  dialogue                       = null;
  card                   = null;
  choice                     = null;
  cutscene                                                = null;
  pickups           = [];
  drops         = [];
  enemies               = [];
  blocks               = [];
  broken = new Set        ();
  plateDown                          = {};
  gateAmt                         = {};
  bosses                                                ;
  bossList        ;
  cart      ;
  zone = 'arena';
  prompt                                         = null;
  deadT = 0;
  textSpeed = 48;
  aimAssist = true;
  legacyJank = defaultLegacyJank();
  activity                                                        = null;
  hintCool = 0;
  hazardHot                          = {};
  crusherOff                         = {};
  bannerZone = '';

  constructor(kv     ) {
    this.kv = kv ?? new MemoryKV();
    this.level = buildLevel();
    this.cols = this.level.colliders;
    this.bosses = { francis: new Francis(), bat: new Bat(), lilith: new Lilith() };
    this.bossList = [this.bosses.francis, this.bosses.bat, this.bosses.lilith];
    this.cart = {
      riding: false, at: 'stationA', seg: 'seg_a', dir: 1, s: 0, speed: 0, hopY: 0, hopV: 0,
      pos: v3(), tan: v3(0, 0, 1), yaw: 0, fork: null, from: 'stationA', hopHit: new Set(), prev: v3(), prevHop: 0,
    };
    this.resetRuntime();
  }

  // ───────────────────────── setup / persistence ─────────────────────────
          resetRuntime() {
    const L = this.level;
    // every session starts from the same random sequence, so a second New Game or Continue on the same page
    // plays out exactly like a first one (found when an in-app replay on a used page drifted from its tape)
    this.rand = rng(20261130);
    this.time = 0; this.hintCool = 0; this.talkFlip = 0; this.prompt = null;   // crushers and steam run off this clock
    this.hazardHot = {}; this.crusherOff = {}; this.cart.hopHit.clear();
    this.pickups = L.collectibles.map(def => ({ def, pos: { ...def.pos }, visible: false, pull: false, bob: this.rand() * 6 }));
    this.enemies = L.enemies.map(def => ({ def, pos: { ...def.home }, prev: { ...def.home }, yaw: 0, state: 'idle', t: 1 + this.rand(), alive: true, vx: 0, vz: 0, hop: 0 }));
    this.blocks = L.blocks.map(def => { def.col.c.x = def.home.x; def.col.c.y = def.home.y; def.col.c.z = def.home.z; return { def, col: def.col, pullT: 0 }; });
    this.broken.clear();
    for (const c of L.crates) c.col.on = true;
    for (const g of L.gates) { this.gateAmt[g.id] = 0; for (const c of g.cols) c.on = true; }
    for (const p of L.plates) this.plateDown[p.id] = false;
    for (const b of this.bossList) b.reset();
    this.drops.length = 0;
    this.dialogue = null; this.card = null; this.choice = null; this.cutscene = null;
    this.deadT = 0; this.cart.riding = false; this.cart.at = 'stationA'; this.parkCart();
    this.player.resetTransient(); this.fleeT = 0;
    this.activity = null;
    this.events.length = 0;
  }

  hasSave()          { const r = loadSave(this.kv); this.loadStatus = r.status; return !!r.data; }

  newGame() {
    this.bones = new Set(['ribcage', 'pelvis']); this.skills.clear(); this.defeated.clear(); this.stations.clear();
    this.collected.clear(); this.lore.clear(); this.tutorials.clear(); this.flags.clear();
    this.checkpointId = 'cp_spawn'; this.sliceComplete = false; this.playTime = 0;
    this.resetRuntime();
    const p = this.player;
    p.form = 'torso'; p.r = 0.5; p.maxHealth = 4; p.health = 4; p.invuln = 0;
    p.teleport(this.level.spawn.x, this.level.spawn.y, this.level.spawn.z, this.level.spawnYaw);
    this.recomputeCaps();
    this.refreshWorld(true);
    this.zone = 'arena'; this.bannerZone = '';
    this.save();
    this.mode = 'cutscene'; this.cutscene = { id: 'opening', t: 0, dur: 11 };
    this.emit({ t: 'cutscene', id: 'opening' });
  }

  /** Loads the stored save. Returns false if there is none (or it is unusable). */
  continueGame()          {
    const r = loadSave(this.kv);
    this.loadStatus = r.status;
    if (!r.data) return false;
    const d = r.data;
    this.bones = new Set(d.boneIds); this.skills = new Set(d.skillIds); this.defeated = new Set(d.defeatedBossIds);
    this.stations = new Set(d.unlockedStationIds); this.collected = new Set(d.collectedIds); this.lore = new Set(d.loreIds);
    this.tutorials = new Set(d.tutorialIds); this.flags = new Set(d.flags);
    this.checkpointId = this.level.checkpoints.some(c => c.id === d.checkpointId) ? d.checkpointId : 'cp_spawn';
    this.sliceComplete = d.sliceComplete; this.playTime = d.playTime || 0;
    this.bones.add('ribcage'); this.bones.add('pelvis');
    this.resetRuntime();
    const p = this.player;
    p.maxHealth = d.maxHealth;
    this.repairDerived();
    p.health = p.maxHealth;
    this.recomputeCaps();
    this.refreshWorld(true);
    p.form = 'torso'; p.r = TUNE.torsoR;
    this.placeAtCheckpoint();
    if (d.form === 'upright' && this.bones.has('legs')) p.setForm('upright', this.cols);
    p.invuln = RESPAWN_GRACE;
    this.mode = 'play';
    this.zone = zoneAt(p.pos, 'arena'); this.bannerZone = '';
    return true;
  }

  /** Re-derives rewards from boss defeats so an interrupted victory can never strand the player (PDD §8.4). */
  repairDerived() {
    if (this.defeated.has('francis')) { this.grantQuiet('legs'); this.flags.add('rail_unlocked'); this.stations.add('stationA'); }
    if (this.defeated.has('bat')) this.grantQuiet('wing');
    if (this.defeated.has('lilith')) this.grantQuiet('kissmark');
    for (const b of this.bossList) if (this.defeated.has(b.id)) b.makeFriend();
    for (const id of this.bones) { const def = BONES[id]; if (def) for (const s of def.restoresSkillIds) this.skills.add(s); }
    // skills never exist without their bone
    for (const s of [...this.skills]) {
      const owner = Object.values(BONES).find(b => b.restoresSkillIds.includes(s));
      if (!owner || !this.bones.has(owner.id)) this.skills.delete(s);
    }
    if (this.collected.has('upgrade_rib')) this.player.maxHealth = Math.max(this.player.maxHealth, 5);
    if (this.collected.has('bone_lumbar')) this.grantQuiet('lumbar');
    if (this.collected.has('bone_sword')) this.grantQuiet('sword');
  }
          grantQuiet(id        ) {
    if (!BONES[id]) return;
    this.bones.add(id);
    for (const s of BONES[id].restoresSkillIds) this.skills.add(s);
  }

  recomputeCaps() {
    const caps = new Set        ();
    for (const id of this.bones) { const d = BONES[id]; if (d) for (const c of d.grantsCapabilityIds) caps.add(c); }
    this.player.caps = caps;
  }
  /** Capabilities actually usable in the current body configuration (ownership persists regardless). */
  effectiveCaps()              {
    const out = new Set        ();
    const form = this.player.form;
    for (const sid of this.skills) { const s = SKILLS[sid]; if (s && s.forms.includes(form) && s.requiredCapabilityIds.every(c => this.player.caps.has(c))) out.add(sid); }
    return out;
  }

          refreshWorld(snap         ) {
    for (const c of this.level.crates) {
      if (this.flags.has('broken:' + c.id)) { this.broken.add(c.id); c.col.on = false; }
    }
    for (const p of this.pickups) p.visible = !this.collected.has(p.def.id) && (!p.def.inCrate || this.broken.has(p.def.inCrate));
    this.updateGates(snap ? 99 : 0);
  }

  serialize()           {
    return {
      schemaVersion: SCHEMA, checkpointId: this.checkpointId,
      boneIds: [...this.bones], skillIds: [...this.skills], defeatedBossIds: [...this.defeated],
      unlockedStationIds: [...this.stations], collectedIds: [...this.collected], loreIds: [...this.lore],
      tutorialIds: [...this.tutorials], flags: [...this.flags], sliceComplete: this.sliceComplete,
      form: this.player.form, maxHealth: this.player.maxHealth, playTime: Math.round(this.playTime),
    };
  }
  save()          {
    const ok = writeSave(this.kv, this.serialize());
    this.saveFailed = !ok;
    if (!ok) this.emit({ t: 'toast', text: 'Could not save (storage unavailable). Progress lasts until you close the game.' });
    return ok;
  }
  wipeSave() { clearSave(this.kv); }

  // ───────────────────────── small helpers (BossHost) ─────────────────────────
  emit(e          ) { this.events.push(e); }
  sfx(id        , x         , y         , z         ) { this.events.push({ t: 'sfx', id, x, y, z }); }
  fx(id        , x        , y        , z        , a         ) { this.events.push({ t: 'fx', id, x, y, z, a }); }
  bark(who        , text        ) { this.events.push({ t: 'bark', who, text }); }
  shake(amt        ) { this.events.push({ t: 'shake', a: amt }); }
  toast(text        ) { this.events.push({ t: 'toast', text }); }
  tut(id        )          {
    if (this.tutorials.has(id) || !TUTORIALS[id]) return false;
    this.tutorials.add(id);
    this.events.push({ t: 'hint', id, text: TUTORIALS[id] });
    return true;
  }
  count(type        )         { let n = 0; for (const p of this.pickups) if (p.def.type === type && this.collected.has(p.def.id)) n++; return n; }
  total(type        )         { let n = 0; for (const p of this.pickups) if (p.def.type === type) n++; return n; }
  activeBoss()              { for (const b of this.bossList) if (b.active) return b; return null; }
  stats() {
    return {
      bosses: this.defeated.size, fragments: this.count('fragment'), fragmentsTotal: this.total('fragment'),
      funny: this.count('funny'), funnyTotal: this.total('funny'), memos: this.lore.size, memosTotal: Object.keys(LORE).length,
      skills: this.skills.size, time: this.playTime, note: FRAG_TOTAL_NOTE,
    };
  }

  /** One-line nudge toward the next step, shown in the pause menu. Derived from progress, never stored. */
  objective()         {
    if (this.sliceComplete) return 'The opening act is done. Everything left is optional: fragments, Funny Bones, friends to pester.';
    if (!this.bones.has('lumbar')) return 'There is a piece of you up on the rubble in The Big Finish. Take the ramp and bounce the gap.';
    if (!this.flags.has('gong_arena')) return 'Rev up and smash the rubble by the east wall, then ring the bell behind it.';
    if (!this.bones.has('sword')) return 'The east gate is open. Something pointy is stuck in a stone on the causeway.';
    if (!this.defeated.has('francis')) return 'Francis is sulking in his yard, south of Dead End. Go and be caught. Or not caught.';
    if (!this.stations.has('stationB')) return 'The Franken Line is running. Board at Dead End station, on the east side of town.';
    if (!this.defeated.has('bat')) return 'Climb Belfry Works: fold up for the pipe, stand up for the step, mind the crushers. Nose Fur Alpha 2 is at the top.';
    if (!this.defeated.has('lilith')) return 'Wing it down the terraces from the Belfry to The Old Flame. Someone there is not happy with you.';
    if (!this.flags.has('latch_gate')) return 'Lilith left a mark. Use Heart On near the heart locks on the gate behind her.';
    return 'Past the heart gate: a button, a caged block, and the edge of the world. Things come when you call.';
  }

  say(idOrLines                 , onDone             ) {
    const lines = typeof idOrLines === 'string' ? DIALOGUE[idOrLines] : idOrLines;
    if (!lines || !lines.length) { onDone?.(); return; }
    this.dialogue = { lines, i: 0, shown: 0, onDone };
    this.mode = 'dialogue';
    this.emit({ t: 'dialogue' });
  }

  acquireBone(id        , onDone             )          {
    const def = BONES[id];
    if (!def || this.bones.has(id)) { onDone?.(); return false; }
    this.bones.add(id);
    for (const s of def.restoresSkillIds) this.skills.add(s);
    this.recomputeCaps();
    if (id === 'legs') this.player.setForm('upright', this.cols);
    this.save();
    this.sfx('acquire');
    this.emit({ t: 'acquire', id });
    this.card = { title: 'Muscle Memory restored', boneName: def.displayName, skills: def.restoresSkillIds.map(s => SKILLS[s]), t: 0, onDone };
    this.mode = 'card';
    return true;
  }

  hurtPlayer(fromX        , fromZ        , power = 6)          {
    const p = this.player;
    if (p.invuln > 0 || this.mode !== 'play' || this.deadT > 0) return false;
    p.health--; p.invuln = 1.0; p.hurtFlash = 1;
    p.knock(fromX, fromZ, power);
    this.sfx('hurt'); this.shake(0.6); this.emit({ t: 'rumble', a: 0.6 });
    this.fx('bonehit', p.pos.x, p.pos.y + 0.3, p.pos.z);
    if (p.health <= 0) this.die();
    return true;
  }
          die() {
    this.deadT = 1.3; this.player.frozen = true;
    this.sfx('death'); this.fx('scatter', this.player.pos.x, this.player.pos.y, this.player.pos.z);
  }
          placeAtCheckpoint() {
    let cp = this.level.checkpoints.find(c => c.id === this.checkpointId);
    if (cp?.needFlag && !this.flags.has(cp.needFlag)) {
      const fallback = cp.id === 'cp_threshold' && this.defeated.has('bat') ? 'cp_lilith' : 'cp_town';
      cp = this.level.checkpoints.find(c => c.id === fallback);
    }
    const floor = cp ? this.checkpointLanding(cp.pos) : null;
    const p = this.player;
    if (cp && floor !== null) {
      this.checkpointId = cp.id;
      p.teleport(cp.pos.x, floor + p.r + LANDING_MARGIN, cp.pos.z, cp.yaw);
      this.excludeCheckpointEnemies(cp);
      return;
    }
    this.checkpointId = 'cp_spawn';
    const { spawn, spawnYaw } = this.level;
    p.teleport(spawn.x, spawn.y, spawn.z, spawnYaw);
  }
  respawn() {
    const p = this.player;
    this.activity = null;
    this.deadT = 0;
    const wantUpright = p.form === 'upright';
    p.resetTransient();
    p.health = p.maxHealth; p.invuln = RESPAWN_GRACE;
    p.form = 'torso'; p.r = TUNE.torsoR;
    for (const b of this.bossList) if (b.active) b.reset();
    this.updateGates(99);
    for (const e of this.enemies) { e.alive = true; this.resetEnemy(e); }
    this.placeAtCheckpoint();
    if (wantUpright) p.setForm('upright', this.cols);
    this.drops.length = 0;
    this.cart.riding = false;
    this.mode = 'play';
    this.emit({ t: 'respawn' });
  }

  bossDefeated(id        ) {
    // a hit taken on the very step the winning blow resolves must not respawn the hero after the victory scene
    this.deadT = 0; this.player.frozen = false;
    this.defeated.add(id);
    if (id === 'francis') { this.flags.add('rail_unlocked'); this.stations.add('stationA'); }
    this.save();
    this.sfx('boss_down'); this.emit({ t: 'bossdown', id });
    this.player.health = this.player.maxHealth;
    const b = this.bossList.find(x => x.id === id) ;
    if (id === 'francis') {
      this.say('francis_win', () => this.acquireBone('legs', () => this.say('francis_win2', () => {
        b.makeFriend(); this.save(); this.toast('The Franken Line is open. Station: east side of Dead End.'); this.tut('tut_form');
      })));
    } else if (id === 'bat') {
      this.say('bat_win', () => this.acquireBone('wing', () => this.say('bat_win2', () => { b.makeFriend(); this.save(); this.tut('tut_wing'); })));
    } else {
      this.say('lilith_win', () => this.acquireBone('kissmark', () => this.say('lilith_win2', () => { b.makeFriend(); this.save(); this.tut('tut_heart'); })));
    }
  }

  // ───────────────────────── main step ─────────────────────────
  step(dt        , inp          ) {
    this.time += dt;
    // where moving things were before this step, so the renderer can draw between two steps (nothing reads these here)
    for (const b of this.bossList) { b.prev.x = b.pos.x; b.prev.y = b.pos.y; b.prev.z = b.pos.z; }
    for (const e of this.enemies) { e.prev.x = e.pos.x; e.prev.y = e.pos.y; e.prev.z = e.pos.z; }
    { const c = this.cart; c.prev.x = c.pos.x; c.prev.y = c.pos.y; c.prev.z = c.pos.z; c.prevHop = c.hopY; }
    if (this.mode === 'rail') { const p = this.player; p.prev.x = p.pos.x; p.prev.y = p.pos.y; p.prev.z = p.pos.z; }
    if (this.hintCool > 0) this.hintCool -= dt;
    this.updateGates(dt);
    this.updateHazardPhases();
    switch (this.mode) {
      case 'cutscene': {
        const c = this.cutscene ;
        c.t += dt;
        this.settle(dt);
        if (c.t >= c.dur || (c.t > 0.6 && (inp.jump || inp.skip || inp.interact))) this.endCutscene();
        break;
      }
      case 'dialogue': this.stepDialogue(dt, inp); this.settle(dt); break;
      case 'card': {
        const c = this.card ;
        c.t += dt; this.settle(dt);
        if (c.t > 0.7 && (inp.jump || inp.interact || inp.skip || inp.attack)) { this.card = null; this.mode = 'play'; this.sfx('ui_ok'); c.onDone?.(); }
        break;
      }
      case 'choice': this.stepChoice(dt, inp); this.settle(dt); break;
      case 'rail': this.playTime += dt; this.stepRail(dt, inp); break;
      case 'complete': this.settle(dt); break;
      case 'play': this.playTime += dt; this.stepPlay(dt, inp); break;
    }
  }

          idleInput = emptyInput();
          settle(dt        ) {
    if (this.cart.riding) return;
    const p = this.player;
    const f = p.frozen; p.frozen = true;
    p.step(dt, this.idleInput, this.cols, () => { });
    p.frozen = f;
    p.vel.x *= 0.8; p.vel.z *= 0.8;
  }

          endCutscene() {
    const id = this.cutscene?.id;
    this.cutscene = null; this.mode = 'play';
    this.emit({ t: 'cutscene_end', id });
    if (id === 'opening') this.tut('tut_roll');
  }

          stepDialogue(dt        , inp          ) {
    const d = this.dialogue ;
    const line = d.lines[d.i];
    d.shown = Math.min(line.text.length, d.shown + this.textSpeed * dt);
    const close = () => { this.dialogue = null; this.mode = 'play'; d.onDone?.(); };
    if (inp.skip) { this.sfx('ui_back'); close(); return; }
    if (inp.jump || inp.interact || inp.attack) {
      if (d.shown < line.text.length) d.shown = line.text.length;
      else { d.i++; d.shown = 0; this.sfx('ui_tick'); if (d.i >= d.lines.length) close(); else this.emit({ t: 'dialogue' }); }
    }
  }

          stepChoice(dt        , inp          ) {
    const c = this.choice ;
    c.cool -= dt;
    const dir = inp.menuY > 0.5 ? -1 : inp.menuY < -0.5 ? 1 : 0;
    if (dir && c.cool <= 0) { c.i = (c.i + dir + c.options.length) % c.options.length; c.cool = 0.22; this.sfx('ui_tick'); }
    if (!dir) c.cool = 0;
    if (inp.jump || inp.interact) this.pickChoice(c.i);
    else if (inp.skip) this.pickChoice(c.options.length - 1);
  }
  pickChoice(i        ) {
    const c = this.choice; if (!c) return;
    this.choice = null; this.mode = 'play'; this.sfx('ui_ok');
    c.onPick(i);
  }

  showComplete() { this.mode = 'complete'; this.emit({ t: 'complete' }); }
  // (back to the ride if the results were opened from the pause menu while on the cart)
  continueExploring() { if (this.mode === 'complete') this.mode = this.cart.riding ? 'rail' : 'play'; }

  // ───────────────────────── play ─────────────────────────
          stepPlay(dt        , inp          ) {
    const p = this.player;
    if (this.deadT > 0) {
      this.deadT -= dt; this.settle(dt);
      if (this.deadT <= 0) this.respawn();
      return;
    }
    // updrafts
    p.inUpdraft = false;
    for (const u of this.level.updrafts) {
      if (hyp(p.pos.x - u.pos.x, p.pos.z - u.pos.z) < u.r && p.pos.y > u.pos.y - 0.2 && p.pos.y < u.pos.y + u.height) {
        p.inUpdraft = true;
        if (p.caps.has('glide')) this.tut('tut_updraft');
      }
    }
    // body configuration
    if (inp.form && this.bones.has('legs') && p.knockT <= 0) {
      const next       = p.form === 'torso' ? 'upright' : 'torso';
      if (p.setForm(next, this.cols)) { this.sfx(next === 'upright' ? 'assemble' : 'collapse'); this.fx('bonehit', p.pos.x, p.pos.y, p.pos.z); }
      else { this.sfx('deny'); this.hint('No room to stand up here.'); }
    }
    const before = p.health;
    p.step(dt, inp, this.cols, id => this.onPlayerSfx(id), yaw => this.aimThrust(yaw));
    void before;

    if (inp.ability && p.caps.has('heart') && p.heartCd <= 0) this.doHeart();
    this.updateBlocks(dt, inp);
    this.updatePlates();
    this.hitChecks();
    this.updatePads();
    this.updateHazards();
    this.updateCheckpoints();
    this.updateEnemies(dt);
    for (const b of this.bossList) { b.update(dt, this); this.bossBody(b); }
    this.checkFled(dt);
    this.updatePickups(dt);
    this.updateTriggers();
    this.updateInteract(inp);
    this.updateActivity(dt);

    if (p.pos.y < KILL_Y) { this.sfx('fall'); this.respawn(); this.toast('Mind the gap.'); }
    const z = zoneAt(p.pos, this.zone);
    if (z !== this.zone) { this.zone = z; }
    if (this.zone !== this.bannerZone) { this.bannerZone = this.zone; this.emit({ t: 'zone', id: this.zone, text: ZONE_NAMES[this.zone] }); }
  }

          onPlayerSfx(id        ) {
    const p = this.player;
    this.sfx(id, p.pos.x, p.pos.y, p.pos.z);
    if (id === 'land') this.fx('dust', p.pos.x, p.pos.y - p.r + 0.1, p.pos.z);
    if (id === 'rev_go') { this.fx('dust', p.pos.x, p.pos.y - p.r + 0.1, p.pos.z); this.emit({ t: 'rumble', a: 0.3 }); }
    if (id === 'flap') this.fx('feather', p.pos.x, p.pos.y + 0.6, p.pos.z);
  }
          hint(text        ) { if (this.hintCool <= 0) { this.toast(text); this.hintCool = 2.5; } }

  // ───────────────────────── gates / plates / blocks ─────────────────────────
  gateWantsOpen(g         )          {
    const r = g.rule;
    if (r.flag) return this.flags.has(r.flag);
    if (r.plate) return !!this.plateDown[r.plate] || this.flags.has('latch:' + r.plate);
    if (r.fight) return !(this.bosses       )[r.fight].active;
    if (r.needBoss) return this.defeated.has(r.needBoss) && !(this.bosses       )[r.needBoss].active;
    return false;
  }
          updateGates(dt        ) {
    for (const g of this.level.gates) {
      const want = this.gateWantsOpen(g) ? 1 : 0;
      const prev = this.gateAmt[g.id];
      const amt = approach(prev, want, dt * 2.5);
      if (amt !== prev) {
        if ((prev === 0 || prev === 1) && dt < 50) this.sfx(want ? 'gate_open' : 'gate_close', g.pos.x, g.pos.y, g.pos.z);
        this.gateAmt[g.id] = amt;
      }
      const on = amt < 0.6;
      for (const c of g.cols) c.on = on;
    }
  }

          updatePlates() {
    const p = this.player;
    for (const pl of this.level.plates) {
      let down = false;
      if (p.grounded && hyp(p.pos.x - pl.pos.x, p.pos.z - pl.pos.z) < pl.r && Math.abs(p.pos.y - p.r - pl.pos.y) < 0.5) down = true;
      for (const b of this.blocks) {
        if (hyp(b.col.c.x - pl.pos.x, b.col.c.z - pl.pos.z) < pl.r * 0.95 && Math.abs(b.col.c.y - 0.6 - pl.pos.y) < 0.4) {
          down = true;
          // a block parked on a plate latches its gate open for good, so nothing can shut behind the player later
          if (!this.flags.has('latch:' + pl.id)) { this.flags.add('latch:' + pl.id); this.sfx('unlock', pl.pos.x, pl.pos.y, pl.pos.z); this.toast('Click. That gate is staying open.'); this.save(); }
        }
      }
      if (down !== this.plateDown[pl.id]) {
        this.plateDown[pl.id] = down;
        this.sfx(down ? 'plate_down' : 'plate_up', pl.pos.x, pl.pos.y, pl.pos.z);
      }
    }
  }

          updateBlocks(dt        , inp          ) {
    const p = this.player;
    for (const b of this.blocks) {
      const c = b.col.c, d = b.def;
      if (b.pullT > 0) {
        b.pullT -= dt;
        const tx = clamp(p.pos.x, d.min.x, d.max.x), tz = clamp(p.pos.z, d.min.z, d.max.z);
        const dx = tx - c.x, dz = tz - c.z; const dl = hyp(dx, dz);
        const gap = hyp(p.pos.x - c.x, p.pos.z - c.z);
        if (dl > 0.02 && (d.caged || gap > 1.5)) {
          const st = Math.min(dl, 5 * dt);
          c.x += dx / dl * st; c.z += dz / dl * st;
        }
        continue;
      }
      if (d.caged) continue;
      const dx = c.x - p.pos.x, dz = c.z - p.pos.z, dy = p.pos.y - c.y;
      if (Math.abs(dy) > 1.0 || !p.grounded) continue;
      const reach = 0.6 + p.r + 0.16;
      let mx = 0, mz = 0;
      if (Math.abs(dx) < reach && Math.abs(dz) < 0.62 && Math.abs(dx) > Math.abs(dz)) { if (inp.mx * Math.sign(dx) > 0.4) mx = Math.sign(dx); }
      else if (Math.abs(dz) < reach && Math.abs(dx) < 0.62) { if (inp.mz * Math.sign(dz) > 0.4) mz = Math.sign(dz); }
      if (mx || mz) {
        const nx = clamp(c.x + mx * 2.4 * dt, d.min.x, d.max.x), nz = clamp(c.z + mz * 2.4 * dt, d.min.z, d.max.z);
        if (nx !== c.x || nz !== c.z) { c.x = nx; c.z = nz; if (Math.floor(this.time * 6) !== Math.floor((this.time - dt) * 6)) this.sfx('scrape', c.x, c.y, c.z); }
        this.tutorials.add('tut_block');
      }
    }
  }

  // ───────────────────────── attacks landing on things ─────────────────────────
          thrustOrigin()     {
    const p = this.player;
    return v3(p.pos.x, p.pos.y + (p.form === 'upright' ? 0.5 : 0.1), p.pos.z);
  }

          aimThrust(yaw        )                     {
    if (!this.aimAssist) return;
    const targets              = [];
    for (const e of this.enemies) if (e.alive && this.enemyActive(e)) targets.push({ pos: v3(e.pos.x, e.pos.y + 0.4, e.pos.z) });
    for (const b of this.bossList) if (b.active && b.vulnerable && !(b       ).hidden) targets.push({ pos: v3(b.pos.x, b.pos.y + (b.id === 'bat' ? 0 : 1.1), b.pos.z) });
    for (const c of this.level.crates) if (!this.broken.has(c.id)) targets.push({ pos: c.col.c, colliderId: c.col.id });
    for (const g of this.level.gongs) if (!this.flags.has(g.flag)) targets.push({ pos: g.pos });
    return assistedThrustYaw(this.thrustOrigin(), yaw, targets, this.cols);
  }

          hitChecks() {
    const p = this.player;
    const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    const thrust = p.thrustT > 0;
    const ram = p.isRamming();
    if (!thrust && !ram) {
      // a plain roll still rings a gong if you hit it with some speed
      if (p.speedH() > 3.5) for (const g of this.level.gongs) if (!this.flags.has(g.flag) && dist3(p.pos, g.pos) < p.r + 0.8) this.ringGong(g.id);
      return;
    }
    const tx = p.pos.x + fx * 1.15, ty = p.pos.y + (p.form === 'upright' ? 0.5 : 0.1), tz = p.pos.z + fz * 1.15;
    const tR = 1.0;
    const origin = this.thrustOrigin();
    const sp = p.speedH() || 1;
    const vx = p.vel.x / sp, vz = p.vel.z / sp;

    for (const cr of this.level.crates) {
      if (this.broken.has(cr.id)) continue;
      const allowThrust = thrust;
      const allowRam = ram && cr.kind !== 'bramble';
      let hit = false;
      if (allowThrust && sphereVs(cr.col, tx, ty, tz, tR, _c) && clearThrustPath(this.cols, origin, cr.col.c, cr.col.id)) hit = true;
      if (!hit && allowRam && sphereVs(cr.col, p.pos.x + vx * 0.3, p.pos.y, p.pos.z + vz * 0.3, p.r + 0.3, _c)) hit = true;
      if (hit) this.breakCrate(cr.id);
      else if (ram && cr.kind === 'bramble' && sphereVs(cr.col, p.pos.x + vx * 0.3, p.pos.y, p.pos.z + vz * 0.3, p.r + 0.2, _c)) this.hint('Brambles shrug off rolling. Something pointy, perhaps.');
    }
    for (const g of this.level.gongs) {
      if (this.flags.has(g.flag)) continue;
      if ((thrust && Math.hypot(tx - g.pos.x, ty - g.pos.y, tz - g.pos.z) < tR + 0.7 && clearThrustPath(this.cols, origin, g.pos)) || dist3(p.pos, g.pos) < p.r + 0.9) this.ringGong(g.id);
    }
    for (const e of this.enemies) {
      if (!e.alive || !this.enemyActive(e)) continue;
      const ey = e.pos.y + 0.4;
      const hit = (thrust && Math.hypot(tx - e.pos.x, ty - ey, tz - e.pos.z) < tR + 0.6 && clearThrustPath(this.cols, origin, v3(e.pos.x, ey, e.pos.z)))
        || (ram && Math.hypot(p.pos.x - e.pos.x, p.pos.y - ey, p.pos.z - e.pos.z) < p.r + 0.75);
      if (hit) this.killEnemy(e);
    }
    const lil = this.bosses.lilith;
    if (thrust && lil.kisses.length) lil.popKisses(tx, ty, tz, tR, this);
    for (const b of this.bossList) {
      if (!b.active || b.state === 'hurt') continue;
      if ((b       ).hidden) continue;
      const by = b.pos.y + (b.id === 'bat' ? 0 : 1.1);
      const key = b.id;
      let hit = false;
      if (thrust && !p.thrustHit.has(key) && Math.hypot(tx - b.pos.x, (ty - by) * 0.6, tz - b.pos.z) < tR + b.hitR && clearThrustPath(this.cols, origin, v3(b.pos.x, by, b.pos.z))) hit = true;
      if (!hit && ram && Math.hypot(p.pos.x - b.pos.x, (p.pos.y - by) * 0.6, p.pos.z - b.pos.z) < p.r + b.hitR + 0.15) hit = true;
      if (hit) {
        p.thrustHit.add(key);
        const res = b.takeHit(this);
        // bounce off either way; a clean hit also grants a moment of safety
        p.knock(b.pos.x, b.pos.z, 5.5); p.vel.y = 4.5; p.knockT = 0.18; p.boostT = 0;
        if (res === 'hit') { p.invuln = Math.max(p.invuln, 0.8); this.emit({ t: 'rumble', a: 0.5 }); this.emit({ t: 'pokehit' }); }
      }
    }
  }

          ringGong(id        ) {
    const g = this.level.gongs.find(x => x.id === id) ;
    if (this.flags.has(g.flag)) return;
    this.flags.add(g.flag);
    this.sfx('gong', g.pos.x, g.pos.y, g.pos.z); this.fx('ring', g.pos.x, g.pos.y, g.pos.z); this.shake(0.4);
    this.toast('The gate rumbles open.');
    this.save();
  }

  breakCrate(id        ) {
    const cr = this.level.crates.find(c => c.id === id) ;
    if (this.broken.has(id)) return;
    this.broken.add(id); cr.col.on = false;
    if (cr.kind !== 'crate') this.flags.add('broken:' + id);
    this.sfx(cr.kind === 'bramble' ? 'slash' : 'smash', cr.home.x, cr.home.y, cr.home.z);
    this.fx(cr.kind === 'bramble' ? 'leaves' : 'debris', cr.home.x, cr.home.y, cr.home.z);
    for (const p of this.pickups) if (p.def.inCrate === id && !this.collected.has(p.def.id)) p.visible = true;
    if (this.player.isRamming()) { this.player.vel.x *= 0.82; this.player.vel.z *= 0.82; }
  }

          killEnemy(e            ) {
    e.alive = false;
    this.emit({ t: 'pokehit' }); this.emit({ t: 'rumble', a: 0.2 });
    this.sfx('enemy_die', e.pos.x, e.pos.y, e.pos.z); this.fx('debris', e.pos.x, e.pos.y + 0.4, e.pos.z);
    if (this.player.health < this.player.maxHealth) this.drops.push({ pos: v3(e.pos.x, e.pos.y + 0.7, e.pos.z), life: 12, pull: false });
  }

          bossBody(b      ) {
    if (b.state === 'dormant' && b.id !== 'bat') { /* dormant bosses still stand there */ }
    if ((b       ).hidden) return;
    const p = this.player;
    const dy = p.pos.y - b.pos.y;
    if (dy < -1.2 || dy > 2.6) return;
    const dx = p.pos.x - b.pos.x, dz = p.pos.z - b.pos.z;
    const d = hyp(dx, dz), min = b.bodyR + p.r;
    if (d < min && d > 1e-4) this.shove(dx / d, dz / d, min - d);
  }

  /**
   * Push the player along (ux, uz) by up to `dist`, in small steps, stopping at anything solid. A boss body used to
   * move the player with no collision test at all: Lilith's dash could carry them through the balustrade or a shut
   * gate, out of the fight and onto World's Edge.
   */
          shove(ux        , uz        , dist        ) {
    const p = this.player, n = Math.max(1, Math.ceil(dist / 0.12)), step = dist / n, r = p.r * 0.9;
    for (let i = 0; i < n; i++) {
      const nx = p.pos.x + ux * step, nz = p.pos.z + uz * step;
      if (sphereBlocked(this.cols, nx, p.pos.y + 0.06, nz, r)) return;
      if (p.form === 'upright' && sphereBlocked(this.cols, nx, p.pos.y + 1.0, nz, r)) return;
      p.pos.x = nx; p.pos.z = nz;
    }
  }

  /** Nothing solid on the straight line between two points. */
          clearLine(a    , b    , r = 0.08)          {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, n = Math.max(1, Math.ceil(Math.hypot(dx, dy, dz) / 0.25));
    for (let i = 1; i < n; i++) { const t = i / n; if (sphereBlocked(this.cols, a.x + dx * t, a.y + dy * t, a.z + dz * t, r)) return false; }
    return true;
  }

  /**
   * Leaving a boss's arena in the middle of the fight (over a low wall, or off the edge) ends the fight: the boss
   * goes back to where they wait and the gates open. It used to stay "on" for good, which switched off every
   * checkpoint, lever, sign and station in the world while sparks and kisses followed the player around.
   */
          fleeT = 0;
          checkFled(dt        ) {
    const b = this.activeBoss();
    if (!b || this.deadT > 0) { this.fleeT = 0; return; }
    const p = this.player;
    const out = hyp(p.pos.x - b.center.x, p.pos.z - b.center.z) > b.arenaR + 2.4 || p.pos.y < b.floorY - 3;
    if (!out) { this.fleeT = 0; return; }
    this.fleeT += dt;
    if (this.fleeT > 0.5) { this.fleeT = 0; b.reset(); this.toast(`${b.name} waits. Come back when you are ready.`); }
  }

          updatePads() {
    const p = this.player;
    for (const pad of this.level.pads) {
      if (hyp(p.pos.x - pad.pos.x, p.pos.z - pad.pos.z) < pad.r && Math.abs(p.pos.y - p.r - pad.pos.y) < 0.35 && p.vel.y <= 0.1) {
        p.vel.y = pad.power; p.grounded = false; p.airJumps = 0;
        this.sfx('boing', pad.pos.x, pad.pos.y, pad.pos.z);
      }
    }
  }

  // ───────────────────────── hazards ─────────────────────────
          updateHazardPhases() {
    for (const h of this.level.hazards) {
      if (h.kind === 'steam') {
        const ph = (this.time + h.phase) % h.period;
        const hot = ph < h.on;
        if (hot && !this.hazardHot[h.id]) this.sfx('steam', h.pos.x, h.pos.y, h.pos.z);
        this.hazardHot[h.id] = hot;
      } else {
        this.crusherOff[h.id] = Math.sin((this.time + h.phase) * Math.PI * 2 / h.period) * (h.amp ?? 1);
      }
    }
  }
  /** Seconds until a steam jet fires (0 while firing). Used for the telegraph hiss/visual. */
  steamWarn(id        )         {
    const h = this.level.hazards.find(x => x.id === id) ;
    const ph = (this.time + h.phase) % h.period;
    return ph < h.on ? 0 : h.period - ph;
  }
          updateHazards() {
    const p = this.player;
    for (const h of this.level.hazards) {
      let cx = h.pos.x, cz = h.pos.z;
      if (h.kind === 'steam') { if (!this.hazardHot[h.id]) continue; }
      else if (h.axis === 'x') cx += this.crusherOff[h.id]; else cz += this.crusherOff[h.id];
      const qx = clamp(p.pos.x, cx - h.half.x, cx + h.half.x), qy = clamp(p.pos.y, h.pos.y - h.half.y, h.pos.y + h.half.y), qz = clamp(p.pos.z, cz - h.half.z, cz + h.half.z);
      if (Math.hypot(p.pos.x - qx, p.pos.y - qy, p.pos.z - qz) < p.r) {
        if (h.kind === 'steam') this.hurtPlayer(cx + (p.pos.x > cx ? -1 : 1) * 0.01, p.pos.z + (p.pos.x > cx ? 0 : 0), 5);
        else this.hurtPlayer(cx, cz, 6);
      }
    }
  }

  // ───────────────────────── enemies ─────────────────────────
  enemyActive(e            )          { return !e.def.needFlag || this.flags.has(e.def.needFlag); }

          resetEnemy(e            ) {
    e.pos = { ...e.def.home };
    e.prev = { ...e.pos };
    e.state = 'idle'; e.t = 1; e.vx = 0; e.vz = 0; e.hop = 0; e.yaw = 0;
  }

          insideCheckpointShelter(cp               , x        , y        , z        )          {
    return hyp(x - cp.pos.x, z - cp.pos.z) < CHECKPOINT_SHELTER && Math.abs(y - cp.pos.y) < 1.25;
  }

          excludeCheckpointEnemies(cp               ) {
    for (const e of this.enemies) {
      if (e.alive && this.insideCheckpointShelter(cp, e.pos.x, e.pos.y, e.pos.z)) this.resetEnemy(e);
    }
  }

  /** A pest may stand here: nothing solid in the way and floor underfoot (they used to walk and lunge through walls, and off edges). */
          pestCanBe(e            , x        , z        )          {
    const cp = this.level.checkpoints.find(c => c.id === this.checkpointId);
    if (cp && this.insideCheckpointShelter(cp, x, e.pos.y, z)) return false;
    if (sphereBlocked(this.cols, x, e.pos.y + 0.5, z, 0.32)) return false;
    const gy = surfaceBelow(this.cols, x, e.pos.y + 0.4, z, 1.2);
    return gy !== null && Math.abs(gy - e.pos.y) < 0.35;
  }
          updateEnemies(dt        ) {
    const p = this.player;
    const cp = this.level.checkpoints.find(c => c.id === this.checkpointId);
    const safe = !!cp && this.insideCheckpointShelter(cp, p.pos.x, p.pos.y - p.r, p.pos.z);
    for (const e of this.enemies) {
      if (!e.alive || !this.enemyActive(e)) continue;
      if (safe && (e.state === 'tele' || e.state === 'lunge')) {
        e.state = 'recover'; e.t = 1.1; e.vx = 0; e.vz = 0;
      }
      const dx = p.pos.x - e.pos.x, dz = p.pos.z - e.pos.z, d = hyp(dx, dz);
      const near = d < 5.5 && Math.abs(p.pos.y - e.pos.y) < 2.2 && !safe;
      e.hop += dt * (e.state === 'idle' ? 6 : 12);
      switch (e.state) {
        case 'idle': {
          e.t -= dt;
          if (near) { e.state = 'tele'; e.t = 0.65; this.sfx('enemy_tele', e.pos.x, e.pos.y, e.pos.z); break; }
          if (e.t <= 0) {
            const a = this.rand() * Math.PI * 2;
            e.vx = Math.sin(a) * 1.2; e.vz = Math.cos(a) * 1.2; e.t = 1 + this.rand() * 1.5;
          }
          if (this.pestCanBe(e, e.pos.x + e.vx * dt, e.pos.z + e.vz * dt)) { e.pos.x += e.vx * dt; e.pos.z += e.vz * dt; }
          else { e.vx = -e.vx; e.vz = -e.vz; }
          if (hyp(e.vx, e.vz) > 0.1) e.yaw = angleApproach(e.yaw, yawOf(e.vx, e.vz), 5 * dt);
          break;
        }
        case 'tele': {
          e.t -= dt; e.yaw = angleApproach(e.yaw, yawOf(dx, dz), 9 * dt);
          if (e.t <= 0) { e.state = 'lunge'; e.t = 0.45; e.vx = Math.sin(e.yaw) * 7; e.vz = Math.cos(e.yaw) * 7; this.sfx('enemy_lunge', e.pos.x, e.pos.y, e.pos.z); }
          break;
        }
        case 'lunge': {
          e.t -= dt;
          if (this.pestCanBe(e, e.pos.x + e.vx * dt, e.pos.z + e.vz * dt)) { e.pos.x += e.vx * dt; e.pos.z += e.vz * dt; }
          else { e.t = 0; }   // ran into something: the lunge is over
          if (d < 0.95 && Math.abs(p.pos.y - e.pos.y - 0.4) < 1.2 && this.clearLine({ x: e.pos.x, y: e.pos.y + 0.5, z: e.pos.z }, p.pos)) this.hurtPlayer(e.pos.x, e.pos.z, 5);
          if (e.t <= 0) { e.state = 'recover'; e.t = 1.1; e.vx = e.vz = 0; }
          break;
        }
        case 'recover': e.t -= dt; if (e.t <= 0) { e.state = 'idle'; e.t = 0.6; } break;
        case 'stun': e.t -= dt; if (e.t <= 0) { e.state = 'idle'; e.t = 0.5; } break;
      }
      // leash
      const hx = e.pos.x - e.def.home.x, hz = e.pos.z - e.def.home.z, hd = hyp(hx, hz);
      const leash = e.def.roam + (e.state === 'idle' ? 0 : 2.5);
      if (hd > leash) {
        const lx = e.def.home.x + hx / hd * leash, lz = e.def.home.z + hz / hd * leash;
        if (this.pestCanBe(e, lx, lz)) { e.pos.x = lx; e.pos.z = lz; }
        e.vx = -e.vx; e.vz = -e.vz;
      }
    }
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const dr = this.drops[i];
      dr.life -= dt;
      if (dr.pull) this.magnet(dr.pos, dt);
      if (dist3(dr.pos, p.pos) < 1.1 + p.r) {
        if (p.health < p.maxHealth) { p.health++; this.sfx('rib'); this.fx('sparkle', dr.pos.x, dr.pos.y, dr.pos.z); this.drops.splice(i, 1); continue; }
      }
      if (dr.life <= 0) this.drops.splice(i, 1);
    }
  }
          magnet(pos    , dt        ) {
    const p = this.player.pos;
    const dx = p.x - pos.x, dy = p.y - pos.y, dz = p.z - pos.z, d = Math.hypot(dx, dy, dz) || 1;
    const st = Math.min(d, 13 * dt);
    pos.x += dx / d * st; pos.y += dy / d * st; pos.z += dz / d * st;
  }

  // ───────────────────────── pickups / checkpoints ─────────────────────────
          updatePickups(dt        ) {
    const p = this.player;
    for (const pk of this.pickups) {
      if (!pk.visible || pk.def.rail) continue;
      if (pk.pull) this.magnet(pk.pos, dt);
      const reach = (pk.def.type === 'fragment' ? 0.75 : pk.def.type === 'bone' ? 1.25 : 0.9) + p.r;
      const dy = pk.pos.y - p.pos.y;
      const top = p.form === 'upright' ? 1.6 : 0;
      const dyy = dy > top ? dy - top : dy < 0 ? dy : 0;
      if (Math.hypot(pk.pos.x - p.pos.x, dyy, pk.pos.z - p.pos.z) < reach) this.collect(pk);
    }
  }

  collect(pk        ) {
    const def = pk.def;
    if (this.collected.has(def.id)) return;
    this.collected.add(def.id); pk.visible = false;
    this.fx('sparkle', pk.pos.x, pk.pos.y, pk.pos.z);
    switch (def.type) {
      case 'fragment': this.sfx('frag'); break;
      case 'funny': {
        this.sfx('funny'); this.emit({ t: 'rumble', a: 0.4 });
        const n = this.count('funny');
        this.toast(`Funny Bone! (${n}/${this.total('funny')})` + (n === 2 && !this.flags.has('cellar_open') ? ' The Stiff Upper Lip cellar wants exactly that many.' : ''));
        break;
      }
      case 'memo': {
        const l = LORE[def.ref ]; this.lore.add(l.id); this.sfx('memo');
        this.save();
        this.say([{ who: 'Memorabilia', text: l.title }, { who: '', text: l.text }]);
        return;
      }
      case 'upgrade': {
        this.player.maxHealth = 5; this.player.health = 5; this.sfx('acquire');
        this.toast('The Spare Spare Rib! Maximum health is now five ribs.');
        break;
      }
      case 'bone': this.acquireBone(def.ref , () => this.afterBone(def.ref )); return;
    }
    this.save();
  }
          afterBone(id        ) {
    if (id === 'lumbar') this.tut('tut_rev');
    if (id === 'sword') this.tut('tut_thrust');
  }

          checkpointLanding(pos    )                {
    const floor = surfaceBelow(this.cols, pos.x, pos.y, pos.z, 0.2);
    if (floor === null || Math.abs(floor - pos.y) > 0.2) return null;
    const { torsoR, uprightR, headUp } = TUNE;
    for (const [dx, dz] of [[torsoR, 0], [-torsoR, 0], [0, torsoR], [0, -torsoR]]) {
      const edge = surfaceBelow(this.cols, pos.x + dx, floor, pos.z + dz, 0.2);
      if (edge === null || Math.abs(edge - floor) > 0.2) return null;
    }
    if (sphereBlocked(this.cols, pos.x, floor + torsoR + LANDING_MARGIN, pos.z, torsoR)) return null;
    if (sphereBlocked(this.cols, pos.x, floor + uprightR + headUp + LANDING_MARGIN, pos.z, uprightR)) return null;
    const height = headUp + 2 * uprightR + LANDING_MARGIN;
    for (const h of this.level.hazards) {
      const reachX = h.half.x + (h.axis === 'x' ? h.amp ?? 0 : 0) + torsoR;
      const reachZ = h.half.z + (h.axis === 'z' ? h.amp ?? 0 : 0) + torsoR;
      if (Math.abs(pos.x - h.pos.x) <= reachX && Math.abs(pos.z - h.pos.z) <= reachZ
        && floor + height >= h.pos.y - h.half.y && floor <= h.pos.y + h.half.y) return null;
    }
    return floor;
  }

          updateCheckpoints() {
    const p = this.player;
    if (!p.grounded || this.deadT > 0 || this.activeBoss()) return;
    let nearest                           ;
    let nearestDistance = CHECKPOINT_REACH;
    for (const cp of this.level.checkpoints) {
      const distance = hyp(p.pos.x - cp.pos.x, p.pos.z - cp.pos.z);
      if (distance >= CHECKPOINT_REACH || Math.abs(p.pos.y - p.r - cp.pos.y) > CHECKPOINT_FLOOR_TOLERANCE) continue;
      if (cp.needFlag && !this.flags.has(cp.needFlag)) continue;
      const floor = this.checkpointLanding(cp.pos);
      if (floor === null || !this.clearLine(p.pos, v3(cp.pos.x, floor + p.r + LANDING_MARGIN, cp.pos.z), p.r * 0.75)) continue;
      // Keep the active post while both are in reach. Leaving its area makes the next post eligible.
      if (cp.id === this.checkpointId) return;
      if (distance < nearestDistance) {
        nearest = cp;
        nearestDistance = distance;
      }
    }
    if (nearest) this.activateCheckpoint(nearest.id, true);
  }
  activateCheckpoint(id        , announce         ) {
    const cp = this.level.checkpoints.find(c => c.id === id);
    if (!cp) return;
    this.checkpointId = id;
    this.excludeCheckpointEnemies(cp);
    this.player.health = this.player.maxHealth;
    const ok = this.save();
    if (announce) {
      this.sfx('checkpoint', cp.pos.x, cp.pos.y, cp.pos.z); this.fx('ring', cp.pos.x, cp.pos.y + 1, cp.pos.z);
      if (ok) this.toast(`Checkpoint: ${cp.name}. Saved.`);
    }
  }

  // ───────────────────────── triggers ─────────────────────────
          bossTrigger(b      , radius        ) {
    const p = this.player;
    if (this.defeated.has(b.id) || b.state !== 'dormant') return;
    if (hyp(p.pos.x - b.center.x, p.pos.z - b.center.z) > radius || Math.abs(p.pos.y - b.floorY) > 3) return;
    this.sfx('boss_start');
    if (!this.tutorials.has('intro_' + b.id)) {
      this.tutorials.add('intro_' + b.id);
      this.say(b.id + '_intro', () => { b.start(); this.emit({ t: 'bossstart', id: b.id }); this.tut('tut_lock'); });
    } else { b.start(); this.emit({ t: 'bossstart', id: b.id }); }
  }

          updateTriggers() {
    const p = this.player;
    this.bossTrigger(this.bosses.francis, 8.0);
    this.bossTrigger(this.bosses.bat, 8.2);
    this.bossTrigger(this.bosses.lilith, 8.0);

    if (!this.tutorials.has('tut_bounce') && hyp(p.pos.x + 2, p.pos.z - 8) < 4) this.tut('tut_bounce');
    if (!this.tutorials.has('tut_block') && hyp(p.pos.x + 12, p.pos.z - 2.5) < 3) this.tut('tut_block');
    if (this.bones.has('legs')) {
      if (p.form === 'upright' && p.pos.x > 7.6 && p.pos.x < 11 && Math.abs(p.pos.z + 50) < 2.4 && p.pos.y > 13) this.tut('tut_lowpipe');
      if (p.form === 'torso' && p.pos.x > -5 && p.pos.x < -2.6 && p.pos.z < -39 && p.pos.y > 13 && p.pos.y < 15) this.tut('tut_step');
    }
    // Funny Bone turnstile
    if (!this.flags.has('cellar_open') && this.count('funny') >= 2 && hyp(p.pos.x - 32.1, p.pos.z + 9.2) < 4.5) {
      this.flags.add('cellar_open'); this.sfx('unlock', 32.1, 1, -9.2); this.save();
      this.say('barb_open');
    }
    // slice completion: stand at the world marker beyond the gate
    if (!this.sliceComplete && this.defeated.has('lilith') && !this.activeBoss()
      && hyp(p.pos.x - (OVERLOOK.x - 1), p.pos.z - OVERLOOK.z) < 3.4 && Math.abs(p.pos.y - 8.5) < 2 && p.grounded) {
      // the marker wakes only once both gates on the way have been opened with Heart On (decision X12). With the wing
      // it is possible to get here round the outside; that is allowed, but it is not the ending.
      if (this.flags.has('latch_gate') && this.flags.has('latch:plate_world')) {
        this.sliceComplete = true; this.save();
        this.say('ending', () => { this.sfx('complete'); this.showComplete(); });
      } else this.hint('The marker stays dark. It wakes once the heart lock and the World Gate behind you are open.');
    }
    void YARD; void BELFRY; void HOLLOW;
  }

  // ───────────────────────── interact ─────────────────────────
  localFavors()         { return this.level.activities.filter(a => this.flags.has(a.flag)).length; }

          startActivity(def             ) {
    if (def.needCapability && !this.player.caps.has(def.needCapability)) {
      this.hint(def.needCapability === 'glide' ? 'That high route is waiting for the Bone Wing.' : 'Try again after remembering the right move.');
      this.sfx('deny'); return;
    }
    this.activity = { id: def.id, stage: 1, elapsed: 0 };
    this.sfx('ui_ok'); this.toast(def.description);
  }

          updateActivity(dt        ) {
    const run = this.activity;
    if (!run || this.deadT > 0) return;
    const def = this.level.activities.find(a => a.id === run.id) ;
    run.elapsed += dt;
    if ((def.seconds && run.elapsed > def.seconds) || this.activeBoss() || zoneAt(this.player.pos, this.zone) !== def.zone) {
      this.activity = null; this.toast('Practice paused. Start at the first marker whenever you like.'); return;
    }
    const target = def.stages[run.stage], p = this.player;
    const feet = p.pos.y - p.r;
    if (!target || Math.hypot(p.pos.x - target.pos.x, p.pos.z - target.pos.z) > target.radius
      || Math.abs(feet - target.pos.y) > 1.15 || (target.form && target.form !== p.form)
        || (target.capability && !p.caps.has(target.capability)) || (target.gliding && !p.gliding) || (target.grounded && !p.grounded)
      || !this.clearLine(p.pos, v3(target.pos.x, target.pos.y + p.r, target.pos.z), 0.1)) return;
    this.fx('ring', target.pos.x, target.pos.y + 0.5, target.pos.z); this.sfx('frag');
    run.stage++;
    if (run.stage < def.stages.length) return;
    this.activity = null;
    const fresh = !this.flags.has(def.flag);
    this.flags.add(def.flag); p.health = p.maxHealth;
    this.sfx('funny'); this.emit({ t: 'rumble', a: 0.3 });
    this.toast(fresh ? `${def.name}: ${def.reward}` : `${def.name}: clear again. Ribs restored.`);
    if (fresh && this.localFavors() === 3) this.toast('Three local favors! Your guest badge can bring you back to Dead End from the pause menu.');
    this.save();
  }

          travelDoor(door         )          {
    if (door.needFlag && !this.flags.has(door.needFlag)) { this.hint(door.hint ?? 'Open this shortcut from the other side.'); this.sfx('deny'); return false; }
    if (this.checkpointLanding(door.to) === null) { this.hint('The landing is blocked. Try again once it is clear.'); this.sfx('deny'); return false; }
    const p = this.player, wasStanding = p.form === 'upright';
    this.activity = null; this.prompt = null; p.resetTransient(); p.form = 'torso'; p.r = TUNE.torsoR;
    this.checkpointId = door.checkpoint;
    p.teleport(door.to.x, door.to.y + p.r + LANDING_MARGIN, door.to.z, door.yaw);
    if (wasStanding) p.setForm('upright', this.cols);
    p.invuln = RESPAWN_GRACE;
    this.activateCheckpoint(door.checkpoint, false);
    this.zone = zoneAt(p.pos, this.zone); this.bannerZone = this.zone;
    this.sfx('gate_open'); this.emit({ t: 'transition', text: ZONE_NAMES[this.zone] });
    return true;
  }

  returnToTown()          {
    if (this.localFavors() < 3 || this.activeBoss() || this.mode !== 'play' || this.deadT > 0) return false;
    const cp = this.level.checkpoints.find(c => c.id === 'cp_town') ;
    return this.travelDoor({ id: 'guest_badge', label: '', at: this.player.pos, to: cp.pos, yaw: cp.yaw, checkpoint: cp.id });
  }

          npcLines(id        )         {
    const lines = DIALOGUE[this.npcDialogueId(id)];
    const extra = LEGACY_JANK.filter(effect => effect.npcId === id && legacyJankEnabled(this.legacyJank, effect.id))
      .map(effect => effect.line);
    return extra.length ? [...lines, ...extra] : lines;
  }

          npcDialogueId(id        )         {
    switch (id) {
      case 'custodian':
        if (!this.tutorials.has('met_custodian')) { this.tutorials.add('met_custodian'); return 'custodian_first'; }
        if (this.defeated.has('lilith')) return 'custodian_done';
        if (this.bones.has('lumbar') && !this.flags.has('gong_arena')) return 'custodian_bone';
        return 'custodian_later';
      case 'mortimer': return this.flags.has('rail_unlocked') ? 'mortimer_rail' : 'mortimer';
      case 'barb': return this.flags.has('cellar_open') ? 'barb_open' : 'barb';
      case 'gourdon': return this.flags.has('rail_unlocked') ? 'gourdon_open' : 'gourdon_closed';
      case 'overdraft': return 'overdraft';
    }
    return 'custodian_later';
  }

          talkFlip = 0;
          updateInteract(inp          ) {
    const p = this.player;
    this.prompt = null;
    if (this.activeBoss()) return;
    let best = 1e9, act                      = null, label = '', kind = '';
    const consider = (pos    , range        , l        , k        , fn            ) => {
      const d = Math.hypot(p.pos.x - pos.x, (p.pos.y - pos.y - 0.5) * 0.5, p.pos.z - pos.z);
      if (d < range && d < best) { best = d; act = fn; label = l; kind = k; }
    };
    for (const door of this.level.doors) {
      if (Math.abs(p.pos.y - p.r - door.at.y) < 1.2) consider(door.at, 1.9, door.label, 'door', () => this.travelDoor(door));
    }
    for (const activity of this.level.activities) {
      const start = activity.stages[0];
      if (Math.abs(p.pos.y - p.r - start.pos.y) < 1.2) consider(start.pos, 1.8, `${this.flags.has(activity.flag) ? 'Replay' : 'Try'} ${activity.name}`, 'practice', () => this.startActivity(activity));
    }
    for (const n of this.level.npcs) consider(n.pos, 2.6, `Talk to ${n.name}`, 'talk', () => this.say(this.npcLines(n.id)));
    for (const s of this.level.signs) consider(s.pos, 2.1, 'Read', 'read', () => this.say(s.text.map(t => ({ who: s.title, text: t }))));
    for (const l of this.level.levers) {
      if (this.flags.has(l.flag)) continue;
      consider(l.pos, 2.2, 'Pull lever', 'lever', () => {
        if (p.form !== 'upright') { this.sfx('deny'); if (!this.tut('tut_lever')) this.hint('Levers need someone tall. Stand up first.'); return; }
        this.flags.add(l.flag); this.sfx('lever', l.pos.x, l.pos.y, l.pos.z); this.save();
        this.toast(l.id === 'lever_tower' ? 'The tower gate grinds open.' : 'The rear gate of The Big Finish creaks open.');
      });
    }
    for (const b of this.bossList) {
      if (b.state !== 'friend') continue;
      consider(b.pos, 3.2, `Talk to ${b.name}`, 'talk', () => { this.talkFlip++; this.say(b.id + (this.talkFlip % 2 && DIALOGUE[b.id + '_friend2'] ? '_friend2' : '_friend')); });
    }
    if (this.flags.has('rail_unlocked')) {
      for (const st of Object.values(STATIONS)) {
        consider(st.platform, 3.0, `Board the Franken Line`, 'board', () => this.stationMenu(st.id));
      }
    }
    if (act) {
      this.prompt = { label, kind };
      if (inp.interact) (act              )();
    }
  }

          stationMenu(id        ) {
    const other = id === 'stationA' ? 'stationB' : 'stationA';
    if (this.stations.has(other) && this.stations.has(id)) {
      this.choice = {
        title: `${STATIONS[id].name} Station`, i: 0, cool: 0.3,
        options: ['Ride the line', `Quick travel to ${STATIONS[other].name}`, 'Never mind'],
        onPick: i => { if (i === 0) this.board(id); else if (i === 1) this.quickTravel(other); },
      };
      this.mode = 'choice';
    } else this.board(id);
  }

  quickTravel(to        ) {
    const st = STATIONS[to];
    this.cart.at = to; this.parkCart();
    this.player.teleport(st.platform.x, st.platform.y + 0.2, st.platform.z);
    this.player.invuln = RESPAWN_GRACE;
    this.activateCheckpoint(st.checkpoint, false);
    this.sfx('whistle'); this.toast(`Quick travel: ${st.name}.`);
    this.emit({ t: 'respawn' });
  }

  // ───────────────────────── Heart On ─────────────────────────
          doHeart() {
    const p = this.player;
    p.heartCd = 1.2;
    this.sfx('heart', p.pos.x, p.pos.y, p.pos.z); this.fx('heartpulse', p.pos.x, p.pos.y + 0.3, p.pos.z);
    this.emit({ t: 'rumble', a: 0.35 });
    let newly = false;
    for (const l of this.level.latches) {
      if (this.flags.has(l.flag)) continue;
      if (dist3(l.pos, p.pos) < 8.5) { this.flags.add(l.flag); this.fx('heartpop', l.pos.x, l.pos.y, l.pos.z); this.sfx('latch', l.pos.x, l.pos.y, l.pos.z); newly = true; }
    }
    if (newly) {
      const groups = new Set(this.level.latches.map(l => l.group));
      for (const g of groups) {
        if (this.flags.has(g) && this.level.latches.filter(l => l.group === g).length > 1) continue;
        if (this.level.latches.filter(l => l.group === g).every(l => this.flags.has(l.flag))) {
          const fresh = !this.flags.has('done:' + g);
          this.flags.add(g); this.flags.add('done:' + g);
          if (fresh) { this.sfx('unlock'); this.toast(g === 'latch_gate' ? 'The heart lock lets go. The way to World\'s Edge is open.' : 'The cage swings open.'); }
        }
      }
      this.save();
    }
    for (const b of this.blocks) {
      if (hyp(b.col.c.x - p.pos.x, b.col.c.z - p.pos.z) < 10 && Math.abs(b.col.c.y - p.pos.y) < 3) b.pullT = 1.7;
    }
    // only what Heart On can see: a pickup behind a wall or a shut gate stays put (it used to fly out of the cellar)
    for (const pk of this.pickups) if (pk.visible && !pk.def.rail && dist3(pk.pos, p.pos) < 8.5 && this.clearLine(p.pos, pk.pos)) pk.pull = true;
    for (const d of this.drops) if (dist3(d.pos, p.pos) < 8.5) d.pull = true;
    for (const e of this.enemies) {
      if (!e.alive || !this.enemyActive(e)) continue;
      const dx = p.pos.x - e.pos.x, dz = p.pos.z - e.pos.z, d = hyp(dx, dz);
      if (d < 7.5 && d > 0.1) {
        const pull = Math.min(2.6, Math.max(0, d - 1.6));
        for (let k = 0, st = pull / 8; k < 8; k++) { const nx = e.pos.x + dx / d * st, nz = e.pos.z + dz / d * st; if (!this.pestCanBe(e, nx, nz)) break; e.pos.x = nx; e.pos.z = nz; }
        e.state = 'stun'; e.t = 2.4; e.vx = e.vz = 0;
        this.fx('heartpop', e.pos.x, e.pos.y + 0.8, e.pos.z);
      }
    }
  }

  // ───────────────────────── Franken Line ─────────────────────────
          parkCart() {
    const st = STATIONS[this.cart.at];
    const node = this.level.rail.nodes[st.node];
    const seg = this.level.rail.segs[node.segs[0]];
    const dir = seg.from === node.id ? 1 : -1;
    railPos(seg, dir > 0 ? 0 : seg.length, this.cart.pos, this.cart.tan);
    this.cart.yaw = Math.atan2(this.cart.tan.x * dir, this.cart.tan.z * dir);
    this.cart.seg = seg.id; this.cart.dir = dir; this.cart.s = dir > 0 ? 0 : seg.length;
    this.cart.speed = 0; this.cart.hopY = 0; this.cart.hopV = 0; this.cart.fork = null;
  }

  board(stationId        ) {
    if (!this.flags.has('rail_unlocked')) return;
    const c = this.cart;
    c.at = stationId; c.from = stationId; this.parkCart();
    c.riding = true; c.hopHit.clear();
    this.mode = 'rail';
    this.stations.add(stationId);
    this.sfx('whistle'); this.emit({ t: 'board' });
    this.tut('tut_rail');
    this.player.vel.x = this.player.vel.y = this.player.vel.z = 0;
    this.player.gliding = false; this.player.charging = false;
  }

  /** Segments the cart can continue onto from the end of `seg` without doubling back on itself. */
          onward(seg         , dir        )                                  {
    const g = this.level.rail;
    const node = g.nodes[dir > 0 ? seg.to : seg.from];
    const tan = v3(), p = v3();
    railPos(seg, dir > 0 ? seg.length : 0, p, tan);
    const hx = tan.x * dir, hz = tan.z * dir;
    const out                                  = [];
    for (const sid of node.segs) {
      if (sid === seg.id) continue;
      const o = g.segs[sid]; const od = o.from === node.id ? 1 : -1;
      const q = v3(); railPos(o, od > 0 ? Math.min(4, o.length) : Math.max(0, o.length - 4), q);
      const ox = q.x - node.pos.x, oz = q.z - node.pos.z, ol = Math.hypot(ox, oz) || 1;
      if ((hx * ox + hz * oz) / ol < 0.15) continue;       // a reversal, not a route
      out.push({ id: sid, cross: hx * oz - hz * ox });
    }
    return out;
  }

          forkFor(seg         , dir        )              {
    const g = this.level.rail;
    const node = g.nodes[dir > 0 ? seg.to : seg.from];
    if (node.station) return null;
    const opts = this.onward(seg, dir);
    if (opts.length !== 2) return null;
    const [a, b] = opts;
    const left = a.cross < b.cross ? a.id : b.id, right = left === a.id ? b.id : a.id;
    return { left, right, leftLabel: g.segs[left].label, rightLabel: g.segs[right].label, choice: null, dist: 0 };
  }

          stepRail(dt        , inp          ) {
    const c = this.cart, g = this.level.rail, p = this.player;
    let seg = g.segs[c.seg];
    c.speed = approach(c.speed, seg.speed, 4 * dt);
    c.s += c.dir * c.speed * dt;
    // hop
    if (inp.jump && c.hopY <= 0.001) { c.hopV = 7; this.sfx('jump'); }
    if (c.hopV !== 0 || c.hopY > 0) { c.hopY += c.hopV * dt; c.hopV -= 22 * dt; if (c.hopY <= 0) { c.hopY = 0; c.hopV = 0; this.sfx('clack'); } }
    // fork
    const remaining = c.dir > 0 ? seg.length - c.s : c.s;
    if (!c.fork || (c.fork.left !== c.fork.left)) c.fork = c.fork ?? this.forkFor(seg, c.dir);
    if (c.fork) {
      c.fork.dist = remaining;
      const prev = c.fork.choice;
      if (inp.railX < -0.5) c.fork.choice = 'left'; else if (inp.railX > 0.5) c.fork.choice = 'right';
      if (c.fork.choice !== prev) this.sfx('switch');
    }
    if (remaining <= 0) {
      const node = g.nodes[c.dir > 0 ? seg.to : seg.from];
      if (node.station) { this.arrive(node.station); return; }
      const opts = this.onward(seg, c.dir).map(o => o.id);
      if (!opts.length) { this.arrive(c.from); return; }       // cannot happen on the authored graph; fail safe
      let next = opts[0];
      if (c.fork) next = c.fork.choice === 'left' ? c.fork.left : c.fork.choice === 'right' ? c.fork.right : (opts.includes('seg_direct') ? 'seg_direct' : opts[0]);
      if (c.fork) this.flags.add('rode:' + next);
      seg = g.segs[next];
      c.seg = next; c.dir = seg.from === node.id ? 1 : -1; c.s = c.dir > 0 ? 0 : seg.length;
      c.fork = this.forkFor(seg, c.dir);
      this.sfx('clack');
    }
    railPos(seg, c.s, c.pos, c.tan);
    c.yaw = angleApproach(c.yaw, Math.atan2(c.tan.x * c.dir, c.tan.z * c.dir), 6 * dt);
    p.pos.x = c.pos.x; p.pos.y = c.pos.y + 1.0 + c.hopY; p.pos.z = c.pos.z; p.yaw = c.yaw;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.hurtFlash > 0) p.hurtFlash -= dt;
    // pickups on the line
    for (const pk of this.pickups) {
      if (!pk.visible || !pk.def.rail) continue;
      if (Math.hypot(pk.pos.x - p.pos.x, (pk.pos.y - p.pos.y) * 0.9, pk.pos.z - p.pos.z) < 1.5) this.collect(pk);
    }
    // hop barriers on the scenic loop
    for (const h of this.level.railHops) {
      if (h.seg !== c.seg || c.hopHit.has(h.id)) continue;
      if (Math.abs(c.s - h.s) < 0.7) {
        c.hopHit.add(h.id);
        if (c.hopY < 0.75) {
          p.health--; p.invuln = 1; p.hurtFlash = 1; this.sfx('hurt'); this.shake(0.6); this.fx('debris', h.pos.x, h.pos.y + 0.8, h.pos.z);
          if (p.health <= 0) {
            // cart failure: back to the departure station, no harm done
            const from = c.from; c.riding = false; c.at = from; this.parkCart();
            const st = STATIONS[from];
            p.teleport(st.platform.x, st.platform.y + 0.2, st.platform.z);
            p.invuln = RESPAWN_GRACE;
            this.activateCheckpoint(st.checkpoint, false);
            this.mode = 'play'; this.toast('Derailed. The cart rolls you back to the station.'); this.emit({ t: 'respawn' });
            return;
          }
        } else this.sfx('whoosh');
      }
    }
    this.zone = 'rail';
    if (this.bannerZone !== 'rail') { this.bannerZone = 'rail'; this.emit({ t: 'zone', id: 'rail', text: ZONE_NAMES.rail }); }
  }

          arrive(stationId        ) {
    const c = this.cart, st = STATIONS[stationId];
    c.riding = false; c.at = stationId; this.parkCart();
    this.stations.add(stationId);
    this.player.teleport(st.platform.x, st.platform.y + 0.2, st.platform.z);
    this.player.invuln = RESPAWN_GRACE;
    this.mode = 'play';
    this.activateCheckpoint(st.checkpoint, false);
    this.sfx('arrive'); this.toast(`${st.name}. Mind the gap.${this.saveFailed ? '' : ' Saved.'}`);
    this.emit({ t: 'arrive', id: stationId });
  }
}

Object.assign(__exports, { Game: Game });
};
__modules["src/sim/colliders.ts"] = function(__exports) {
// Static/dynamic collision primitives: oriented boxes (yaw + pitch, so ramps are just pitched boxes)
// and vertical cylinders. The player is one or two spheres tested against these.
const { V3, clamp } = __require("src/sim/math.ts");
function makeBox(id        , cx        , cy        , cz        , hx        , hy        , hz        ,
  mat        , yaw = 0, pitch = 0)           {
  return {
    id, kind: 'box', c: { x: cx, y: cy, z: cz }, h: { x: hx, y: hy, z: hz }, yaw, pitch, mat,
    on: true, tag: '', noCam: false, hidden: false, br: Math.sqrt(hx * hx + hy * hy + hz * hz),
    cy: Math.cos(yaw), sy: Math.sin(yaw), cp: Math.cos(pitch), sp: Math.sin(pitch), uv: 1, skirt: 0, slab: 0,
  };
}

function makeCyl(id        , cx        , cy        , cz        , r        , hy        , mat        )           {
  return {
    id, kind: 'cyl', c: { x: cx, y: cy, z: cz }, h: { x: r, y: hy, z: r }, yaw: 0, pitch: 0, mat,
    on: true, tag: '', noCam: false, hidden: false, br: Math.sqrt(r * r + hy * hy),
    cy: 1, sy: 0, cp: 1, sp: 0, uv: 1, skirt: 0, slab: 0,
  };
}

/**
 * Sphere vs collider. Returns true and fills `out` (normal pointing from collider toward the sphere,
 * penetration depth > 0) when they overlap.
 */
function sphereVs(col          , px        , py        , pz        , r        , out         )          {
  const dx = px - col.c.x, dy = py - col.c.y, dz = pz - col.c.z;
  const reach = col.br + r;
  if (dx * dx + dy * dy + dz * dz > reach * reach) return false;

  if (col.kind === 'cyl') {
    const R = col.h.x, hy = col.h.y;
    const rad = Math.sqrt(dx * dx + dz * dz);
    const cyv = clamp(dy, -hy, hy);
    const cr = Math.min(rad, R);
    const inv = rad > 1e-9 ? 1 / rad : 0;
    const ex = dx - dx * inv * cr, ey = dy - cyv, ez = dz - dz * inv * cr;
    const d2 = ex * ex + ey * ey + ez * ez;
    if (d2 > r * r) return false;
    if (d2 > 1e-12) {
      const d = Math.sqrt(d2);
      out.nx = ex / d; out.ny = ey / d; out.nz = ez / d; out.depth = r - d;
      return true;
    }
    // centre is inside the cylinder: leave through the nearest face
    const penR = R - rad, penY = hy - Math.abs(dy);
    if (penY <= penR) {
      out.nx = 0; out.ny = dy >= 0 ? 1 : -1; out.nz = 0; out.depth = r + penY;
    } else {
      out.nx = rad > 1e-9 ? dx * inv : 1; out.ny = 0; out.nz = rad > 1e-9 ? dz * inv : 0; out.depth = r + penR;
    }
    return true;
  }

  // world -> local: undo yaw, then undo pitch
  const x1 = dx * col.cy - dz * col.sy;
  const z1 = dx * col.sy + dz * col.cy;
  const lx = x1;
  const ly = dy * col.cp + z1 * col.sp;
  const lz = -dy * col.sp + z1 * col.cp;
  const hx = col.h.x, hy = col.h.y, hz = col.h.z;
  const qx = clamp(lx, -hx, hx), qy = clamp(ly, -hy, hy), qz = clamp(lz, -hz, hz);
  let ex = lx - qx, ey = ly - qy, ez = lz - qz;
  const d2 = ex * ex + ey * ey + ez * ez;
  if (d2 > r * r) return false;
  let depth        ;
  if (d2 > 1e-12) {
    const d = Math.sqrt(d2);
    ex /= d; ey /= d; ez /= d; depth = r - d;
  } else {
    const px_ = hx - Math.abs(lx), py_ = hy - Math.abs(ly), pz_ = hz - Math.abs(lz);
    ex = 0; ey = 0; ez = 0;
    if (py_ <= px_ && py_ <= pz_) { ey = ly >= 0 ? 1 : -1; depth = r + py_; }
    else if (px_ <= pz_) { ex = lx >= 0 ? 1 : -1; depth = r + px_; }
    else { ez = lz >= 0 ? 1 : -1; depth = r + pz_; }
  }
  // local -> world: pitch, then yaw
  const wy = ey * col.cp - ez * col.sp;
  const wz1 = ey * col.sp + ez * col.cp;
  out.nx = ex * col.cy + wz1 * col.sy;
  out.ny = wy;
  out.nz = -ex * col.sy + wz1 * col.cy;
  out.depth = depth;
  return true;
}

const _c          = { nx: 0, ny: 0, nz: 0, depth: 0 };

/** True when a sphere at the point touches any active collider (used for camera and form-change checks). */
function sphereBlocked(cols            , x        , y        , z        , r        , forCamera = false)          {
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if (!c.on || (forCamera && c.noCam)) continue;
    if (sphereVs(c, x, y, z, r, _c)) return true;
  }
  return false;
}

/**
 * Height of the highest solid top surface directly under (x, z) that is not above `y` (+ a small tolerance),
 * or null. Analytic per collider, so it is cheap enough to call every frame for blob shadows.
 */
function surfaceBelow(cols            , x        , y        , z        , maxDrop = 40, nOut     )                {
  let best = -Infinity, bnx = 0, bny = 1, bnz = 0;
  const limit = y + 0.25;
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if (!c.on) continue;
    const dx = x - c.c.x, dz = z - c.c.z;
    if (dx * dx + dz * dz > c.br * c.br) continue;
    let top        , nx = 0, ny = 1, nz = 0;
    if (c.kind === 'cyl') {
      if (dx * dx + dz * dz > c.h.x * c.h.x) continue;
      top = c.c.y + c.h.y;
    } else if (c.sp === 0) {
      const lx = dx * c.cy - dz * c.sy, lz = dx * c.sy + dz * c.cy;
      if (Math.abs(lx) > c.h.x || Math.abs(lz) > c.h.z) continue;
      top = c.c.y + c.h.y;
    } else {
      // pitched box: intersect the vertical line with the top plane, then check the hit is on the face
      const ux = c.sp * c.sy, uy = c.cp, uz = c.sp * c.cy; // local up in world space
      if (uy < 0.2) continue;
      const px = c.c.x + ux * c.h.y, py = c.c.y + uy * c.h.y, pz = c.c.z + uz * c.h.y;
      top = py - (ux * (x - px) + uz * (z - pz)) / uy;
      const wx = x - c.c.x, wy = top - c.c.y, wz = z - c.c.z;
      const x1 = wx * c.cy - wz * c.sy, z1 = wx * c.sy + wz * c.cy;
      const lz = -wy * c.sp + z1 * c.cp;
      if (Math.abs(x1) > c.h.x || Math.abs(lz) > c.h.z) continue;
      nx = ux; ny = uy; nz = uz;
    }
    if (top <= limit && top > best) { best = top; bnx = nx; bny = ny; bnz = nz; }
  }
  if (best === -Infinity || best < y - maxDrop) return null;
  if (nOut) { nOut.x = bnx; nOut.y = bny; nOut.z = bnz; }
  return best;
}

Object.assign(__exports, { makeBox: makeBox, makeCyl: makeCyl, sphereVs: sphereVs, sphereBlocked: sphereBlocked, surfaceBelow: surfaceBelow });
};
__modules["src/sim/math.ts"] = function(__exports) {
// Tiny dependency-free math helpers shared by the simulation (no three.js here so the sim runs headless).
                                                       

const v3 = (x = 0, y = 0, z = 0)     => ({ x, y, z });
const clamp = (v        , a        , b        )         => (v < a ? a : v > b ? b : v);
const lerp = (a        , b        , t        )         => a + (b - a) * t;
const hyp = (x        , z        )         => Math.sqrt(x * x + z * z);
const dist2 = (a    , b    )         => hyp(a.x - b.x, a.z - b.z);
const dist3 = (a    , b    )         => {
  const dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
};
const approach = (v        , target        , delta        )         =>
  v < target ? Math.min(v + delta, target) : Math.max(v - delta, target);
const wrapAngle = (a        )         => {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};
const angleApproach = (a        , target        , delta        )         => {
  const d = wrapAngle(target - a);
  if (Math.abs(d) <= delta) return target;
  return wrapAngle(a + Math.sign(d) * delta);
};
/** Yaw convention used everywhere: forward = (sin yaw, cos yaw) in (x, z). */
const yawOf = (dx        , dz        )         => Math.atan2(dx, dz);
const smooth = (t        )         => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

/** Deterministic small PRNG (mulberry32) for procedural content and effects. */
function rng(seed        )               {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

Object.assign(__exports, { v3: v3, clamp: clamp, lerp: lerp, hyp: hyp, dist2: dist2, dist3: dist3, approach: approach, wrapAngle: wrapAngle, angleApproach: angleApproach, yawOf: yawOf, smooth: smooth, rng: rng });
};
__modules["src/sim/player.ts"] = function(__exports) {
// Character motor: deterministic kinematic sphere(s) against the level colliders (PDD §4.3).
// Torso = one rolling sphere. Upright = feet sphere + head sphere (so low pipes block it).
const { Collider, Contact, sphereVs, sphereBlocked } = __require("src/sim/colliders.ts");
const { V3, v3, hyp, angleApproach, yawOf, lerp, approach } = __require("src/sim/math.ts");
const emptyInput = ()           => ({
  mx: 0, mz: 0, jump: false, jumpHeld: false, attack: false, charge: false, interact: false,
  ability: false, form: false, railX: 0, menuY: 0, skip: false,
});

                                       

const TUNE = {
  gravity: 22,
  torsoSpeed: 6.5, uprightSpeed: 5,
  torsoAccel: 18, torsoDecel: 22, torsoSteer: 32, torsoDrag: 11, torsoBrake: 24,
  uprightAccel: 34, uprightDecel: 42, uprightSteer: 42, uprightDrag: 34, uprightBrake: 48,
  airAccel: 8,
  torsoJump: 6, uprightJump: 8, airJump: 7.5,
  coyote: 0.10, buffer: 0.12,
  chargeTime: 0.7, chargeMin: 7.5, chargeMax: 11.5,
  thrustDuration: 0.28, thrustCooldown: 0.5,
  glideFall: 1.5, glideSpeed: 6, glideTime: 3,
  torsoR: 0.5, uprightR: 0.4, headUp: 1.0,
  walkNy: 0.67,                  // cos(48°)
  ramSpeed: 7.0,
};

const _c          = { nx: 0, ny: 0, nz: 0, depth: 0 };

class Player {
  pos     = v3(); prev     = v3(); vel     = v3();
  yaw = 0;
  form       = 'torso';
  r = TUNE.torsoR;
  grounded = false; gnx = 0; gny = 1; gnz = 0;
  coyote = 0; jumpBuf = 0; airJumps = 0;
  gliding = false; glideT = 0; inUpdraft = false;
  charge = 0; charging = false; boostT = 0;
  thrustT = 0; thrustCd = 0; thrustHit = new Set        ();
  invuln = 0; knockT = 0;
  health = 4; maxHealth = 4;
  caps = new Set        (['roll', 'bounce']);
  rollPhase = 0;            // radians of visual rolling, driven by distance travelled
          rollOnLanding = false;
  airTime = 0;
  frozen = false;
  heartCd = 0;
  hurtFlash = 0;
  landSquash = 0;

  /** Clear everything that only makes sense in the middle of play. A new or loaded game starts clean: dying,
   *  quitting to the title inside the death timer and coming back used to leave the hero frozen for good. */
  resetTransient() {
    this.frozen = false; this.invuln = 0; this.knockT = 0; this.charging = false; this.charge = 0; this.boostT = 0;
    this.thrustT = 0; this.thrustCd = 0; this.thrustHit.clear(); this.gliding = false; this.glideT = 0; this.inUpdraft = false;
    this.airJumps = 0; this.coyote = 0; this.jumpBuf = 0; this.heartCd = 0; this.hurtFlash = 0; this.landSquash = 0; this.airTime = 0;
    this.rollOnLanding = false;
    this.vel.x = this.vel.y = this.vel.z = 0;
  }

  speedH()         { return hyp(this.vel.x, this.vel.z); }
  isRamming()          { return this.form === 'torso' && (this.boostT > 0 || this.speedH() >= TUNE.ramSpeed); }
  headY()         { return this.pos.y + TUNE.headUp; }

  teleport(x        , y        , z        , yaw         ) {
    this.pos.x = x; this.pos.y = y; this.pos.z = z;
    this.prev.x = x; this.prev.y = y; this.prev.z = z;
    this.vel.x = this.vel.y = this.vel.z = 0;
    if (yaw !== undefined) this.yaw = yaw;
    this.grounded = false; this.charging = false; this.charge = 0; this.boostT = 0;
    this.gliding = false; this.glideT = 0; this.airJumps = 0; this.knockT = 0; this.thrustT = 0;
    this.rollOnLanding = false;
  }

  /** Change body configuration. Returns false (and changes nothing) if there is no room to stand. */
  setForm(form      , cols            , force = false)          {
    if (form === this.form) return true;
    const bottom = this.pos.y - this.r;
    if (form === 'upright') {
      const ny = bottom + TUNE.uprightR;
      if (!force && sphereBlocked(cols, this.pos.x, ny + TUNE.headUp + 0.05, this.pos.z, TUNE.uprightR - 0.06)) return false;
      this.form = 'upright'; this.r = TUNE.uprightR; this.pos.y = ny;
      this.charging = false; this.charge = 0; this.boostT = 0;
      this.rollOnLanding = false;
    } else {
      this.form = 'torso'; this.r = TUNE.torsoR; this.pos.y = bottom + TUNE.torsoR;
      this.gliding = false;
      this.rollOnLanding = !this.grounded && this.airTime > 0;
    }
    return true;
  }

  knock(fromX        , fromZ        , power = 6) {
    let dx = this.pos.x - fromX, dz = this.pos.z - fromZ;
    const l = hyp(dx, dz);
    if (l < 1e-4) { dx = -Math.sin(this.yaw); dz = -Math.cos(this.yaw); } else { dx /= l; dz /= l; }
    this.vel.x = dx * power; this.vel.z = dz * power; this.vel.y = 5;
    this.grounded = false; this.knockT = 0.3; this.charging = false; this.charge = 0; this.boostT = 0; this.gliding = false;
    this.rollOnLanding = false;
  }

  step(dt        , inp          , cols            , emit                      ,
    aim                                            ) {
    const T = TUNE;
    this.prev.x = this.pos.x; this.prev.y = this.pos.y; this.prev.z = this.pos.z;
    const upright = this.form === 'upright';
    if (this.invuln > 0) this.invuln -= dt;
    if (this.knockT > 0) this.knockT -= dt;
    if (this.boostT > 0) this.boostT -= dt;
    if (this.thrustT > 0) this.thrustT -= dt;
    if (this.thrustCd > 0) this.thrustCd -= dt;
    if (this.heartCd > 0) this.heartCd -= dt;
    if (this.hurtFlash > 0) this.hurtFlash -= dt;
    if (this.landSquash > 0) this.landSquash -= dt * 4;
    if (this.jumpBuf > 0) this.jumpBuf -= dt;
    if (this.coyote > 0) this.coyote -= dt;

    let ix = inp.mx, iz = inp.mz;
    let im = hyp(ix, iz);
    if (im > 1) { ix /= im; iz /= im; im = 1; }
    if (this.knockT > 0 || this.frozen) { ix = 0; iz = 0; im = 0; }
    // The touch and gamepad inputs have already applied their own dead zones.
    const moving = im > 1e-5;
    const dirx = moving ? ix / im : 0, dirz = moving ? iz / im : 0;
    const v = this.vel;
    const sp = hyp(v.x, v.z);
    const maxSp = upright ? T.uprightSpeed : T.torsoSpeed;

    if (moving) this.yaw = angleApproach(this.yaw, yawOf(ix, iz), (this.charging ? 14 : upright ? 16 : 9) * dt);

    // ── rev / brake ──
    const braking = inp.charge && this.grounded && this.knockT <= 0 && !this.frozen;
    // braking comes first: the wind-up only starts once the torso has nearly stopped
    const canCharge = braking && !upright && this.caps.has('charge') && (this.charging || sp < 1.5);
    if (canCharge) {
      if (!this.charging) { this.charging = true; emit('rev_start'); }
      this.charge = Math.min(1, this.charge + dt / T.chargeTime);
    } else if (this.charging) {
      this.charging = false;
      if (this.charge > 0.25 && !upright && !this.frozen) {
        const s = lerp(T.chargeMin, T.chargeMax, this.charge);
        v.x = Math.sin(this.yaw) * s; v.z = Math.cos(this.yaw) * s;
        this.boostT = 0.5 + 0.6 * this.charge;
        emit('rev_go');
      }
      this.charge = 0;
    }

    // ── horizontal control ──
    if (this.grounded) {
      const speed = hyp(v.x, v.z);
      if (braking || !moving) {
        const drag = braking ? (upright ? T.uprightBrake : T.torsoBrake)
          : upright ? T.uprightDrag : this.boostT > 0 ? 1.5 : T.torsoDrag;
        if (speed > 1e-5) {
          const carry = Math.max(0, speed - drag * dt) / speed;
          v.x *= carry; v.z *= carry;
        }
      } else {
        // A rev keeps its carry after release. Less stick asks to slow a regular roll down.
        const overspeedDrag = this.boostT > 0 ? 1.5 : upright ? 14 : 4;
        const excess = Math.max(0, speed - maxSp - overspeedDrag * dt);
        const target = excess > 0 && this.boostT > 0 ? maxSp + excess : maxSp * im + excess * im * im;
        const along = v.x * dirx + v.z * dirz;
        const across = v.x * dirz - v.z * dirx;
        const speedRate = along < 0 || along > target
          ? (upright ? T.uprightDecel : T.torsoDecel)
          : (upright ? T.uprightAccel : T.torsoAccel);
        const forward = approach(along, target, speedRate * dt);
        const lateral = approach(across, 0, (upright ? T.uprightSteer : T.torsoSteer) * dt);
        // Simultaneous acceleration and turning must never add speed above the current roll or stick target.
        const next = hyp(forward, lateral);
        const carry = next > 0 ? Math.min(1, Math.max(speed, target) / next) : 1;
        v.x = (dirx * forward + dirz * lateral) * carry;
        v.z = (dirz * forward - dirx * lateral) * carry;
      }
      // rolling torsos pick up speed on slopes
      if (!upright && this.gny < 0.999 && !braking) {
        v.x += T.gravity * this.gny * this.gnx * dt;
        v.z += T.gravity * this.gny * this.gnz * dt;
      }
    } else if (!this.gliding && im > 0.05) {
      const cap = Math.max(maxSp * im, sp);
      const tx = dirx * cap, tz = dirz * cap;
      const a = T.airAccel * dt;
      const ddx = tx - v.x, ddz = tz - v.z;
      const dl = hyp(ddx, ddz);
      if (dl <= a) { v.x = tx; v.z = tz; } else { v.x += ddx / dl * a; v.z += ddz / dl * a; }
    }

    // ── jump / extra jump ──
    let jumped = false;
    if (inp.jump && !this.frozen && this.knockT <= 0) this.jumpBuf = T.buffer;
    if (this.jumpBuf > 0) {
      if (this.grounded || this.coyote > 0) {
        v.y = upright ? T.uprightJump : T.torsoJump;
        this.grounded = false; this.coyote = 0; this.jumpBuf = 0; jumped = true;
        this.charging = false; this.charge = 0;
        emit('jump');
      } else if (this.caps.has('airjump') && this.airJumps < 1) {
        v.y = T.airJump; this.airJumps++; this.jumpBuf = 0; this.gliding = false; jumped = true;
        this.rollOnLanding = false;
        emit('flap');
      }
    }
    if (!inp.jumpHeld && v.y > 2.5 && !this.grounded) v.y -= 26 * dt; // short hop when released early

    // ── thrust ──
    if (inp.attack && this.caps.has('thrust') && this.thrustCd <= 0 && this.knockT <= 0 && !this.frozen) {
      const aimed = aim?.(this.yaw);
      if (aimed !== undefined) this.yaw = aimed;
      this.thrustT = T.thrustDuration; this.thrustCd = T.thrustCooldown; this.thrustHit.clear();
      const s = Math.max(sp, this.grounded ? (upright ? 7 : 8) : sp + 1.5);
      v.x = Math.sin(this.yaw) * s; v.z = Math.cos(this.yaw) * s;
      emit('thrust');
    }

    // ── glide ──
    // an updraft may push a glider upward, so rising is only disallowed outside one
    const canGlide = upright && this.caps.has('glide') && !this.grounded && inp.jumpHeld && (v.y <= 0 || (this.gliding && this.inUpdraft))
      && (this.glideT < T.glideTime || this.inUpdraft) && this.knockT <= 0 && !jumped;
    if (canGlide) {
      if (!this.gliding) { this.gliding = true; emit('glide'); }
      if (!this.inUpdraft) this.glideT += dt;
      const gx = im > 0.05 ? dirx : Math.sin(this.yaw), gz = im > 0.05 ? dirz : Math.cos(this.yaw);
      const tx = gx * T.glideSpeed, tz = gz * T.glideSpeed;
      const a = 10 * dt;
      const ddx = tx - v.x, ddz = tz - v.z;
      const dl = hyp(ddx, ddz);
      if (dl <= a) { v.x = tx; v.z = tz; } else { v.x += ddx / dl * a; v.z += ddz / dl * a; }
      if (this.inUpdraft) v.y = approach(v.y, 6, 30 * dt);
      else v.y = Math.max(v.y - T.gravity * 0.3 * dt, -T.glideFall);
    } else {
      if (this.gliding) { this.gliding = false; emit('glide_end'); }
      v.y -= T.gravity * dt;
      if (v.y < -30) v.y = -30;
    }

    // ── integrate + collide (two substeps) ──
    const wasGrounded = this.grounded;
    const stick = wasGrounded && !jumped && v.y <= 0;
    if (stick) v.y = -(hyp(v.x, v.z) * 0.9 + 2);
    const fallSpeed = -v.y;
    let ground = false, gnx = 0, gny = 1, gnz = 0;
    // while walking/rolling, small lips (up to roughly a quarter of a metre) are stepped over instead of
    // acting as walls; in the air the strict slope limit applies so ledges still need a real jump
    const walkNy = wasGrounded && !jumped ? 0.35 : T.walkNy;
    const sub = 2, h = dt / sub;
    for (let s = 0; s < sub; s++) {
      this.pos.x += v.x * h; this.pos.y += v.y * h; this.pos.z += v.z * h;
      for (let it = 0; it < 2; it++) {
        for (let i = 0; i < cols.length; i++) {
          const c = cols[i];
          if (!c.on) continue;
          if (sphereVs(c, this.pos.x, this.pos.y, this.pos.z, this.r, _c)) {
            if (_c.ny > walkNy) {
              this.pos.y += _c.depth / _c.ny;
              if (v.y < 0) v.y = 0;
              ground = true; gnx = _c.nx; gny = _c.ny; gnz = _c.nz;
            } else {
              this.pos.x += _c.nx * _c.depth; this.pos.y += _c.ny * _c.depth; this.pos.z += _c.nz * _c.depth;
              const vn = v.x * _c.nx + v.y * _c.ny + v.z * _c.nz;
              if (vn < 0) { v.x -= _c.nx * vn; v.y -= _c.ny * vn; v.z -= _c.nz * vn; }
            }
          }
          if (upright && sphereVs(c, this.pos.x, this.pos.y + T.headUp, this.pos.z, this.r, _c)) {
            // the head only blocks sideways and against ceilings; it never lifts the body
            const ny = Math.min(_c.ny, 0);
            this.pos.x += _c.nx * _c.depth; this.pos.y += ny * _c.depth; this.pos.z += _c.nz * _c.depth;
            const vn = v.x * _c.nx + v.y * ny + v.z * _c.nz;
            if (vn < 0) { v.x -= _c.nx * vn; v.y -= ny * vn; v.z -= _c.nz * vn; }
          }
        }
      }
    }
    if (ground) {
      if (!wasGrounded) {
        if (fallSpeed > 5 && this.airTime > 0.15) {
          if (this.rollOnLanding && !inp.charge && im >= 0.5) {
            // A moving jump can land in a roll. Use the post-collision direction and cap at normal roll speed.
            const speed = hyp(v.x, v.z);
            if (speed > 2 && speed < T.torsoSpeed && v.x * dirx + v.z * dirz > speed * 0.75) {
              const carry = Math.min(T.torsoSpeed, speed + fallSpeed * 0.2) / speed;
              v.x *= carry; v.z *= carry;
            }
          }
          emit('land'); this.landSquash = 1;
        }
        this.airJumps = 0; this.glideT = 0;
        if (this.gliding) { this.gliding = false; emit('glide_end'); }
      }
      this.rollOnLanding = false;
      this.grounded = true; this.gnx = gnx; this.gny = gny; this.gnz = gnz;
      this.airTime = 0;
    } else {
      if (wasGrounded) {
        if (!jumped) { v.y = 0; this.coyote = T.coyote; }
      }
      this.grounded = false; this.gnx = 0; this.gny = 1; this.gnz = 0;
      this.airTime += dt;
    }
    if (!upright) this.rollPhase += hyp(this.pos.x - this.prev.x, this.pos.z - this.prev.z) / this.r;
  }
}

Object.assign(__exports, { emptyInput: emptyInput, TUNE: TUNE, Player: Player });
};
__modules["src/sim/combat.ts"] = function(__exports) {
// Small, optional correction at the start of a poke. Collision and boss windows still decide hits.
const { Collider, Contact, sphereVs } = __require("src/sim/colliders.ts");
const { V3, clamp } = __require("src/sim/math.ts");
const AIM = { reach: 3.5, cone: Math.PI * 35 / 180, correction: Math.PI * 12 / 180, height: 1.4 };

/** Sweep the attack's sight line, including thin walls. A target's own collider is ignored. */
function clearThrustPath(cols            , from    , to    , targetId         )          {
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy, dz) / 0.08));
  const hit          = { nx: 0, ny: 0, nz: 0, depth: 0 };
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    for (const c of cols) {
      if (!c.on || c.id === targetId) continue;
      if (sphereVs(c, from.x + dx * t, from.y + dy * t, from.z + dz * t, 0.06, hit) && hit.depth > 0.001) return false;
    }
  }
  return true;
}

function assistedThrustYaw(from    , manualYaw        , targets             , cols            )                     {
  let best = Infinity, result                    ;
  for (const target of targets) {
    const dx = target.pos.x - from.x, dz = target.pos.z - from.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 0.15 || distance > AIM.reach || Math.abs(target.pos.y - from.y) > AIM.height) continue;
    const difference = Math.atan2(Math.sin(Math.atan2(dx, dz) - manualYaw), Math.cos(Math.atan2(dx, dz) - manualYaw));
    if (Math.abs(difference) > AIM.cone || !clearThrustPath(cols, from, target.pos, target.colliderId)) continue;
    const score = Math.abs(difference) + distance * 0.04;
    if (score < best) { best = score; result = manualYaw + clamp(difference, -AIM.correction, AIM.correction); }
  }
  return result;
}

Object.assign(__exports, { AIM: AIM, clearThrustPath: clearThrustPath, assistedThrustYaw: assistedThrustYaw });
};
__modules["src/sim/level.ts"] = function(__exports) {
// Authored world layout for the opening act. Everything here is plain data built in code:
// colliders double as the visible level geometry, plus decorative props and gameplay objects.
const { Collider, makeBox, makeCyl } = __require("src/sim/colliders.ts");
const { V3, v3 } = __require("src/sim/math.ts");
const { buildRail, railPos, RailGraph } = __require("src/sim/rail.ts");
const { appendInteriors } = __require("src/sim/interiors.ts");
const { appendCommons } = __require("src/sim/commons.ts");
const KILL_Y = -14;
const ARENA = v3(0, 0, 0);
const YARD = v3(38, 0, 32);
const BELFRY = v3(-30, 20, -50);
const HOLLOW = v3(-60, 8, 0);
const OVERLOOK = v3(-86, 8, 0);
const HOLLOW_PORCH = { x0: -56.6, z0: -13.4, x1: -51.4, z1: -8, y: 8 };

const ZONE_NAMES                         = {
  pub: 'The Stiff Upper Lip', attic: 'The Longest Attic', commons: 'Last Orders Green',
  arena: 'The Big Finish',
  causeway: 'Sore Loser\'s Causeway',
  town: 'Dead End',
  yard: 'Francis\'s Yard',
  rail: 'The Franken Line',
  works: 'Belfry Works',
  belfry: 'The Belfry',
  terraces: 'Wingding Terraces',
  hollow: 'The Old Flame',
  threshold: 'World\'s Edge',
};

function zoneAt(p    , prev        )         {
  if (p.x > 320 && p.z > 310) return p.x < 380 ? 'pub' : 'attic';
  if (p.x > -2 && p.x < 34 && p.z > 17 && p.z < 48 && p.y < 12) return 'commons';
  const d = (c    ) => Math.hypot(p.x - c.x, p.z - c.z);
  if (p.x < -68.5 && p.y > 4) return 'threshold';
  if (d(HOLLOW) < 11.5 && p.y > 5) return 'hollow';
  const porch = HOLLOW_PORCH;
  if (p.x >= porch.x0 && p.x <= porch.x1 && p.z >= porch.z0 && p.z <= porch.z1 && p.y >= porch.y && p.y < porch.y + 2.5) return 'hollow';
  if (d(BELFRY) < 10.6 && p.y > 18.5) return 'belfry';
  if (p.x < -35 && p.z < -8 && p.y > 9) return 'terraces';
  if (p.y > 12 && p.x > -36 && p.z < -30) return 'works';
  if (d(YARD) < 10.6) return 'yard';
  if (p.x > 29.5 && p.x < 62 && p.z > -16 && p.z < 23) return 'town';
  if (p.x >= 19 && p.x <= 29.5 && Math.abs(p.z) < 5) return 'causeway';
  if (d(ARENA) < 22.5 && p.y < 12) return 'arena';
  if (p.x < -19 && p.x > -51 && Math.abs(p.z) < 5 && p.y < 9.5) return 'hollow';
  return prev;
}

class Builder {
  cols             = [];
  props            = [];
  n = 0;
  id(p        ) { return `${p}_${this.n++}`; }

  box(cx        , cy        , cz        , hx        , hy        , hz        , mat        , yaw = 0, id         )           {
    const c = makeBox(id ?? this.id('b'), cx, cy, cz, hx, hy, hz, mat, yaw, 0);
    this.cols.push(c); return c;
  }
  /** Flat slab given by min/max corners and its top height. */
  floor(x0        , z0        , x1        , z1        , top        , thick        , mat        )           {
    return this.box((x0 + x1) / 2, top - thick / 2, (z0 + z1) / 2, Math.abs(x1 - x0) / 2, thick / 2, Math.abs(z1 - z0) / 2, mat);
  }
  cyl(cx        , top        , cz        , r        , thick        , mat        , id         )           {
    const c = makeCyl(id ?? this.id('c'), cx, top - thick / 2, cz, r, thick / 2, mat);
    this.cols.push(c); return c;
  }
  /** Ramp whose top surface centre line runs from A to B. */
  ramp(x0        , y0        , z0        , x1        , y1        , z1        , width        , mat        , thick = 0.6)           {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    const lh = Math.hypot(dx, dz), L = Math.hypot(lh, dy);
    const yaw = Math.atan2(dx, dz);
    const pitch = -Math.atan2(dy, lh);
    // local up after pitch+yaw
    const sp = Math.sin(pitch), cp = Math.cos(pitch);
    const ux = sp * Math.sin(yaw), uy = cp, uz = sp * Math.cos(yaw);
    const mx = (x0 + x1) / 2 - ux * thick / 2, my = (y0 + y1) / 2 - uy * thick / 2, mz = (z0 + z1) / 2 - uz * thick / 2;
    const c = makeBox(this.id('r'), mx, my, mz, width / 2, thick / 2, L / 2, mat, yaw, pitch);
    this.cols.push(c); return c;
  }
  /** Ring of wall segments; `gaps` lists segment indices to leave open (returned so gates can fill them). */
  ring(cx        , baseY        , cz        , R        , height        , thick        , segs        , gaps          , mat        ,
    noCam = false)                                                       {
    const out                                                       = [];
    const len = 2 * R * Math.tan(Math.PI / segs) + 0.05;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R;
      const yaw = -a;
      if (gaps.includes(i)) { out.push({ x, z, yaw, len }); continue; }
      const c = makeBox(this.id('w'), x, baseY + height / 2, z, thick / 2, height / 2, len / 2, mat, yaw, 0);
      c.noCam = noCam;
      this.cols.push(c);
    }
    return out;
  }
  prop(type        , x        , y        , z        , yaw = 0, s = 1, extra                   = {}) {
    this.props.push({ type, x, y, z, yaw, s, ...extra });
    // solid props get an invisible collider so nobody walks through furniture
    const solid                                            = {   // radius, height, camera ignores it
      tree: [0.34, 3.4, true], lamp: [0.14, 3.2, true], torch: [0.16, 2.6, true], tombstone: [0.4, 1.0, true], pumpkin: [0.36, 0.7, true],
      bench: [0.75, 0.9, true], lovebench: [0.8, 1.0, true], dummy: [0.38, 2.3, true], chimney: [0.95, 9, false], spyglass: [0.2, 1.5, true],
      pedestal: [0.6, 0.85, true],
    };
    const d = solid[type];
    if (d) {
      const c = makeCyl(this.id('p'), x, y + d[1] * s / 2, z, d[0] * s, d[1] * s / 2, 'stone');
      c.hidden = true; c.noCam = d[2]; this.cols.push(c);
    }
  }
}

function buildLevel()        {
  const B = new Builder();
  const rail = buildRail();
  const collectibles                   = [];
  const crates             = [];
  const plates             = [];
  const gates            = [];
  const gongs            = [];
  const levers             = [];
  const blocks             = [];
  const pads           = [];
  const updrafts               = [];
  const checkpoints                  = [];
  const latches             = [];
  const signs            = [];
  const npcs           = [];
  const hazards              = [];
  const enemies             = [];
  const railHops               = [];

  let fragN = 0;
  const frag = (x        , y        , z        , zone = '', extra                          = {}) => {
    collectibles.push({ id: `frag_${String(++fragN).padStart(2, '0')}`, type: 'fragment', pos: v3(x, y, z), zone, optional: true, ...extra });
  };
  const item = (id        , type             , x        , y        , z        , zone        , optional         , extra                          = {}) => {
    collectibles.push({ id, type, pos: v3(x, y, z), zone, optional, ...extra });
  };
  const crate = (id        , x        , y        , z        , half        , kind                  , hy = half) => {
    const col = makeBox(id, x, y + hy, z, half, hy, half, kind);
    col.tag = kind; col.hidden = true;
    B.cols.push(col);
    crates.push({ id, col, kind, home: v3(x, y + hy, z) });
    return col;
  };
  const gate = (id        , x        , baseY        , z        , yaw        , w        , h        , rule          , style        , thick = 0.35) => {
    const col = makeBox(id, x, baseY + h / 2, z, thick, h / 2, w / 2, 'gate', yaw, 0);
    col.tag = 'gate'; col.hidden = true;
    B.cols.push(col);
    gates.push({ id, cols: [col], rule, pos: v3(x, baseY, z), yaw, w, h, style });
  };
  const sign = (id        , x        , y        , z        , yaw        , title        , text          ) => {
    signs.push({ id, pos: v3(x, y, z), yaw, title, text });
    B.prop('sign', x, y, z, yaw, 1, { text: title });
  };
  const checkpoint = (id        , x        , y        , z        , yaw        , name        , needFlag         ) => {
    checkpoints.push({ id, pos: v3(x, y, z), yaw, name, needFlag });
  };
  const block = (id        , x        , y        , z        , min    , max    , caged = false) => {
    const col = makeBox(id, x, y + 0.6, z, 0.6, 0.6, 0.6, 'block');
    col.tag = 'block'; col.hidden = true;
    B.cols.push(col);
    blocks.push({ id, col, home: v3(x, y + 0.6, z), min, max, caged });
  };

  // ───────────────────────── Zone A: The Big Finish (ruined final-boss arena) ─────────────────────────
  { const c = B.cyl(0, 0, 0, 19, 8, 'arena'); c.uv = 0.25; c.skirt = 11; }
  // rim wall: 28 segments, east (0) and west (14) left open for gates
  const rimGaps = B.ring(0, 0, 0, 18.5, 5, 1.2, 28, [0, 14], 'ruin');
  gate('gate_east', rimGaps[0].x, 0, rimGaps[0].z, rimGaps[0].yaw, rimGaps[0].len, 4.2, { flag: 'gong_arena' }, 'portcullis');
  gate('gate_west', rimGaps[1].x, 0, rimGaps[1].z, rimGaps[1].yaw, rimGaps[1].len, 4.2, { flag: 'lever_west' }, 'heartgate');
  // gate lintels
  B.box(18.5, 4.6, 0, 0.7, 0.4, 2.4, 'ruin').noCam = true;
  B.box(-18.5, 4.6, 0, 0.7, 0.4, 2.4, 'ruin').noCam = true;
  // the Finale Spire: the landmark you can see from everywhere
  B.cyl(-7, 24, -7, 2.2, 24, 'spire', 'spire');
  B.prop('spiretop', -7, 24, -7, 0, 1);
  // spiral of broken column stumps up to the spire ledge (challenging optional loop, torso-friendly steps)
  const stumpAngles = [2.5, 1.85, 1.2, 0.55, -0.1];
  stumpAngles.forEach((a, i) => {
    B.cyl(-7 + Math.cos(a) * 5.2, 0.6 * (i + 1), -7 + Math.sin(a) * 5.2, 1.25, 0.6 * (i + 1) + 0.4, 'column');
  });
  // spire ledge ring (thin disc around the spire) at 3.6
  B.cyl(-7, 3.6, -7, 4.1, 0.5, 'ruin', 'spire_ledge');
  frag(-7 + Math.cos(-0.9) * 3.2, 4.4, -7 + Math.sin(-0.9) * 3.2, 'arena');
  frag(-7 + Math.cos(-2.2) * 3.2, 4.4, -7 + Math.sin(-2.2) * 3.2, 'arena');
  frag(-7 + Math.cos(2.9) * 3.2, 4.4, -7 + Math.sin(2.9) * 3.2, 'arena');
  sign('sign_ledge', -7 + Math.cos(-1.55) * 3.3, 3.6, -7 + Math.sin(-1.55) * 3.3, 0, 'Scenic view',
    ['A plaque: "NORTH LEDGE — access by wing only. Management is not responsible for skeletons who remember having wings."',
      '*Your ribs itch in a way that suggests flapping.*']);

  // north high ledge (wing revisit) on pillars above the rim
  B.box(0, 6.6, -19.5, 3.6, 0.4, 2.3, 'ruin', 0, 'north_ledge');
  B.box(-2.8, 3.1, -19.6, 0.5, 3.1, 0.5, 'column').noCam = true;
  B.box(2.8, 3.1, -19.6, 0.5, 3.1, 0.5, 'column').noCam = true;
  item('funny_ledge', 'funny', 0, 8.1, -19.5, 'arena', true);
  frag(-2.2, 7.8, -19.5, 'arena'); frag(2.2, 7.8, -19.5, 'arena');
  B.prop('scoreboard', 0, 5.2, -17.6, 0, 1);
  B.prop('banner', 9.5, 5.0, -15.6, -0.55, 1, { text: 'THE BIG FINISH' });

  // tutorial debris causeway: ramp, platform, 2 m gap, platform with the first bone, ramp down
  B.ramp(-2.4, 0, 8, 2, 1.2, 8, 3.2, 'ruin');
  B.floor(2, 6, 6, 10, 1.2, 1.2, 'ruin');
  B.floor(8, 6, 12, 10, 1.2, 1.2, 'ruin');
  B.ramp(10, 1.2, 6, 10, 0, 2, 3.2, 'ruin');
  item('bone_lumbar', 'bone', 10, 2.2, 8.4, 'arena', false, { ref: 'lumbar' });
  B.prop('pedestal', 10, 1.2, 8.4, 0, 1);
  frag(-4, 0.7, 9.5, 'arena'); frag(-0.5, 0.9, 8, 'arena'); frag(4, 2.0, 8, 'arena'); frag(7, 2.7, 8, 'arena');
  checkpoint('cp_arena', 13, 0, 2.5, -1.2, 'The Big Finish');
  sign('sign_brake', 3.2, 1.2, 9.4, 0, 'Mind the gap',
    ['Scratched into the stone: "ROLL with the stick. BOUNCE with Jump. Hold the Rev button to BRAKE."',
      '"If you can read this you still have eyes, and we should talk." — The Custodian']);

  // gong alcove: solid rubble walls, breakable front (needs the Rev Roll)
  B.box(10.5, 1.5, -10.4, 2.3, 1.5, 0.4, 'ruin');
  B.box(10.5, 1.5, -5.6, 2.3, 1.5, 0.4, 'ruin');
  B.box(12.4, 1.5, -8, 0.4, 1.5, 2.8, 'ruin');
  crate('rubble_a1', 8.6, 0, -9.3, 0.62, 'rubble', 0.75);
  crate('rubble_a2', 8.6, 0, -8.0, 0.62, 'rubble', 0.75);
  crate('rubble_a3', 8.6, 0, -6.7, 0.62, 'rubble', 0.75);
  gongs.push({ id: 'gong_arena', pos: v3(11.4, 1.1, -8), flag: 'gong_arena', yaw: -Math.PI / 2 });
  sign('sign_gong', 7.2, 0, -4.6, 0.6, 'Ring for final boss',
    ['"RING BELL FOR FINAL BOSS." Underneath, in fresh paint: "OUT OF ORDER. HE WON. GO HOME."',
      'Smaller still: "Bell also opens east gate. Hit it like you mean it. — Custodian"']);
  frag(15, 0.7, -3, 'arena'); frag(16.2, 0.7, 0, 'arena');

  // optional vault: pressure plate + pushable block (first Funny Bone)
  B.box(-12.4, 1.6, 10.4, 0.4, 1.6, 1.9, 'ruin');
  B.box(-9.1, 1.6, 10.4, 0.4, 1.6, 1.9, 'ruin');
  B.box(-10.75, 1.6, 12.2, 2.05, 1.6, 0.4, 'ruin');
  B.box(-10.75, 3.4, 10.5, 2.05, 0.25, 2.1, 'ruin'); // roof so nobody bounces in (solid to the camera too, or it looks down at the roof instead of at the hero inside)
  gate('gate_vault', -10.75, 0, 8.7, Math.PI / 2, 2.9, 3.0, { plate: 'plate_vault' }, 'bars');
  plates.push({ id: 'plate_vault', pos: v3(-6, 0, 4.5), r: 1.1 });
  block('block_vault', -12, 0, 2.5, v3(-14.5, 0, 0.5), v3(-4.2, 0, 6.8));
  item('funny_vault', 'funny', -10.75, 1.1, 10.6, 'arena', true);
  frag(-10.75, 0.7, 9.6, 'arena');
  sign('sign_vault', -8.2, 0, 7.4, -0.4, 'Evidence locker',
    ['"EVIDENCE LOCKER: opens while the floor button is held down."', '"Buttons do not care WHO is heavy. Hint hint. — Custodian"']);

  npcs.push({ id: 'custodian', kind: 'ghoul', pos: v3(-5.5, 0, 12.5), yaw: 1.2, name: 'The Custodian' });
  // evidence of the loss
  B.prop('crater', 0, 0.03, 13, 0, 1);
  B.prop('chalk', 1.2, 0.04, 14.6, 0.5, 1);
  B.prop('throne', 0, 0, -13.5, 0, 1);
  B.box(0, 1.0, -13.5, 2.2, 1.0, 1.4, 'ruin', 0).hidden = true; // throne collision
  for (let i = 0; i < 9; i++) {
    const a = 0.7 + i * 0.66; const r = 12 + (i % 3) * 1.8;
    if (Math.abs(Math.cos(a) * r) < 3 && Math.sin(a) * r > 0) continue;
    B.prop('debris', Math.cos(a) * r * 0.9, 0, Math.sin(a) * r * 0.9, a * 3, 0.7 + (i % 3) * 0.3);
  }
  B.prop('torch', 16.6, 0, 3.6, 0, 1); B.prop('torch', 16.6, 0, -3.6, 0, 1);
  B.prop('torch', -16.6, 0, 3.6, 0, 1); B.prop('torch', -16.6, 0, -3.6, 0, 1);

  // ───────────────────────── Causeway ─────────────────────────
  B.floor(18.6, -3.6, 30, 3.6, 0, 6, 'stone').slab = 1.1;
  B.box(24.3, 0.45, -3.4, 5.7, 0.45, 0.25, 'ruin').noCam = true;
  B.box(24.3, 0.45, 3.4, 5.7, 0.45, 0.25, 'ruin').noCam = true;
  item('bone_sword', 'bone', 22, 1.0, 0, 'causeway', false, { ref: 'sword' });
  B.cyl(22, 0.7, 0, 0.72, 0.7, 'column', 'swordstone');
  B.prop('swordstone', 22, 0, 0, 0, 1);
  crate('bramble_1', 26, 0, -2.2, 1.12, 'bramble', 1.0);
  crate('bramble_2', 26, 0, 0, 1.12, 'bramble', 1.0);
  crate('bramble_3', 26, 0, 2.2, 1.12, 'bramble', 1.0);
  checkpoint('cp_causeway', 28.4, 0, 0, -Math.PI / 2, 'Causeway');
  frag(20, 0.7, -2); frag(24, 0.7, 2);

  // ───────────────────────── Town: Dead End ─────────────────────────
  { const c = B.floor(30, -15, 60, 15, 0, 6, 'cobble'); c.uv = 0.3; c.skirt = 12; }
  // boundary walls (leave openings: west causeway, south road, east station)
  B.box(30.3, 1.2, -9.3, 0.3, 1.2, 5.7, 'brick'); B.box(30.3, 1.2, 9.3, 0.3, 1.2, 5.7, 'brick');
  B.box(45, 1.2, -14.7, 15, 1.2, 0.3, 'brick');
  B.box(32.4, 1.2, 14.7, 2.4, 1.2, 0.3, 'brick'); B.box(50.6, 1.2, 14.7, 9.4, 1.2, 0.3, 'brick');
  B.box(59.7, 1.2, -10, 0.3, 1.2, 5, 'brick'); B.box(59.7, 1.2, 10, 0.3, 1.2, 5, 'brick');
  // buildings
  B.box(38, 2.1, -11.6, 4, 2.1, 2.6, 'plaster'); B.prop('roof', 38, 4.2, -11.6, 0, 1, { a: 4.4, b: 3.0 });
  B.prop('shopsign', 38, 3.0, -8.9, 0, 1, { text: 'STIFF UPPER LIP' });
  B.box(48.5, 2.1, -11.6, 3.5, 2.1, 2.6, 'plaster2'); B.prop('roof', 48.5, 4.2, -11.6, 0, 1, { a: 3.9, b: 3.0 });
  B.prop('shopsign', 48.5, 3.0, -8.9, 0, 1, { text: 'GRAVE MISTAKES' });
  B.box(50, 2.1, 11.6, 4, 2.1, 2.6, 'plaster'); B.prop('roof', 50, 4.2, 11.6, 0, 1, { a: 4.4, b: 3.0 });
  B.prop('shopsign', 50, 3.0, 8.9, Math.PI, 1, { text: 'MARROW TOMORROW' });
  B.box(32.6, 1.8, 11.9, 2.0, 1.8, 2.4, 'plaster2'); B.prop('roof', 32.6, 3.6, 11.9, 0, 1, { a: 2.4, b: 2.8 });
  // pub cellar nook (Funny Bone turnstile)
  B.box(33.7, 1.6, -11.6, 0.3, 1.6, 2.6, 'brick');
  gate('gate_cellar', 32.1, 0, -9.2, Math.PI / 2, 3.0, 2.6, { flag: 'cellar_open' }, 'funnygate');
  B.box(32.0, 2.85, -11.7, 1.75, 0.15, 2.75, 'brick');   // roof so nobody hops the turnstile (and the camera stays under it)
  item('upgrade_rib', 'upgrade', 32, 1.0, -12.2, 'town', true);
  sign('sign_cellar', 34.4, 0, -8.2, 0, 'Members only',
    ['"STIFF UPPER LIP — CELLAR. Admission: TWO Funny Bones. No bones, no service."',
      '"House special: the Spare Spare Rib. One per customer. We counted yours."']);
  // well + lamp posts + the single ray-traced puddle
  B.cyl(42, 1.0, -1, 1.2, 1.0, 'stone', 'well'); B.prop('wellroof', 42, 1.0, -1, 0, 1);
  B.prop('puddle', 46, 0.03, 5, 0, 1);
  sign('sign_puddle', 47.6, 0, 6.4, -0.5, 'RTX ON',
    ['"THE PUDDLE — Dead End\'s only ray-traced reflection. Do not splash."',
      '"Paid for in full by Count Overdraft, formerly of Castle Overdraft, currently of this bench."']);
  B.prop('bench', 44.2, 0, 7.6, 2.6, 1);
  for (const [x, z] of [[33, -4], [33, 4.5], [41, 8], [52, -4], [52, 6.5], [44, -7.5]]              ) B.prop('lamp', x, 0, z, 0, 1);
  for (const [x, z, s] of [[35.5, 7.5, 1], [55.5, -12.5, 1.2], [57.5, 12.5, 0.9], [31.5, -1.8, 0.8]]              ) B.prop('pumpkin', x, 0, z, x, s);
  B.prop('tree', 56, 0, -11, 0, 1.2); B.prop('tree', 43.5, 0, 12.6, 1, 1.0); B.prop('tree', 31.8, 0, 6.2, 2, 0.8);
  for (const [x, z] of [[53, 11.5], [55, 12.2], [57, 10.6], [54.4, 9.6]]              ) B.prop('tombstone', x, 0, z, x * 0.7, 1);
  // heart-locked cage (Heart On revisit)
  const cage             = [];
  for (const [dx, dz, hx, hz] of [[0, -1.1, 1.1, 0.1], [0, 1.1, 1.1, 0.1], [-1.1, 0, 0.1, 1.1], [1.1, 0, 0.1, 1.1]]              ) {
    const c = makeBox(`cage_${cage.length}`, 53 + dx, 1.1, -7 + dz, hx, 1.1, hz, 'gate'); c.tag = 'gate'; c.hidden = true; c.noCam = true;
    B.cols.push(c); cage.push(c);
  }
  const cageLid = makeBox('cage_lid', 53, 2.3, -7, 1.2, 0.1, 1.2, 'gate'); cageLid.tag = 'gate'; cageLid.hidden = true; cageLid.noCam = true;
  B.cols.push(cageLid); cage.push(cageLid);
  gates.push({ id: 'gate_chest', cols: cage, rule: { flag: 'latch_chest' }, pos: v3(53, 0, -7), yaw: 0, w: 2.2, h: 2.2, style: 'cage' });
  latches.push({ id: 'latch_chest', pos: v3(53, 2.9, -7), flag: 'latch_chest', group: 'latch_chest' });
  frag(52.6, 0.7, -7.3, 'town'); frag(53.4, 0.7, -6.7, 'town'); frag(53, 1.3, -7, 'town');
  frag(40, 0.7, 3, 'town'); frag(46, 0.7, -5, 'town'); frag(36, 0.7, -5.5, 'town');
  npcs.push({ id: 'mortimer', kind: 'ghost', pos: v3(34.5, 0, 2.6), yaw: -1.4, name: 'Mortimer' });
  npcs.push({ id: 'barb', kind: 'zombie', pos: v3(38, 0, -8.2), yaw: 0, name: 'Barb' });
  npcs.push({ id: 'gourdon', kind: 'pumpkin', pos: v3(52.6, 0, 3.4), yaw: -1.9, name: 'Gourdon' });
  npcs.push({ id: 'overdraft', kind: 'vampire', pos: v3(44.2, 0, 7.6), yaw: 2.6, name: 'Count Overdraft' });
  checkpoint('cp_town', 32.4, 0, 0, -Math.PI / 2, 'Dead End');

  // station A
  B.floor(54, -5, 60, 5, 0.5, 0.5, 'plank');
  B.ramp(51.6, 0, 0, 54, 0.5, 0, 3.2, 'plank', 0.3);
  B.box(54.15, 1.3, -3.3, 0.15, 1.3, 1.7, 'iron').noCam = true;
  B.box(54.15, 1.3, 3.3, 0.15, 1.3, 1.7, 'iron').noCam = true;
  gate('gate_station', 54.15, 0.2, 0, 0, 3.2, 2.4, { flag: 'rail_unlocked' }, 'bars', 0.15);
  B.prop('stationroof', 57, 0.5, 0, 0, 1, { text: 'DEAD END' });
  sign('sign_stationA', 55.2, 0.5, 3.9, -Math.PI / 2, 'Franken Line',
    ['"FRANKEN LINE — Dead End Station. Next stop: Belfry Works."',
      '"Service suspended until the proprietor stops sulking. — F."']);
  checkpoint('cp_stationA', 56.8, 0.5, -0.9, Math.PI / 2, 'Dead End Station', 'rail_unlocked');

  // road south + crate nook
  B.floor(34, 15, 42, 22.6, 0, 6, 'dirt').slab = 1.2;
  B.box(34.2, 0.6, 16.25, 0.2, 0.6, 1.45, 'brick').noCam = true;
  B.box(34.2, 0.6, 22.0, 0.2, 0.6, 0.4, 'brick').noCam = true;
  B.box(41.8, 0.6, 18.6, 0.2, 0.6, 3.8, 'brick').noCam = true;
  crate('crate_road1', 40.6, 0, 16.3, 0.6, 'crate'); crate('crate_road2', 40.6, 0, 17.6, 0.6, 'crate');
  item('memo_lunchbox', 'memo', 40.6, 0.7, 17.6, 'town', true, { inCrate: 'crate_road2', ref: 'lore_lunchbox' });
  frag(40.6, 0.7, 16.3, 'town', { inCrate: 'crate_road1' });
  enemies.push({ id: 'biter_1', kind: 'biter', home: v3(36.3, 0, 16.6), roam: 2.2 });
  enemies.push({ id: 'biter_2', kind: 'biter', home: v3(38.9, 0, 17.4), roam: 2.2 });
  checkpoint('cp_yard', 38, 0, 20.4, 0, 'Yard Gate');
  sign('sign_yard', 35.4, 0, 16, 0.5, 'Keep out',
    ['"F. STEIN-ISH — RAIL WORKS. No trespassing. No rolling. NO ROLLING."',
      'Someone has added: "biters bite. poke them with something pointy."']);

  // ───────────────────────── Francis's yard ─────────────────────────
  { const c = B.cyl(YARD.x, 0, YARD.z, 10.6, 6, 'yard'); c.uv = 0.3; c.skirt = 10; }
  const yardGaps = B.ring(YARD.x, 0, YARD.z, 10.1, 3, 0.8, 20, [15], 'iron');
  gate('gate_yard', yardGaps[0].x, 0, yardGaps[0].z, yardGaps[0].yaw, yardGaps[0].len, 2.8, { fight: 'francis' }, 'bars');
  for (const a of [Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6]) {
    const c = B.cyl(YARD.x + Math.cos(a) * 6.5, 3.2, YARD.z + Math.sin(a) * 6.5, 0.8, 3.2, 'copper');
    c.tag = 'coil';
    B.prop('coiltop', c.c.x, 3.2, c.c.z, 0, 1);
  }
  B.floor(33.5, 42, 42.5, 48, 0, 6, 'dirt').skirt = 7;
  B.prop('shed', 38, 0, 45.2, Math.PI, 1);
  B.prop('gear', 28.6, 1.2, 36, 0.4, 1.4); B.prop('gear', 47.2, 1.0, 37, -0.5, 1.1);

  // ───────────────────────── Franken Line decoration + pickups ─────────────────────────
  const p = v3(), t = v3();
  const railFrag = (seg        , f        , dy        , zone = 'rail') => {
    const s = rail.segs[seg]; railPos(s, s.length * f, p, t);
    frag(p.x, p.y + 1.3 + dy, p.z, zone, { rail: true });
  };
  railFrag('seg_direct', 0.25, 0); railFrag('seg_direct', 0.45, 0); railFrag('seg_direct', 0.65, 0);
  railFrag('seg_scenic', 0.2, 1.3); railFrag('seg_scenic', 0.62, 1.3); railFrag('seg_scenic', 0.82, 0);
  {
    const s = rail.segs.seg_scenic; railPos(s, s.length * 0.42, p, t);
    item('funny_rail', 'funny', p.x, p.y + 1.5, p.z, 'rail', true, { rail: true });
    B.prop('skullrock', p.x, p.y, p.z, Math.atan2(t.x, t.z), 1);
    for (const f of [0.3, 0.52, 0.72]) {
      railPos(s, s.length * f, p, t);
      railHops.push({ id: `hop_${railHops.length}`, seg: 'seg_scenic', s: s.length * f, pos: { ...p }, yaw: Math.atan2(t.x, t.z) });
    }
  }

  // ───────────────────────── Belfry Works plateau ─────────────────────────
  { const c = B.floor(-14, -64, 28, -36, 14, 26, 'works'); c.uv = 0.25; c.skirt = 22; }
  // south parapet with the overlook opening, north + east parapets
  B.box(-9.5, 14.5, -36.25, 4.5, 0.5, 0.25, 'iron').noCam = true;
  B.box(11.5, 14.5, -36.25, 6.5, 0.5, 0.25, 'iron').noCam = true;
  B.box(7, 14.5, -63.75, 21, 0.5, 0.25, 'iron').noCam = true;
  B.box(27.75, 14.5, -58.5, 0.25, 0.5, 5.5, 'iron').noCam = true;
  // station B
  B.prop('stationroof', 18, 14, -52.6, Math.PI / 2, 1, { text: 'BELFRY WORKS' });
  sign('sign_stationB', 21.4, 14, -46.6, 0, 'Franken Line',
    ['"FRANKEN LINE — Belfry Works. Mind Nose Fur Alpha 2. He is doing his best."',
      '"Low pipe ahead: tall customers must fold. Step ahead: short customers must unfold."']);
  checkpoint('cp_stationB', 17, 14, -46.2, Math.PI / 2, 'Belfry Works Station');
  enemies.push({ id: 'rat_1', kind: 'rat', home: v3(11, 14, -57), roam: 3 });
  enemies.push({ id: 'rat_2', kind: 'rat', home: v3(12.5, 14, -44.5), roam: 2.5 });
  frag(12, 14.7, -52); frag(9, 14.7, -50);
  // two-solution pen: block on plate, or over the wall with the wing from the signal box
  B.box(23.6, 16.1, -42.3, 4.1, 2.1, 0.3, 'tower');
  B.box(19.7, 16.1, -39.3, 0.3, 2.1, 3.3, 'tower');
  B.box(27.7, 16.1, -39.3, 0.3, 2.1, 3.3, 'tower').noCam = true;
  B.box(23.7, 16.1, -36.3, 4.3, 2.1, 0.3, 'tower').noCam = true;
  // gate sits in the west wall
  gates.push((() => {
    const col = makeBox('gate_pen', 19.7, 15.4, -39.3, 0.32, 1.4, 1.2, 'gate'); col.tag = 'gate'; col.hidden = true; B.cols.push(col);
    return { id: 'gate_pen', cols: [col], rule: { plate: 'plate_pen' }, pos: v3(19.7, 14, -39.3), yaw: 0, w: 2.4, h: 2.8, style: 'bars' }           ;
  })());
  // (carve: the west wall is two pieces around the gate)
  B.cols.splice(B.cols.findIndex(c => c.c.x === 19.7 && c.mat === 'tower'), 1);
  B.box(19.7, 16.1, -41.3, 0.3, 2.1, 0.8, 'tower'); B.box(19.7, 16.1, -37.3, 0.3, 2.1, 0.8, 'tower');
  B.box(19.7, 17.5, -39.3, 0.3, 0.7, 1.2, 'tower');
  plates.push({ id: 'plate_pen', pos: v3(15.5, 14, -39.3), r: 1.1 });
  block('block_pen', 9.8, 14, -39.3, v3(9.4, 14, -41.4), v3(17, 14, -38.4));   // bounds leave room to get behind it on every side
  item('memo_guide', 'memo', 24.5, 14.8, -39, 'works', true, { ref: 'lore_guide' });
  frag(22.2, 14.7, -40.5); frag(26, 14.7, -37.8);
  // signal box steps (wing alternative)
  B.box(17.2, 14.55, -43.6, 0.9, 0.55, 0.9, 'crate'); B.box(18.4, 15.1, -44.8, 0.9, 1.1, 0.9, 'crate');
  B.box(20.7, 16.125, -43.4, 0.8, 2.125, 0.8, 'crate');   // tall crate: only the extra jump reaches it, and from it the wall top
  sign('sign_pen', 17.4, 14, -37.4, 0, 'Lost property',
    ['"LOST PROPERTY PEN. Gate opens while the floor button is held. Block provided. You\'re welcome."',
      'Scrawled below: "or just fly over it, show-off."']);
  // overlook
  sign('sign_overlook', 3.4, 14, -37.2, 0, 'Overlook',
    ['"SCENIC OVERLOOK: The Big Finish. NO DIVING. (Gliding is fine. Falling is your business.)"']);
  B.prop('spyglass', -2.6, 14, -37.2, 0, 1);

  // dividing wall with the low pipe (torso only)
  B.box(7, 17, -57.5, 0.6, 3, 6.5, 'tower'); B.box(7, 17, -42.5, 0.6, 3, 6.5, 'tower');
  B.box(7, 17.63, -50, 0.6, 2.37, 1.0, 'tower');
  B.box(7, 15.4, -50, 2.0, 0.14, 1.0, 'pipe').noCam = true;          // pipe roof (clearance 1.26)
  B.box(7, 14.63, -51.12, 2.0, 0.63, 0.12, 'pipe').noCam = true; B.box(7, 14.63, -48.88, 2.0, 0.63, 0.12, 'pipe').noCam = true;
  sign('sign_pipe', 10.4, 14, -47.6, Math.PI / 2, 'Low pipe',
    ['"STAFF SHORTCUT. Clearance: one ribcage. Legs not included."']);
  // steam corridor
  hazards.push({ id: 'steam_1', kind: 'steam', pos: v3(2.6, 14.9, -50), half: v3(0.5, 0.9, 2.6), period: 3.2, on: 1.2, phase: 0 });
  hazards.push({ id: 'steam_2', kind: 'steam', pos: v3(-1.0, 14.9, -50), half: v3(0.5, 0.9, 2.6), period: 3.2, on: 1.2, phase: 1.6 });
  B.box(0.2, 14.6, -53, 4.8, 0.6, 0.3, 'pipe').noCam = true; B.box(0.2, 14.6, -47, 4.8, 0.6, 0.3, 'pipe').noCam = true;
  frag(0.8, 14.7, -50);
  // raised deck (needs legs): 1.3 m step
  B.floor(-14, -64, -5, -38, 15.3, 1.3, 'deck').uv = 0.4;
  B.box(-9.5, 14.4, -37.6, 4.5, 0.4, 0.4, 'iron').noCam = true;
  checkpoint('cp_works', -8, 15.3, -50, Math.PI / 2, 'Works Deck');
  levers.push({ id: 'lever_tower', pos: v3(-8, 15.3, -55.4), flag: 'lever_tower', yaw: 0 });
  sign('sign_step', -3.4, 14, -46, Math.PI / 2, 'Step up',
    ['"DECK ACCESS: step. Yes, a step. We built a railway but not a ramp. Take it up with Francis."']);
  frag(-9, 16, -42); frag(-12, 16, -45);
  // crusher corridor to the tower ramps (north strip of the deck)
  B.box(-10.5, 16.3, -58.9, 3.5, 1.0, 0.25, 'iron').noCam = true;      // fence: all the way to the deck's west edge
  hazards.push({ id: 'crusher_1', kind: 'crusher', pos: v3(-8.6, 16.2, -61.5), half: v3(0.7, 0.9, 0.8), period: 2.6, on: 0, phase: 0, axis: 'z', amp: 1.5 });
  hazards.push({ id: 'crusher_2', kind: 'crusher', pos: v3(-11.6, 16.2, -61.5), half: v3(0.7, 0.9, 0.8), period: 2.6, on: 0, phase: 1.3, axis: 'z', amp: 1.5 });
  gate('gate_tower', -14, 15.3, -61.5, 0, 4.4, 2.6, { flag: 'lever_tower' }, 'bars');
  B.ramp(-14, 15.3, -61.5, -21, 18, -61.5, 4.6, 'deck');
  // side walls up the first ramp: without them one jump off the deck corner landed behind the shut gate
  B.ramp(-13.8, 15.3 + 2.9, -59.05, -21, 18 + 2.9, -59.05, 0.3, 'iron', 2.9);
  B.ramp(-13.8, 15.3 + 2.9, -63.95, -21, 18 + 2.9, -63.95, 0.3, 'iron', 2.9);
  B.floor(-25, -64, -21, -59, 18, 0.8, 'deck');
  B.ramp(-25, 18, -61.5, -30, 20, -61.5, 4.6, 'deck');
  B.floor(-34.5, -64, -30, -59.2, 20, 0.8, 'deck');
  B.box(-23, 8, -61.5, 0.6, 9.6, 0.6, 'iron').noCam = true;
  checkpoint('cp_bat', -32, 20, -62, Math.PI, 'Belfry Door');
  for (const [x, z, s] of [[24, -60, 1.3], [-11, -40.5, 1.0], [0.5, -61, 1.2], [12, -38.6, 0.9]]              ) B.prop('gear', x, 14 + (x < -5 ? 1.3 : 0) + 1, z, x, s);
  B.prop('chimney', 22, 14, -61, 0, 1); B.prop('chimney', -1, 14, -40, 0, 0.8);

  // ───────────────────────── The Belfry (bat arena) ─────────────────────────
  B.cyl(BELFRY.x, 20, BELFRY.z, 10, 2, 'belfry').uv = 0.3;
  B.cyl(BELFRY.x, 18, BELFRY.z, 7, 30, 'tower').noCam = true;
  // parapet: 20 segments; north entry (15) and south-west exit (7.5 -> use 7 and 8 merged as one wide gate at 135°)
  const batGaps = B.ring(BELFRY.x, 20, BELFRY.z, 10, 0.9, 0.5, 20, [15, 7], 'iron', true);
  gate('gate_bat_entry', batGaps.find(g => Math.abs(g.z - (-60)) < 0.5) .x, 20, -60, batGaps[1].yaw, batGaps[0].len, 2.6, { fight: 'bat' }, 'bars');
  {
    const g = batGaps[0]; // index 7: angle 126°
    gate('gate_bat_exit', g.x, 20, g.z, g.yaw, g.len, 2.6, { needBoss: 'bat' }, 'bars');
  }
  B.cyl(-26, 23, -45.5, 0.9, 3, 'copper').tag = 'pillar';
  B.cyl(-34.5, 23, -54, 0.9, 3, 'copper').tag = 'pillar';
  B.prop('belfryarch', BELFRY.x, 20, BELFRY.z, 0, 1);

  // ───────────────────────── Wingding Terraces ─────────────────────────
  // T0 hugs the exit gate (angle 126°): edge point ≈ (-35.9, -41.9)
  B.floor(-40.6, -42.4, -35.2, -37, 20, 1.2, 'deck');
  checkpoint('cp_terrace', -38, 20, -39.8, 2.4, 'Wing School');
  sign('sign_wing1', -36.4, 20, -37.8, 2.6, 'Wing school',
    ['"LESSON 1: Jump. Then jump AGAIN, in the air, like the ground was only ever a suggestion."',
      '"LESSON 2: Stand up tall and HOLD Jump to glide. — Nose Fur Alpha 2, flight instructor (unpaid)"']);
  // T1: 2.1 m step (needs the extra jump)
  B.floor(-45.4, -40, -40.6, -34.4, 22.1, 5, 'deck');
  frag(-43, 23, -37.2, 'terraces');
  // T2: glide target
  B.floor(-51.6, -24.6, -46.4, -19.4, 16, 1.2, 'deck');
  B.box(-49, 8, -22, 0.7, 7.4, 0.7, 'iron').noCam = true;
  checkpoint('cp_t2', -49, 16, -22, 2.8, 'Halfway Perch');
  updrafts.push({ id: 'updraft_t2', pos: v3(-50.4, 16, -20.6), r: 1.6, height: 9.5 });
  B.floor(-57.2, -25.6, -54, -22.4, 23, 0.8, 'deck');
  B.box(-55.6, 15, -24, 0.5, 7.6, 0.5, 'iron').noCam = true;
  frag(-56.2, 23.8, -24, 'terraces'); frag(-54.9, 23.8, -24, 'terraces');
  sign('sign_updraft', -47.4, 16, -20.4, 2.4, 'Hot air',
    ['"UPDRAFT. Glide into it. It is the only thing in this town that will lift you up without wanting something."']);

  // ───────────────────────── The Old Flame (Lilith) ─────────────────────────
  { const c = B.cyl(HOLLOW.x, 8, HOLLOW.z, 9.8, 3, 'hollow'); c.uv = 0.3; c.skirt = 13; }
  { const c = B.cyl(HOLLOW.x, 5, HOLLOW.z, 6, 20, 'tower'); c.noCam = true; c.hidden = true; }
  // balustrade: 24 segs; east (0), west (12), porch (segment 20 ≈ -60°)
  const lilGaps = B.ring(HOLLOW.x, 8, HOLLOW.z, 9.6, 1.1, 0.5, 24, [0, 11, 12, 13, 20], 'gothic', true);
  gate('gate_lil_east', lilGaps[0].x, 8, lilGaps[0].z, lilGaps[0].yaw, lilGaps[0].len, 2.6, { fight: 'lilith' }, 'bars');
  gate('gate_threshold', lilGaps[2].x, 8, lilGaps[2].z, lilGaps[2].yaw, lilGaps[2].len, 3.4, { flag: 'latch_gate' }, 'heartgate');
  gate('gate_lil_porch', lilGaps[4].x, 8, lilGaps[4].z, lilGaps[4].yaw, lilGaps[4].len, 2.6, { fight: 'lilith' }, 'bars');
  // the wall either side of the heart gate is as tall as the gate (it was a 1.1 m balustrade you could simply hop)
  // (solid to the camera as well: a camera allowed behind them would have its view filled by the wall)
  for (const g of [lilGaps[1], lilGaps[3]]) B.box(g.x, 8 + 1.7, g.z, 0.25, 1.7, g.len / 2, 'gothic', g.yaw);
  latches.push({ id: 'latch_gate_l', pos: v3(-69.4, 10.6, -2.6), flag: 'latch_gate_l', group: 'latch_gate' });
  latches.push({ id: 'latch_gate_r', pos: v3(-69.4, 10.6, 2.6), flag: 'latch_gate_r', group: 'latch_gate' });
  B.box(-69.5, 9.6, -2.6, 0.45, 1.6, 0.45, 'gothic').noCam = true; B.box(-69.5, 9.6, 2.6, 0.45, 1.6, 0.45, 'gothic').noCam = true;
  // porch (segment 20: angle 300° -> (-55.2, -8.3))
  B.floor(HOLLOW_PORCH.x0, HOLLOW_PORCH.z0, HOLLOW_PORCH.x1, HOLLOW_PORCH.z1, HOLLOW_PORCH.y, 1.2, 'hollow');
  B.box(-54, 2, -11.4, 0.6, 5.4, 0.6, 'gothic').noCam = true;
  checkpoint('cp_lilith', -54, 8, -11.2, 2.7, 'The Old Flame');
  // east ramp down to the arena's west gate, with a lever on the low connector
  B.ramp(-50.4, 8, 0, -24, 0, 0, 5, 'hollow', 0.8);
  // low kerbs so a rolling torso does not drift off the long ramp
  B.ramp(-50.4, 8.45, -2.65, -24, 0.45, -2.65, 0.3, 'gothic', 0.5).noCam = true;
  B.ramp(-50.4, 8.45, 2.65, -24, 0.45, 2.65, 0.3, 'gothic', 0.5).noCam = true;
  B.floor(-24, -2.7, -18.2, 2.7, 0, 5, 'stone').slab = 1.1;
  levers.push({ id: 'lever_west', pos: v3(-21, 0, 1.9), flag: 'lever_west', yaw: Math.PI });
  sign('sign_west', -22.4, 0, -1.9, 0, 'Shortcut',
    ['"THE BIG FINISH (rear entrance). Pull lever. Tall customers only."']);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.39;
    B.prop('arch', HOLLOW.x + Math.cos(a) * 9.7, 8, HOLLOW.z + Math.sin(a) * 9.7, -a + Math.PI / 2, 1);
  }
  B.prop('dummy', -64.5, 8, 5.2, 0.8, 1); B.prop('dummy', -55.5, 8, 5.6, -0.6, 1);
  B.prop('lovebench', -60, 8, 7.6, Math.PI, 1);
  sign('sign_flame', -52.2, 8, -9.2, 2.2, 'The Old Flame',
    ['"THE OLD FLAME — sparring ground. Est. two adventures ago."',
      'Carved into the post, inside a heart: "L + ???". The second name has been angrily scratched out. Recently.']);
  frag(-64.5, 8.7, 6.6, 'hollow'); frag(-36, 4.5, 0, 'hollow');

  // ───────────────────────── World's Edge (threshold) ─────────────────────────
  B.floor(-79, -5, -69.9, 3, 8, 1.4, 'hollow');
  B.box(-74.5, 8.7, -2.7, 4.5, 0.7, 0.12, 'iron').noCam = true;      // cage fence
  B.box(-74.5, 8.4, 3.05, 4.5, 0.4, 0.12, 'gothic').noCam = true;
  B.box(-74.5, 8.4, -5.05, 4.5, 0.4, 0.12, 'gothic').noCam = true;
  B.prop('track', -74.3, 8.02, -3.9, Math.PI / 2, 1, { a: 6.6 });
  plates.push({ id: 'plate_world', pos: v3(-77.6, 8, -3.9), r: 0.9 });
  block('block_world', -71.2, 8, -3.9, v3(-77.6, 8, -3.9), v3(-71.2, 8, -3.9), true);
  gate('gate_world', -79, 8, -1, 0, 6.2, 3.2, { plate: 'plate_world' }, 'portcullis');
  B.box(-79, 9.6, -4.6, 0.35, 1.6, 0.5, 'gothic'); B.box(-79, 9.6, 2.6, 0.35, 1.6, 0.5, 'gothic');
  enemies.push({ id: 'biter_3', kind: 'biter', home: v3(-74, 8, -0.8), roam: 2.2, needFlag: 'latch_gate' });
  enemies.push({ id: 'biter_4', kind: 'biter', home: v3(-76, 8, -0.6), roam: 2.2, needFlag: 'latch_gate' });
  enemies.push({ id: 'biter_5', kind: 'biter', home: v3(-74.5, 8, 1.6), roam: 2.2, needFlag: 'latch_gate' });
  checkpoint('cp_threshold', -71, 8, 0.6, -Math.PI / 2, 'World\'s Edge', 'latch_gate');
  sign('sign_world', -71.6, 8, -1.6, Math.PI / 2, 'Heart lock',
    ['"WORLD GATE. Weight on the button opens it. The weight is in the cage. The cage is not for you."',
      '"If only something could tug at it from a distance. — L."']);
  B.cyl(OVERLOOK.x, 8, OVERLOOK.z, 6.4, 2, 'hollow').skirt = 9;
  B.box(-80.4, 7.3, 0, 1.6, 0.7, 2.6, 'hollow');
  B.prop('worldarch', -91.4, 8, 0, Math.PI / 2, 1);
  B.prop('marker', OVERLOOK.x - 2, 8, 0, Math.PI / 2, 1);
  frag(-84, 8.7, 3.4, 'threshold');

  // rail supports + far scenery
  for (const sid of ['seg_a', 'seg_direct', 'seg_scenic']) {
    const s = rail.segs[sid];
    for (let d = 6; d < s.length - 3; d += 7) {
      railPos(s, d, p, t);
      if (p.y > 13.9 && p.x < 28) continue;
      B.prop('trestle', p.x, p.y, p.z, Math.atan2(t.x, t.z), 1, { a: p.y + 14 });
    }
  }
  for (const [x, y, z, s] of [[90, -6, 30, 9], [-20, -8, 70, 12], [-110, -4, -60, 10], [60, -8, -110, 11], [110, -5, -40, 8], [-70, -9, 60, 10], [-120, -6, 30, 12]]              )
    B.prop('farrock', x, y, z, x, s);

  checkpoint('cp_spawn', 0, 0, 13, Math.PI, 'The Big Finish');
  for (const n of npcs) { const c = makeCyl('npc_' + n.id, n.pos.x, n.pos.y + 0.9, n.pos.z, 0.46, 0.9, 'stone'); c.hidden = true; c.noCam = true; B.cols.push(c); }
  for (const cp of checkpoints) {
    if (cp.id === 'cp_spawn') continue;
    const c = makeCyl('post_' + cp.id, cp.pos.x + Math.cos(cp.yaw) * 1.25, cp.pos.y + 1.0, cp.pos.z - Math.sin(cp.yaw) * 1.25, 0.2, 1.0, 'stone');
    c.hidden = true; c.noCam = true; B.cols.push(c);
  }
  for (const c of collectibles) if (!c.zone) c.zone = zoneAt(c.pos, 'works');
  const level        = {
    colliders: B.cols, props: B.props, collectibles, crates, plates, gates, gongs, levers, blocks, pads, updrafts,
    checkpoints, latches, signs, npcs, hazards, enemies, railHops, rail, spawn: v3(0, 0.6, 13), spawnYaw: Math.PI,
    doors: [], activities: [],
  };
  appendInteriors(level);
  appendCommons(level);
  return level;
}

Object.assign(__exports, { KILL_Y: KILL_Y, ARENA: ARENA, YARD: YARD, BELFRY: BELFRY, HOLLOW: HOLLOW, OVERLOOK: OVERLOOK, ZONE_NAMES: ZONE_NAMES, zoneAt: zoneAt, buildLevel: buildLevel });
};
__modules["src/sim/rail.ts"] = function(__exports) {
// Franken Line: authored spline graph (stations, junctions, segments) and arc-length sampling.
const { V3, v3 } = __require("src/sim/math.ts");
function catmull(p0        , p1        , p2        , p3        , t        )         {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

function buildSeg(id        , from        , to        , label        , raw            , speed        )          {
  const pts = raw.map(p => v3(p[0], p[1], p[2]));
  const samples       = [];
  const per = 14;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per;
      samples.push(v3(catmull(p0.x, p1.x, p2.x, p3.x, t), catmull(p0.y, p1.y, p2.y, p3.y, t), catmull(p0.z, p1.z, p2.z, p3.z, t)));
    }
  }
  samples.push({ ...pts[pts.length - 1] });
  const cum = [0];
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1], b = samples[i];
    cum.push(cum[i - 1] + Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2));
  }
  return { id, from, to, label, pts, samples, cum, length: cum[cum.length - 1], speed };
}

/** Position at arc length s (clamped). Also writes the unit tangent (in from->to direction) into `tan`. */
function railPos(seg         , s        , out    , tan     )     {
  const cum = seg.cum;
  if (s <= 0) s = 0; else if (s >= seg.length) s = seg.length;
  let lo = 0, hi = cum.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
  const a = seg.samples[lo], b = seg.samples[hi];
  const span = cum[hi] - cum[lo] || 1;
  const t = (s - cum[lo]) / span;
  out.x = a.x + (b.x - a.x) * t; out.y = a.y + (b.y - a.y) * t; out.z = a.z + (b.z - a.z) * t;
  if (tan) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    tan.x = dx / l; tan.y = dy / l; tan.z = dz / l;
  }
  return out;
}

function buildRail()            {
  const segs                          = {};
  const add = (s         ) => { segs[s.id] = s; };
  add(buildSeg('seg_a', 'stA', 'junction', 'Dead End spur', [
    [61, 0.6, 0], [63, 1.0, -12], [62, 2.5, -24], [58, 4, -32], [56, 5, -38]], 8));
  add(buildSeg('seg_direct', 'junction', 'merge', 'Belfry Express', [
    [56, 5, -38], [52, 6.5, -44], [45, 9, -48], [37, 12, -50], [30, 14, -50.2], [26, 14.6, -50]], 9));
  add(buildSeg('seg_scenic', 'junction', 'merge', 'Scenic Skull Loop', [
    [56, 5, -38], [58, 5.5, -45], [64, 7, -54], [68, 9.5, -64], [62, 12, -74], [50, 13.5, -72],
    [42, 14.2, -62], [35, 14.6, -53], [26, 14.6, -50]], 8));
  add(buildSeg('seg_b', 'merge', 'stB', 'Belfry spur', [
    [26, 14.6, -50], [22, 14.6, -50], [18, 14.6, -50]], 6));
  const nodes                           = {
    stA: { id: 'stA', station: 'stationA', pos: v3(61, 0.6, 0), segs: ['seg_a'] },
    junction: { id: 'junction', pos: v3(56, 5, -38), segs: ['seg_a', 'seg_direct', 'seg_scenic'] },
    merge: { id: 'merge', pos: v3(26, 14.6, -50), segs: ['seg_direct', 'seg_scenic', 'seg_b'] },
    stB: { id: 'stB', station: 'stationB', pos: v3(18, 14.6, -50), segs: ['seg_b'] },
  };
  return { nodes, segs };
}

const STATIONS                                                                                               = {
  stationA: { id: 'stationA', name: 'Dead End', node: 'stA', platform: v3(58.2, 1.1, 0), checkpoint: 'cp_stationA' },
  stationB: { id: 'stationB', name: 'Belfry Works', node: 'stB', platform: v3(18, 14.6, -47.2), checkpoint: 'cp_stationB' },
};

/** All routes between two stations exist (used by tests and by quick travel validation). */
function reachable(g           , fromNode        , toNode        )          {
  const seen = new Set        ([fromNode]);
  const q = [fromNode];
  while (q.length) {
    const n = q.shift() ;
    if (n === toNode) return true;
    for (const sid of g.nodes[n].segs) {
      const s = g.segs[sid];
      const other = s.from === n ? s.to : s.from;
      if (!seen.has(other)) { seen.add(other); q.push(other); }
    }
  }
  return false;
}

Object.assign(__exports, { buildSeg: buildSeg, railPos: railPos, buildRail: buildRail, STATIONS: STATIONS, reachable: reachable });
};
__modules["src/sim/interiors.ts"] = function(__exports) {
const { makeBox, makeCyl } = __require("src/sim/colliders.ts");
const { v3 } = __require("src/sim/math.ts");
function appendInteriors(level       )       {
  let next = 0;
  const box = (x        , y        , z        , hx        , hy        , hz        , mat        ) => {
    level.colliders.push(makeBox(`interior_${next++}`, x, y, z, hx, hy, hz, mat));
  };
  const slab = (x0        , z0        , x1        , z1        , top        , depth        , mat        ) => {
    box((x0 + x1) / 2, top - depth / 2, (z0 + z1) / 2, (x1 - x0) / 2, depth / 2, (z1 - z0) / 2, mat);
  };
  const drum = (x        , z        , top        , radius        , height        , mat        ) => {
    level.colliders.push(makeCyl(`interior_${next++}`, x, top - height / 2, z, radius, height / 2, mat));
  };
  const prop = (type        , x        , y        , z        , yaw = 0, text         ) => {
    level.props.push({ type, x, y, z, yaw, s: 1, text });
  };
  const sign = (id        , x        , y        , z        , yaw        , title        , text          ) => {
    level.signs.push({ id, pos: v3(x, y, z), yaw, title, text });
    prop('sign', x, y, z, yaw, title);
  };
  const shell = (x        , south        , height        , wall        ) => {
    box(x - 10, height / 2, (338 + south) / 2, 0.28, height / 2, (south - 338) / 2 + 0.25, wall);
    box(x + 10, height / 2, (338 + south) / 2, 0.28, height / 2, (south - 338) / 2 + 0.25, wall);
    box(x, height / 2, 338, 10, height / 2, 0.28, wall);
    box(x, height / 2, south, 10, height / 2, 0.28, wall);
    slab(x - 10.25, 337.75, x + 10.25, south + 0.25, height + 0.4, 0.4, 'plank');
  };

  // Stiff Upper Lip. The bar separates the public room from the stockroom.
  slab(339.75, 338, 360.25, 347.5, 0, 0.6, 'cobble');
  slab(339.75, 347.5, 360.25, 356, 0, 0.6, 'plank');
  shell(350, 356, 5.6, 'gothic');
  box(341.35, 1.1, 347.5, 1.35, 1.1, 0.7, 'plank');
  box(349.7, 1.1, 347.5, 4.3, 1.1, 0.7, 'plank');
  box(358.6, 1.1, 347.5, 1.4, 1.1, 0.7, 'plank');
  box(344.05, 1.72, 347.5, 1.35, 0.57, 0.78, 'iron');
  slab(345.4, 346.65, 354, 348.35, 2.31, 0.17, 'plank');
  for (const x of [346.6, 348.1, 349.6, 351.1, 352.6]) {
    drum(x, 349.3, 0.59, 0.14, 0.59, 'iron');
    drum(x, 349.3, 0.75, 0.32, 0.16, 'plank');
  }
  for (const [x, z] of [[343.1, 354.1], [354.1, 352.4]]) {
    drum(x, z, 0.87, 0.19, 0.87, 'plank');
    drum(x, z, 1.04, 0.85, 0.17, 'plank');
  }
  slab(345.7, 339.25, 351.5, 341, 1.1, 1.1, 'iron');
  slab(345.65, 339.2, 351.55, 341.03, 1.23, 0.14, 'copper');
  for (const [x, z] of [[341.3, 341.4], [342.5, 340.3], [355.5, 343.45], [358.7, 343.2]]) {
    drum(x, z, 1.35, 0.53, 1.35, 'plank');
    drum(x, z, 1.39, 0.55, 0.04, 'iron');
  }
  prop('torch', 341, 0, 351.2);
  prop('torch', 359, 0, 353.25);
  prop('torch', 352.8, 0, 339.2);
  prop('shopsign', 349.7, 3.2, 347.82, 0, 'STIFF UPPER LIP');
  sign('pub_shift_note', 342.2, 0, 350.55, 0.2, 'Shift card', [
    'Barb needs a stock count. Clock in by the bar, roll through the service hatch, and check the two stock marks.',
    'Regular staff use the door. Management has a lower opinion of temps.',
  ]);
  sign('pub_loading_note', 358.8, 0, 340.35, 0, 'Loading hatch', [
    'The loading hatch goes straight to the alley. It stays bolted until you finish the count.',
  ]);
  const pubSpawn = v3(350, 0, 353.4);
  level.checkpoints.push({ id: 'cp_pub', pos: pubSpawn, yaw: Math.PI, name: 'Stiff Upper Lip' });
  level.doors.push(
    { id: 'open_pub', label: 'Enter the Stiff Upper Lip', at: v3(40.5, 0, -8.6), to: pubSpawn, yaw: Math.PI, checkpoint: 'cp_pub' },
    { id: 'leave_pub', label: 'Return to Dead End', at: v3(350, 0, 355.4), to: v3(40.5, 0, -6.9), yaw: 0, checkpoint: 'cp_town' },
    { id: 'pub_loading', label: 'Take the loading hatch', at: v3(357.2, 0, 338.8), to: v3(43.5, 0, -11.5), yaw: 0, checkpoint: 'cp_town', needFlag: 'pub_shift_done', hint: 'Finish the stock count to open the hatch.' },
  );
  level.activities.push({
    id: 'pub_shift', name: 'A Short Shift', zone: 'pub', flag: 'pub_shift_done',
    description: 'Fold up, roll through the service hatch, and check the stock markers in order.',
    reward: 'The loading hatch is open. Stock counted, ribs topped up.',
    seconds: 24,
    stages: [
      { pos: v3(344, 0, 351), radius: 1.1, form: 'torso' },
      { pos: v3(344.05, 0, 347.5), radius: 0.62, form: 'torso' },
      { pos: v3(349.4, 0, 342.7), radius: 1, form: 'torso' },
      { pos: v3(356.9, 0, 340.2), radius: 1, form: 'torso' },
    ],
  });

  // Quiet residence. Shelves carry the player up to a catwalk between two lofts.
  slab(399.75, 338, 420.25, 357, 0, 0.6, 'plank');
  shell(410, 357, 7.25, 'tower');
  slab(404.8, 347.8, 408.7, 350.1, 0.8, 0.8, 'crate');
  slab(404.8, 344.5, 408.7, 347.8, 1.9, 1.9, 'crate');
  slab(408.7, 341.5, 413.6, 347.1, 3, 0.31, 'plank');
  slab(413.6, 343.4, 415.6, 345.7, 3, 0.29, 'iron');
  slab(415.6, 341.8, 419.72, 347.5, 3, 0.31, 'plank');
  slab(416.95, 341.45, 419.72, 341.8, 5.35, 5.35, 'plank');
  slab(408.8, 341.65, 410.5, 342.2, 4.85, 1.85, 'crate');
  slab(412.7, 341.65, 413.55, 343.05, 3.9, 0.9, 'crate');
  slab(416.25, 345.95, 417.65, 347.2, 4.3, 1.3, 'crate');
  slab(418.2, 346.35, 419.4, 347.3, 3.85, 0.85, 'crate');
  for (const [x, z] of [[401.8, 340.3], [403.1, 340.2], [418.4, 350.2], [417.2, 351.7]]) {
    slab(x - 0.6, z - 0.6, x + 0.6, z + 0.6, 1.1, 1.1, 'crate');
  }
  for (const [x, z] of [[409, 342], [413, 342], [416.4, 346.65], [419, 346.65]]) box(x, 1.35, z, 0.16, 1.35, 0.16, 'plank');
  box(417, 0.54, 353.8, 1.6, 0.07, 0.55, 'plank');
  box(415.65, 0.25, 353.8, 0.13, 0.25, 0.5, 'plank');
  box(418.35, 0.25, 353.8, 0.13, 0.25, 0.5, 'plank');
  prop('lamp', 401.05, 0, 352.7);
  prop('lamp', 419.1, 3, 344.8);
  prop('lamp', 411.3, 0, 339.2);
  prop('shopsign', 407, 3.2, 344.8, 0, 'MIND THE SHELVES');
  sign('attic_manifest', 404.65, 0, 352.05, 0.4, 'Attic inventory', [
    'Every crate has a list. Every list is on a different shelf. The owner regards stairs as an admission of defeat.',
    'Bring your legs. Follow the checks up the shelves and across the loft.',
  ]);
  sign('attic_landing_note', 417.2, 3, 342.45, Math.PI / 4, 'Parcel chute', [
    'The parcel chute drops you beside the residence. The latch opens when all the shelves are signed off.',
  ]);
  const atticSpawn = v3(410, 0, 354.2);
  level.checkpoints.push({ id: 'cp_attic', pos: atticSpawn, yaw: Math.PI, name: 'The Residence Attic' });
  level.doors.push(
    { id: 'open_attic', label: 'Enter the residence', at: v3(32.6, 0, 9.1), to: atticSpawn, yaw: Math.PI, checkpoint: 'cp_attic' },
    { id: 'leave_attic', label: 'Return to Dead End', at: v3(410, 0, 355.9), to: v3(32.6, 0, 7.9), yaw: 0, checkpoint: 'cp_town' },
    { id: 'attic_chute', label: 'Ride the parcel chute', at: v3(418.5, 3, 342.4), to: v3(35.7, 0, 11.7), yaw: Math.PI / 2, checkpoint: 'cp_town', needFlag: 'attic_inventory_done', hint: 'Sign off the inventory to open the chute.' },
  );
  level.activities.push({
    id: 'attic_inventory', name: 'High Shelf Inventory', zone: 'attic', flag: 'attic_inventory_done',
    description: 'Jump to the marked shelves, then cross the catwalk on your legs.',
    reward: 'The parcel chute is open. Inventory complete, ribs topped up.',
    needCapability: 'stand',
    stages: [
      { pos: v3(406.5, 0, 351.6), radius: 1.1, form: 'upright' },
      { pos: v3(406.7, 0.8, 348.9), radius: 0.9, form: 'upright' },
      { pos: v3(407.3, 1.9, 346), radius: 0.94, form: 'upright' },
      { pos: v3(412, 3, 344.55), radius: 0.94, form: 'upright' },
      { pos: v3(417, 3, 344.55), radius: 0.94, form: 'upright' },
    ],
  });
}

Object.assign(__exports, { appendInteriors: appendInteriors });
};
__modules["src/sim/commons.ts"] = function(__exports) {
const { makeBox, makeCyl } = __require("src/sim/colliders.ts");
const { v3 } = __require("src/sim/math.ts");
const BOWL = -0.65;
const WEST_BANK = -0.68;
const CREST = 4.1;
const PERCH = 2.65;

const rally              = {
  id: 'commons_rally',
  name: 'Rib Rally',
  description: 'Roll as a torso around the low circuit, under the arch and back to the start.',
  zone: 'commons',
  flag: 'commons_roll_done',
  reward: 'The Bone Dial lift takes you straight up to the crest.',
  seconds: 32,
  stages: [
    { pos: v3(25.55, BOWL, 22.15), radius: 1.75, form: 'torso' },
    { pos: v3(25.5, BOWL, 28.1), radius: 1.55, form: 'torso' },
    { pos: v3(18.0, BOWL, 28.45), radius: 1.35, form: 'torso' },
    { pos: v3(14.9, WEST_BANK, 24.55), radius: 1.4, form: 'torso' },
    { pos: v3(21.25, BOWL, 20.9), radius: 1.5, form: 'torso' },
    { pos: v3(25.55, BOWL, 22.15), radius: 1.75, form: 'torso' },
  ],
};

const flight              = {
  id: 'commons_flight',
  name: 'Last Flight',
  description: 'Stand up. At the west lip, jump twice, hold Jump to glide through the rings, then land.',
  zone: 'commons',
  flag: 'commons_wing_done',
  reward: 'Use the return draft to ride back to the Bone Dial.',
  needCapability: 'glide',
  stages: [
    { pos: v3(15.1, CREST, 36.25), radius: 1.75, form: 'upright' },
    { pos: v3(8.35, 5.85, 36.25), radius: 1.65, form: 'upright' },
    { pos: v3(4.65, 4.9, 36.25), radius: 1.3, form: 'upright', gliding: true },
    { pos: v3(1.05, PERCH, 36.25), radius: 1.55, form: 'upright', grounded: true },
  ],
};

function appendCommons(level       ) {
  const { colliders, props, signs, checkpoints, activities, doors } = level;
  const disk = (id        , x        , top        , z        , r        , depth        , mat        , skirt = 0) => {
    const col = makeCyl('commons_' + id, x, top - depth / 2, z, r, depth / 2, mat);
    col.skirt = skirt;
    colliders.push(col);
  };
  const ramp = (id        , a    , b    , width        , mat        ) => {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const yaw = Math.atan2(dx, dz), pitch = -Math.atan2(dy, Math.hypot(dx, dz));
    const h = 0.35;
    // The authored endpoints are the top surface; shift the box down along its local normal.
    colliders.push(makeBox('commons_' + id,
      (a.x + b.x) / 2 - Math.sin(pitch) * Math.sin(yaw) * h,
      (a.y + b.y) / 2 - Math.cos(pitch) * h,
      (a.z + b.z) / 2 - Math.sin(pitch) * Math.cos(yaw) * h,
      width / 2, h, Math.hypot(dx, dy, dz) / 2, mat, yaw, pitch));
  };
  const prop = (type        , x        , y        , z        , yaw = 0, s = 1, text         ) =>
    props.push({ type, x, y, z, yaw, s, text });
  const sign = (id        , x        , y        , z        , yaw        , title        , text          ) => {
    signs.push({ id: 'commons_' + id, pos: v3(x, y, z), yaw, title, text });
    prop('sign', x, y, z, yaw, 1, title);
  };

  // The road entrance opens into two shallow bowls, with an easy roll around the Dial.
  ramp('approach', v3(34.42, -0.02, 19.55), v3(26.7, BOWL, 22.05), 3.75, 'stone');
  disk('green', 22.25, BOWL, 25.3, 7.2, 3.5, 'dirt', 6.25);
  disk('west_bank', 16.9, WEST_BANK, 26.7, 5.4, 2.9, 'dirt', 5.7);
  disk('dial_foot', 21.4, -0.45, 25.05, 1.45, 0.4, 'stone');
  disk('dial_pedestal', 21.4, 4.6, 25.05, 0.63, 5.05, 'copper');
  disk('dial_collar', 21.4, 4.75, 25.05, 0.85, 0.32, 'iron');
  prop('gear', 21.4, 5.75, 25.05, 0.8, 2.7);
  prop('torch', 21.4, 3.15, 25.05, 0, 1);
  prop('bench', 24.05, BOWL, 24.9, 1.25);
  prop('lamp', 28.05, BOWL, 25.4, 0, 0.86);
  prop('tree', 14.1, WEST_BANK, 23.4, -0.4, 0.86);
  prop('pumpkin', 24.15, BOWL, 19.8, 0, 0.9);
  prop('lamp', 24, BOWL, 29.65, 0, 0.8);

  // A low stone arch naturally teaches returning to torso form after the Legs are recovered.
  colliders.push(
    makeBox('commons_arch_cap', 18.1, 0.7, 28.45, 0.55, 0.22, 1.7, 'ruin'),
    makeBox('commons_arch_north', 18.1, -0.09, 26.94, 0.58, 0.59, 0.22, 'ruin'),
    makeBox('commons_arch_south', 18.1, -0.09, 29.96, 0.58, 0.59, 0.22, 'ruin'),
  );
  const bank = (name        , x        , y        , z        , radius        , angles          ) => {
    for (const [i, a] of angles.entries()) {
      const rail = makeBox('commons_' + name + i, x + Math.cos(a) * radius, y + 0.44, z + Math.sin(a) * radius,
        0.2, 0.44, 0.94, 'stone', -a);
      rail.noCam = true;
      colliders.push(rail);
    }
  };
  bank('outer_wall_', 22.25, BOWL, 25.3, 6.88, [-0.16, 0.095, 0.35, 0.605, 0.86, -1.92, -1.665, -1.41, -1.155]);
  bank('west_wall_', 16.9, WEST_BANK, 26.7, 5.2, [3.47, 3.81, 4.15, 4.49, 4.83]);

  // The south climb and west descent form a second circuit around the hill.
  // Slightly overlap the high end of each incline so the sphere clears the landing's round edge.
  ramp('rise', v3(24.75, BOWL, 29.65), v3(23.02, 1.29, 32.88), 3.5, 'dirt');
  disk('turn_one', 22.1, 1.18, 34.6, 2.2, 3.4, 'stone', 5.8);
  ramp('turn', v3(22.05, 1.18, 34.9), v3(20.46, 2.8, 38.27), 3.55, 'dirt');
  disk('turn_two', 19.45, 2.69, 40.4, 2.46, 3.8, 'dirt', 6.8);
  ramp('last_rise', v3(19.4, 2.69, 40.42), v3(17.35, CREST + 0.11, 38.42), 3.5, 'stone');
  disk('crest', 15.1, CREST, 36.25, 3.25, 4.4, 'stone', 8.2);
  ramp('west_descent', v3(13.82, CREST + 0.11, 33.43), v3(12.25, 2.17, 30), 3.2, 'dirt');
  disk('descent_turn', 12.25, 2.17, 30, 1.95, 3.2, 'dirt', 5.4);
  ramp('west_return', v3(12.36, 2.28, 28.18), v3(12.55, WEST_BANK, 24.65), 3.15, 'dirt');
  prop('lamp', 23.5, 1.18, 34.8, 0, 0.76);
  prop('bench', 15.3, CREST, 38.1, Math.PI / 2);

  // There is no lower connection to the perch, and its 8.5 m air gap is visible from the wing sign.
  disk('perch', 1.05, PERCH, 36.25, 2.35, 3.2, 'column', 8);
  prop('torch', -0.22, PERCH, 36.8, 0, 0.85);
  prop('pedestal', 0.05, PERCH, 35.2, 0, 0.75);
  sign('entrance_sign', 32.1, -0.19, 19.35, 1.25, 'Last Orders Green',
    ['Bone Dial ahead. Take the low track for Rib Rally or follow the stone climb to the lookout.']);
  sign('rally_sign', 27.7, BOWL, 22.4, 0.55, 'Rib Rally',
    ['Start at the brass ring. Roll through the low arch and back around the Dial. Brake at the tight turns.', 'One lap gets the lift running. Limbs may be folded and stored in the usual place.']);
  sign('flight_sign', 16.6, CREST, 36.95, 1.6, 'Last Flight',
    ['No jumping the gap without a Bone Wing. The far perch has a return draft.', 'Start in the ring and stand up. Run to the west edge, jump twice, and hold {jump} through the air rings. Let go above the perch to land.']);
  sign('lift_sign', 23.05, BOWL, 25.8, 1.4, 'Bone Dial lift',
    ['Rib Rally finishers ride straight up to the crest. Everyone else gets to appreciate the landscaping.']);

  checkpoints.push(
    { id: 'cp_commons', pos: v3(26, BOWL, 25.1), yaw: 1.25, name: 'Last Orders Green' },
    { id: 'cp_commons_crest', pos: v3(16.15, CREST, 35.15), yaw: -Math.PI / 2, name: 'Bone Dial Crest' },
  );
  doors.push(
    { id: 'commons_lift', label: 'Ride the Bone Dial lift', at: v3(23.2, BOWL, 25.1), to: v3(16.15, CREST, 35.15),
      yaw: -Math.PI / 2, checkpoint: 'cp_commons_crest', marker: 'lift', needFlag: rally.flag, hint: 'Finish Rib Rally to start the lift.' },
    { id: 'commons_draft', label: 'Ride the return draft', at: v3(1.05, PERCH, 36.25), to: v3(26, BOWL, 25.1),
      yaw: 1.25, checkpoint: 'cp_commons', marker: 'draft', needFlag: flight.flag, hint: 'Fly both air rings and land here to catch the return draft.' },
  );
  activities.push(rally, flight);
}

Object.assign(__exports, { appendCommons: appendCommons });
};
__modules["src/sim/bosses.ts"] = function(__exports) {
// Three reunion bosses as explicit state machines (PDD §5). Each has telegraph / active / recovery
// states, phase escalation, and a friendly state after the fight. None of them die.
const { V3, v3, hyp, angleApproach, yawOf, clamp, approach, dist3 } = __require("src/sim/math.ts");
const { Player } = __require("src/sim/player.ts");
const { YARD, BELFRY, HOLLOW } = __require("src/sim/level.ts");
const { BARKS } = __require("src/data/defs.ts");
class Boss {
                      
                        
                           
                          
                      
                                 // clear radius inside the arena's ring wall (the camera stays within it during the fight)
  pos     = v3();
  prev     = v3();               // position one step ago (the renderer draws between the two)
  yaw = 0;
  state = 'dormant';
  t = 0;
  hits = 0;
  vulnerable = false;
  waves         = [];
  bodyR = 1.1;
  hitR = 1.4;
  flip = false;
  animT = 0;
  wave2 = 0;                     // delay before a follow-up shockwave (Francis, Lilith)

  get active()          { return this.state !== 'dormant' && this.state !== 'defeated' && this.state !== 'friend'; }
  get friendly()          { return this.state === 'friend' || this.state === 'defeated'; }

                                 // dormant placement
                                 // friendly placement

  // (the pending second shockwave is cleared too: it used to go off from a boss that had gone back to sleep)
  start() { this.hits = 0; this.state = 'idle'; this.t = 1.2; this.vulnerable = false; this.waves.length = 0; this.wave2 = 0; this.flip = false; }
  reset() { this.state = 'dormant'; this.hits = 0; this.vulnerable = false; this.waves.length = 0; this.wave2 = 0; this.home(); }
  makeFriend() { this.state = 'friend'; this.vulnerable = false; this.waves.length = 0; this.wave2 = 0; this.friendPlace(); }

  /** Player attack landed on the body. */
  takeHit(g          )                  {
    if (!this.vulnerable) { g.sfx('clang', this.pos.x, this.pos.y, this.pos.z); return 'block'; }
    this.hits++;
    this.vulnerable = false;
    this.state = 'hurt'; this.t = 0.9;
    g.sfx('boss_hit', this.pos.x, this.pos.y, this.pos.z);
    g.fx('hit', this.pos.x, this.pos.y + 1.2, this.pos.z);
    g.shake(0.5);
    const barks = BARKS[this.id + '_hit'];
    if (barks && this.hits < this.maxHits) g.bark(this.name, barks[(this.hits - 1) % barks.length]);
    return 'hit';
  }

            face(tx        , tz        , rate        , dt        ) {
    this.yaw = angleApproach(this.yaw, yawOf(tx - this.pos.x, tz - this.pos.z), rate * dt);
  }

            updateWaves(dt        , g          ) {
    const p = g.player;
    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.r += w.speed * dt;
      const d = hyp(p.pos.x - w.x, p.pos.z - w.z);
      const bottom = p.pos.y - p.r;
      // forgiving: any real hop clears it (the visible band is taller than the part that hurts)
      if (Math.abs(d - w.r) < 0.45 && bottom < w.y + 0.3 && bottom > w.y - 1.5) g.hurtPlayer(w.x, w.z, 6);
      if (w.r > w.max) this.waves.splice(i, 1);
    }
  }

            hurtDone(dt        , g          , next        , nextT        )          {
    this.t -= dt;
    if (this.t > 0) return false;
    if (this.hits >= this.maxHits) {
      this.state = 'defeated'; this.vulnerable = false; this.waves.length = 0;
      g.bossDefeated(this.id);
    } else { this.state = next; this.t = nextT; }
    return true;
  }

                                                 
}

// ───────────────────────── Francis ─────────────────────────
class Francis extends Boss {
  id = 'francis'; name = 'Francis'; maxHits = 3; floorY = 0; center = YARD; arenaR = 9.3;
  dirX = 0; dirZ = 1;
  coils       = [Math.PI / 2, Math.PI * 7 / 6, Math.PI * 11 / 6].map(a => v3(YARD.x + Math.cos(a) * 6.5, 0, YARD.z + Math.sin(a) * 6.5));
  constructor() { super(); this.bodyR = 1.2; this.hitR = 1.6; this.home(); }
  home() { this.pos = v3(YARD.x, 0, YARD.z + 3); this.yaw = Math.PI; }
  friendPlace() { this.pos = v3(YARD.x - 3, 0, YARD.z + 5.5); this.yaw = Math.PI * 0.85; }

  update(dt        , g          ) {
    this.animT += dt;
    this.updateWaves(dt, g);
    const p = g.player;
    if (this.wave2 > 0 && this.active) {
      this.wave2 -= dt;
      if (this.wave2 <= 0) { this.waves.push({ x: this.pos.x, y: 0, z: this.pos.z, r: 0.6, speed: 7, max: 21 }); g.sfx('stomp', this.pos.x, 0, this.pos.z); g.shake(0.5); }
    }
    switch (this.state) {
      case 'idle': {
        this.face(p.pos.x, p.pos.z, 4, dt);
        this.t -= dt;
        if (this.t <= 0) {
          let atk = 'charge';
          if (this.hits >= 1) { this.flip = !this.flip; atk = this.flip ? 'stomp' : 'charge'; }
          if (atk === 'charge') { this.state = 'teleCharge'; this.t = this.hits >= 2 ? 0.85 : 1.1; g.sfx('tele_charge', this.pos.x, 0, this.pos.z); }
          else { this.state = 'teleStomp'; this.t = this.hits >= 2 ? 0.85 : 1.1; g.sfx('tele_stomp', this.pos.x, 0, this.pos.z); }
        }
        break;
      }
      case 'teleCharge': {
        this.t -= dt;
        if (this.t > 0.3) this.face(p.pos.x, p.pos.z, 6, dt);
        if (this.t <= 0) { this.state = 'charge'; this.t = 0; this.dirX = Math.sin(this.yaw); this.dirZ = Math.cos(this.yaw); g.sfx('charge', this.pos.x, 0, this.pos.z); }
        break;
      }
      case 'charge': {
        this.t += dt;
        this.pos.x += this.dirX * 11 * dt; this.pos.z += this.dirZ * 11 * dt;
        if (hyp(p.pos.x - this.pos.x, p.pos.z - this.pos.z) < 1.7 && p.pos.y < 2.6) g.hurtPlayer(this.pos.x - this.dirX, this.pos.z - this.dirZ, 8);
        let stunned = 0;
        for (const c of this.coils) {
          if (hyp(this.pos.x - c.x, this.pos.z - c.z) < 1.9) {
            stunned = 3.3; g.sfx('zap', c.x, 1.5, c.z); g.fx('zap', c.x, 2.2, c.z);
            this.pos.x -= this.dirX * 0.6; this.pos.z -= this.dirZ * 0.6;
          }
        }
        const dc = hyp(this.pos.x - YARD.x, this.pos.z - YARD.z);
        if (!stunned && dc > 8.3) {
          stunned = 2.7;
          this.pos.x = YARD.x + (this.pos.x - YARD.x) / dc * 8.3; this.pos.z = YARD.z + (this.pos.z - YARD.z) / dc * 8.3;
          g.sfx('crash', this.pos.x, 1, this.pos.z); g.fx('dust', this.pos.x, 0.3, this.pos.z);
        }
        if (stunned) { this.state = 'stunned'; this.t = stunned; this.vulnerable = true; g.shake(0.7); g.sfx('vuln', this.pos.x, 1, this.pos.z); }
        else if (this.t > 2.4) { this.state = 'idle'; this.t = 0.8; }
        break;
      }
      case 'teleStomp': {
        this.t -= dt;
        if (this.t <= 0) {
          this.waves.push({ x: this.pos.x, y: 0, z: this.pos.z, r: 0.6, speed: 7, max: 21 });
          if (this.hits >= 2) this.wave2 = 0.6;
          g.sfx('stomp', this.pos.x, 0, this.pos.z); g.shake(0.8); g.fx('dust', this.pos.x, 0.2, this.pos.z);
          this.state = 'tired'; this.t = this.hits >= 2 ? 2.9 : 2.7; this.vulnerable = true; g.sfx('vuln', this.pos.x, 1, this.pos.z);
        }
        break;
      }
      case 'stunned':
      case 'tired': {
        this.t -= dt;
        if (this.t <= 0) { this.vulnerable = false; this.state = 'idle'; this.t = 0.9; }
        break;
      }
      case 'hurt': this.hurtDone(dt, g, 'idle', 1.0); break;
      case 'friend': this.face(p.pos.x, p.pos.z, 3, dt); break;
    }
  }
}

// ───────────────────────── Nose Fur Alpha 2 ─────────────────────────
class Bat extends Boss {
  id = 'bat'; name = 'Nose Fur Alpha 2'; maxHits = 4; floorY = 20; center = BELFRY; arenaR = 9.4;
  ang = 0; target     = v3(); passes = 1; sparks          = []; cycle = 0; after = 'hover'; sonarT = 0;
  constructor() { super(); this.bodyR = 1.0; this.hitR = 1.5; this.home(); }
  home() { this.pos = v3(BELFRY.x, 25.5, BELFRY.z); this.yaw = 0; this.sparks.length = 0; }
  friendPlace() { this.pos = v3(BELFRY.x + 3.5, 20.9, BELFRY.z + 2.5); this.yaw = -2.2; this.sparks.length = 0; }
  start() { super.start(); this.state = 'hover'; this.t = 1.6; this.cycle = 0; this.sparks.length = 0; }

          lockTarget(p        ) {
    let dx = p.pos.x - BELFRY.x, dz = p.pos.z - BELFRY.z;
    const d = hyp(dx, dz);
    if (d > 8.3) { dx *= 8.3 / d; dz *= 8.3 / d; }
    this.target.x = BELFRY.x + dx; this.target.z = BELFRY.z + dz; this.target.y = this.floorY + 0.9;
  }

  update(dt        , g          ) {
    this.animT += dt;
    this.updateWaves(dt, g);
    const p = g.player;
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.t -= dt;
      if (s.t <= 0) {
        g.fx('spark', s.x, this.floorY + 0.2, s.z); g.sfx('spark', s.x, this.floorY, s.z);
        if (hyp(p.pos.x - s.x, p.pos.z - s.z) < s.r && p.pos.y - p.r < this.floorY + 1.6) g.hurtPlayer(s.x, s.z, 5);
        this.sparks.splice(i, 1);
      }
    }
    const hoverY = this.floorY + 5.5;
    switch (this.state) {
      case 'hover': {
        this.ang += dt * 0.8;
        const hx = BELFRY.x + Math.cos(this.ang) * 6, hz = BELFRY.z + Math.sin(this.ang) * 6;
        this.pos.x = approach(this.pos.x, hx, 7 * dt); this.pos.z = approach(this.pos.z, hz, 7 * dt);
        this.pos.y = approach(this.pos.y, hoverY, 6 * dt);
        this.face(p.pos.x, p.pos.z, 4, dt);
        this.t -= dt;
        if (this.t <= 0) {
          this.cycle++;
          if (this.hits >= 3 && this.cycle % 2 === 0) { this.state = 'toCenter'; }
          else {
            if (this.hits >= 1) {
              this.sparks.push({ x: p.pos.x, z: p.pos.z, t: 1.15, r: 1.6 });
              for (let i = 0; i < 3; i++) {
                const a = g.rand() * Math.PI * 2, r = 2 + g.rand() * 5.5;
                this.sparks.push({ x: BELFRY.x + Math.cos(a) * r, z: BELFRY.z + Math.sin(a) * r, t: 1.3 + i * 0.2, r: 1.6 });
              }
              g.sfx('tele_spark', this.pos.x, this.pos.y, this.pos.z);
            }
            this.passes = this.hits >= 1 ? 2 : 1;
            this.state = 'sonar'; this.t = this.hits >= 3 ? 0.95 : 1.15; this.sonarT = this.t;
            g.sfx('sonar', this.pos.x, this.pos.y, this.pos.z);
          }
        }
        break;
      }
      case 'sonar': {
        this.t -= dt;
        if (this.t > 0.35) this.lockTarget(p);
        this.face(this.target.x, this.target.z, 8, dt);
        if (this.t <= 0) { this.state = 'swoop'; g.sfx('swoop', this.pos.x, this.pos.y, this.pos.z); }
        break;
      }
      case 'swoop': {
        const dx = this.target.x - this.pos.x, dy = this.target.y - this.pos.y, dz = this.target.z - this.pos.z;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const step = 15 * dt;
        if (dist3(p.pos, this.pos) < 1.5) g.hurtPlayer(this.pos.x - dx, this.pos.z - dz, 7);
        if (d <= step) {
          this.pos.x = this.target.x; this.pos.y = this.target.y; this.pos.z = this.target.z;
          this.passes--;
          if (this.passes > 0) { this.state = 'rise'; this.t = 0.7; this.after = 'sonar'; }
          else { this.state = 'stall'; this.t = 2.3; this.vulnerable = true; g.sfx('vuln', this.pos.x, this.pos.y, this.pos.z); g.fx('dust', this.pos.x, this.floorY + 0.2, this.pos.z); }
        } else { this.pos.x += dx / d * step; this.pos.y += dy / d * step; this.pos.z += dz / d * step; }
        break;
      }
      case 'stall':
      case 'overheat': {
        this.t -= dt;
        if (this.t <= 0) { this.vulnerable = false; this.state = 'rise'; this.t = 0.9; this.after = 'hover'; }
        break;
      }
      case 'rise': {
        this.pos.y = approach(this.pos.y, hoverY, 8 * dt);
        this.t -= dt;
        if (this.t <= 0) {
          if (this.after === 'sonar') { this.state = 'sonar'; this.t = 0.9; this.sonarT = 0.9; g.sfx('sonar', this.pos.x, this.pos.y, this.pos.z); }
          else { this.state = 'hover'; this.t = 1.4; }
        }
        break;
      }
      case 'toCenter': {
        const tx = BELFRY.x, ty = this.floorY + 0.9, tz = BELFRY.z;
        this.pos.x = approach(this.pos.x, tx, 9 * dt); this.pos.y = approach(this.pos.y, ty, 9 * dt); this.pos.z = approach(this.pos.z, tz, 9 * dt);
        if (Math.abs(this.pos.x - tx) + Math.abs(this.pos.y - ty) + Math.abs(this.pos.z - tz) < 0.05) { this.state = 'pulseTele'; this.t = 1.05; g.sfx('tele_stomp', tx, ty, tz); }
        break;
      }
      case 'pulseTele': {
        this.t -= dt;
        if (this.t <= 0) {
          this.waves.push({ x: this.pos.x, y: this.floorY, z: this.pos.z, r: 0.8, speed: 7.5, max: 11 });
          g.sfx('pulse', this.pos.x, this.pos.y, this.pos.z); g.shake(0.6);
          this.state = 'overheat'; this.t = 2.6; this.vulnerable = true; g.sfx('vuln', this.pos.x, this.pos.y, this.pos.z);
        }
        break;
      }
      case 'hurt': if (this.hurtDone(dt, g, 'rise', 0.8)) this.after = 'hover'; break;
      case 'friend': this.face(p.pos.x, p.pos.z, 3, dt); break;
    }
  }
}

// ───────────────────────── Lilith ─────────────────────────
class Lilith extends Boss {
  id = 'lilith'; name = 'Lilith'; maxHits = 4; floorY = 8; center = HOLLOW; arenaR = 9.0;
  kisses         = []; dirX = 0; dirZ = 1; step3 = 0; hidden = false; sweepArc = 0;
  constructor() { super(); this.bodyR = 0.8; this.hitR = 1.3; this.home(); }
  home() { this.pos = v3(HOLLOW.x - 3, 8, HOLLOW.z + 1); this.yaw = 1.2; this.kisses.length = 0; this.hidden = false; }
  friendPlace() { this.pos = v3(HOLLOW.x - 6.2, 8, HOLLOW.z - 3.2); this.yaw = 1.3; this.kisses.length = 0; this.hidden = false; }
  start() { super.start(); this.kisses.length = 0; this.step3 = 0; this.hidden = false; }

  /** Thrusts pop kiss projectiles. */
  popKisses(x        , y        , z        , r        , g          ) {
    for (let i = this.kisses.length - 1; i >= 0; i--) {
      const k = this.kisses[i];
      if (Math.hypot(k.x - x, k.y - y, k.z - z) < r + 0.5) { g.fx('heartpop', k.x, k.y, k.z); g.sfx('pop', k.x, k.y, k.z); this.kisses.splice(i, 1); }
    }
  }

  update(dt        , g          ) {
    this.animT += dt;
    this.updateWaves(dt, g);
    const p = g.player;
    if (this.wave2 > 0 && this.active) {
      this.wave2 -= dt;
      if (this.wave2 <= 0) { this.waves.push({ x: this.pos.x, y: 8, z: this.pos.z, r: 0.6, speed: 6.5, max: 11 }); g.sfx('pulse', this.pos.x, 9, this.pos.z); }
    }
    for (let i = this.kisses.length - 1; i >= 0; i--) {
      const k = this.kisses[i];
      k.life -= dt;
      const dx = p.pos.x - k.x, dz = p.pos.z - k.z; const d = hyp(dx, dz) || 1;
      k.vx = approach(k.vx, dx / d * 3.8, 6 * dt); k.vz = approach(k.vz, dz / d * 3.8, 6 * dt);
      k.x += k.vx * dt; k.z += k.vz * dt; k.y = approach(k.y, p.pos.y + 0.3, 2 * dt);
      if (Math.hypot(dx, p.pos.y - k.y, dz) < 0.95) { g.hurtPlayer(k.x, k.z, 4); g.fx('heartpop', k.x, k.y, k.z); this.kisses.splice(i, 1); continue; }
      if (k.life <= 0 || !this.active) { g.fx('heartpop', k.x, k.y, k.z); this.kisses.splice(i, 1); }
    }
    const dP = hyp(p.pos.x - this.pos.x, p.pos.z - this.pos.z);
    switch (this.state) {
      case 'idle': {
        this.face(p.pos.x, p.pos.z, 5, dt);
        this.t -= dt;
        if (this.t <= 0) {
          if (this.hits === 0) { this.state = 'approach'; this.t = 0; }
          else if (this.hits < 3) { this.flip = !this.flip; if (this.flip) this.state = 'toCenter'; else { this.state = 'approach'; this.t = 0; } }
          else {
            const s = this.step3++ % 3;
            if (s === 0) { this.state = 'kissTele'; this.t = 0.7; g.sfx('tele_kiss', this.pos.x, 9, this.pos.z); }
            else if (s === 1) { this.state = 'blinkOut'; this.t = 0.45; g.sfx('blink', this.pos.x, 9, this.pos.z); g.fx('poof', this.pos.x, 9, this.pos.z); }
            else this.state = 'toCenter';
          }
        }
        break;
      }
      case 'approach': {
        this.t += dt;
        this.face(p.pos.x, p.pos.z, 7, dt);
        if (dP > 2.7 && this.t < 2.6) {
          this.pos.x += Math.sin(this.yaw) * 5.6 * dt; this.pos.z += Math.cos(this.yaw) * 5.6 * dt;
        } else { this.state = 'sweepTele'; this.t = this.hits >= 1 ? 0.6 : 0.75; g.sfx('tele_sweep', this.pos.x, 9, this.pos.z); }
        break;
      }
      case 'sweepTele': {
        this.t -= dt;
        if (this.t > 0.25) this.face(p.pos.x, p.pos.z, 5, dt);
        if (this.t <= 0) {
          this.state = 'sweep'; this.t = 0.32; this.sweepArc = 0;
          g.sfx('sweep', this.pos.x, 9, this.pos.z);
          const ang = Math.atan2(p.pos.x - this.pos.x, p.pos.z - this.pos.z);
          let da = ang - this.yaw; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
          if (dP < 3.8 && Math.abs(da) < 1.9 && p.pos.y - p.r < 9.3) g.hurtPlayer(this.pos.x, this.pos.z, 7);
        }
        break;
      }
      case 'sweep': {
        this.t -= dt; this.sweepArc += dt / 0.32;
        if (this.t <= 0) { this.state = 'recover'; this.t = 1.9; this.vulnerable = true; g.sfx('vuln', this.pos.x, 9, this.pos.z); }
        break;
      }
      case 'toCenter': {
        this.pos.x = approach(this.pos.x, HOLLOW.x, 9 * dt); this.pos.z = approach(this.pos.z, HOLLOW.z, 9 * dt);
        this.face(p.pos.x, p.pos.z, 6, dt);
        if (Math.abs(this.pos.x - HOLLOW.x) + Math.abs(this.pos.z - HOLLOW.z) < 0.05) { this.state = 'waveTele'; this.t = 1.05; g.sfx('tele_stomp', this.pos.x, 9, this.pos.z); }
        break;
      }
      case 'waveTele': {
        this.t -= dt;
        if (this.t <= 0) {
          this.waves.push({ x: this.pos.x, y: 8, z: this.pos.z, r: 0.6, speed: 6.5, max: 11 });
          this.wave2 = 0.65;
          g.sfx('pulse', this.pos.x, 9, this.pos.z); g.shake(0.5);
          this.state = 'recover'; this.t = 2.8; this.vulnerable = true; g.sfx('vuln', this.pos.x, 9, this.pos.z);
        }
        break;
      }
      case 'kissTele': {
        this.t -= dt; this.face(p.pos.x, p.pos.z, 6, dt);
        if (this.t <= 0) {
          for (let i = -1; i <= 1; i++) {
            const a = this.yaw + i * 0.7;
            this.kisses.push({ x: this.pos.x + Math.sin(a) * 1.2, y: 9.4, z: this.pos.z + Math.cos(a) * 1.2, vx: Math.sin(a) * 4, vz: Math.cos(a) * 4, life: 5.5 });
          }
          g.sfx('kiss', this.pos.x, 9, this.pos.z);
          this.state = 'idle'; this.t = 1.6;
        }
        break;
      }
      case 'blinkOut': {
        this.t -= dt; this.hidden = true;
        if (this.t <= 0) {
          // reappear on the far side of the player, inside the ring
          let ax = p.pos.x - HOLLOW.x, az = p.pos.z - HOLLOW.z;
          const d = hyp(ax, az);
          if (d < 0.5) { ax = 1; az = 0; } else { ax /= d; az /= d; }
          const want = Math.min(8, d + 5.5);
          let bx = HOLLOW.x + ax * want, bz = HOLLOW.z + az * want;
          if (hyp(bx - p.pos.x, bz - p.pos.z) < 4) { bx = HOLLOW.x - ax * 7; bz = HOLLOW.z - az * 7; }
          this.pos.x = bx; this.pos.z = bz; this.hidden = false;
          this.yaw = yawOf(p.pos.x - bx, p.pos.z - bz);
          g.fx('poof', bx, 9, bz); g.sfx('blink', bx, 9, bz);
          this.state = 'blinkTele'; this.t = 0.8;
        }
        break;
      }
      case 'blinkTele': {
        this.t -= dt;
        if (this.t > 0.25) this.face(p.pos.x, p.pos.z, 7, dt);
        if (this.t <= 0) { this.state = 'dash'; this.t = 0; this.dirX = Math.sin(this.yaw); this.dirZ = Math.cos(this.yaw); g.sfx('charge', this.pos.x, 9, this.pos.z); }
        break;
      }
      case 'dash': {
        this.t += dt;
        this.pos.x += this.dirX * 12 * dt; this.pos.z += this.dirZ * 12 * dt;
        if (dP < 1.4 && p.pos.y - p.r < 9.6) g.hurtPlayer(this.pos.x - this.dirX, this.pos.z - this.dirZ, 7);
        const dc = hyp(this.pos.x - HOLLOW.x, this.pos.z - HOLLOW.z);
        if (dc > 8.4 || this.t > 1.25) {
          if (dc > 8.4) { this.pos.x = HOLLOW.x + (this.pos.x - HOLLOW.x) / dc * 8.4; this.pos.z = HOLLOW.z + (this.pos.z - HOLLOW.z) / dc * 8.4; }
          this.state = 'recover'; this.t = 1.9; this.vulnerable = true; g.sfx('vuln', this.pos.x, 9, this.pos.z); g.fx('dust', this.pos.x, 8.2, this.pos.z);
        }
        break;
      }
      case 'recover': {
        this.t -= dt;
        if (this.t <= 0) { this.vulnerable = false; this.state = 'idle'; this.t = 0.8; }
        break;
      }
      case 'hurt': this.hurtDone(dt, g, 'idle', 0.9); break;
      case 'friend': this.face(p.pos.x, p.pos.z, 3, dt); break;
    }
    // keep her inside the ring
    const dc = hyp(this.pos.x - HOLLOW.x, this.pos.z - HOLLOW.z);
    if (this.active && dc > 8.6) { this.pos.x = HOLLOW.x + (this.pos.x - HOLLOW.x) / dc * 8.6; this.pos.z = HOLLOW.z + (this.pos.z - HOLLOW.z) / dc * 8.6; }
    void clamp;
  }
}

Object.assign(__exports, { Boss: Boss, Francis: Francis, Bat: Bat, Lilith: Lilith });
};
__modules["src/data/defs.ts"] = function(__exports) {
// Data contracts and authored definitions (PDD §8.3): bones, Muscle Memory skills, lore, dialogue.
// Text tokens like {jump} are swapped for the active device's button label by the UI.

                          
                                                                         
                                                                                        
 
                           
                                                                                            
                                                                  
 
                                                                    
                                                   

const BONES                          = {
  ribcage: { id: 'ribcage', displayName: 'Ribcage', core: true, attachmentSlot: 'core', grantsCapabilityIds: ['roll', 'bounce'], restoresSkillIds: [] },
  pelvis: { id: 'pelvis', displayName: 'Pelvis', core: true, attachmentSlot: 'core', grantsCapabilityIds: [], restoresSkillIds: [] },
  lumbar: { id: 'lumbar', displayName: 'Lumbar Support', core: true, attachmentSlot: 'spine', grantsCapabilityIds: ['charge'], restoresSkillIds: ['rev'] },
  sword: { id: 'sword', displayName: 'The Heirloom (hilt-first)', core: false, attachmentSlot: 'pelvis', grantsCapabilityIds: ['thrust'], restoresSkillIds: ['thrust'] },
  legs: { id: 'legs', displayName: 'Legs (both, mostly)', core: true, attachmentSlot: 'hips', grantsCapabilityIds: ['stand'], restoresSkillIds: ['stand', 'collapse'], sourceEncounterId: 'francis' },
  wing: { id: 'wing', displayName: 'Bone Wing', core: false, attachmentSlot: 'back', grantsCapabilityIds: ['airjump', 'glide'], restoresSkillIds: ['wing'], sourceEncounterId: 'bat' },
  kissmark: { id: 'kissmark', displayName: 'Lilith\'s Kiss Mark', core: false, attachmentSlot: 'sternum', grantsCapabilityIds: ['heart'], restoresSkillIds: ['heart'], sourceEncounterId: 'lilith' },
};

const SKILLS                           = {
  rev: {
    id: 'rev', name: 'Rev Roll', requiredCapabilityIds: ['charge'], forms: ['torso'], actionId: 'charge',
    tooltip: 'Wind up on the spot, then launch. Smashes rubble and rings bells.',
    how: 'As a torso: hold {charge} to rev, release to launch.',
    history: 'Your spine remembers: you cleared the whole first game doing this at walls.',
  },
  thrust: {
    id: 'thrust', name: 'Pelvic Thrust', requiredCapabilityIds: ['thrust'], forms: ['torso', 'upright'], actionId: 'attack',
    tooltip: 'Lunge sword-first. Cuts brambles, pops crates, pokes anything that deserves it.',
    how: 'Press {attack}. Works in any shape. No hands required.',
    history: 'Your pelvis remembers: "lead with the hips" was the entire combat tutorial of the second game.',
  },
  stand: {
    id: 'stand', name: 'Stand-Up Routine', requiredCapabilityIds: ['stand'], forms: ['upright'], actionId: 'form',
    tooltip: 'Stand tall: higher jumps, levers, and dignity. Too tall for low pipes.',
    how: 'Press {form} to stand up or fall to pieces.',
    history: 'Your knees remember: walking. You were fine at it. Not gifted. Fine.',
  },
  collapse: {
    id: 'collapse', name: 'Fall to Pieces', requiredCapabilityIds: ['stand'], forms: ['torso'], actionId: 'form',
    tooltip: 'Drop the legs and roll: faster, lower, and able to Rev. Your bones wait for you.',
    how: 'Press {form} to collapse. Try it mid-jump and keep moving forward to land in a faster roll.',
    history: 'Your everything remembers: falling apart on purpose is a technique. On accident it is a Tuesday.',
  },
  wing: {
    id: 'wing', name: 'Wing It', requiredCapabilityIds: ['airjump'], forms: ['torso', 'upright'], actionId: 'jump',
    tooltip: 'A second jump in mid-air. Standing tall, hold to glide and ride updrafts.',
    how: 'Press {jump} again in the air. Standing up: HOLD {jump} to glide.',
    history: 'Your shoulder blades remember: the high road over the Belfry, and Nose Fur Alpha 2 shouting "flap, idiot, flap".',
  },
  heart: {
    id: 'heart', name: 'Heart On', requiredCapabilityIds: ['heart'], forms: ['torso', 'upright'], actionId: 'ability',
    tooltip: 'A pulse of pure attraction. Pulls loose things toward you, trips heart locks, staggers pests.',
    how: 'Press {ability}. Things come when you call.',
    history: 'Your sternum remembers: nothing. This one is new. She says that is the point.',
  },
};

const LORE                          = {
  lore_lunchbox: {
    id: 'lore_lunchbox', title: 'Damaged Lunchbox',
    text: 'A dented tin lunchbox with a peeling picture of a mine cart full of meatballs. Scratched inside the lid: "PROPERTY OF F. — if found, return to the other one\'s owner." There were two of these once. Something in your ribs is sure of it.',
  },
  lore_guide: {
    id: 'lore_guide', title: 'Strategy Guide, p. 212',
    text: 'A torn page: "BONED II — OFFICIAL-ISH STRATEGY GUIDE. FINAL BOSS: This fight cannot be lost. Simply use everything you have learned." Someone has written "lol" in the margin. The handwriting is very large.',
  },
};

const TUTORIALS                         = {
  tut_roll: 'ROLL with {move}. Look around with {look}.',
  tut_bounce: 'BOUNCE with {jump}. Small gaps only: you are mostly ribs.',
  tut_rev: 'Hold {charge} to REV, release to launch. Rubble hates it.',
  tut_thrust: 'Press {attack} for a PELVIC THRUST. Brambles and biters both object.',
  tut_form: 'Press {form} to STAND UP or FALL TO PIECES. Tall jumps higher. Small fits through pipes.',
  tut_lever: 'Levers need someone tall. Stand up, then press {interact}.',
  tut_lowpipe: 'Too tall for the pipe. Press {form} to fall to pieces.',
  tut_step: 'Too short for the step. Press {form} to stand up, then jump.',
  tut_wing: 'In the air, press {jump} again. Standing tall, HOLD {jump} to glide.',
  tut_updraft: 'Glide into the updraft to rise.',
  tut_heart: 'Press {ability} near heart locks and loose things. They come when you call.',
  tut_rail: 'On the Franken Line: steer {move} left or right before a fork. {jump} hops the cart.',
  tut_lock: 'Hold {lock} to keep the camera on a boss.',
  tut_block: 'Roll into a block to push it. Buttons do not care who is heavy.',
};

const you = (text        )       => ({ who: 'You', text });

const DIALOGUE                         = {
  custodian_first: [
    { who: 'The Custodian', text: 'Oh. You\'re up. Well. Most of you. Some of you.' },
    { who: 'The Custodian', text: 'Welcome back to The Big Finish. Final battle of your second adventure. You lost. I\'m told it was close. I\'m told a lot of things.' },
    { who: 'The Custodian', text: 'He took you apart like flat-pack furniture and lobbed the pieces over the horizon. Kept the instructions as well, the prick.' },
    you('*rattles indignantly*'),
    { who: 'The Custodian', text: 'No skull, no memories, no back-talk. Honestly? Best chat we\'ve had in two games.' },
    { who: 'The Custodian', text: 'Your gut still knows things, though. Have a roll about. There\'s a bit of you up on that rubble. I swept around it.' },
  ],
  custodian_bone: [
    { who: 'The Custodian', text: 'There\'s your backbone back. Try not to lose it in front of a villain again.' },
    { who: 'The Custodian', text: 'The dinner bell behind that rubble opens the east gate. Rev up and hit the lot. I\'ll bill someone.' },
  ],
  custodian_later: [
    { who: 'The Custodian', text: 'Two games of final-boss mess, and who mops it up? Not the hero. Never the hero.' },
    { who: 'The Custodian', text: 'That ledge up north? You used to flap up there to sulk. Come back when you\'ve got something to flap.' },
  ],
  custodian_done: [
    { who: 'The Custodian', text: 'Legs, a wing, and lipstick on your sternum. You HAVE been busy.' },
    { who: 'The Custodian', text: 'Go on, then. Go and get the rest of you. I\'ll keep the crater warm.' },
  ],
  mortimer: [
    { who: 'Mortimer', text: 'Well, dig me up and call me early! It\'s you! Plot six has been empty ever since you climbed out of it. Twice.' },
    { who: 'Mortimer', text: 'Francis is in his yard, sulking at a railway. Go gently. He cried at your funeral. Both of them.' },
    { who: 'Mortimer', text: 'And mind the ankle biters on the road. Dentures. No owner. Very bitter about it.' },
  ],
  mortimer_rail: [
    { who: 'Mortimer', text: 'Trains are running! I can finally visit my wife. She\'s in the Belfry. She\'s a bat now. We make it work.' },
  ],
  barb: [
    { who: 'Barb', text: 'We don\'t serve spirits in here. They never tip.' },
    { who: 'Barb', text: 'Cellar\'s members only. Two Funny Bones on the turnstile and the Spare Spare Rib is yours. It\'s been down there since your last tab.' },
  ],
  barb_open: [
    { who: 'Barb', text: 'Two Funny Bones. Well, I\'ll be embalmed. Cellar\'s open, love. Mind your head. Oh. Sorry.' },
  ],
  gourdon_closed: [
    { who: 'Gourdon', text: 'Dead End Station. No trains. The Franken Line is suspended until Francis feels "seen". His word.' },
    { who: 'Gourdon', text: 'He\'s in the yard to the south. If he chases you, that\'s affection. Probably.' },
  ],
  gourdon_open: [
    { who: 'Gourdon', text: 'All aboard the Franken Line! Next stop, Belfry Works. Left at the fork for speed. Right if you enjoy screaming.' },
  ],
  overdraft: [
    { who: 'Count Overdraft', text: 'Do you know what ONE ray-traced puddle costs? I had a castle. I had a moat!' },
    { who: 'Count Overdraft', text: 'Now I have a bench and a puddle with physically accurate reflections. I don\'t even HAVE a reflection.' },
    you('*peers into puddle, sees a very detailed ribcage*'),
    { who: 'Count Overdraft', text: 'Oh, wonderful. It works for HIM.' },
  ],
  francis_intro: [
    { who: 'Francis', text: 'HALT. Yard\'s closed. Line\'s closed. Everything\'s cl— oh. Oh no. It\'s you.' },
    { who: 'Francis', text: 'Look at the state of you. You\'re a ribcage with ambition.' },
    you('*tilts, uncomprehending*'),
    { who: 'Francis', text: 'You don\'t remember me? After everything we went through at the Meatball Mines? Christ. We had matching lunchboxes.' },
    { who: 'Francis', text: 'Right. You are concussed, skull-less, and rolling loose near live rail. For your own safety, I am going to catch you. Hold still.' },
    you('*does not hold still*'),
  ],
  francis_win: [
    { who: 'Francis', text: 'Enough! I yield. My knees have yielded. Everything has yielded.' },
    { who: 'Francis', text: 'You fight exactly like you. Same cheap shot off the wall. Your head forgot me, but your bones didn\'t. I\'ll take it.' },
    { who: 'Francis', text: 'Here. These turned up in my lost-and-found three weeks ago. I\'ve been using them as a coat rack. Sorry about the hat marks.' },
  ],
  francis_win2: [
    { who: 'Francis', text: 'And the Franken Line is yours again. I laid half that track because of you. Station\'s back in town, east side.' },
    { who: 'Francis', text: 'Nose Fur Alpha 2 up at the Belfry will want to see you. He\'s been minding your wing. Mind the fork past the first bend: left is quick, right is... scenic. I was going through something when I built it.' },
  ],
  francis_friend: [
    { who: 'Francis', text: 'I found my lunchbox, you know. The other one\'s out there somewhere. Probably dented. Like its owner.' },
    { who: 'Francis', text: 'Go on. Trains don\'t ride themselves. Well. Mine do. That\'s the whole point of trains.' },
  ],
  francis_friend2: [
    { who: 'Francis', text: 'When you\'ve got your head back, we are going to have a long talk about who paid for the Meatball Mines.' },
    { who: 'Francis', text: 'It was me. It\'s a short talk. But I want to have it.' },
  ],
  bat_intro: [
    { who: 'Nose Fur Alpha 2', text: 'PROXIMITY ALERT. Unidentified object on the Belfry. Running recognition. Running. Running.' },
    { who: 'Nose Fur Alpha 2', text: 'Match found: ninety-one percent "best friend". Nine percent "bowling accident".' },
    { who: 'Nose Fur Alpha 2', text: 'You have not greeted me. You always greet me. You say the thing about my name, and then you laugh for an unreasonable length of time.' },
    you('*blank rattle*'),
    { who: 'Nose Fur Alpha 2', text: 'Memory fault confirmed. Diagnosis by conversation: failed. Proceeding to diagnosis by violence.' },
    { who: 'Nose Fur Alpha 2', text: 'This is a systems test. Please do not take it personally. I will be.' },
  ],
  bat_win: [
    { who: 'Nose Fur Alpha 2', text: 'Test complete. Result: it is you. Nobody else headbutts my landing gear with that much confidence.' },
    { who: 'Nose Fur Alpha 2', text: 'You left this with me before the last fight. You said, "hold my wing, this will only take a minute."' },
    { who: 'Nose Fur Alpha 2', text: 'It did only take a minute. That was the problem.' },
  ],
  bat_win2: [
    { who: 'Nose Fur Alpha 2', text: 'A second jump in the air. Stand tall and hold to glide. You invented half this route. I maintained it. Unpaid. In your honour.' },
    { who: 'Nose Fur Alpha 2', text: 'Lilith is at The Old Flame, down the terraces. She has been informed that you are "alive-adjacent". She took it loudly.' },
  ],
  bat_friend: [
    { who: 'Nose Fur Alpha 2', text: 'Flight instructor log: student glides adequately. Student still does not laugh at my name. Logging this as "grief".' },
    { who: 'Nose Fur Alpha 2', text: 'The overlook on the works faces The Big Finish. With a wing, the north ledge is reachable again. You used to sulk there. I timed it.' },
  ],
  lilith_intro: [
    { who: 'Lilith', text: 'Well, well. Look what Nose Fur Alpha 2 dragged in. Half a boyfriend.' },
    { who: 'Lilith', text: 'Go on, then. Say it. Say my name.' },
    you('*hopeful, clueless rattle*'),
    { who: 'Lilith', text: '...Nothing. Two entire adventures, and you look at me like I\'m the tutorial.' },
    { who: 'Lilith', text: 'And I can\'t even kill you for it. You\'re already dead. Do you know how frustrating that is for a girl?' },
    { who: 'Lilith', text: 'Fine. If your head won\'t remember me, I\'ll beat it back into the rest of you. I\'ve been meaning to jump your bones for weeks anyway.' },
  ],
  lilith_win: [
    { who: 'Lilith', text: 'Stop. Stop! ...You feint left before you thrust. You ALWAYS feint left.' },
    { who: 'Lilith', text: 'You don\'t know my name. But you know my footwork. And you came all the way up here with no head, no hands, and something very stupid sticking out of your pelvis.' },
    { who: 'Lilith', text: 'Come here, you idiot. I\'m still pissed.' },
    you('*leans in, clatters softly*'),
    { who: 'Lilith', text: 'Hold still. This is going to leave a mark.' },
  ],
  lilith_win2: [
    { who: 'Lilith', text: 'There. Now things come when you call. It always worked on me.' },
    { who: 'Lilith', text: 'The gate behind me is the way out of this little corner of the world. Whoever took you apart went that way.' },
    { who: 'Lilith', text: 'Tug the heart locks and go and look. I\'ll be right here. ...Don\'t you dare forget me twice.' },
  ],
  lilith_friend: [
    { who: 'Lilith', text: 'Still here. Still pissed. Slightly less. Don\'t let it go to your head. You haven\'t got one.' },
    { who: 'Lilith', text: 'When you find your skull, I want to be the first thing it remembers. I\'ll know if I\'m not.' },
  ],
  lilith_friend2: [
    { who: 'Lilith', text: 'Francis and Nose Fur Alpha 2 send their love. They didn\'t say it like that. I\'m translating from Idiot.' },
    { who: 'Lilith', text: 'Go on, bonehead. The world\'s that way. I\'ll catch you up when it gets interesting.' },
  ],
  ending: [
    you('*looks out over a world that is very large and very much not built yet*'),
    { who: 'Lilith', text: '(calling from the gate) He went that way! Big cloak! Bad attitude! Has your skull!' },
    you('*determined rattle. The sword twitches meaningfully.*'),
  ],
};

const BARKS                           = {
  francis_hit: [
    'Ow! That\'s the Meatball Mines manoeuvre! You DO remember!',
    'Stop being right about my blind spots!',
  ],
  bat_hit: [
    'Reflexes: nominal. Annoying: nominal.',
    'Warning: landing gear was not rated for you.',
    'Recognition rising. Ninety-six percent. Keep hitting me.',
  ],
  lilith_hit: [
    'Oh, good. You remember how to dodge. Now let\'s work on remembering your girlfriend.',
    'That\'s MY move! I taught you that move!',
    'Stop smiling. You haven\'t got lips, and I can still tell.',
  ],
};

Object.assign(__exports, { BONES: BONES, SKILLS: SKILLS, LORE: LORE, TUTORIALS: TUTORIALS, DIALOGUE: DIALOGUE, BARKS: BARKS });
};
__modules["src/sim/save.ts"] = function(__exports) {
// Save data (PDD §8.3) with validation, a backup slot and corrupt-save handling.
                                                                                                                           

const SAVE_KEY = 'bon3dr.save.v1';
const BACKUP_KEY = 'bon3dr.save.bak';
const CORRUPT_KEY = 'bon3dr.save.corrupt';
const SCHEMA = 1;

                           
                        
                       
                                                                                                 
                                                                                    
                                                                                         
 

class MemoryKV               {
  m = new Map                ();
  getItem(k        ) { return this.m.has(k) ? this.m.get(k)  : null; }
  setItem(k        , v        ) { this.m.set(k, v); }
  removeItem(k        ) { this.m.delete(k); }
}

const strArr = (v         )                => Array.isArray(v) && v.every(x => typeof x === 'string');

function validate(d     )                {
  return !!d && typeof d === 'object' && d.schemaVersion === SCHEMA && typeof d.checkpointId === 'string'
    && strArr(d.boneIds) && strArr(d.skillIds) && strArr(d.defeatedBossIds) && strArr(d.unlockedStationIds)
    && strArr(d.collectedIds) && strArr(d.loreIds) && strArr(d.tutorialIds) && strArr(d.flags)
    && typeof d.sliceComplete === 'boolean' && (d.form === 'torso' || d.form === 'upright')
    && typeof d.maxHealth === 'number' && d.maxHealth >= 1 && d.maxHealth <= 9
    && (d.playTime === undefined || (typeof d.playTime === 'number' && isFinite(d.playTime) && d.playTime >= 0));
}

                                                                 

function parse(raw               )                  {
  if (!raw) return null;
  try { const d = JSON.parse(raw); return validate(d) ? d : null; } catch { return null; }
}

/** Reads the save. A broken main slot falls back to the backup; a broken everything is kept aside, never silently erased. */
function loadSave(kv    )                                                {
  let raw                = null, bak                = null;
  try { raw = kv.getItem(SAVE_KEY); bak = kv.getItem(BACKUP_KEY); } catch { return { data: null, status: 'none' }; }
  if (!raw && !bak) return { data: null, status: 'none' };
  const main = parse(raw);
  if (main) return { data: main, status: 'ok' };
  const b = parse(bak);
  if (b) return { data: b, status: 'recovered' };
  try { if (raw) kv.setItem(CORRUPT_KEY, raw); } catch { /* ignore */ }
  return { data: null, status: 'corrupt' };
}

/** Writes the save, first copying the previous valid save into the backup slot. Returns false on failure. */
function writeSave(kv    , d          )          {
  try {
    const next = JSON.stringify(d);
    const prev = kv.getItem(SAVE_KEY);
    if (prev && parse(prev)) kv.setItem(BACKUP_KEY, prev);
    kv.setItem(SAVE_KEY, next);
    return true;
  } catch { return false; }
}

function clearSave(kv    ) {
  try { kv.removeItem(SAVE_KEY); kv.removeItem(BACKUP_KEY); } catch { /* ignore */ }
}

Object.assign(__exports, { SAVE_KEY: SAVE_KEY, BACKUP_KEY: BACKUP_KEY, CORRUPT_KEY: CORRUPT_KEY, SCHEMA: SCHEMA, MemoryKV: MemoryKV, validate: validate, loadSave: loadSave, writeSave: writeSave, clearSave: clearSave });
};
__modules["src/data/legacy-jank.ts"] = function(__exports) {
const LEGACY_JANK = [
  {
    id: 'closeHeroPop',
    label: 'Close-up hero pop',
    description: 'The hero suddenly dims as the camera gets close.',
    source: '3c34aef introduced the 1.15 m hero visibility cutoff. d8f894b kept it and made the level-angle camera the default.',
    fix: 'Sweep for nearby obstacles and fade the hero smoothly at close range.',
    effect: 'Cosmetic approximation. At the original cutoff, cap opacity at 32% while retaining the smooth fade at closer distances.',
    risk: 'The hero can be harder to see very close to the camera. The effect adds no full hide and changes no camera motion.',
    npcId: 'custodian',
    line: { who: 'The Custodian', text: "That old camera trick's back. Back up to a wall and half your ribs clock out." },
  },
  {
    id: 'looseCartWheels',
    label: 'Loose cart wheels',
    description: 'The Franken Line wheels wobble along the rails.',
    source: 'dc05225 placed cart wheels 0.70 m from center against rails at 0.48 m and lowered the whole model by 0.30 m. Both offsets remained at 28221a2.',
    fix: 'Match wheel spacing and height to the rails and align the rider with the tilted cart.',
    effect: 'Cosmetic approximation. Widen and rock only the drawn wheels while the cart rolls along the track.',
    risk: 'The wheels may briefly appear through a rail. Cart body, rider, camera, and rail simulation keep their modern alignment.',
    npcId: 'gourdon',
    line: { who: 'Gourdon', text: 'Those wheels used to ride next to the track. We charged extra for the scenery.' },
  },
]         ;

                                                            

                                     
                   
                                         
 

const defaultLegacyJank = ()                     => ({
  enabled: false,
  effects: { closeHeroPop: false, looseCartWheels: false },
});

const legacyJankEnabled = (settings                    , id              )          =>
  settings.enabled && settings.effects[id];

Object.assign(__exports, { LEGACY_JANK: LEGACY_JANK, defaultLegacyJank: defaultLegacyJank, legacyJankEnabled: legacyJankEnabled });
};
export const Game = __require("src/sim/game.ts").Game;
export const emptyInput = __require("src/sim/player.ts").emptyInput;
export const Player = __require("src/sim/player.ts").Player;
export const TUNE = __require("src/sim/player.ts").TUNE;
export const BONES = __require("src/data/defs.ts").BONES;
export const SKILLS = __require("src/data/defs.ts").SKILLS;
export const LORE = __require("src/data/defs.ts").LORE;
export const TUTORIALS = __require("src/data/defs.ts").TUTORIALS;
export const buildLevel = __require("src/sim/level.ts").buildLevel;
export const ZONE_NAMES = __require("src/sim/level.ts").ZONE_NAMES;
export const STATIONS = __require("src/sim/rail.ts").STATIONS;
export const MemoryKV = __require("src/sim/save.ts").MemoryKV;
export const SAVE_KEY = __require("src/sim/save.ts").SAVE_KEY;
export const BACKUP_KEY = __require("src/sim/save.ts").BACKUP_KEY;
export const CORRUPT_KEY = __require("src/sim/save.ts").CORRUPT_KEY;
export const SCHEMA = __require("src/sim/save.ts").SCHEMA;
export const validate = __require("src/sim/save.ts").validate;
export const loadSave = __require("src/sim/save.ts").loadSave;
export const writeSave = __require("src/sim/save.ts").writeSave;
export const clearSave = __require("src/sim/save.ts").clearSave;
