import { BITS, ROUTINES, isBit } from '../data/funny-bones';
import { BODY_NOTES, REHEARSAL, type RehearsalCue } from '../data/body-notes';
import { publicPassengerGuideHtml } from './public-passenger-guide';
import { coastHeightsPassengerGuide } from '../sim/coast-heights-passenger-board';
import { worksPassengerLines } from '../sim/works-passenger-board';
import { FOREST_FIELD_LORE } from '../sim/forest-field-keepsake';
import { forestFieldKeepsakeMiniature } from '../render/forest-field-keepsake';
import { RAIL_DISCOVERY } from '../sim/dead-end-rail-discovery';
// DOM user interface: HUD, dialogue, acquisition card, menus, options, log, completion (PDD §6).
import { parcelDispatchObjective } from '../sim/necropolis-parcel-depot';
import { civicStatus } from '../sim/civic';
import { CLUTCH, FREIGHT, SERVICE, industrialObjective } from '../sim/industrial';
import { Game } from '../sim/game';
import { Input, Action, ACTIONS, ACTION_NAMES, DEFAULT_BINDINGS, DEFAULT_PAD, MOVE_KEYS, PAD_CANCEL, padButtonName, prettyKey, UiPress, Device } from '../input/input';
import { PROMPT } from '../input/touch-layout';
import { AudioSys } from '../audio/audio';
import { Settings } from './settings';
import { BONES, SKILLS, LORE } from '../data/defs';
import { defaultLegacyJank, LEGACY_JANK } from '../data/legacy-jank';
import { GfxInfo } from '../render/renderer';
import { AC_UPPER_WATER } from '../sim/forest-society';
import { drawPortrait } from './portraits';
import { TUNE } from '../sim/player';
import { BUILD_ID } from '../build';
import { showGraphicsRecovery } from './graphics-recovery';
import { CONTROL_DEVICES, controlHelp, menuHelp, padHow, rebindKey, rebindPad } from './controls';
import { regionalJournal } from '../data/regional-journal';
import { deadEndWorkDirection } from '../sim/dead-end-work-rounds';
import { DEAD_END_PLANS, deadEndGuideHtml, type DeadEndPlan } from './dead-end-guide';
import { regionalJournalHtml } from './regional-journal';
import { gbFight } from '../sim/great-beyond-finale';
import { readCombatFeedback, strikeInProgress, type CombatMove, type CombatResult, type CombatViewStatus } from '../sim/combat-feedback';
import './combat-hud.css';
import { SAVE_SLOTS, type LoadStatus, type SaveSlot } from '../sim/save';

export interface App {
  settings: Settings;
  gfx: GfxInfo;
  selectedSlot(): SaveSlot;
  slotStatus(slot: SaveSlot): LoadStatus;
  selectSlot(slot: SaveSlot): LoadStatus | undefined;
  saveNote(): string;
  newGame(slot?: SaveSlot, replace?: boolean): void; continueGame(slot?: SaveSlot): void; resume(): void; quitToTitle(): void; restartCheckpoint(): void;
  applySettings(): void; reloadWith(forceGL: boolean): void; canQuit(): boolean; quit(): void;
  fps(): number;
  canFullscreen(): boolean; isFullscreen(): boolean; toggleFullscreen(): void;
}

interface Item {
  kind: 'btn' | 'slider' | 'toggle' | 'cycle' | 'text' | 'key';
  label: string; html?: string; disabled?: boolean;
  act?: (dir?: number) => void; get?: () => number | boolean | string; set?: (v: any) => void;
  min?: number; max?: number; step?: number; fmt?: (v: number) => string; action?: Action;
}
interface Menu { title: string; items: Item[]; back?: () => void; cls?: string; wide?: boolean; focus: number; foot?: string; head?: string; status?: string; top?: boolean /* a long page: open at its start */ }

const RIB = '<svg viewBox="0 0 46 30"><path d="M3 21 C3 3, 43 1, 43 15 C43 23, 34 25, 32 19 C32 13, 16 12, 14 23 C13 29, 3 28, 3 21 Z"/></svg>';
const BONE = (c: string) => `<svg viewBox="0 0 32 32"><g fill="${c}" stroke="#17121c" stroke-width="2"><rect x="6" y="13" width="20" height="6" rx="2" transform="rotate(-45 16 16)"/><circle cx="7" cy="22" r="4"/><circle cx="10" cy="25" r="4"/><circle cx="22" cy="7" r="4"/><circle cx="25" cy="10" r="4"/></g></svg>`;
const esc = (s: string) => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c] as string));
const pct = (v: number) => Math.round(v * 100) + '%';

const resultLabels: Record<CombatResult, string> = {
  hit: 'HIT', blocked: 'BLOCKED', missed: 'MISSED', interrupted: 'INTERRUPTED',
};
const moveLabels: Record<CombatMove, string> = {
  poke: 'Poke', backhand: 'Backhand', heel_drop: 'Heel Drop', ram: 'Ram', heart: 'Heart On',
};
const bossTells: Readonly<Record<string, string>> = {
  'francis/teleCharge': 'Draw the charge into a coil', 'francis/charge': 'Charge · Step sideways',
  'francis/teleStomp': 'Stomp · Jump the wave',
  'bat/sonar': 'Leave the sonar ring. Watch for skid prints', 'bat/swoop': 'Swoop · Step sideways',
  'bat/pulseTele': 'Pulse · Jump the wave',
  'lilith/sweepTele': 'Sweep · Back away', 'lilith/sweep': 'Sweep · Back away',
  'lilith/kissTele': 'Swat the ringed kiss to open her guard',
  'lilith/waveTele': 'Wave · Jump as it reaches you',
  'lilith/blinkTele': 'Dash · Step sideways', 'lilith/dash': 'Dash · Step sideways',
};
const finalePhases = ['Rev into the anchor', 'Stand and haul the guard', 'Call the tether with Heart On', 'Poke the exposed clasp'];

export class UI {
  root: HTMLElement;
  private shape!: HTMLElement; private shapeKey = '';
  private poke: HTMLElement;
  private combatReady: HTMLElement;
  private combatResult: HTMLElement;
  private bossView: CombatViewStatus = 'off';
  private pokeHitT = 0;
  private activityHud: HTMLElement;
  private hud: HTMLElement; private ribs: HTMLElement; private frag: HTMLElement; private funny: HTMLElement; private wing: HTMLElement; private wingBar: HTMLElement;
  private tr: HTMLElement; private boss: HTMLElement; private zone: HTMLElement; private toasts: HTMLElement; private prompt: HTMLElement; private fork: HTMLElement;
  private caption: HTMLElement; private skip: HTMLElement; private fade: HTMLElement; private flashEl: HTMLElement;
  private dlg: HTMLElement; private dlgWho: HTMLElement; private dlgText: HTMLElement; private dlgMore: HTMLElement; private portrait: HTMLCanvasElement; private lastOpen: boolean | null = null;
  private card: HTMLElement; private menuEl: HTMLElement; private notice: HTMLElement; private rotate: HTMLElement;
  private stack: Menu[] = [];
  private lastRibs = ''; private lastShown = -1; private lastLine: unknown = null; private lastCard: unknown = null; private zoneT = 0;
  private hints: { el: HTMLElement; raw: string; t: number }[] = [];
  private lastHealth = -1; private bossKey = ''; private forkKey = ''; private promptKey = '';
  private rendered: Menu | null = null; private wantScroll = false; private menuDirty = false; private pointerDown = false;
  private announcement: HTMLElement;
  private cancelRebind: (() => void) | null = null;

