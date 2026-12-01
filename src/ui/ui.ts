// DOM user interface: HUD, dialogue, acquisition card, menus, options, log, completion (PDD §6).
import { Game } from '../sim/game';
import { Input, Action, ACTIONS, ACTION_NAMES, DEFAULT_BINDINGS, prettyKey, UiPress } from '../input/input';
import { AudioSys } from '../audio/audio';
import { Settings } from './settings';
import { BONES, SKILLS, LORE } from '../data/defs';
import { GfxInfo } from '../render/renderer';
import { drawPortrait } from './portraits';
import { COMPARISON_SITES } from '../atmosphere/comparison';
import type { RegionId } from '../atmosphere/regions';

export interface App {
  settings: Settings;
  gfx: GfxInfo;
  hasSave(): boolean;
  saveNote(): string;
  newGame(): void; continueGame(): void; resume(): void; quitToTitle(): void; restartCheckpoint(): void;
  applySettings(): void; reloadWith(forceGL: boolean): void; canQuit(): boolean; quit(): void;
  fps(): number;
  canFullscreen(): boolean; isFullscreen(): boolean; toggleFullscreen(): void;
  comparison: boolean; openAtmosphereComparison(): void; leaveAtmosphereComparison(): void; visitAtmosphere(site: RegionId): void;
}

interface Item {
  kind: 'btn' | 'slider' | 'toggle' | 'text' | 'key';
  label: string; html?: string; disabled?: boolean;
  act?: () => void; get?: () => number | boolean | string; set?: (v: any) => void;
  min?: number; max?: number; step?: number; fmt?: (v: number) => string; action?: Action;
}
interface Menu { title: string; items: Item[]; back?: () => void; cls?: string; wide?: boolean; focus: number; foot?: string; head?: string; top?: boolean /* a long page: open at its start */ }

const RIB = '<svg viewBox="0 0 46 30"><path d="M3 21 C3 3, 43 1, 43 15 C43 23, 34 25, 32 19 C32 13, 16 12, 14 23 C13 29, 3 28, 3 21 Z"/></svg>';
const BONE = (c: string) => `<svg viewBox="0 0 32 32"><g fill="${c}" stroke="#17121c" stroke-width="2"><rect x="6" y="13" width="20" height="6" rx="2" transform="rotate(-45 16 16)"/><circle cx="7" cy="22" r="4"/><circle cx="10" cy="25" r="4"/><circle cx="22" cy="7" r="4"/><circle cx="25" cy="10" r="4"/></g></svg>`;
const esc = (s: string) => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c] as string));
const pct = (v: number) => Math.round(v * 100) + '%';

export class UI {
  root: HTMLElement;
  private shape!: HTMLElement; private shapeKey = '';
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
  private atmosphereLabel: HTMLElement;

