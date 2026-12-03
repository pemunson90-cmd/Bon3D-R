// One input layer for keyboard/mouse, Xbox-style gamepads and multi-touch (PDD §4.2, §8.1.1).
// Gameplay reads actions, never devices; prompts follow whichever device was used last.
import { SimInput, emptyInput } from '../sim/player';

export type Device = 'kbm' | 'pad' | 'touch';
export type Action = 'jump' | 'attack' | 'charge' | 'interact' | 'ability' | 'form' | 'lock' | 'pause' | 'recenter';
export const ACTIONS: Action[] = ['jump', 'attack', 'charge', 'interact', 'ability', 'form', 'lock', 'recenter', 'pause'];
export const ACTION_NAMES: Record<Action, string> = {
  jump: 'Jump / extra jump / glide', attack: 'Pelvic Thrust', charge: 'Rev / brake', interact: 'Interact / talk',
  ability: 'Heart On', form: 'Stand up / fall to pieces', lock: 'Boss lock-on', recenter: 'Re-centre camera', pause: 'Pause',
};
export type Bindings = Record<Action, string[]>;
export const DEFAULT_BINDINGS: Bindings = {
  jump: ['Space'], attack: ['KeyF'], charge: ['ShiftLeft', 'ShiftRight'], interact: ['KeyE'], ability: ['KeyQ'],
  // (no Ctrl here: with Ctrl held, W / S / D / P become browser shortcuts, and Ctrl+W closes the tab)
  form: ['KeyC'], lock: ['Tab'], recenter: ['KeyV'], pause: ['Escape', 'KeyP'],
};
const PAD: Record<Action, number> = { jump: 0, interact: 1, attack: 2, ability: 3, form: 4, lock: 6, charge: 7, pause: 9, recenter: 11 };
export const PAD_LABEL: Record<Action, string> = { jump: 'A', interact: 'B', attack: 'X', ability: 'Y', form: 'LB', lock: 'LT', charge: 'RT', pause: 'Menu', recenter: 'R3' };
const TOUCH_LABEL: Record<Action, string> = { jump: 'JUMP', interact: 'the green button', attack: 'POKE', ability: 'HEART', form: 'FORM', lock: 'LOCK', charge: 'REV', pause: 'II', recenter: 'CAM' };

export const prettyKey = (code: string): string =>
  code.replace(/^Key/, '').replace(/^Digit/, '').replace('ShiftLeft', 'Shift').replace('ShiftRight', 'R-Shift').replace('ControlLeft', 'Ctrl').replace('ControlRight', 'R-Ctrl')
    .replace('ArrowUp', 'Up').replace('ArrowDown', 'Down').replace('ArrowLeft', 'Left').replace('ArrowRight', 'Right').replace('Escape', 'Esc');

export interface UiPress { up: boolean; down: boolean; left: boolean; right: boolean; confirm: boolean; back: boolean; pause: boolean }

export class Input {
  device: Device = 'kbm';
  onDevice: ((d: Device) => void) | null = null;
  onPad: ((connected: boolean, id: string) => void) | null = null;
  bindings: Bindings = JSON.parse(JSON.stringify(DEFAULT_BINDINGS));
  moveX = 0; moveY = 0; lookX = 0; lookY = 0;
  held: Record<string, boolean> = {};
  lockToggle = false;
  rumbleOn = true;
  wantPointerLock = false;
  captureKey: ((code: string) => void) | null = null;
  menuOpen = false;
  /** Called once for every fresh controller button press (used to start sound: some browsers count it as a gesture). */
  onGesture: (() => void) | null = null;
  private padHad = false;      // a pad was being read last poll
  private viewportPadHold = false;
  private navHold = false;     // a menu has just opened: ignore a stick that is still held until it is let go
  private pressed = new Set<string>();
  private keys = new Set<string>();
  private mouseDX = 0; private mouseDY = 0;
  private ui: UiPress = { up: false, down: false, left: false, right: false, confirm: false, back: false, pause: false };
  private padPrev: boolean[] = []; private padNav = { x: 0, y: 0, t: 0 }; private padIndex = -1;
  private padMove = { x: 0, y: 0 }; private padLook = { x: 0, y: 0 };
  private touchMove = { x: 0, y: 0, id: -1, ox: 0, oy: 0 }; private touchLook = { id: -1, x: 0, y: 0, dx: 0, dy: 0 };
  private touchHeld: Record<string, boolean> = {};
  private touchPointers = new Map<string, Set<number>>();
  private canvas: HTMLElement;
  touchRoot: HTMLElement;
  private stickBase!: HTMLElement; private stickKnob!: HTMLElement;
  private btns: Record<string, HTMLElement> = {};