  constructor(root: HTMLElement, private input: Input, private audio: AudioSys, private app: App) {
    this.root = root;
    const mk = (cls: string, parent: HTMLElement = root, tag = 'div'): HTMLElement => { const e = document.createElement(tag); e.className = cls; parent.appendChild(e); return e; };
    this.hud = mk(''); this.hud.id = 'hud';
    const tl = mk('hud-tl', this.hud);
    this.ribs = mk('ribs', tl); this.frag = mk('counter', tl); this.funny = mk('counter gold', tl); this.shape = mk('shape hide', tl); this.wing = mk('wing hide', tl);
    this.wing.innerHTML = '<span>WING</span><div class="bar"><i></i></div><span class="pip"></span>'; this.wingBar = this.wing.querySelector('i')!;
    this.poke = mk('poke-meter hide', tl);
    this.combatReady = mk('combat-ready', this.poke);
    this.combatResult = mk('combat-result', this.poke);
    this.combatResult.setAttribute('role', 'status');
    this.combatResult.setAttribute('aria-atomic', 'true');
    this.activityHud = mk('activity-hud hide', this.hud);
    this.tr = mk('hud-tr', this.hud);
    this.boss = mk('boss hide', this.hud); this.zone = mk('zone title-font', this.hud);
    this.prompt = mk('prompt hide', this.hud); this.fork = mk('fork hide click', this.hud);
    // a fork sign can be tapped or clicked as well as steered with the stick
    this.fork.addEventListener('pointerdown', e => {
      const opt = (e.target as HTMLElement).closest?.('.opt') as HTMLElement | null; if (!opt) return;
      e.preventDefault(); e.stopPropagation(); this.input.pickFork(opt.dataset.side === 'left' ? -1 : 1);
    });
    this.caption = mk('caption title-font', root); this.skip = mk('skiphint click hide', root);
    this.skip.addEventListener('pointerdown', e => { e.preventDefault(); this.input.press('jump'); });
    this.fade = mk('', root); this.fade.id = 'fade'; this.flashEl = mk('', root); this.flashEl.id = 'flash';
    this.dlg = mk('click hide', root); this.dlg.id = 'dialogue';
    this.portrait = document.createElement('canvas'); this.portrait.width = this.portrait.height = 128; this.dlg.appendChild(this.portrait);
    const body = mk('', this.dlg); body.style.flex = '1';
    this.dlgWho = mk('who', body); this.dlgText = mk('text', body); this.dlgMore = mk('more', this.dlg);
    this.dlg.addEventListener('pointerdown', e => { e.preventDefault(); this.input.press('interact'); });
    this.card = mk('click hide', root); this.card.id = 'card';
    this.card.setAttribute('role','dialog');
    this.card.setAttribute('aria-live','polite');
    // A finger can scroll a long two-skill card without claiming it.
    this.card.addEventListener('click', e => { e.preventDefault(); this.input.press('jump'); });
    this.menuEl = mk('hide', root); this.menuEl.id = 'menu';
    this.announcement = mk('sr-only', root);
    this.announcement.setAttribute('role', 'status'); this.announcement.setAttribute('aria-live', 'polite'); this.announcement.setAttribute('aria-atomic', 'true');
    // toasts sit above the menus and outside the HUD, so they also show on the title screen and over Options
    // ("that save could not be loaded", "fullscreen was refused", "controller connected")
    this.toasts = mk('toasts', root);
    window.addEventListener('pointerdown', () => { this.pointerDown = true; }, true);
    const up = () => { this.pointerDown = false; };
    window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true);
    this.notice = mk('hide', root); this.notice.id = 'notice';
    this.rotate = mk('hide', root); this.rotate.id = 'rotate'; this.rotate.textContent = 'Tip: landscape gives you more room.';
  }

  get menuOpen(): boolean { return this.stack.length > 0; }

  private updateCombatHud(g: Game, dt: number) {
    const p = g.player;
    const ready = Math.max(0, Math.min(1, 1 - p.thrustCd / TUNE.thrustCooldown));
    const attackName = p.attackLabel;
    const sword = p.caps.has('thrust');
    const ram = p.isRamming();
    const active = strikeInProgress(p);
    const play = g.mode === 'play' && g.deadT <= 0 && !this.menuOpen;
    const feedback = readCombatFeedback(g);
    this.pokeHitT = play ? Math.max(0, this.pokeHitT - dt) : 0;
    const outcome = feedback.result ?? (this.pokeHitT > 0 ? 'hit' : undefined);
    this.input.setAttackReady(ready, p.pokeQueued);
    this.poke.classList.toggle('hide', !play || (!sword && !ram && !outcome));
    this.poke.style.setProperty('--poke-ready', String(sword ? ready : 1));
    this.poke.classList.toggle('cooling', sword && ready < 1);
    this.poke.dataset.outcome = outcome ?? '';
    this.poke.dataset.queued = String(p.pokeQueued);
    const touch = this.input.device === 'touch';
    const button = touch ? '' : `${this.input.label('attack')} · `;
    const readinessName = touch ? 'ATTACK' : attackName;
    const state = p.pokeQueued ? `${readinessName} QUEUED` : active ? attackName
      : ram ? 'RAM READY' : sword ? (ready >= 1 ? `${button}${readinessName} READY` : `${readinessName} RECOVERING`) : '';
    if (this.combatReady.textContent !== state) this.combatReady.textContent = state;
    const aim = !outcome && active && feedback.aim ? (feedback.aim === 'threat' ? 'Aim helped toward threat' : 'Aim helped toward object') : '';
    const result = outcome ? `${feedback.move ? moveLabels[feedback.move] + ' · ' : ''}${resultLabels[outcome]}` : aim;
    const reported = play ? result : '';
    if (this.combatResult.textContent !== reported) this.combatResult.textContent = reported;
  }

  private updateCombatBoss(g: Game) {
    const play = g.mode === 'play' && g.deadT <= 0 && !this.menuOpen;
    const b = play ? g.activeBoss() : null;
    const finale = play && g.zone === 'gb_final' ? gbFight(g) : null;
    const last = finale?.active ? finale : null;
    const tell = b?.wave2 && b.wave2 > 0 ? 'Second wave · Get ready to jump'
      : b ? bossTells[`${b.id}/${b.state}`] ?? '' : last && last.warning > 0 ? 'Strike marked · Move clear' : '';
    const view = b && this.bossView !== 'off' ? (this.bossView === 'blocked' ? 'View obstructed' : 'View locked') : '';
    const objective = last ? finalePhases[last.phase] ?? '' : '';
    const key = b ? `${b.id}|${b.hits}|${b.vulnerable}|${tell}|${view}`
      : last ? `finale|${last.phase}|${tell}` : '';
    if (key === this.bossKey) return;
    this.bossKey = key;
    this.boss.classList.toggle('hide', !key); this.toasts.classList.toggle('low', !!key);
    if (!key) { this.boss.textContent = ''; return; }

    let pips = '';
    const total = b?.maxHits ?? 4, hits = b?.hits ?? last?.phase ?? 0;
    for (let i = 0; i < total; i++) pips += `<div class="pip ${i < total - hits ? '' : 'gone'}"></div>`;
    const open = b?.vulnerable ? '<div class="vuln">OPEN</div>' : '';
    this.boss.innerHTML = `<div class="name title-font">${esc(b?.name ?? 'Great Beyond')}</div>
      <div class="pips" aria-label="${total - hits} ${b ? 'hits' : 'phases'} left">${pips}</div>
      ${open}${objective ? `<div class="boss-objective">${esc(objective)}</div>` : ''}
      ${tell ? `<div class="boss-tell" role="status">${esc(tell)}</div>` : ''}
      ${view ? `<div class="boss-view">${view}</div>` : ''}`;
  }

  // ───────────────────────── HUD ─────────────────────────
  setHudVisible(v: boolean) { this.hud.classList.toggle('hide', !v); }
  setFade(on: boolean) { this.fade.style.opacity = on ? '1' : '0'; }
  flash() { this.flashEl.style.transition = 'none'; this.flashEl.style.opacity = '0.85'; requestAnimationFrame(() => { this.flashEl.style.transition = 'opacity .5s'; this.flashEl.style.opacity = '0'; }); }
  pokeHit() { this.pokeHitT = 0.28; }
  setBossViewStatus(status: CombatViewStatus) { this.bossView = status; }
  travelFade() {
    this.fade.style.transition = 'none'; this.fade.style.opacity = '1';
    requestAnimationFrame(() => requestAnimationFrame(() => { this.fade.style.transition = 'opacity .35s'; this.fade.style.opacity = '0'; }));
  }
  setCaption(text: string) { if (text) { this.caption.textContent = text; this.caption.classList.add('on'); } else this.caption.classList.remove('on'); }
  /** `corner`: tuck it into the top-right corner (in play, where the bottom edge belongs to dialogue and cards). */
  setNotice(text: string, onClick?: () => void, corner = false) {
    this.notice.classList.toggle('hide', !text); this.notice.classList.toggle('corner', corner);
    if (this.notice.textContent !== text) this.notice.textContent = text;
    this.notice.onclick = onClick ? () => onClick() : null;
  }
  fatal(msg: string) {
    showGraphicsRecovery(msg, 'Graphics interrupted');
  }

  toast(text: string, kind = '', sec = 3.6) {
    const el = document.createElement('div'); el.className = 'toast ' + kind;
    el.innerHTML = this.fmt(text);
    this.toasts.appendChild(el);
    this.hints.push({ el, raw: text, t: sec });
    while (this.hints.length > 4) { const h = this.hints.shift()!; h.el.remove(); }
  }
  bark(who: string, text: string) { this.toast(`<b>${esc(who)}:</b> ${esc(text)}`, 'bark', 4.2); }
  showZone(name: string) { this.zone.textContent = name; this.zone.classList.add('on'); this.zoneT = 2.6; }
  private fmt(text: string): string { return this.input.tokens(text).replace(/\[([^\]]+)\]/g, '<b>$1</b>'); }
  private handling(id:string) {
    const feel=BODY_NOTES[id]?.feel ?? '';
    if(this.input.device!=='touch') return feel;
    return feel.replace('{charge}',id==='legs' ? '[BRAKE]' : '[REV] or [BRAKE]');
  }
  refreshLabels() { for (const h of this.hints) h.el.innerHTML = this.fmt(h.raw); this.promptKey = ''; this.shapeKey = '?'; this.lastCard = null; if (this.menuOpen) this.menuDirty = true; }

  update(g: Game, dt: number, inGame: boolean) {
    // a change of device relabels the open menu, but never in the middle of a press: rebuilding the rows under a
    // finger made the tap land on a detached row (and set a slider to its maximum)
    if (this.menuDirty && !this.pointerDown) { this.menuDirty = false; if (this.menuOpen) this.render(); }
    for (let i = this.hints.length - 1; i >= 0; i--) { const h = this.hints[i]; h.t -= dt; if (h.t <= 0) { h.el.remove(); this.hints.splice(i, 1); } }
    if (this.zoneT > 0) { this.zoneT -= dt; if (this.zoneT <= 0) this.zone.classList.remove('on'); }
    const reading = inGame && (g.mode === 'dialogue' || g.mode === 'card' || g.mode === 'cutscene');
    this.rotate.classList.toggle('hide', !(this.input.device === 'touch' && window.innerHeight > window.innerWidth * 1.15 && inGame && !reading));
    this.input.touchRoot.classList.toggle('reading', reading);
    this.input.touchRoot.classList.toggle('fitting', inGame && g.mode==='card');
    this.zone.classList.toggle('hide', reading);
    this.toasts.classList.toggle('reading', reading);
    if (!inGame) { this.dlg.classList.add('hide'); this.card.classList.add('hide'); this.skip.classList.add('hide'); return; }
    const p = g.player;
    const motion = this.app.settings.shake === 0 ? 'reduced' : '';
    if (this.root.dataset.combatMotion !== motion) this.root.dataset.combatMotion = motion;
    this.updateCombatHud(g, dt);
    const run = g.activity, trial = run && g.level.activities.find(a => a.id === run.id);
    this.activityHud.classList.toggle('hide', !trial || g.mode !== 'play');
    const carryDirection = parcelDispatchObjective(g) ?? (run && deadEndWorkDirection(run.id, run.stage));
    if (carryDirection) this.activityHud.textContent = carryDirection;
    else if (run && trial) {
      const next = trial.stages[run.stage];
      const how = next?.gliding ? 'GLIDE through the ring' : next?.form === 'torso' ? 'ROLL through the ring'
        : next?.form === 'upright' ? (next.grounded ? 'STAND on the ground inside the ring' : 'STAND and reach the ring')
          : next?.grounded ? 'LAND inside the ring' : 'Reach the next ring';
      this.activityHud.textContent = `${trial.name} | ${run.stage - 1}/${trial.stages.length - 1} | ${how}${trial.seconds ? ` | ${Math.max(0, Math.ceil(trial.seconds - run.elapsed))}s` : ''}`;
    }
    // ribs
    const key = p.health + '/' + p.maxHealth;
    if (key !== this.lastRibs) {
      let h = '';
      for (let i = 0; i < p.maxHealth; i++) h += `<div class="rib ${i < p.health ? '' : 'lost'} ${i === p.health && this.lastHealth > p.health ? 'pop' : ''}">${RIB}</div>`;
      this.ribs.innerHTML = h; this.ribs.setAttribute('aria-label', `Health ${p.health} of ${p.maxHealth}`);
      this.lastRibs = key; this.lastHealth = p.health;
    }
    const st = g.stats();
    const fk = st.fragments + '|' + st.funny;
    if (this.frag.dataset.k !== fk) {
      this.frag.dataset.k = fk;
      this.frag.innerHTML = `${BONE('#efe6c9')}<span>${st.fragments}<small> / ${st.fragmentsTotal}</small></span>`;
      this.funny.innerHTML = `${BONE('#e2aa3f')}<span>${st.funny}<small> / ${st.funnyTotal}</small></span>`;
    }
    const sk = g.bones.has('legs') ? p.form + this.input.device : '';
    if (sk !== this.shapeKey) {
      this.shapeKey = sk; this.shape.classList.toggle('hide', !sk);
      if (sk) this.shape.innerHTML = `<b>${p.form === 'upright' ? 'STANDING' : 'TORSO'}</b> <span>${esc(this.input.label('form'))}: ${p.form === 'upright' ? 'fall to pieces' : 'stand up'}</span>`;
    }
    const showWing = g.bones.has('wing') && (!p.grounded || p.gliding) && g.mode === 'play';
    this.wing.classList.toggle('hide', !showWing);
    if (showWing) {
      this.wingBar.style.width = Math.max(0, 100 * (1 - p.glideT / 3)) + '%';
      (this.wing.querySelector('.pip') as HTMLElement).textContent = p.airJumps < 1 ? '+1 jump' : (p.form === 'upright' ? 'hold to glide' : 'stand up to glide');
    }
    this.tr.textContent = this.app.settings.showFps ? `${this.app.fps()} fps · ${this.app.gfx.backend}` : '';
    this.updateCombatBoss(g);
    // prompt
    const pr = g.mode === 'play' && g.prompt ? g.prompt.label : '';
    const pk = pr + this.input.device;
    if (pk !== this.promptKey) {
      this.promptKey = pk; this.prompt.classList.toggle('hide', !pr); this.prompt.classList.toggle('touch', this.input.device === 'touch');
      if (pr) {
        const tl = PROMPT[g.prompt!.kind] ?? 'ACT';   // the same word as the touch button
        this.prompt.innerHTML = `<b>${esc(this.input.device === 'touch' ? tl : this.input.label('interact'))}</b> ${esc(pr)}`;
      }
    }
    // rail fork
    const f = g.mode === 'rail' ? g.cart.fork : null;
    const fkey = f ? `${f.left}|${f.right}|${f.choice}|${this.input.device}` : '';
    if (fkey !== this.forkKey) {
      this.forkKey = fkey; this.fork.classList.toggle('hide', !f);
      if (f) {
        const def = (id: string) => (id === 'seg_direct' || (id === 'si_fright' && [f.left,f.right].includes('si_drop')) ? ' (default)' : '');
        const pick = this.input.device === 'kbm' ? 'click to pick' : this.input.device === 'touch' ? 'tap to pick' : '';
        const opt = (side: 'left' | 'right', label: string, id: string) => `<div class="opt ${f.choice === side ? 'sel' : ''}" data-side="${side}" role="button" aria-pressed="${f.choice === side}"><b>${side === 'left' ? '&#9664; LEFT' : 'RIGHT &#9654;'}</b><small>${esc(label)}${def(id)}</small><div class="tick">${f.choice === side ? '&#10004; SELECTED' : pick}</div></div>`;
        this.fork.innerHTML = opt('left', f.leftLabel, f.left) + opt('right', f.rightLabel, f.right);
      }
    }
    // cutscene skip hint
    const cut = g.mode === 'cutscene';
    this.skip.classList.toggle('hide', !cut);
    if (cut) this.skip.innerHTML = `Skip: <b>${esc(this.input.device === 'touch' ? 'tap here' : this.input.label('jump'))}</b>`;
    // dialogue
    const d = g.mode === 'dialogue' ? g.dialogue : null;
    this.dlg.classList.toggle('hide', !d);
    if (d) {
      const line = d.lines[d.i];
      if (line !== this.lastLine) { this.lastLine = line; this.lastShown = -1; this.dlgWho.textContent = line.who; this.dlgWho.style.display = line.who ? '' : 'none'; this.lastOpen = null; }
      const n = Math.floor(d.shown);
      // the portrait talks along with the text, like the speaker's 3D face does
      const open = n < line.text.length && Math.floor(d.shown / 3) % 2 === 0;
      if (open !== this.lastOpen) {
        this.lastOpen = open;
        drawPortrait(this.portrait, line.who, open, {
          skullRestored: g.bones.has('skull'),
          alfBeakFree: g.flags.has(AC_UPPER_WATER),
        });
      }
      if (n !== this.lastShown) {
        if (n > this.lastShown && n % 3 === 0 && n < line.text.length) this.audio.chirp(line.who);
        this.lastShown = n; this.dlgText.textContent = line.text.slice(0, n);
        const done = n >= line.text.length;
        this.dlgMore.innerHTML = `${done ? '<b>&#9660;</b> ' : ''}${esc(this.input.device === 'touch' ? 'tap' : this.input.label('interact'))} &middot; skip: ${esc(this.input.device === 'touch' ? 'II' : this.input.label('pause'))}`;
      }
    } else this.lastLine = null;
    // acquisition card
    const c = g.mode === 'card' ? g.card : null;
    this.card.classList.toggle('hide', !c);
    if (c && c !== this.lastCard) {
      this.lastCard = c;
      this.card.scrollTop = 0;
      const fit = BODY_NOTES[c.boneId];
      this.card.innerHTML = `<h2>${esc(c.title.toUpperCase())}</h2><h1 class="title-font">${esc(c.boneName)}</h1>` +
        (fit ? `<div class="fit-note">${this.fmt(esc(this.handling(c.boneId)))}</div>` : '') +
        c.skills.map(s => `<div class="skill"><h3 class="title-font">${esc(s.name)}</h3><div class="how">${this.fmt(esc(s.how))}</div><div>${esc(s.tooltip)}</div><div class="hist">${esc(s.history)}</div></div>`).join('') +
        `<div class="go">${this.fmt(this.input.device === 'touch' ? 'Tap to continue' : 'Press {jump} to continue')}</div>`;
    }
    if (!c) this.lastCard = null;
  }

  // ───────────────────────── menus ─────────────────────────
  // (a menu scrolls to its focused row when it opens, unless it is a long page that should start at its top,
  //  and whenever keys or a pad move the focus; a redraw for any other reason leaves the scroll where it was)
  private push(m: Menu) { this.stack.push(m); this.fixFocus(m, 1); this.wantScroll = !m.top; this.render(); this.audio.sfx('ui_ok'); }
  pop() { this.input.captureKey = null; this.input.capturePad = null; this.cancelRebind = null; this.stack.pop(); this.wantScroll = true; this.render(); }
  closeAll() { this.input.captureKey = null; this.input.capturePad = null; this.cancelRebind = null; this.stack.length = 0; this.render(); }
  private fixFocus(m: Menu, dir: number) {
    const n = m.items.length; if (!n) return;
    for (let k = 0; k < n; k++) { const it = m.items[(m.focus + n) % n]; if (it.kind !== 'text' && !it.disabled) { m.focus = (m.focus + n) % n; return; } m.focus += dir; }
  }

  private render() {
    const m = this.stack[this.stack.length - 1];
    if (this.input.menuOpen !== !!m) { this.input.releaseAll(); this.input.clearPresses(); this.input.menuOpen = !!m; }
    this.menuEl.classList.toggle('hide', !m);
    this.input.touchRoot.classList.toggle('off-play', !!m);
    this.input.touchRoot.classList.toggle('backstage', m?.cls==='rehearsal');
    this.toasts.classList.toggle('menu', !!m);   // only system messages show over a menu, not gameplay hints
    if (!m) { this.menuEl.innerHTML = ''; this.rendered = null; return; }
    // redrawing the same menu keeps its scroll position; only focus moved by keys or a pad is scrolled into view
    const oldPanel = this.menuEl.querySelector('.panel') as HTMLElement | null;
    const keep = this.rendered === m && oldPanel ? oldPanel.scrollTop : null;
    this.menuEl.className = m.cls ?? '';
    this.menuEl.innerHTML = '';
    if (m.head) { const h = document.createElement('div'); h.innerHTML = m.head; this.menuEl.appendChild(h.firstElementChild!); }
    const panel = document.createElement('div'); panel.className = 'panel' + (m.wide ? ' wide' : '');
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', m.title || 'Main menu');
    if (m.title) { const h = document.createElement('h1'); h.className = 'title-font'; h.textContent = m.title; panel.appendChild(h); }
    if (m.cls==='rehearsal') {
      m.status=this.cue.action===4 ? BITS[ROUTINES[this.cue.bit]][1] : this.input.tokens(this.handling(REHEARSAL[this.cue.part])).replace(/[\[\]]/g,'');
    }
    if (m.status) { const status = document.createElement('p'); status.className = 'controls-status'; status.textContent = m.status; panel.appendChild(status); }
    m.items.forEach((it, i) => {
      const el = document.createElement('div');
      el.className = `item ${it.kind} ${i === m.focus ? 'focus' : ''} ${it.disabled ? 'disabled' : ''}`;
      if (it.kind === 'text') { el.innerHTML = it.html ?? esc(it.label); panel.appendChild(el); return; }
      el.tabIndex = !it.disabled && i === m.focus ? 0 : -1;
      el.setAttribute('role', it.kind === 'slider' ? 'slider' : it.kind === 'toggle' ? 'switch' : 'button');
      const accessibleLabel = it.kind === 'key' ? `${it.label}: ${it.get!()}. Select to change key.`
        : it.kind === 'cycle' ? `${it.label}: ${it.get!()}. Select to cycle.`
        : it.label;
      el.setAttribute('aria-label', accessibleLabel);
      if (it.disabled) el.setAttribute('aria-disabled', 'true');
      if (it.kind === 'toggle') el.setAttribute('aria-checked', String(it.get!()));
      if (it.kind === 'slider') {
        el.setAttribute('aria-valuemin', String(it.min)); el.setAttribute('aria-valuemax', String(it.max));
        el.setAttribute('aria-valuenow', String(it.get!())); el.setAttribute('aria-valuetext', it.fmt ? it.fmt(it.get!() as number) : pct(it.get!() as number));
      }
      el.addEventListener('focus', () => {
        if (it.disabled || m.focus === i) return;
        // Keep the focused node alive between pointerdown and click, including on the confirmation page.
        const previous = panel.querySelector<HTMLElement>('.item.focus');
        if (previous) { previous.classList.remove('focus'); previous.tabIndex = -1; }
        m.focus = i;
        el.classList.add('focus');
        el.tabIndex = 0;
      });
      if (it.kind === 'btn') el.textContent = it.label;
      else if (it.kind === 'slider') {
        const v = it.get!() as number, t = (v - it.min!) / (it.max! - it.min!);
        el.innerHTML = `<span>${esc(it.label)}</span><div class="slider"><i style="width:${t * 100}%"></i></div><span class="val">${it.fmt ? it.fmt(v) : pct(v)}</span>`;
        const tr = el.querySelector('.slider') as HTMLElement;
        const setFrom = (e: MouseEvent) => {
          const r = tr.getBoundingClientRect(); if (!(r.width > 0)) return;
          const k = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); const raw = it.min! + k * (it.max! - it.min!);
          it.set!(+(Math.round(raw / it.step!) * it.step!).toFixed(4)); m.focus = i; this.audio.sfx('ui_tick'); this.render();
        };
        tr.addEventListener('click', e => { e.stopPropagation(); setFrom(e); });
        // dragging along the track sets the value continuously; the rows are only rebuilt on release (a rebuild
        // under the finger would end the drag)
        let dragging = -1;
        const valueAt = (x: number): number | null => {
          const r = tr.getBoundingClientRect(); if (!(r.width > 0)) return null;
          const k = Math.min(1, Math.max(0, (x - r.left) / r.width));
          return +(Math.round((it.min! + k * (it.max! - it.min!)) / it.step!) * it.step!).toFixed(4);
        };
        tr.addEventListener('pointerdown', e => { e.stopPropagation(); dragging = e.pointerId; try { tr.setPointerCapture(e.pointerId); } catch { /* ignore */ } });
        tr.addEventListener('pointermove', e => {
          if (e.pointerId !== dragging) return;
          const nv = valueAt(e.clientX); if (nv === null || nv === it.get!()) return;
          it.set!(nv); m.focus = i;
          (tr.firstElementChild as HTMLElement).style.width = ((nv - it.min!) / (it.max! - it.min!)) * 100 + '%';
          const val = el.querySelector('.val'); if (val) val.textContent = it.fmt ? it.fmt(nv) : pct(nv);
          el.setAttribute('aria-valuenow', String(nv));
        });
        const endDrag = (e: PointerEvent) => { if (e.pointerId === dragging) dragging = -1; };
        tr.addEventListener('pointerup', endDrag); tr.addEventListener('pointercancel', endDrag);
      } else if (it.kind === 'toggle') el.innerHTML = `<span>${esc(it.label)}</span><span class="val">${it.get!() ? 'ON' : 'OFF'}</span>`;
      else if (it.kind === 'key' || it.kind === 'cycle') el.innerHTML = `<span>${esc(it.label)}</span><span class="val">${esc(String(it.get!()))}</span>`;
      // Rows act on a click, not on the press: a finger landing on a row to scroll the list must not flip it, and a
      // click is what browsers accept as the user gesture that fullscreen needs.
      el.addEventListener('click', e => { e.preventDefault(); if (it.disabled) return; m.focus = i; this.activate(m, it, 1); });
      panel.appendChild(el);
    });
    const hint = document.createElement('p'); hint.className = 'menu-help';
    hint.textContent = this.input.captureKey ? 'Waiting for a keyboard key. Tap Cancel key change or press controller B to cancel.'
      : this.input.capturePad ? 'Waiting for a controller button. Press View, Esc or tap Cancel to keep the current button.'
      : menuHelp(this.input.device, !!m.top && m.items.filter(it => it.kind !== 'text' && !it.disabled).length === 1);
    if(m.cls==='rehearsal') hint.textContent=this.cue.action===4 ? 'Try the same joke with fewer bones.' : BODY_NOTES[REHEARSAL[this.cue.part]].business;
    panel.appendChild(hint);
    if (m.foot) { const f = document.createElement('div'); f.className = 'foot'; f.innerHTML = m.foot; panel.appendChild(f); }
    this.menuEl.appendChild(panel);
    if (keep !== null) panel.scrollTop = keep;
    const focused = panel.querySelector('.focus') as HTMLElement | null;
    if (this.input.device !== 'touch' && !this.pointerDown) focused?.focus({ preventScroll: true });
    if (this.wantScroll) focused?.scrollIntoView({ block: 'nearest' });
    this.wantScroll = false; this.rendered = m;
  }

  private activate(m: Menu, it: Item, dir: number) {
    void this.audio.unlock();
    if (it.kind === 'btn') { this.audio.sfx('ui_ok'); it.act?.(); return; }
    if (it.kind === 'toggle') { it.set!(!it.get!()); this.audio.sfx('ui_tick'); }
    else if (it.kind === 'slider') { const v = Math.min(it.max!, Math.max(it.min!, (it.get!() as number) + dir * it.step!)); it.set!(+(Math.round(v / it.step!) * it.step!).toFixed(4)); this.audio.sfx('ui_tick'); }
    else if (it.kind === 'cycle') { it.act?.(dir); this.audio.sfx('ui_tick'); }
    else if (it.kind === 'key') { it.act?.(); }
    if (this.stack[this.stack.length - 1] === m) this.render();
  }

  /** Menu navigation from keyboard / gamepad. */
  handle(u: UiPress) {
    const m = this.stack[this.stack.length - 1];
    if (!m) return;
    if (this.input.captureKey) { if (u.back || u.pause || u.confirm) this.cancelRebind?.(); return; }
    if (this.input.capturePad) { if (u.back || u.pause) this.cancelRebind?.(); return; }
    if (u.up || u.down) {
      const before = m.focus;
      m.focus += u.up ? -1 : 1; this.fixFocus(m, u.up ? -1 : 1);
      if (m.focus === before) {
        // nothing else to select (a long read-only page such as the log): the same keys scroll it instead
        const panel = this.menuEl.querySelector('.panel') as HTMLElement | null;
        if (panel) panel.scrollTop += (u.up ? -1 : 1) * Math.max(60, panel.clientHeight * 0.5);
        return;
      }
      this.audio.sfx('ui_tick'); this.wantScroll = true; this.render(); return;
    }
    const it = m.items[m.focus];
    if (it && (u.left || u.right) && (it.kind === 'slider' || it.kind === 'toggle' || it.kind === 'cycle')) { this.activate(m, it, u.left ? -1 : 1); return; }
    if (u.confirm && it && !it.disabled) { this.activate(m, it, 1); return; }
    if (u.back || u.pause) { if (m.back) { this.audio.sfx('ui_back'); m.back(); } }
  }

  private cue: RehearsalCue = { part:0,action:0,bit:0,view:0,take:0 };
  get rehearsal() { return this.stack.at(-1)?.cls==='rehearsal' ? this.cue : null; }

  private showRehearsal() {
    const q=this.cue;
    q.part=0; q.action=0; q.bit=0; q.view=0; q.take++;
    const actions=['On cue','At rest','Run & turn','Jump & brake','Funny Bones'];
    const angles=['Three-quarter','Profile','Back','Front'];
    const m:Menu={title:'Dress Rehearsal',cls:'rehearsal',items:[],focus:0,back:()=>this.pop()};
    const notes=()=>{
      const id=REHEARSAL[q.part], entry=BODY_NOTES[id];
      m.head=`<div class="bill"><b>ACT ${q.part+1} / ${REHEARSAL.length}</b><div class="title-font">${esc(entry.name)}</div></div>`;
      if (q.action===4) {
        m.head=`<div class="bill"><b>BIT ${q.bit+1} / ${ROUTINES.length}</b><div class="title-font">${esc(BITS[ROUTINES[q.bit]][0])}</div></div>`;
        m.items[1]={kind:'cycle',label:'Routine',get:()=>BITS[ROUTINES[q.bit]][0],act:(dir=1)=>{
          q.bit=(q.bit+dir+ROUTINES.length)%ROUTINES.length; q.take++; notes();
        }};
      } else m.items[1]=previous;
      m.foot='Includes later recoveries. Your saves stay put.';
    };
    const select=(dir=1)=>{
      q.part=(q.part+dir+REHEARSAL.length)%REHEARSAL.length;
      q.take++;
      notes();
    };
    const previous:Item={kind:'btn',label:'Previous body',act:()=>{select(-1);this.render();}};
    m.items=[
      {kind:'cycle',label:'Body',get:()=>BODY_NOTES[REHEARSAL[q.part]].name,act:select},
      previous,
      {kind:'cycle',label:'Acting',get:()=>actions[q.action],act:(dir=1)=>{ q.action=(q.action+dir+actions.length)%actions.length; q.take++; notes(); }},
      {kind:'cycle',label:'View',get:()=>angles[q.view],act:(dir=1)=>{ q.view=(q.view+dir+angles.length)%angles.length; }},
      {kind:'btn',label:'Once more',act:()=>{q.take++;}},
      {kind:'btn',label:'Back to title',act:()=>this.pop()},
    ];
    notes(); this.push(m);
  }

  showTitle() {
    this.stack.length = 0;
    const a = this.app;
    const labels: Record<LoadStatus, string> = { none: 'Empty', ok: 'Occupied', recovered: 'Occupied (backup)', corrupt: 'Damaged save', newer: 'Newer save' };
    const items: Item[] = SAVE_SLOTS.map(slot => ({
      kind: 'btn', label: `Slot ${slot} - ${labels[a.slotStatus(slot)]}`, act: () => this.showSlot(slot),
    }));
    items.push({ kind: 'btn', label: 'Dress Rehearsal', act: () => this.showRehearsal() });
    items.push({ kind: 'btn', label: 'Options', act: () => this.showOptions() });
    items.push({ kind: 'btn', label: 'Controls', act: () => this.showControls() });
    if (a.canFullscreen() && !a.isFullscreen()) items.push({ kind: 'btn', label: 'Fullscreen', act: () => { a.toggleFullscreen(); setTimeout(() => { if (this.menuOpen) this.showTitle(); }, 400); } });
    if (a.canQuit()) items.push({ kind: 'btn', label: 'Quit', act: () => a.quit() });
    this.push({
      title: '', items, cls: 'title', focus: a.selectedSlot() - 1,
      head: `<div class="logo"><div class="big title-font">Bon<em>3</em>D<i>/</i>R</div><div class="sub">The third one. You remember the first two. (Nobody does.)</div></div>`,
      foot: `${BUILD_ID} &middot; ${esc(a.gfx.backend)}`,
    });
  }

  private showSlot(slot: SaveSlot) {
    const a = this.app;
    const status = a.selectSlot(slot);
    if (!status) return;
    const items: Item[] = [];
    if (status === 'ok' || status === 'recovered') {
      items.push({ kind: 'btn', label: 'Continue', act: () => a.continueGame(slot) });
    }
    if (status === 'none') {
      items.push({ kind: 'btn', label: 'New Game', act: () => a.newGame(slot) });
    } else {
      items.push({ kind: 'btn', label: 'Start Over', act: () => this.confirm(
        `Start over in slot ${slot}?`, `Replace the progress in slot ${slot} with a new game?`,
        `Replace slot ${slot}`, () => a.newGame(slot, true)) });
    }
    const back = () => this.showTitle();
    items.push({ kind: 'btn', label: 'Back to slots', act: back });
    this.push({ title: `Slot ${slot}`, items, status: a.saveNote(), focus: 0, back });
  }

  confirm(title: string, text: string, yes: string, onYes: () => void) {
    this.push({ title, focus: 2, back: () => this.pop(), items: [{ kind: 'text', label: text }, { kind: 'btn', label: yes, act: () => { this.pop(); onYes(); } }, { kind: 'btn', label: 'Never mind', act: () => this.pop() }] });
  }

  showPause(g: Game) {
    const a = this.app;
    const items: Item[] = [
      { kind: 'text', label: '', html: `<small style="opacity:.75;letter-spacing:.1em">WHAT NOW</small><br>${esc(g.objective())}` },
      { kind: 'btn', label: 'Resume', act: () => a.resume() },
      { kind: 'btn', label: 'Bones & Memories', act: () => this.showLog(g) },
      { kind: 'btn', label: 'Public passenger guide', act: () => this.showPublicPassengerGuide(g) },
      { kind: 'btn', label: 'Regional Progress Journal', act: () => this.showRegionalJournal(g) },
      { kind: 'btn', label: 'Controls', act: () => this.showControls() },
      { kind: 'btn', label: 'Options', act: () => this.showOptions() },
      { kind: 'btn', label: 'Restart from checkpoint', act: () => this.confirm('Back to the checkpoint?', 'You keep every bone, memory and collectible. You only lose your position.', 'Restart from checkpoint', () => a.restartCheckpoint()) },
    ];
    if (['town', 'yard', 'arena', 'causeway', 'commons', 'pub', 'attic', 'rail'].includes(g.zone)) {
      items.splice(4, 0, { kind: 'btn', label: 'Dead End street guide', act: () => this.showDeadEndGuide(g) });
    }
    if (g.sliceComplete) items.splice(2, 0, { kind: 'btn', label: 'Opening act results', act: () => { this.closeAll(); g.showComplete(); } });
    if (g.activity) items.push({ kind: 'btn', label: 'Stop optional activity', act: () => { g.activity = null; a.resume(); } });
    if (g.localFavors() >= 3 && !g.activeBoss() && g.mode === 'play' && g.deadT <= 0) items.push({ kind: 'btn', label: 'Guest badge: return to Dead End', act: () => { if (g.returnToTown()) a.resume(); } });
    items.push({ kind: 'btn', label: 'Quit to title', act: () => this.confirm('Quit to title?', 'Progress is saved at checkpoints and pickups.', 'Quit to title', () => a.quitToTitle()) });
    this.push({ title: 'Paused', items, focus: 1, back: () => a.resume() });
  }

  showOptions() {
    const s = this.app.settings, ap = () => this.app.applySettings(), g = this.app.gfx;
    const sl = (label: string, key: keyof Settings, min: number, max: number, step: number, fmt?: (v: number) => string): Item =>
      ({ kind: 'slider', label, min, max, step, fmt, get: () => s[key] as number, set: v => { (s as any)[key] = v; ap(); } });
    const tg = (label: string, key: keyof Settings): Item => ({ kind: 'toggle', label, get: () => s[key] as boolean, set: v => { (s as any)[key] = v; ap(); } });
    const x = (v: number) => v.toFixed(1) + 'x';
    const sec = (name: string): Item => ({ kind: 'text', label: name, html: `<h3 class="opt-sec">${esc(name)}</h3>` });
    this.push({
      title: 'Options', focus: 0, back: () => this.pop(), items: [
        { kind: 'text', label: '', html: `<small>${BUILD_ID}</small>` },
        sec('Sound'),
        sl('Music', 'music', 0, 1, 0.1), sl('Sound effects', 'sfx', 0, 1, 0.1), sl('Dialogue blips', 'voice', 0, 1, 0.1),
        sec('Camera'),
        sl('Camera sensitivity', 'sens', 0.3, 2.5, 0.1, x), sl('Touch camera drag speed', 'touchSens', 0.5, 2, 0.1, x),
        tg('Invert camera Y', 'invertY'), tg('Invert camera X', 'invertX'), tg('Camera follows movement', 'autoCam'), tg('Overhead camera when cornered', 'overheadCam'),
        sl('Camera distance', 'camDist', 3, 7, 0.5, v => v.toFixed(1) + ' m'), sl('Screen shake', 'shake', 0, 1, 0.25),
        sec('Text and subtitles'),
        sl('Text speed', 'textSpeed', 0.5, 3, 0.25, x), sl('Subtitle and dialogue text size', 'textSize', 1, 1.6, 0.1, pct), tg('High-contrast text backing', 'highContrast'),
        sec('Controls'),
        sl('Touch control size', 'touchScale', 0.7, 1.5, 0.1, x), sl('Controller stick dead zone', 'deadzone', 0.1, 0.4, 0.05, pct),
        tg('Left-handed touch layout', 'leftHanded'), tg('Boss view lock: tap to toggle (keys and controller)', 'lockTap'), tg('Rumble / touch haptics', 'rumble'), tg('Poke aim help', 'aimAssist'),
        tg('Classic follow-up: repeat Attack for Backhand', 'classicStrikeChain'),
        {
          kind: 'cycle', label: 'Underwater ascent',
          get: () => s.diveAscentMode === 'tap-to-float' ? 'Tap to Float' : 'Hold to Rise',
          act: () => {
            s.diveAscentMode = s.diveAscentMode === 'hold-to-rise' ? 'tap-to-float' : 'hold-to-rise';
            ap();
          },
        },
        { kind: 'text', label: 'Applies on your next dive. Hold Jump to rise with ballast, or tap Jump once to drop ballast and float.' },
        sec('Display'),
        sl('Render scale', 'renderScale', 0.5, 1, 0.1), tg('Retro pixel mode', 'retro'), tg('Show frame rate', 'showFps'),
        { kind: 'btn', label: 'Legacy Jank', act: () => this.showLegacyJank() },
        ...(this.app.canFullscreen() ? [{ kind: 'toggle' as const, label: 'Fullscreen', get: () => this.app.isFullscreen(), set: () => { this.app.toggleFullscreen(); setTimeout(() => { if (this.menuOpen) this.render(); }, 350); } }] : []),
        { kind: 'text', label: '', html: `<b>Renderer:</b> ${esc(g.backend)} &middot; three.js r${esc(g.three)}<br><small>Adapter: ${esc(g.adapter)}${g.note ? '<br>' + esc(g.note) : ''}</small>` },
        { kind: 'btn', label: g.forcedWebGL ? 'Use WebGPU again (reloads)' : 'Test WebGL2 fallback (reloads)', act: () => this.app.reloadWith(!g.forcedWebGL) },
        { kind: 'btn', label: 'Back', act: () => this.pop() },
      ],
    });
  }

  private showLegacyJank() {
    const s = this.app.settings, apply = () => this.app.applySettings();
    const items: Item[] = [
      { kind: 'text', label: 'Bring back old visual quirks. Turning Legacy Jank off remembers your choices for next time.' },
      { kind: 'toggle', label: 'Use Legacy Jank', get: () => s.legacyJank.enabled, set: v => { s.legacyJank.enabled = v; apply(); } },
    ];
    for (const { id, label, description } of LEGACY_JANK) {
      items.push(
        { kind: 'toggle', label, get: () => s.legacyJank.effects[id], set: v => { s.legacyJank.effects[id] = v; apply(); } },
        { kind: 'text', label: description },
      );
    }
    items.push(
      { kind: 'btn', label: 'Reset to modern', act: () => { s.legacyJank = defaultLegacyJank(); apply(); this.render(); } },
      { kind: 'btn', label: 'Back', act: () => this.pop() },
    );
    this.push({ title: 'Legacy Jank', items, focus: 1, back: () => this.pop() });
  }

  showControls() {
    this.push({
      title: 'Controls', focus: 1 + CONTROL_DEVICES.findIndex(d => d.id === this.input.device), back: () => this.pop(), items: [
        { kind: 'text', label: 'Choose help for any input. Abilities become available as you recover bones. Keyboard keys and controller buttons can be changed; touch buttons stay in place.' },
        ...CONTROL_DEVICES.map(d => ({ kind: 'btn' as const, label: d.label, act: () => this.showControlDevice(d.id) })),
        { kind: 'btn', label: 'Back', act: () => this.pop() },
      ],
    });
  }

  private showControlDevice(device: Device) {
    const s = this.app.settings;
    const items: Item[] = [];
    const menu: Menu = { title: CONTROL_DEVICES.find(d => d.id === device)!.label, items, focus: 0, wide: true, top: device === 'touch', back: () => this.pop() };
    if (device === 'kbm') {
      items.push({ kind: 'text', label: 'Move: WASD / arrows. Camera: mouse (click the game to capture it). Left click also pokes; right click holds boss camera lock; middle click re-centres. Select an action to replace its keyboard keys. Movement and mouse controls stay fixed.' });
      for (const a of ACTIONS) {
        items.push({
          kind: 'key', label: ACTION_NAMES[a], action: a, get: () => s.bindings[a].map(prettyKey).join(' / '),
          act: () => this.beginRebind(a, menu),
        });
      }
      items.push({ kind: 'btn', label: 'Reset keys to defaults', act: () => {
        s.bindings = JSON.parse(JSON.stringify(DEFAULT_BINDINGS)); this.app.applySettings();
        this.controlFeedback(menu, 'Keyboard defaults restored.'); this.render();
      } });
    } else if (device === 'pad') {
      items.push({ kind: 'text', label: 'Move: left stick or D-pad. Camera: right stick. Select an action, then press the controller button you want for it. Menus always use A to choose and B to go back. Hold jump to glide while standing with the Bone Wing. Stick dead zone and lock style are in Options.' });
      for (const a of ACTIONS) {
        items.push({ kind: 'key', label: ACTION_NAMES[a], action: a, get: () => padButtonName(s.padBindings[a]) + padHow(a, s.lockTap), act: () => this.beginPadRebind(a, menu) });
      }
      items.push({ kind: 'btn', label: 'Reset controller buttons to defaults', act: () => {
        s.padBindings = { ...DEFAULT_PAD }; this.app.applySettings(); this.refreshLabels();
        this.controlFeedback(menu, 'Controller defaults restored.'); this.render();
      } });
    } else {
      items.push({ kind: 'text', label: '', html: `<table class="keys controls-keys"><caption>Touch gestures and buttons</caption>${controlHelp('touch', undefined, false, s.leftHanded).map(r => `<tr><th scope="row">${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join('')}</table>` });
      items.push({ kind: 'text', label: 'Use separate fingers to move, look and press an action together. REV becomes BRAKE when standing. Buttons appear when usable. ATTACK fills back up when ready. Boss LOCK toggles camera framing. Touch control size, camera drag speed and a left-handed layout are in Options.' });
    }
    items.push(
      { kind: 'text', label: 'Boss view lock frames the boss. Look manually or recenter to release it.' },
      { kind: 'text', label: 'With Original Arms, follow a standing Poke by flicking movement sideways and pressing Attack for Backhand. While descending in a Wing glide, release Jump and let movement go neutral, then press Attack for Heel Drop.' },
      { kind: 'btn', label: 'Back', act: () => this.pop() },
    );
    this.push(menu);
  }

  private controlFeedback(menu: Menu, message: string) {
    menu.status = message; this.announcement.textContent = message; this.toast(esc(message), 'sys', 6);
  }

  private beginRebind(action: Action, parent: Menu) {
    const s = this.app.settings;
    const current = s.bindings[action].map(prettyKey).join(' / ');
    const finish = (message: string) => {
      this.controlFeedback(parent, message); this.pop();
    };
    const cancel = () => finish(`Key change cancelled. ${ACTION_NAMES[action]} remains ${current}.`);
    this.cancelRebind = cancel;
    this.input.clearPresses();
    const handler = (code: string) => {
      if (code === 'Escape' && action !== 'pause') { cancel(); return; }
      if (MOVE_KEYS.includes(code)) {
        // a movement key would walk as well as act: keep waiting for another key
        this.input.captureKey = handler;
        const top = this.stack[this.stack.length - 1];
        if (top) { top.status = `${prettyKey(code)} moves the hero. Choose another key for ${ACTION_NAMES[action]}.`; this.announcement.textContent = top.status; this.render(); }
        return;
      }
      const feedback = rebindKey(s.bindings, action, code);
      this.app.applySettings(); this.refreshLabels();
      finish(feedback);
    };
    this.input.captureKey = handler;
    this.push({
      title: 'Press a key', focus: 1, back: cancel, items: [
        { kind: 'text', label: `${ACTION_NAMES[action]} is currently ${current}. Press and release a new key. If another action uses it, that action keeps its other keys or swaps to your old key. ${action === 'pause' ? 'Esc assigns Escape to Pause; use Cancel below or controller B to cancel.' : 'Esc or controller B cancels.'}` },
        { kind: 'btn', label: 'Cancel key change', act: cancel },
      ],
    });
    this.announcement.textContent = `Waiting for a new key for ${ACTION_NAMES[action]}.`;
  }

  private beginPadRebind(action: Action, parent: Menu) {
    const s = this.app.settings;
    const current = padButtonName(s.padBindings[action]);
    const finish = (message: string) => { this.controlFeedback(parent, message); this.pop(); };
    const cancel = () => finish(`Button change cancelled. ${ACTION_NAMES[action]} stays on ${current}.`);
    this.cancelRebind = cancel;
    this.input.clearPresses();
    this.input.capturePad = button => {
      if (button === PAD_CANCEL) { cancel(); return; }
      const feedback = rebindPad(s.padBindings, action, button);
      this.app.applySettings(); this.refreshLabels();
      finish(feedback);
    };
    this.push({
      title: 'Press a button', focus: 1, back: cancel, items: [
        { kind: 'text', label: `${ACTION_NAMES[action]} is on ${current}. Press the controller button you want. If another action uses it, the two swap. The D-pad stays for movement. View cancels.` },
        { kind: 'btn', label: 'Cancel button change', act: cancel },
      ],
    });
    this.announcement.textContent = `Waiting for a controller button for ${ACTION_NAMES[action]}.`;
  }

  private showDeadEndGuide(g: Game, plan?: DeadEndPlan) {
    const items: Item[] = [{ kind: 'text', label: '', html: deadEndGuideHtml(g.player.pos, g.zone, g.flags, plan, g.level) }];
    if (!plan) {
      for (const id of Object.keys(DEAD_END_PLANS) as DeadEndPlan[]) {
        items.push({ kind: 'btn', label: DEAD_END_PLANS[id].name, act: () => this.showDeadEndGuide(g, id) });
      }
    }
    items.push({ kind: 'btn', label: 'Back', act: () => this.pop() });
    this.push({ title: plan ? DEAD_END_PLANS[plan].name : 'Dead End street guide',
      wide: true, top: true, focus: 1, back: () => this.pop(), items });
  }

  private showPublicPassengerGuide(g: Game) {
    const railwayOpen = g.flags.has('rail_unlocked');
    const cityOpen = g.flags.has('civic_permit');
    const coast = coastHeightsPassengerGuide(g).filter(line =>
      line.id.startsWith('ck_') ? railwayOpen : cityOpen && g.player.caps.has('heart'));
    const works = worksPassengerLines(g, true);
    const lines = [...works, ...coast.map(line => ({
      label: line.label, from: line.from, to: line.to, available: line.available,
      departure: line.heldReason ? line.departure + ' ' + line.heldReason : line.departure,
      returnHint: line.returnHint,
    }))];
    const note = railwayOpen ? 'Read the board at the departure point. Use the usual boarding control to ride.'
      : 'Francis posts the first passenger departures when the railway reopens.';
    this.push({ title: 'Public passenger guide', wide: true, top: true, focus: 1, back: () => this.pop(), items: [
      { kind: 'text', label: '', html: publicPassengerGuideHtml({ lines, note }) },
      { kind: 'btn', label: 'Back', act: () => this.pop() },
    ] });
  }

  private showRegionalJournal(g: Game) {
    this.push({ title: 'Regional Progress Journal', wide: true, top: true, focus: 1, back: () => this.pop(), items: [
      { kind: 'text', label: '', html: regionalJournalHtml(regionalJournal(g.level, g)) },
      { kind: 'btn', label: 'Back', act: () => this.pop() },
    ] });
  }

  showLog(g: Game) {
    const eff = g.effectiveCaps(), st = g.stats();
    const bones = Object.values(BONES).filter(b => g.bones.has(b.id));
    const missing = [['arms', 'Arms (both)'], ['skull', 'Skull'], ['legs', 'Legs'], ['lumbar', 'Lumbar Support']]
      .filter(([id]) => !g.bones.has(id)).map(([, name]) => name);
    const attached = (id: string) => (id === 'legs' || id === 'arms' ? g.player.form === 'upright' : true);
    let h = '<div class="log">';
    h += `<h3>THE BODY SO FAR</h3>` + bones.map(b => `<div class="e"><b>${esc(b.displayName)}</b><span class="tag">${b.core ? 'core bone' : 'attachment'}</span><span class="tag ${attached(b.id) ? '' : 'off'}">${attached(b.id) ? 'attached' : 'folded'}</span><br>${this.fmt(esc(this.handling(b.id)))}</div>`).join('');
    h += `<div class="e">${missing.length ? `Still missing: ${esc(missing.join(', '))}.` : 'All original bones recovered.'}</div>`;
    if (g.player.caps.has('spare_rib')) h += `<div class="e"><b>The Spare Spare Rib</b><br>${this.fmt(esc(this.handling('spare_rib')))}</div>`;
    if (g.flags.has(CLUTCH)) h += `<h3>FITTED EQUIPMENT</h3><div class="e"><b>Magnetic clutch</b><br>Fold and steer against a conveyor to grip its moving steel. No extra button. The clutch stays fitted when you stand.<br>${g.flags.has(FREIGHT) ? 'Yard freight repaired: travel between Francis and the Works.' : 'Fit it to the freight winch on the east side of Francis\'s Yard.'}<br>${g.flags.has(SERVICE) ? 'Maintenance passage open in both directions.' : esc(industrialObjective(g.flags))}</div>`;
    h += `<h3>MUSCLE MEMORY (what the bones remember)</h3>`;
    h += [...g.skills].map(id => SKILLS[id]).filter(Boolean).map(s => `<div class="e"><b>${esc(s.name)}</b><span class="tag ${eff.has(s.id) ? '' : 'off'}">${eff.has(s.id) ? 'usable now' : 'needs the other shape'}</span><br>${this.fmt(esc(s.how))}<small>${esc(s.history)}</small></div>`).join('') || '<div class="e">Nothing yet. The gut is working on it.</div>';
    const bits=[...g.collected].filter(isBit);
    if(bits.length) h += `<h3>RUNNING GAGS (${bits.length}/${ROUTINES.length})</h3>` +
      bits.map(id=>`<div class="e"><b>${esc(BITS[id][0])}</b><br>${esc(BITS[id][1])}</div>`).join('');
    h += `<h3>MEMORABILIA (what the world remembers)</h3>`;
    h += [...g.lore].map(id => LORE[id]).filter(Boolean).map(l => {
      const image = l.id === FOREST_FIELD_LORE.id
        ? `<img src="${forestFieldKeepsakeMiniature()}" width="96" height="72" alt="A bark rubbing with a bent split and three holes">` : '';
      return `<div class="e">${image}<b>${esc(l.title)}</b><br>${esc(l.text)}</div>`;
    }).join('') || '<div class="e">Nothing found yet.</div>';
    if (g.knowsNightPost()) h += `<h3>NECROPOLIS NIGHT POST</h3><div class="e">${esc(civicStatus(g.flags))}</div>`;
    h += `<h3>DEAD END FAVORS (${g.localFavors()} / ${g.level.activities.filter(a=>a.localFavor!==false).length})</h3><div class="e">Help around town for shortcut keys. Three favors earn a guest badge that returns you to Dead End from the pause menu. All optional.</div>`;
    h += g.level.activities.filter(a=>a.localFavor!==false).map(a => `<div class="e"><b>${esc(a.name)}</b><span class="tag ${g.flags.has(a.flag) ? '' : 'off'}">${g.flags.has(a.flag) ? 'done' : 'open'}</span><br>${esc(g.flags.has(a.flag) ? a.reward : a.description)}</div>`).join('');
    if (g.flags.has(RAIL_DISCOVERY.read) && !g.flags.has(RAIL_DISCOVERY.returned)) {
      const status = g.flags.has(RAIL_DISCOVERY.carrying) ? 'Bring the blue-strapped case to the booking counter.'
        : 'Find the blue-strapped case with the missing brass corner at Mislaid Luggage.';
      h += '<div class="e"><b>Booking Hall luggage claim</b><br>' + status + '</div>';
    }
    const knownActivities = g.level.activities.filter(a => a.localFavor === false && (g.flags.has(a.flag) || g.flags.has('seen:' + a.id)));
    if (knownActivities.length) h += `<h3>REGION INSPECTIONS</h3>` + knownActivities.map(a=>`<div class="e"><b>${esc(a.name)}</b><br>${esc(g.flags.has(a.flag)?a.reward:a.description)}</div>`).join('');
    h += `<h3>COLLECTED</h3><div class="e">Bone fragments ${st.fragments} / ${st.fragmentsTotal} &middot; Funny Bones ${st.funny} / ${st.funnyTotal} &middot; Friends won back ${st.bosses} / 3</div></div>`;
    this.push({ title: 'Bones & Memories', wide: true, top: true, focus: 1, back: () => this.pop(), items: [{ kind: 'text', label: '', html: h }, { kind: 'btn', label: 'Back', act: () => this.pop() }] });
  }

  showComplete(g: Game) {
    const st = g.stats(), mm = Math.floor(st.time / 60), ss = Math.floor(st.time % 60);
    const h = `<p style="text-align:center">The opening act of <b>Bon3D/R</b> is complete. Three friends remember you, which is three more than this morning.</p>
      <table class="keys"><tr><td>Friends won back</td><td>${st.bosses} / 3</td></tr><tr><td>Bone fragments</td><td>${st.fragments} / ${st.fragmentsTotal}</td></tr>
      <tr><td>Funny Bones</td><td>${st.funny} / ${st.funnyTotal}</td></tr><tr><td>Memorabilia</td><td>${st.memos} / ${st.memosTotal}</td></tr>
      <tr><td>Muscle Memories</td><td>${st.skills}</td></tr><tr><td>Time</td><td>${mm}:${String(ss).padStart(2, '0')}</td></tr></table>
      <p style="text-align:center;font-style:italic;opacity:.85">${esc(g.objective())}</p>`;
    this.stack.length = 0;
    this.push({
      title: 'Opening Act Complete', wide: true, focus: 1, back: () => { this.closeAll(); g.continueExploring(); }, items: [
        { kind: 'text', label: '', html: h },
        { kind: 'btn', label: 'Continue exploring', act: () => { this.closeAll(); g.continueExploring(); } },
        { kind: 'btn', label: 'Return to title', act: () => this.app.quitToTitle() },
      ],
    });
  }

  showChoice(g: Game) {
    const c = g.choice!; const last = c.options.length - 1;
    this.push({ title: c.title, cls: 'clear', focus: 0, back: () => { this.closeAll(); g.pickChoice(last); }, items: c.options.map((o, i) => ({ kind: 'btn' as const, label: o, act: () => { this.closeAll(); g.pickChoice(i); } })) });
  }
}