  constructor(root: HTMLElement, private input: Input, private audio: AudioSys, private app: App) {
    this.root = root;
    const mk = (cls: string, parent: HTMLElement = root, tag = 'div'): HTMLElement => { const e = document.createElement(tag); e.className = cls; parent.appendChild(e); return e; };
    this.atmosphereLabel = mk('atmosphere-status hide');
    this.hud = mk(''); this.hud.id = 'hud';
    const tl = mk('hud-tl', this.hud);
    this.ribs = mk('ribs', tl); this.frag = mk('counter', tl); this.funny = mk('counter gold', tl); this.shape = mk('shape hide', tl); this.wing = mk('wing hide', tl);
    this.wing.innerHTML = '<span>WING</span><div class="bar"><i></i></div><span class="pip"></span>'; this.wingBar = this.wing.querySelector('i')!;
    this.tr = mk('hud-tr', this.hud);
    this.boss = mk('boss hide', this.hud); this.zone = mk('zone title-font', this.hud);
    this.prompt = mk('prompt hide', this.hud); this.fork = mk('fork hide', this.hud);
    this.caption = mk('caption title-font', root); this.skip = mk('skiphint click hide', root);
    this.skip.addEventListener('pointerdown', e => { e.preventDefault(); this.input.press('jump'); });
    this.fade = mk('', root); this.fade.id = 'fade'; this.flashEl = mk('', root); this.flashEl.id = 'flash';
    this.dlg = mk('click hide', root); this.dlg.id = 'dialogue';
    this.portrait = document.createElement('canvas'); this.portrait.width = this.portrait.height = 128; this.dlg.appendChild(this.portrait);
    const body = mk('', this.dlg); body.style.flex = '1';
    this.dlgWho = mk('who', body); this.dlgText = mk('text', body); this.dlgMore = mk('more', this.dlg);
    this.dlg.addEventListener('pointerdown', e => { e.preventDefault(); this.input.press('interact'); });
    this.card = mk('click hide', root); this.card.id = 'card';
    this.card.addEventListener('pointerdown', e => { e.preventDefault(); this.input.press('jump'); });
    this.menuEl = mk('hide', root); this.menuEl.id = 'menu';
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

  updateAtmosphere(label: string) {
    this.atmosphereLabel.classList.toggle('hide', !label);
    const text = label ? `B4 comparison | ${label} | Pause to compare` : '';
    if (this.atmosphereLabel.textContent !== text) this.atmosphereLabel.textContent = text;
  }

  // ───────────────────────── HUD ─────────────────────────
  setHudVisible(v: boolean) { this.hud.classList.toggle('hide', !v); }
  setFade(on: boolean) { this.fade.style.opacity = on ? '1' : '0'; }
  flash() { this.flashEl.style.transition = 'none'; this.flashEl.style.opacity = '0.85'; requestAnimationFrame(() => { this.flashEl.style.transition = 'opacity .5s'; this.flashEl.style.opacity = '0'; }); }
  setCaption(text: string) { if (text) { this.caption.textContent = text; this.caption.classList.add('on'); } else this.caption.classList.remove('on'); }
  /** `corner`: tuck it into the top-right corner (in play, where the bottom edge belongs to dialogue and cards). */
  setNotice(text: string, onClick?: () => void, corner = false) {
    this.notice.classList.toggle('hide', !text); this.notice.classList.toggle('corner', corner);
    if (this.notice.textContent !== text) this.notice.textContent = text;
    this.notice.onclick = onClick ? () => onClick() : null;
  }
  fatal(msg: string) {
    const f = document.createElement('div'); f.id = 'fatal';
    f.innerHTML = `<div><h1 class="title-font">Well, that's embarrassing.</h1><p>${esc(msg)}</p><p>Your progress is saved at the last checkpoint.</p><button>Reload</button></div>`;
    f.querySelector('button')!.addEventListener('click', () => location.reload());
    this.root.appendChild(f);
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
  refreshLabels() { for (const h of this.hints) h.el.innerHTML = this.fmt(h.raw); this.promptKey = ''; this.shapeKey = '?'; this.lastCard = null; if (this.menuOpen) this.menuDirty = true; }

  update(g: Game, dt: number, inGame: boolean) {
    // a change of device relabels the open menu, but never in the middle of a press: rebuilding the rows under a
    // finger made the tap land on a detached row (and set a slider to its maximum)
    if (this.menuDirty && !this.pointerDown) { this.menuDirty = false; if (this.menuOpen) this.render(); }
    for (let i = this.hints.length - 1; i >= 0; i--) { const h = this.hints[i]; h.t -= dt; if (h.t <= 0) { h.el.remove(); this.hints.splice(i, 1); } }
    if (this.zoneT > 0) { this.zoneT -= dt; if (this.zoneT <= 0) this.zone.classList.remove('on'); }
    this.rotate.classList.toggle('hide', !(this.input.device === 'touch' && window.innerHeight > window.innerWidth * 1.15 && inGame));
    if (!inGame) { this.dlg.classList.add('hide'); this.card.classList.add('hide'); this.skip.classList.add('hide'); return; }
    const p = g.player;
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
    // boss
    const b = g.activeBoss();
    const bk = b ? `${b.id}|${b.hits}|${b.vulnerable}` : '';
    if (bk !== this.bossKey) {
      this.bossKey = bk; this.boss.classList.toggle('hide', !b); this.toasts.classList.toggle('low', !!b);
      if (b) {
        let pips = '';
        for (let i = 0; i < b.maxHits; i++) pips += `<div class="pip ${i < b.maxHits - b.hits ? '' : 'gone'}"></div>`;
        this.boss.innerHTML = `<div class="name title-font">${esc(b.name)}</div><div class="pips" aria-label="${b.maxHits - b.hits} hits left">${pips}</div>${b.vulnerable ? '<div class="vuln">&#9733; OPEN! HIT NOW &#9733;</div>' : ''}`;
      }
    }
    // prompt
    const pr = g.mode === 'play' && g.prompt ? g.prompt.label : '';
    const pk = pr + this.input.device;
    if (pk !== this.promptKey) {
      this.promptKey = pk; this.prompt.classList.toggle('hide', !pr); this.prompt.classList.toggle('touch', this.input.device === 'touch');
      if (pr) {
        const tl = ({ talk: 'TALK', read: 'READ', lever: 'PULL', board: 'RIDE' } as Record<string, string>)[g.prompt!.kind] ?? 'ACT';
        this.prompt.innerHTML = `<b>${esc(this.input.device === 'touch' ? tl : this.input.label('interact'))}</b> ${esc(pr)}`;
      }
    }
    // rail fork
    const f = g.mode === 'rail' ? g.cart.fork : null;
    const fkey = f ? `${f.left}|${f.right}|${f.choice}` : '';
    if (fkey !== this.forkKey) {
      this.forkKey = fkey; this.fork.classList.toggle('hide', !f);
      if (f) {
        const def = (id: string) => (id === 'seg_direct' ? ' (default)' : '');
        const opt = (side: 'left' | 'right', label: string, id: string) => `<div class="opt ${f.choice === side ? 'sel' : ''}"><b>${side === 'left' ? '&#9664; LEFT' : 'RIGHT &#9654;'}</b><small>${esc(label)}${def(id)}</small><div class="tick">${f.choice === side ? '&#10004; SELECTED' : ''}</div></div>`;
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
      if (open !== this.lastOpen) { this.lastOpen = open; drawPortrait(this.portrait, line.who, open); }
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
      this.card.innerHTML = `<h2>${esc(c.title.toUpperCase())}</h2><h1 class="title-font">${esc(c.boneName)}</h1>` +
        c.skills.map(s => `<div class="skill"><h3 class="title-font">${esc(s.name)}</h3><div class="how">${this.fmt(esc(s.how))}</div><div>${esc(s.tooltip)}</div><div class="hist">${esc(s.history)}</div></div>`).join('') +
        `<div class="go">${this.fmt(this.input.device === 'touch' ? 'Tap to continue' : 'Press {jump} to continue')}</div>`;
    }
    if (!c) this.lastCard = null;
  }

  // ───────────────────────── menus ─────────────────────────
  // (a menu scrolls to its focused row when it opens, unless it is a long page that should start at its top,
  //  and whenever keys or a pad move the focus; a redraw for any other reason leaves the scroll where it was)
  private push(m: Menu) { this.stack.push(m); this.fixFocus(m, 1); this.wantScroll = !m.top; this.render(); this.audio.sfx('ui_ok'); }
  pop() { this.stack.pop(); this.wantScroll = true; this.render(); }
  closeAll() { this.stack.length = 0; this.render(); }
  private fixFocus(m: Menu, dir: number) {
    const n = m.items.length; if (!n) return;
    for (let k = 0; k < n; k++) { const it = m.items[(m.focus + n) % n]; if (it.kind !== 'text' && !it.disabled) { m.focus = (m.focus + n) % n; return; } m.focus += dir; }
  }

  private render() {
    const m = this.stack[this.stack.length - 1];
    this.menuEl.classList.toggle('hide', !m);
    this.input.touchRoot.classList.toggle('off-play', !!m);
    this.toasts.classList.toggle('menu', !!m);   // only system messages show over a menu, not gameplay hints
    if (!m) { this.menuEl.innerHTML = ''; this.rendered = null; return; }
    // redrawing the same menu keeps its scroll position; only focus moved by keys or a pad is scrolled into view
    const oldPanel = this.menuEl.querySelector('.panel') as HTMLElement | null;
    const keep = this.rendered === m && oldPanel ? oldPanel.scrollTop : null;
    this.menuEl.className = m.cls ?? '';
    this.menuEl.innerHTML = '';
    if (m.head) { const h = document.createElement('div'); h.innerHTML = m.head; this.menuEl.appendChild(h.firstElementChild!); }
    const panel = document.createElement('div'); panel.className = 'panel' + (m.wide ? ' wide' : '');
    if (m.title) { const h = document.createElement('h1'); h.className = 'title-font'; h.textContent = m.title; panel.appendChild(h); }
    m.items.forEach((it, i) => {
      const el = document.createElement('div');
      el.className = `item ${it.kind} ${i === m.focus ? 'focus' : ''} ${it.disabled ? 'disabled' : ''}`;
      if (it.kind === 'text') { el.innerHTML = it.html ?? esc(it.label); panel.appendChild(el); return; }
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
      } else if (it.kind === 'toggle') el.innerHTML = `<span>${esc(it.label)}</span><span class="val">${it.get!() ? 'ON' : 'OFF'}</span>`;
      else if (it.kind === 'key') el.innerHTML = `<span>${esc(it.label)}</span><span class="val">${esc(String(it.get!()))}</span>`;
      // Rows act on a click, not on the press: a finger landing on a row to scroll the list must not flip it, and a
      // click is what browsers accept as the user gesture that fullscreen needs.
      el.addEventListener('click', e => { e.preventDefault(); if (it.disabled) return; m.focus = i; this.activate(m, it, 1); });
      panel.appendChild(el);
    });
    if (m.foot) { const f = document.createElement('div'); f.className = 'foot'; f.innerHTML = m.foot; panel.appendChild(f); }
    this.menuEl.appendChild(panel);
    if (keep !== null) panel.scrollTop = keep;
    if (this.wantScroll) (panel.querySelector('.focus') as HTMLElement | null)?.scrollIntoView({ block: 'nearest' });
    this.wantScroll = false; this.rendered = m;
  }

  private activate(m: Menu, it: Item, dir: number) {
    void this.audio.unlock();
    if (it.kind === 'btn') { this.audio.sfx('ui_ok'); it.act?.(); return; }
    if (it.kind === 'toggle') { it.set!(!it.get!()); this.audio.sfx('ui_tick'); }
    else if (it.kind === 'slider') { const v = Math.min(it.max!, Math.max(it.min!, (it.get!() as number) + dir * it.step!)); it.set!(+(Math.round(v / it.step!) * it.step!).toFixed(4)); this.audio.sfx('ui_tick'); }
    else if (it.kind === 'key') { it.act?.(); }
    if (this.stack[this.stack.length - 1] === m) this.render();
  }

  /** Menu navigation from keyboard / gamepad. */
  handle(u: UiPress) {
    const m = this.stack[this.stack.length - 1];
    if (!m) return;
    if (this.input.captureKey) return;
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
    if (it && (u.left || u.right) && (it.kind === 'slider' || it.kind === 'toggle')) { this.activate(m, it, u.left ? -1 : 1); return; }
    if (u.confirm && it && !it.disabled) { this.activate(m, it, 1); return; }
    if (u.back || u.pause) { if (m.back) { this.audio.sfx('ui_back'); m.back(); } }
  }

  showTitle() {
    if (this.app.comparison) { this.closeAll(); this.showAtmosphereComparison(true); return; }
    this.stack.length = 0;
    const a = this.app, has = a.hasSave();
    const items: Item[] = [];
    if (has) items.push({ kind: 'btn', label: 'Continue', act: () => a.continueGame() });
    items.push({ kind: 'btn', label: 'New Game', act: () => { if (has) this.confirm('Start over?', 'This replaces your saved game. The old save cannot be brought back.', 'Start a new game', () => a.newGame()); else a.newGame(); } });
    items.push({ kind: 'btn', label: 'Options', act: () => this.showOptions() });
    items.push({ kind: 'btn', label: 'B4 atmosphere comparison', act: () => a.openAtmosphereComparison() });
    items.push({ kind: 'btn', label: 'Controls', act: () => this.showControls() });
    if (a.canFullscreen() && !a.isFullscreen()) items.push({ kind: 'btn', label: 'Fullscreen', act: () => { a.toggleFullscreen(); setTimeout(() => { if (this.menuOpen) this.showTitle(); }, 400); } });
    if (a.canQuit()) items.push({ kind: 'btn', label: 'Quit', act: () => a.quit() });
    const note = a.saveNote();
    this.push({
      title: '', items, cls: 'title', focus: 0,
      head: `<div class="logo"><div class="big title-font">Bon<em>3</em>D<i>/</i>R</div><div class="sub">The third one. You remember the first two. (Nobody does.)</div></div>`,
      foot: `${note ? esc(note) + '<br>' : ''}Opening-act slice v0.1 + B4 atmosphere candidate 1 &middot; ${esc(a.gfx.backend)}`,
    });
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
      { kind: 'btn', label: 'Controls', act: () => this.showControls() },
      { kind: 'btn', label: 'Options', act: () => this.showOptions() },
      { kind: 'btn', label: 'Restart from checkpoint', act: () => this.confirm('Back to the checkpoint?', 'You keep every bone, memory and collectible. You only lose your position.', 'Restart from checkpoint', () => a.restartCheckpoint()) },
    ];
    if (a.comparison) items.splice(2, 0, { kind: 'btn', label: 'Compare atmosphere / visit another area', act: () => this.showAtmosphereComparison(false) });
    if (g.sliceComplete) items.splice(2, 0, { kind: 'btn', label: 'Opening act results', act: () => { this.closeAll(); g.showComplete(); } });
    items.push({ kind: 'btn', label: 'Quit to title', act: () => this.confirm('Quit to title?', 'Progress is saved at checkpoints and pickups.', 'Quit to title', () => a.quitToTitle()) });
    this.push({ title: 'Paused', items, focus: 1, back: () => a.resume() });
  }

  showOptions() {
    const s = this.app.settings, ap = () => this.app.applySettings(), g = this.app.gfx;
    const sl = (label: string, key: keyof Settings, min: number, max: number, step: number, fmt?: (v: number) => string): Item =>
      ({ kind: 'slider', label, min, max, step, fmt, get: () => s[key] as number, set: v => { (s as any)[key] = v; ap(); } });
    const tg = (label: string, key: keyof Settings): Item => ({ kind: 'toggle', label, get: () => s[key] as boolean, set: v => { (s as any)[key] = v; ap(); } });
    const x = (v: number) => v.toFixed(1) + 'x';
    this.push({
      title: 'Options', focus: 0, back: () => this.pop(), items: [
        sl('Music', 'music', 0, 1, 0.1), sl('Sound effects', 'sfx', 0, 1, 0.1), sl('Dialogue blips', 'voice', 0, 1, 0.1),
        tg('B4 atmosphere (optional)', 'atmosphere'),
        { kind: 'text', label: 'Adds environmental sounds and motes. Sound effects volume mutes the added sounds. Music stays as set above.' },
        sl('Camera sensitivity', 'sens', 0.3, 2.5, 0.1, x), tg('Invert camera Y', 'invertY'), tg('Invert camera X', 'invertX'), tg('Camera follows movement', 'autoCam'), tg('Overhead camera when cornered', 'overheadCam'),
        sl('Camera distance', 'camDist', 3, 7, 0.5, v => v.toFixed(1) + ' m'), sl('Text speed', 'textSpeed', 0.5, 3, 0.25, x), sl('Screen shake', 'shake', 0, 1, 0.25),
        tg('Controller rumble', 'rumble'), sl('Touch control size', 'touchScale', 0.7, 1.5, 0.1, x),
        sl('Render scale', 'renderScale', 0.5, 1, 0.1), tg('Retro pixel mode', 'retro'), tg('Show frame rate', 'showFps'),
        ...(this.app.canFullscreen() ? [{ kind: 'toggle' as const, label: 'Fullscreen', get: () => this.app.isFullscreen(), set: () => { this.app.toggleFullscreen(); setTimeout(() => { if (this.menuOpen) this.render(); }, 350); } }] : []),
        { kind: 'text', label: '', html: `<b>Renderer:</b> ${esc(g.backend)} &middot; three.js r${esc(g.three)}<br><small>Adapter: ${esc(g.adapter)}${g.note ? '<br>' + esc(g.note) : ''}</small>` },
        { kind: 'btn', label: g.forcedWebGL ? 'Use WebGPU again (reloads)' : 'Test WebGL2 fallback (reloads)', act: () => this.app.reloadWith(!g.forcedWebGL) },
        { kind: 'btn', label: 'Back', act: () => this.pop() },
      ],
    });
  }

  showAtmosphereComparison(fromTitle: boolean) {
    const a = this.app, s = a.settings;
    const items: Item[] = [
      { kind: 'text', label: 'A temporary tour with the full traversal kit and friendly bosses. Your saved adventure stays separate. Move, jump, change shape and explore normally.' },
      { kind: 'toggle', label: 'Added atmosphere', get: () => s.atmosphere, set: v => { s.atmosphere = v; a.applySettings(); } },
      { kind: 'text', label: 'OFF compares the baseline. ON adds local sounds and motes. Resume or visit a place to hear the change; menus pause the added layer.' },
      { kind: 'slider', label: 'Music', min: 0, max: 1, step: 0.1, get: () => s.music, set: v => { s.music = v; a.applySettings(); } },
      { kind: 'slider', label: 'Sound effects + atmosphere', min: 0, max: 1, step: 0.1, get: () => s.sfx, set: v => { s.sfx = v; a.applySettings(); } },
    ];
    if (!fromTitle) items.push({ kind: 'btn', label: 'Resume at this spot', act: () => a.resume() });
    for (const site of COMPARISON_SITES) items.push({ kind: 'btn', label: site.label, act: () => a.visitAtmosphere(site.id) });
    items.push({ kind: 'btn', label: 'Controls', act: () => this.showControls() });
    if (!fromTitle) items.push({ kind: 'btn', label: 'Back', act: () => this.pop() });
    items.push({ kind: 'btn', label: 'Return to normal title', act: () => a.leaveAtmosphereComparison() });
    this.push({ title: 'B4 atmosphere comparison', items, focus: fromTitle ? 5 : 1,
      back: fromTitle ? undefined : () => this.pop(),
      foot: `Candidate 1 on design baseline 28221a2. Existing terrain. ${esc(a.gfx.backend)}.<br>Pause to switch atmosphere or revisit a place. Reload starts a fresh tour.` });
  }

  showControls() {
    const inp = this.input, s = this.app.settings;
    const pad: [string, string][] = [['Move', 'Left Stick / D-pad'], ['Camera', 'Right Stick'], ['Jump / extra jump / glide', 'A'], ['Interact / talk', 'B'], ['Pelvic Thrust', 'X'], ['Heart On', 'Y'], ['Stand up / fall to pieces', 'LB'], ['Rev / brake', 'RT'], ['Boss lock-on', 'LT (hold)'], ['Re-centre camera', 'R3'], ['Pause', 'Menu']];
    const touch: [string, string][] = [['Move', 'Left side: drag'], ['Camera', 'Right side: drag'], ['Jump / extra jump / glide', 'JUMP (hold to glide)'], ['Pelvic Thrust', 'POKE'], ['Rev / brake', 'REV (hold, release)'], ['Interact / talk', 'Green button'], ['Heart On', 'Heart button'], ['Stand up / fall to pieces', 'FORM'], ['Boss lock-on', 'LOCK (toggle)'], ['Pause', 'II']];
    const table = (rows: [string, string][]) => `<table class="keys">${rows.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')}</table>`;
    const items: Item[] = [];
    if (inp.device === 'pad') items.push({ kind: 'text', label: '', html: '<b>Controller</b>' + table(pad) });
    else if (inp.device === 'touch') items.push({ kind: 'text', label: '', html: '<b>Touch</b>' + table(touch) });
    else {
      items.push({ kind: 'text', label: '', html: '<b>Keyboard &amp; mouse</b> &middot; move: WASD / arrows &middot; camera: mouse (click the game to capture it) &middot; left click also pokes, right click holds lock-on. Select an action to rebind it.' });
      for (const a of ACTIONS) {
        items.push({
          kind: 'key', label: ACTION_NAMES[a], action: a, get: () => (inp.captureKey && this.rebinding === a ? 'press a key…' : s.bindings[a].map(prettyKey).join(' / ')),
          act: () => {
            this.rebinding = a; this.render();
            inp.captureKey = code => {
              this.rebinding = null;
              if (code !== 'Escape' || a === 'pause') {
                // whoever had this key gives it up; if that leaves them with nothing they take this action's old key (a swap),
                // so two actions never end up sharing one key
                const mine = s.bindings[a][0];
                for (const o of ACTIONS) if (o !== a && s.bindings[o].includes(code)) {
                  s.bindings[o] = s.bindings[o].filter(c => c !== code);
                  if (!s.bindings[o].length) s.bindings[o] = [mine && mine !== code ? mine : DEFAULT_BINDINGS[o].find(c => c !== code) ?? code];
                }
                s.bindings[a] = [code];
                this.app.applySettings();
              }
              this.render();
            };
          },
        });
      }
      items.push({ kind: 'btn', label: 'Reset keys to defaults', act: () => { s.bindings = JSON.parse(JSON.stringify(DEFAULT_BINDINGS)); this.app.applySettings(); this.render(); } });
      items.push({ kind: 'text', label: '', html: '<small>Controller and touch layouts are shown here when you use them.</small>' });
    }
    items.push({ kind: 'btn', label: 'Back', act: () => { inp.captureKey = null; this.pop(); } });
    this.push({ title: 'Controls', items, focus: 0, wide: true, back: () => { inp.captureKey = null; this.pop(); } });
  }
  private rebinding: Action | null = null;

  showLog(g: Game) {
    const eff = g.effectiveCaps(), st = g.stats();
    const bones = Object.values(BONES).filter(b => g.bones.has(b.id));
    const missing = ['Arms (both)', 'Skull'].concat(g.bones.has('legs') ? [] : ['Legs']).concat(g.bones.has('lumbar') ? [] : ['Lumbar Support']);
    const attached = (id: string) => (id === 'legs' ? g.player.form === 'upright' : true);
    let h = '<div class="log">';
    h += `<h3>THE BODY SO FAR</h3>` + bones.map(b => `<div class="e"><b>${esc(b.displayName)}</b><span class="tag">${b.core ? 'core bone' : 'attachment'}</span><span class="tag ${attached(b.id) ? '' : 'off'}">${attached(b.id) ? 'attached' : 'set down'}</span></div>`).join('');
    h += `<div class="e">Still missing: ${esc(missing.join(', '))}.</div>`;
    h += `<h3>MUSCLE MEMORY (what the bones remember)</h3>`;
    h += [...g.skills].map(id => SKILLS[id]).filter(Boolean).map(s => `<div class="e"><b>${esc(s.name)}</b><span class="tag ${eff.has(s.id) ? '' : 'off'}">${eff.has(s.id) ? 'usable now' : 'needs the other shape'}</span><br>${this.fmt(esc(s.how))}<small>${esc(s.history)}</small></div>`).join('') || '<div class="e">Nothing yet. The gut is working on it.</div>';
    h += `<h3>MEMORABILIA (what the world remembers)</h3>`;
    h += [...g.lore].map(id => LORE[id]).filter(Boolean).map(l => `<div class="e"><b>${esc(l.title)}</b><br>${esc(l.text)}</div>`).join('') || '<div class="e">Nothing found yet.</div>';
    h += `<h3>COLLECTED</h3><div class="e">Bone fragments ${st.fragments} / ${st.fragmentsTotal} &middot; Funny Bones ${st.funny} / ${st.funnyTotal} &middot; Friends won back ${st.bosses} / 3</div></div>`;
    this.push({ title: 'Bones & Memories', wide: true, top: true, focus: 1, back: () => this.pop(), items: [{ kind: 'text', label: '', html: h }, { kind: 'btn', label: 'Back', act: () => this.pop() }] });
  }

  showComplete(g: Game) {
    const st = g.stats(), mm = Math.floor(st.time / 60), ss = Math.floor(st.time % 60);
    const h = `<p style="text-align:center">The opening act of <b>Bon3D/R</b> is complete. Three friends remember you, which is three more than this morning.</p>
      <table class="keys"><tr><td>Friends won back</td><td>${st.bosses} / 3</td></tr><tr><td>Bone fragments</td><td>${st.fragments} / ${st.fragmentsTotal}</td></tr>
      <tr><td>Funny Bones</td><td>${st.funny} / ${st.funnyTotal}</td></tr><tr><td>Memorabilia</td><td>${st.memos} / ${st.memosTotal}</td></tr>
      <tr><td>Muscle Memories</td><td>${st.skills}</td></tr><tr><td>Time</td><td>${mm}:${String(ss).padStart(2, '0')}</td></tr></table>
      <p style="text-align:center;font-style:italic;opacity:.85">This slice ends here. The world past the gate is not built yet; that is a promise, not a level.</p>`;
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
