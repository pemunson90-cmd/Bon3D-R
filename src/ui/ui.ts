// DOM user interface: HUD, dialogue, acquisition card, menus, options, log, completion (PDD §6).
import { Game } from '../sim/game';
import { Input, Action, ACTIONS, ACTION_NAMES, DEFAULT_BINDINGS, prettyKey, UiPress } from '../input/input';
import { AudioSys } from '../audio/audio';
import { Settings } from './settings';
import { BONES, SKILLS, LORE } from '../data/defs';
import { GfxInfo } from '../render/renderer';

export interface App {
  settings: Settings;
  gfx: GfxInfo;
  hasSave(): boolean;
  saveNote(): string;
  newGame(): void; continueGame(): void; resume(): void; quitToTitle(): void; restartCheckpoint(): void;
  applySettings(): void; reloadWith(forceGL: boolean): void; canQuit(): boolean; quit(): void;
  fps(): number;
  canFullscreen(): boolean; isFullscreen(): boolean; toggleFullscreen(): void;
}

interface Item {
  kind: 'btn' | 'slider' | 'toggle' | 'text' | 'key';
  label: string; html?: string; disabled?: boolean;
  act?: () => void; get?: () => number | boolean | string; set?: (v: any) => void;
  min?: number; max?: number; step?: number; fmt?: (v: number) => string; action?: Action;
}
interface Menu { title: string; items: Item[]; back?: () => void; cls?: string; wide?: boolean; focus: number; foot?: string; head?: string }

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
  private dlg: HTMLElement; private dlgWho: HTMLElement; private dlgText: HTMLElement; private dlgMore: HTMLElement; private portrait: HTMLCanvasElement;
  private card: HTMLElement; private menuEl: HTMLElement; private notice: HTMLElement; private rotate: HTMLElement;
  private stack: Menu[] = [];
  private lastRibs = ''; private lastShown = -1; private lastLine: unknown = null; private lastCard: unknown = null; private zoneT = 0;
  private hints: { el: HTMLElement; raw: string; t: number }[] = [];
  private lastHealth = -1; private bossKey = ''; private forkKey = ''; private promptKey = '';

  constructor(root: HTMLElement, private input: Input, private audio: AudioSys, private app: App) {
    this.root = root;
    const mk = (cls: string, parent: HTMLElement = root, tag = 'div'): HTMLElement => { const e = document.createElement(tag); e.className = cls; parent.appendChild(e); return e; };
    this.hud = mk(''); this.hud.id = 'hud';
    const tl = mk('hud-tl', this.hud);
    this.ribs = mk('ribs', tl); this.frag = mk('counter', tl); this.funny = mk('counter gold', tl); this.shape = mk('shape hide', tl); this.wing = mk('wing hide', tl);
    this.wing.innerHTML = '<span>WING</span><div class="bar"><i></i></div><span class="pip"></span>'; this.wingBar = this.wing.querySelector('i')!;
    this.tr = mk('hud-tr', this.hud);
    this.boss = mk('boss hide', this.hud); this.zone = mk('zone title-font', this.hud); this.toasts = mk('toasts', this.hud);
    this.prompt = mk('prompt hide', this.hud); this.fork = mk('fork hide', this.hud);
    this.caption = mk('caption title-font', root); this.skip = mk('skiphint click hide', root);
    this.skip.addEventListener('pointerdown', e => { e.preventDefault(); this.input.press('jump'); });
    this.fade = mk('', root); this.fade.id = 'fade'; this.flashEl = mk('', root); this.flashEl.id = 'flash';
    this.dlg = mk('click hide', root); this.dlg.id = 'dialogue';
    this.portrait = document.createElement('canvas'); this.portrait.width = this.portrait.height = 32; this.dlg.appendChild(this.portrait);
    const body = mk('', this.dlg); body.style.flex = '1';
    this.dlgWho = mk('who', body); this.dlgText = mk('text', body); this.dlgMore = mk('more', this.dlg);
    this.dlg.addEventListener('pointerdown', e => { e.preventDefault(); this.input.press('interact'); });
    this.card = mk('click hide', root); this.card.id = 'card';
    this.card.addEventListener('pointerdown', e => { e.preventDefault(); this.input.press('jump'); });
    this.menuEl = mk('hide', root); this.menuEl.id = 'menu';
    this.notice = mk('hide', root); this.notice.id = 'notice';
    this.rotate = mk('hide', root); this.rotate.id = 'rotate'; this.rotate.textContent = 'Tip: landscape gives you more room.';
  }

  get menuOpen(): boolean { return this.stack.length > 0; }

  // ───────────────────────── HUD ─────────────────────────
  setHudVisible(v: boolean) { this.hud.classList.toggle('hide', !v); }
  setFade(on: boolean) { this.fade.style.opacity = on ? '1' : '0'; }
  flash() { this.flashEl.style.transition = 'none'; this.flashEl.style.opacity = '0.85'; requestAnimationFrame(() => { this.flashEl.style.transition = 'opacity .5s'; this.flashEl.style.opacity = '0'; }); }
  setCaption(text: string) { if (text) { this.caption.textContent = text; this.caption.classList.add('on'); } else this.caption.classList.remove('on'); }
  setNotice(text: string, onClick?: () => void) {
    this.notice.classList.toggle('hide', !text); this.notice.textContent = text;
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
  refreshLabels() { for (const h of this.hints) h.el.innerHTML = this.fmt(h.raw); this.promptKey = ''; this.shapeKey = '?'; this.lastCard = null; if (this.menuOpen) this.render(); }

  update(g: Game, dt: number, inGame: boolean) {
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
      this.promptKey = pk; this.prompt.classList.toggle('hide', !pr);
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
      if (line !== this.lastLine) { this.lastLine = line; this.lastShown = -1; this.dlgWho.textContent = line.who; this.dlgWho.style.display = line.who ? '' : 'none'; drawPortrait(this.portrait, line.who); }
      const n = Math.floor(d.shown);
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
  private push(m: Menu) { this.stack.push(m); this.fixFocus(m, 1); this.render(); this.audio.sfx('ui_ok'); }
  pop() { this.stack.pop(); this.render(); }
  closeAll() { this.stack.length = 0; this.render(); }
  private fixFocus(m: Menu, dir: number) {
    const n = m.items.length; if (!n) return;
    for (let k = 0; k < n; k++) { const it = m.items[(m.focus + n) % n]; if (it.kind !== 'text' && !it.disabled) { m.focus = (m.focus + n) % n; return; } m.focus += dir; }
  }

  private render() {
    const m = this.stack[this.stack.length - 1];
    this.menuEl.classList.toggle('hide', !m);
    this.input.touchRoot.classList.toggle('off-play', !!m);
    if (!m) { this.menuEl.innerHTML = ''; return; }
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
        const setFrom = (e: PointerEvent) => { const r = tr.getBoundingClientRect(); const k = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); const raw = it.min! + k * (it.max! - it.min!); it.set!(Math.round(raw / it.step!) * it.step!); m.focus = i; this.render(); };
        tr.addEventListener('pointerdown', e => { e.stopPropagation(); setFrom(e); });
      } else if (it.kind === 'toggle') el.innerHTML = `<span>${esc(it.label)}</span><span class="val">${it.get!() ? 'ON' : 'OFF'}</span>`;
      else if (it.kind === 'key') el.innerHTML = `<span>${esc(it.label)}</span><span class="val">${esc(String(it.get!()))}</span>`;
      el.addEventListener('pointerdown', e => { e.preventDefault(); if (it.disabled) return; m.focus = i; this.activate(m, it, 1); });
      panel.appendChild(el);
    });
    if (m.foot) { const f = document.createElement('div'); f.className = 'foot'; f.innerHTML = m.foot; panel.appendChild(f); }
    this.menuEl.appendChild(panel);
    const fo = panel.querySelector('.focus') as HTMLElement | null;
    fo?.scrollIntoView({ block: 'nearest' });
  }

  private activate(m: Menu, it: Item, dir: number) {
    void this.audio.unlock();
    if (it.kind === 'btn') { this.audio.sfx('ui_ok'); it.act?.(); return; }
    if (it.kind === 'toggle') { it.set!(!it.get!()); this.audio.sfx('ui_tick'); }
    else if (it.kind === 'slider') { const v = Math.min(it.max!, Math.max(it.min!, (it.get!() as number) + dir * it.step!)); it.set!(Math.round(v / it.step!) * it.step!); this.audio.sfx('ui_tick'); }
    else if (it.kind === 'key') { it.act?.(); }
    if (this.stack[this.stack.length - 1] === m) this.render();
  }

  /** Menu navigation from keyboard / gamepad. */
  handle(u: UiPress) {
    const m = this.stack[this.stack.length - 1];
    if (!m) return;
    if (this.input.captureKey) return;
    if (u.up || u.down) { m.focus += u.up ? -1 : 1; this.fixFocus(m, u.up ? -1 : 1); this.audio.sfx('ui_tick'); this.render(); return; }
    const it = m.items[m.focus];
    if (it && (u.left || u.right) && (it.kind === 'slider' || it.kind === 'toggle')) { this.activate(m, it, u.left ? -1 : 1); return; }
    if (u.confirm && it && !it.disabled) { this.activate(m, it, 1); return; }
    if (u.back || u.pause) { if (m.back) { this.audio.sfx('ui_back'); m.back(); } }
  }

  showTitle() {
    this.stack.length = 0;
    const a = this.app, has = a.hasSave();
    const items: Item[] = [];
    if (has) items.push({ kind: 'btn', label: 'Continue', act: () => a.continueGame() });
    items.push({ kind: 'btn', label: 'New Game', act: () => { if (has) this.confirm('Start over?', 'This replaces your saved game. The old save cannot be brought back.', 'Start a new game', () => a.newGame()); else a.newGame(); } });
    items.push({ kind: 'btn', label: 'Options', act: () => this.showOptions() });
    items.push({ kind: 'btn', label: 'Controls', act: () => this.showControls() });
    if (a.canFullscreen() && !a.isFullscreen()) items.push({ kind: 'btn', label: 'Fullscreen', act: () => { a.toggleFullscreen(); setTimeout(() => { if (this.menuOpen) this.showTitle(); }, 400); } });
    if (a.canQuit()) items.push({ kind: 'btn', label: 'Quit', act: () => a.quit() });
    const note = a.saveNote();
    this.push({
      title: '', items, cls: 'title', focus: 0,
      head: `<div class="logo"><div class="big title-font">Bon<em>3</em>D<i>/</i>R</div><div class="sub">The third one. You remember the first two. (Nobody does.)</div></div>`,
      foot: `${note ? esc(note) + '<br>' : ''}Opening-act slice v0.1 &middot; ${esc(a.gfx.backend)}`,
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
        sl('Camera sensitivity', 'sens', 0.3, 2.5, 0.1, x), tg('Invert camera Y', 'invertY'), tg('Invert camera X', 'invertX'), tg('Camera follows movement', 'autoCam'),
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
                for (const o of ACTIONS) if (o !== a) s.bindings[o] = s.bindings[o].filter(c => c !== code);
                for (const o of ACTIONS) if (!s.bindings[o].length) s.bindings[o] = [...DEFAULT_BINDINGS[o]].filter(c => c !== code).length ? [...DEFAULT_BINDINGS[o]].filter(c => c !== code) : [...DEFAULT_BINDINGS[o]];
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
    this.push({ title: 'Bones & Memories', wide: true, focus: 1, back: () => this.pop(), items: [{ kind: 'text', label: '', html: h }, { kind: 'btn', label: 'Back', act: () => this.pop() }] });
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

// ───────────────────────── tiny code-drawn portraits ─────────────────────────
function drawPortrait(cv: HTMLCanvasElement, who: string) {
  const c = cv.getContext('2d')!; c.clearRect(0, 0, 32, 32);
  const r = (col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  const circ = (col: string, x: number, y: number, rad: number) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, rad, 0, 6.3); c.fill(); };
  r('#241a2c', 0, 0, 32, 32);
  switch (who) {
    case 'Francis': r('#86a85f', 8, 9, 16, 17); r('#1c1a22', 7, 6, 18, 5); r('#4a6a9a', 8, 2, 16, 5); r('#e6e6e6', 8, 5, 16, 1); r('#5d7a40', 8, 12, 16, 3); r('#ffe27a', 11, 15, 3, 2); r('#ffe27a', 18, 15, 3, 2); r('#1c1a22', 12, 21, 8, 1); r('#9aa0a8', 5, 16, 3, 3); r('#9aa0a8', 24, 16, 3, 3); r('#3a4a6a', 6, 26, 20, 6); break;
    case 'Nose Fur Alpha 2': circ('#6f6c98', 16, 17, 10); c.fillStyle = '#b26c3c'; c.beginPath(); c.moveTo(7, 12); c.lineTo(5, 1); c.lineTo(13, 9); c.fill(); c.beginPath(); c.moveTo(25, 12); c.lineTo(27, 1); c.lineTo(19, 9); c.fill();
      r('#ff4a4a', 9, 14, 14, 3); r('#3d3b5c', 14, 20, 4, 3); c.strokeStyle = '#e6dcc0'; c.lineWidth = 1; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(16, 23); c.lineTo(16 + i * 3, 30); c.stroke(); } break;
    case 'Lilith': circ('#3a1232', 16, 14, 12); r('#3a1232', 5, 14, 22, 18); circ('#cba9dc', 16, 17, 8); r('#3a1232', 8, 8, 16, 4); c.fillStyle = '#1c1418'; c.beginPath(); c.moveTo(8, 8); c.lineTo(5, 0); c.lineTo(12, 6); c.fill(); c.beginPath(); c.moveTo(24, 8); c.lineTo(27, 0); c.lineTo(20, 6); c.fill();
      r('#ffc04a', 11, 16, 3, 2); r('#ffc04a', 18, 16, 3, 2); r('#1c0818', 10, 14, 5, 1); r('#1c0818', 17, 14, 5, 1); r('#7a1a30', 14, 22, 6, 1); r('#7a1a30', 19, 21, 2, 1); r('#8a2d46', 8, 27, 16, 5); break;
    case 'You': c.strokeStyle = '#e9e2c8'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(16, 14 + i * 4, 9 - Math.abs(i - 1.5), 2, 0, 0, 6.3); c.stroke(); } r('#e9e2c8', 15, 11, 2, 17);
      c.fillStyle = '#e2aa3f'; c.font = 'bold 10px Georgia, serif'; c.textAlign = 'center'; c.fillText('?', 16, 9); break;
    case 'The Custodian': circ('#7f9a84', 16, 18, 9); r('#4a5a7a', 7, 6, 18, 6); r('#4a5a7a', 7, 11, 22, 2); r('#ffe27a', 11, 17, 3, 3); r('#ffe27a', 18, 17, 3, 3); r('#56705c', 12, 23, 8, 1); c.fillStyle = '#7f9a84'; c.beginPath(); c.moveTo(7, 16); c.lineTo(1, 12); c.lineTo(7, 21); c.fill(); c.beginPath(); c.moveTo(25, 16); c.lineTo(31, 12); c.lineTo(25, 21); c.fill(); break;
    case 'Mortimer': circ('#e8eef2', 16, 14, 10); r('#e8eef2', 6, 14, 20, 16); circ('#17121c', 12, 14, 2.4); circ('#17121c', 20, 14, 2.4); c.fillStyle = '#17121c'; c.beginPath(); c.ellipse(16, 21, 2.5, 3.5, 0, 0, 6.3); c.fill(); r('#4a3524', 6, 3, 20, 3); r('#4a3524', 10, 0, 12, 4); break;
    case 'Barb': circ('#d9a441', 16, 6, 5); circ('#8fae7a', 16, 16, 9); r('#f2f2d0', 11, 14, 3, 3); r('#f2f2d0', 18, 14, 3, 3); r('#17121c', 12, 15, 1, 1); r('#17121c', 19, 15, 1, 1); r('#4a1f2e', 12, 21, 8, 1); r('#d98aa4', 6, 26, 20, 6); r('#f2ead8', 11, 26, 10, 6); break;
    case 'Gourdon': circ('#e8862a', 16, 18, 11); r('#a02a2a', 8, 4, 16, 5); r('#1c1a22', 8, 8, 20, 2); c.fillStyle = '#ffe27a'; c.beginPath(); c.moveTo(10, 18); c.lineTo(12, 14); c.lineTo(14, 18); c.fill(); c.beginPath(); c.moveTo(18, 18); c.lineTo(20, 14); c.lineTo(22, 18); c.fill(); r('#ffe27a', 11, 22, 10, 2); r('#4f6a2a', 15, 1, 2, 3); break;
    case 'Count Overdraft': r('#2a1830', 2, 20, 28, 12); circ('#d8dce6', 16, 15, 9); c.fillStyle = '#16141c'; c.beginPath(); c.moveTo(7, 12); c.lineTo(16, 16); c.lineTo(25, 12); c.lineTo(25, 5); c.lineTo(7, 5); c.fill(); r('#ff5a5a', 11, 16, 3, 2); r('#ff5a5a', 18, 16, 3, 2); r('#7a1a2a', 13, 22, 6, 1); r('#a02a2a', 13, 27, 6, 5); break;
    default: r('#c9bd98', 6, 6, 20, 20); r('#8a7a50', 6, 6, 20, 2); r('#8a7a50', 6, 24, 20, 2); for (let i = 0; i < 4; i++) r('#5a4a30', 9, 11 + i * 3, 14 - (i % 2) * 4, 1);
  }
}