  constructor(canvas: HTMLElement, touchRoot: HTMLElement) {
    this.canvas = canvas; this.touchRoot = touchRoot;
    window.addEventListener('keydown', e => this.onKey(e, true));
    window.addEventListener('keyup', e => this.onKey(e, false));
    window.addEventListener('blur', () => this.releaseAll());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.releaseAll(); });
    const viewportChanged = () => {
      this.releaseAll(); this.clearPresses(); this.dropPad();
      this.lookX = this.lookY = 0;
      this.viewportPadHold = true;
    };
    window.addEventListener('resize', viewportChanged);
    window.visualViewport?.addEventListener('resize', viewportChanged);
    window.addEventListener('orientationchange', viewportChanged);
    // Mouse only. A finger tap on bare canvas also produces a synthesised mousedown a moment later; listening
    // for that used to flip the game to keyboard prompts, hide the touch controls and queue a poke.
    canvas.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') return;
      this.setDevice('kbm');
      const canLock = !!(canvas as any).requestPointerLock, locked = document.pointerLockElement === canvas;
      if (this.wantPointerLock && canLock && !locked) { try { (canvas as any).requestPointerLock(); } catch { /* ignore */ } }
      // the click that captures the mouse is not also a poke (it used to lunge the hero 2 m, sometimes off a ledge)
      if (e.button === 0) { if (locked || !this.wantPointerLock || !canLock) this.press('attack'); }
      else if (e.button === 2) this.held['m_lock'] = true; else if (e.button === 1) this.press('recenter');
      e.preventDefault();
    });
    window.addEventListener('pointerup', e => { if (e.pointerType === 'mouse' && e.button === 2) this.held['m_lock'] = false; });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('mousemove', e => {
      if (document.pointerLockElement === canvas) { this.mouseDX += e.movementX; this.mouseDY += e.movementY; }
    });
    window.addEventListener('gamepadconnected', e => { this.onPad?.(true, (e as GamepadEvent).gamepad.id); });
    window.addEventListener('gamepaddisconnected', e => { this.onPad?.(false, (e as GamepadEvent).gamepad.id); this.dropPad(); this.padHad = false; });
    this.buildTouch();
  }

  private setDevice(d: Device) {
    if (d === this.device) return;
    this.device = d;
    this.touchRoot.classList.toggle('on', d === 'touch');
    this.onDevice?.(d);
  }

  press(a: string) { this.pressed.add(a); }
  /** True once per press. */
  take(a: string): boolean { if (this.pressed.has(a)) { this.pressed.delete(a); return true; } return false; }
  clearPresses() { this.pressed.clear(); this.ui = { up: false, down: false, left: false, right: false, confirm: false, back: false, pause: false }; }
  isHeld(a: Action): boolean {
    if (this.touchHeld[a]) return true;
    if (this.held['pad_' + a]) return true;
    for (const c of this.bindings[a]) if (this.keys.has(c)) return true;
    return false;
  }
  get lock(): boolean { return this.isHeld('lock') || !!this.held['m_lock'] || this.lockToggle; }

  /** Forget everything a controller was holding (it was unplugged, ran flat or dropped off Bluetooth). */
  private dropPad() {
    for (const a of ACTIONS) this.held['pad_' + a] = false;
    this.padMove.x = this.padMove.y = this.padLook.x = this.padLook.y = 0;
    this.padPrev = []; this.padNav.x = this.padNav.y = 0; this.padIndex = -1;
  }
  /** A menu is opening: a stick or D-pad that is still held must not start walking through it. */
  holdNav() { this.navHold = true; }

  releaseAll() {
    this.navHold = true;
    this.touchLook.dx = this.touchLook.dy = 0;
    this.keys.clear(); this.held = {}; this.touchHeld = {}; this.touchPointers.clear();
    this.touchMove.id = -1; this.touchMove.x = this.touchMove.y = 0; this.touchLook.id = -1;
    this.moveX = this.moveY = 0; this.mouseDX = this.mouseDY = 0;
    this.stickBase.style.opacity = '0';
    for (const k in this.btns) this.btns[k].classList.remove('down');
    if (this.lockToggle) this.btns.lock?.classList.add('down');   // the toggle itself is still on
  }

  private onKey(e: KeyboardEvent, down: boolean) {
    const code = e.code;
    if (down && this.captureKey) {
      e.preventDefault();
      if (e.repeat) return;
      this.setDevice('kbm');
      const cb = this.captureKey; this.captureKey = null; this.clearPresses(); cb(code); return;
    }
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) e.preventDefault();
    if (this.menuOpen && ['Enter', 'NumpadEnter', 'Backspace'].includes(code)) e.preventDefault();
    if (down) {
      this.setDevice('kbm');
      if (this.menuOpen && code === 'Tab') { if (e.shiftKey) this.ui.up = true; else this.ui.down = true; return; }
      if (e.repeat) {
        if (code === 'ArrowUp' || code === 'KeyW') this.ui.up = true; if (code === 'ArrowDown' || code === 'KeyS') this.ui.down = true;
        if (code === 'ArrowLeft' || code === 'KeyA') this.ui.left = true; if (code === 'ArrowRight' || code === 'KeyD') this.ui.right = true;
        return;
      }
      if (!this.menuOpen) {
        this.keys.add(code);
        for (const a of ACTIONS) if (this.bindings[a].includes(code)) this.pressed.add(a);
      }
      if (code === 'ArrowUp' || code === 'KeyW') this.ui.up = true; if (code === 'ArrowDown' || code === 'KeyS') this.ui.down = true;
      if (code === 'ArrowLeft' || code === 'KeyA') this.ui.left = true; if (code === 'ArrowRight' || code === 'KeyD') this.ui.right = true;
      if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space') this.ui.confirm = true;
      if (code === 'Escape' || code === 'Backspace') this.ui.back = true;
      if (this.bindings.pause.includes(code)) this.ui.pause = true;
    } else this.keys.delete(code);
  }

  /** Per-frame polling: gamepad state, stick values, look deltas. */
  poll(dt: number, sens: number) {
    // gamepad
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let gp: Gamepad | null = null;
    if (this.padIndex >= 0 && pads[this.padIndex] && pads[this.padIndex]!.connected !== false) gp = pads[this.padIndex];
    else { this.padIndex = -1; for (let i = 0; i < pads.length; i++) if (pads[i] && pads[i]!.connected) { gp = pads[i]; this.padIndex = i; break; } }
    // A fold can leave a live controller held. Require neutral before accepting
    // it again instead of reintroducing the interrupted gesture on the next poll.
    if (this.viewportPadHold) {
      if (!gp || (gp.axes.every(a => Math.abs(a) < 0.2) && gp.buttons.every(b => !b.pressed && b.value <= 0.4))) this.viewportPadHold = false;
      else { this.dropPad(); gp = null; }
    }
    this.padMove.x = this.padMove.y = this.padLook.x = this.padLook.y = 0;
    // a pad that has gone, with or without a disconnect event, must not leave its buttons held
    if (!gp && this.padHad) this.dropPad();
    this.padHad = !!gp;
    if (gp) {
      const dz = (x: number, y: number): [number, number] => { const m = Math.hypot(x, y); if (m < 0.2) return [0, 0]; const k = Math.min(1, (m - 0.2) / 0.75) / m; return [x * k, y * k]; };
      const [mx, my] = dz(gp.axes[0] ?? 0, gp.axes[1] ?? 0), [lx, ly] = dz(gp.axes[2] ?? 0, gp.axes[3] ?? 0);
      const b = (i: number) => !!gp!.buttons[i] && (gp!.buttons[i].pressed || gp!.buttons[i].value > 0.4);
      let active = Math.abs(mx) + Math.abs(my) + Math.abs(lx) + Math.abs(ly) > 0.05;
      let fresh = false;
      for (let i = 0; i < gp.buttons.length; i++) if (b(i) && !this.padPrev[i]) fresh = true;
      const dU = b(12), dD = b(13), dL = b(14), dR = b(15);
      this.padMove.x = mx + (dR ? 1 : 0) - (dL ? 1 : 0); this.padMove.y = -my + (dU ? 1 : 0) - (dD ? 1 : 0);
      this.padLook.x = lx; this.padLook.y = ly;
      for (const a of ACTIONS) {
        const now = b(PAD[a]), was = !!this.padPrev[PAD[a]];
        this.held['pad_' + a] = now;
        if (now && !was) { this.pressed.add(a); active = true; if (a === 'jump') this.ui.confirm = true; if (a === 'interact') this.ui.back = true; if (a === 'pause') this.ui.pause = true; }
      }
      // menu navigation with repeat
      const nx = Math.abs(this.padMove.x) > 0.55 ? Math.sign(this.padMove.x) : 0, ny = Math.abs(this.padMove.y) > 0.55 ? Math.sign(this.padMove.y) : 0;
      if (this.navHold) { if (!nx && !ny) this.navHold = false; this.padNav.x = nx; this.padNav.y = ny; this.padNav.t = 0.36; }
      else if (nx !== this.padNav.x || ny !== this.padNav.y) { this.padNav.x = nx; this.padNav.y = ny; this.padNav.t = 0.36; this.navPulse(nx, ny); }
      else if (nx || ny) { this.padNav.t -= dt; if (this.padNav.t <= 0) { this.padNav.t = 0.12; this.navPulse(nx, ny); } }
      for (let i = 0; i < gp.buttons.length; i++) this.padPrev[i] = b(i);
      if (fresh) { active = true; this.onGesture?.(); }
      if (active) this.setDevice('pad');
    }
    // keyboard move
    let kx = 0, ky = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kx -= 1; if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) ky += 1; if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) ky -= 1;
    const km = Math.hypot(kx, ky); if (km > 1) { kx /= km; ky /= km; }
    let x = kx + this.padMove.x + this.touchMove.x, y = ky + this.padMove.y + this.touchMove.y;
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    this.moveX = x; this.moveY = y;
    // look
    this.lookX = this.mouseDX * 0.0024 * sens + this.padLook.x * dt * 2.7 * sens + this.touchLook.dx * 0.0062 * sens;
    this.lookY = this.mouseDY * 0.0024 * sens + this.padLook.y * dt * 1.9 * sens + this.touchLook.dy * 0.0062 * sens;
    this.mouseDX = this.mouseDY = 0; this.touchLook.dx = this.touchLook.dy = 0;
  }
  private navPulse(nx: number, ny: number) { if (nx < 0) this.ui.left = true; if (nx > 0) this.ui.right = true; if (ny > 0) this.ui.up = true; if (ny < 0) this.ui.down = true; }

  /** Menu presses since the last call. */
  takeUi(): UiPress { const u = this.ui; this.ui = { up: false, down: false, left: false, right: false, confirm: false, back: false, pause: false }; return u; }

  /** Build the simulation input for one fixed step. Edge presses are consumed here. */
  sim(fx: number, fz: number): SimInput {
    const s = emptyInput();
    // right vector for forward (fx, fz) is (-fz, fx)
    s.mx = fx * this.moveY - fz * this.moveX; s.mz = fz * this.moveY + fx * this.moveX;
    s.jump = this.take('jump'); s.jumpHeld = this.isHeld('jump');
    s.attack = this.take('attack'); s.charge = this.isHeld('charge'); this.take('charge');
    s.interact = this.take('interact'); s.ability = this.take('ability'); s.form = this.take('form');
    s.railX = this.moveX; s.menuY = this.moveY;
    this.take('lock');   // lock is read as a hold. Re-centre is NOT taken here: the camera takes it after the step.
    return s;
  }

  rumble(strength: number, ms = 160) {
    if (!this.rumbleOn) return;
    if (this.device === 'touch') { try { navigator.vibrate?.(Math.min(45, ms * strength)); } catch { /* unsupported */ } return; }
    if (this.device !== 'pad' || this.padIndex < 0) return;
    const gp = navigator.getGamepads?.()[this.padIndex] as any;
    try { gp?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, strength), weakMagnitude: Math.min(1, strength * 0.7) }); } catch { /* unsupported */ }
  }

  label(a: Action): string {
    if (this.device === 'pad') return PAD_LABEL[a];
    if (this.device === 'touch') return TOUCH_LABEL[a];
    if (a === 'attack') return prettyKey(this.bindings.attack[0]) + ' / Click';
    return prettyKey(this.bindings[a][0]);
  }
  /** Replaces {jump}-style tokens with the label for the active device. */
  tokens(text: string): string {
    return text.replace(/\{(\w+)\}/g, (_, k: string) => {
      if (k === 'move') return this.device === 'pad' ? 'Left Stick' : this.device === 'touch' ? 'the left stick' : 'WASD';
      if (k === 'look') return this.device === 'pad' ? 'Right Stick' : this.device === 'touch' ? 'a drag on the right side' : 'the mouse';
      return (ACTIONS as string[]).includes(k) ? `[${this.label(k as Action)}]` : k;
    });
  }

  // ───────────────────────── touch ─────────────────────────
  private buildTouch() {
    const root = this.touchRoot;
    const el = (cls: string, html = ''): HTMLElement => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; root.appendChild(d); return d; };
    const moveZone = el('t-zone t-move'), lookZone = el('t-zone t-look');
    this.stickBase = el('t-stick'); this.stickKnob = document.createElement('div'); this.stickKnob.className = 't-knob'; this.stickBase.appendChild(this.stickKnob);
    const R = () => 62 * (parseFloat(getComputedStyle(root).getPropertyValue('--ts')) || 1);
    moveZone.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
      this.setDevice('touch'); e.preventDefault();
      if (this.touchMove.id !== -1) return;
      this.touchMove.id = e.pointerId; this.touchMove.ox = e.clientX; this.touchMove.oy = e.clientY;
      try { moveZone.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      this.stickBase.style.left = e.clientX + 'px'; this.stickBase.style.top = e.clientY + 'px'; this.stickBase.style.opacity = '1';
      this.stickKnob.style.transform = 'translate(-50%,-50%)';
    });
    moveZone.addEventListener('pointermove', e => {
      if (e.pointerId !== this.touchMove.id) return;
      let dx = e.clientX - this.touchMove.ox, dy = e.clientY - this.touchMove.oy; const r = R(), m = Math.hypot(dx, dy);
      if (m > r) { dx *= r / m; dy *= r / m; }
      const mag = Math.hypot(dx, dy) / r, dead = 0.12;
      const k = mag < dead ? 0 : (mag - dead) / (1 - dead) / (mag || 1);
      this.touchMove.x = dx / r * k; this.touchMove.y = -dy / r * k;
      this.stickKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    });
    const endMove = (e: PointerEvent) => { if (e.pointerId !== this.touchMove.id) return; this.touchMove.id = -1; this.touchMove.x = this.touchMove.y = 0; this.stickBase.style.opacity = '0'; };
    moveZone.addEventListener('pointerup', endMove); moveZone.addEventListener('pointercancel', endMove);
    moveZone.addEventListener('lostpointercapture', endMove);
    lookZone.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch' && e.pointerType !== 'pen') return;
      this.setDevice('touch'); e.preventDefault();
      if (this.touchLook.id !== -1) return;
      this.touchLook.id = e.pointerId; this.touchLook.x = e.clientX; this.touchLook.y = e.clientY;
      try { lookZone.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    });
    lookZone.addEventListener('pointermove', e => {
      if (e.pointerId !== this.touchLook.id) return;
      this.touchLook.dx += e.clientX - this.touchLook.x; this.touchLook.dy += e.clientY - this.touchLook.y; this.touchLook.x = e.clientX; this.touchLook.y = e.clientY;
    });
    const endLook = (e: PointerEvent) => { if (e.pointerId === this.touchLook.id) this.touchLook.id = -1; };
    lookZone.addEventListener('pointerup', endLook); lookZone.addEventListener('pointercancel', endLook);
    lookZone.addEventListener('lostpointercapture', endLook);

    const button = (a: string, cls: string, text: string, toggle = false) => {
      const b = el('t-btn ' + cls, `<span>${text}</span>`); this.btns[a] = b;
      b.addEventListener('pointerdown', e => {
        e.preventDefault(); e.stopPropagation(); this.setDevice('touch');
        try { b.setPointerCapture(e.pointerId); } catch { /* ignore */ }
        if (toggle) { this.lockToggle = !this.lockToggle; b.classList.toggle('down', this.lockToggle); return; }
        const pointers = this.touchPointers.get(a) ?? new Set<number>();
        pointers.add(e.pointerId); this.touchPointers.set(a, pointers);
        this.touchHeld[a] = true; this.pressed.add(a); b.classList.add('down');
        if (a === 'pause') this.ui.pause = true;
      });
      const up = (e: PointerEvent) => {
        e.preventDefault(); if (toggle) return;
        const pointers = this.touchPointers.get(a);
        if (!pointers?.delete(e.pointerId) || pointers.size) return;
        this.touchHeld[a] = false; b.classList.remove('down');
      };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up as any);
      b.addEventListener('contextmenu', e => e.preventDefault());
    };
    button('jump', 'b-jump', 'JUMP'); button('attack', 'b-attack', 'POKE'); button('charge', 'b-charge', 'REV');
    button('interact', 'b-interact', 'ACT'); button('ability', 'b-ability', '&#9829;'); button('form', 'b-form', 'FORM');
    button('lock', 'b-lock', 'LOCK', true); button('pause', 'b-pause', 'II'); button('recenter', 'b-cam', 'CAM');
    // any touch anywhere switches prompts to touch
    window.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') this.setDevice('touch'); }, { capture: true });
    window.addEventListener('mousemove', e => { if (this.device === 'touch' && (Math.abs(e.movementX) + Math.abs(e.movementY) > 6) && (e as any).sourceCapabilities?.firesTouchEvents === false) this.setDevice('kbm'); });
  }

  /** Show only the touch buttons that currently do something. */
  setTouchVisible(v: Partial<Record<string, boolean>>, labels: Partial<Record<string, string>> = {}) {
    for (const k in v) {
      const b = this.btns[k];
      if (b) b.style.display = v[k] ? '' : 'none';
      if (!v[k]) { this.touchPointers.delete(k); this.touchHeld[k] = false; }
    }
    for (const k in labels) { const el = this.btns[k]?.firstElementChild; if (el && el.textContent !== labels[k]) el.textContent = labels[k]!; }
    this.btns.lock?.classList.toggle('down', this.lockToggle);
  }

  setAttackReady(fraction: number, queued: boolean, label = 'POKE') {
    const button = this.btns.attack;
    button.style.setProperty('--poke-ready', String(fraction));
    button.classList.toggle('cooling', fraction < 1);
    const name = label[0] + label.slice(1).toLowerCase();
    button.setAttribute('aria-label', queued ? `${name} queued` : fraction >= 1 ? `${name} ready` : `${name} recovering`);
  }
}
