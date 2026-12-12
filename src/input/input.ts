// One input layer for keyboard/mouse, Xbox-style gamepads and multi-touch (PDD §4.2, §8.1.1).
// Gameplay reads actions, never devices; prompts follow whichever device was used last.
import { SimInput, emptyInput } from '../sim/player';
import type { CombatResult } from '../sim/combat-feedback';

export type Device = 'kbm' | 'pad' | 'touch';
export type Action = 'jump' | 'attack' | 'charge' | 'interact' | 'ability' | 'form' | 'lock' | 'pause' | 'recenter';
export const ACTIONS: Action[] = ['jump', 'attack', 'charge', 'interact', 'ability', 'form', 'lock', 'recenter', 'pause'];
export const ACTION_NAMES: Record<Action, string> = {
  jump: 'Jump / extra jump / glide', attack: 'Attack / Poke / form moves', charge: 'Rev / brake', interact: 'Interact / talk',
  ability: 'Heart On', form: 'Stand up / fall to pieces', lock: 'Boss view lock', recenter: 'Re-centre camera', pause: 'Pause',
};
export type Bindings = Record<Action, string[]>;
export const DEFAULT_BINDINGS: Bindings = {
  jump: ['Space'], attack: ['KeyF'], charge: ['ShiftLeft', 'ShiftRight'], interact: ['KeyE'], ability: ['KeyQ'],
  // (no Ctrl here: with Ctrl held, W / S / D / P become browser shortcuts, and Ctrl+W closes the tab)
  form: ['KeyC'], lock: ['Tab'], recenter: ['KeyV'], pause: ['Escape', 'KeyP'],
};
/** Controller buttons by standard-mapping index, named as on an Xbox pad. */
export const PAD_BUTTON_NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'L3', 'R3', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right', 'Guide'];
export const padButtonName = (i: number): string => PAD_BUTTON_NAMES[i] ?? `Button ${i}`;
export type PadBindings = Record<Action, number>;
export const DEFAULT_PAD: PadBindings = { jump: 0, interact: 1, attack: 2, ability: 3, form: 4, lock: 6, charge: 7, pause: 9, recenter: 11 };
/** Buttons an action can be moved to. The D-pad moves, View cancels a button change, Guide belongs to the system. */
export const PAD_REMAPPABLE = [0, 1, 2, 3, 4, 5, 6, 7, 9, 10, 11];
export const PAD_CANCEL = 8;
export const PAD_LABEL: Record<Action, string> = Object.fromEntries(Object.entries(DEFAULT_PAD).map(([a, i]) => [a, padButtonName(i)])) as Record<Action, string>;
/** Keys that always move the hero; an action bound to one of them would also walk. */
export const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
const TOUCH_LABEL: Record<Action, string> = { jump: 'JUMP', interact: 'the green button', attack: 'ATTACK', ability: 'HEART', form: 'FORM', lock: 'LOCK', charge: 'REV', pause: 'II', recenter: 'CAM' };

export const prettyKey = (code: string): string =>
  code.replace(/^Key/, '').replace(/^Digit/, '').replace('ShiftLeft', 'Shift').replace('ShiftRight', 'R-Shift').replace('ControlLeft', 'Ctrl').replace('ControlRight', 'R-Ctrl')
    .replace('ArrowUp', 'Up').replace('ArrowDown', 'Down').replace('ArrowLeft', 'Left').replace('ArrowRight', 'Right').replace('Escape', 'Esc');

export interface UiPress { up: boolean; down: boolean; left: boolean; right: boolean; confirm: boolean; back: boolean; pause: boolean }

export class Input {
  device: Device = 'kbm';
  onDevice: ((d: Device) => void) | null = null;
  onViewportInterrupt: (() => void) | null = null;
  onPad: ((connected: boolean, id: string, standard?: boolean) => void) | null = null;
  bindings: Bindings = JSON.parse(JSON.stringify(DEFAULT_BINDINGS));
  padBindings: PadBindings = { ...DEFAULT_PAD };
  /** Stick dead zone (0.1 to 0.4): raise it for a worn controller that drifts. */
  deadzone = 0.2;
  /** Extra multiplier for camera drags on a touch screen. */
  touchSens = 1;
  /** Keyboard and controller lock-on: false = hold the button, true = each press toggles it (touch always toggles). */
  lockTap = false;
  /** Waiting for a controller button to remap; receives the button index (PAD_CANCEL means cancel). */
  capturePad: ((button: number) => void) | null = null;
  private forkPick = 0;
  /** Left-handed touch layout: the stick on the right, the action buttons on the left. */
  lefty = false;
  moveX = 0; moveY = 0; lookX = 0; lookY = 0;
  held: Record<string, boolean> = {};
  lockToggle = false;
  private lockSource: Device | null = null;
  private lockedViewTarget: string | null = null;
  private lockNeedsRelease = false;
  private manualCameraLook = false;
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
  private touchCombatEdges = new Map<number, string>();
  private releasedTouchCombatEdges = new Set<string>();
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
    // Mobile browser bars can resize both viewports vertically while a finger is down.
    const viewportLayout = () => [window.innerWidth, window.screen.width, window.screen.height].join(':');
    let lastLayout = viewportLayout();
    const interruptViewport = () => {
      lastLayout = viewportLayout();
      this.releaseAll(); this.clearPresses(); this.dropPad();
      this.lookX = this.lookY = 0;
      this.viewportPadHold = true;
      this.onViewportInterrupt?.();
    };
    const checkViewportLayout = () => {
      if (viewportLayout() !== lastLayout) interruptViewport();
    };
    window.addEventListener('resize', checkViewportLayout);
    window.visualViewport?.addEventListener('resize', checkViewportLayout);
    window.addEventListener('orientationchange', interruptViewport);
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
    window.addEventListener('pointercancel', e => {
      if (e.pointerType === 'mouse') this.held['m_lock'] = false;
    });
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement !== canvas) {
        this.clearBossViewLock();
        this.held['m_lock'] = false;
      }
    });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('mousemove', e => {
      if (document.pointerLockElement === canvas) { this.mouseDX += e.movementX; this.mouseDY += e.movementY; }
    });
    window.addEventListener('gamepadconnected', e => { const gp = (e as GamepadEvent).gamepad; this.onPad?.(true, gp.id, gp.mapping === 'standard'); });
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
  /** Input sources coalesce to the existing one edge per action per simulation step. */
  take(a: string): boolean {
    const other = this.pressed.delete(a);
    return this.takeTouchCombatEdge(a) || other;
  }

  private takeTouchCombatEdge(action: string): boolean {
    let pending = this.releasedTouchCombatEdges.delete(action);
    for (const [id, queued] of this.touchCombatEdges) {
      if (queued !== action) continue;
      this.touchCombatEdges.delete(id);
      pending = true;
    }
    return pending;
  }

  private clearTouchCombatEdges() {
    this.touchCombatEdges.clear();
    this.releasedTouchCombatEdges.clear();
  }

  clearPresses() {
    this.pressed.clear();
    this.clearTouchCombatEdges();
    this.ui = { up: false, down: false, left: false, right: false, confirm: false, back: false, pause: false };
  }
  isHeld(a: Action): boolean {
    if (this.touchHeld[a]) return true;
    if (this.held['pad_' + a]) return true;
    for (const c of this.bindings[a]) if (this.keys.has(c)) return true;
    return false;
  }
  private get lockHeld(): boolean { return (!this.lockTap && this.isHeld('lock')) || !!this.held['m_lock']; }
  get lock(): boolean { return this.lockToggle || (!this.lockNeedsRelease && this.lockHeld); }

  /** Call once per rendered play frame, after the simulation may have lost or changed its boss. */
  resolveBossViewLock(target: string | null, recenter: boolean): boolean {
    if (!this.lockHeld) this.lockNeedsRelease = false;
    const changed = this.lockedViewTarget !== null && this.lockedViewTarget !== target;
    this.lockedViewTarget = target;
    if (!target || changed || recenter || (this.lock && this.manualCameraLook)) this.clearBossViewLock();
    this.paintViewLock();
    return !!target && this.lock;
  }

  clearBossViewLock() {
    this.lockNeedsRelease ||= this.lockHeld;
    this.lockToggle = false;
    this.lockSource = null;
    this.pressed.delete('lock');
    this.paintViewLock();
  }

  private paintViewLock() {
    const button = this.btns.lock;
    if (!button) return;
    const active = this.lockedViewTarget !== null && this.lock;
    button.classList.toggle('down', active);
    button.setAttribute('aria-label', 'Boss view lock');
    button.setAttribute('aria-pressed', String(active));
  }
  /** A tap on a rail-fork sign: picks that branch on the next simulation step. */
  pickFork(side: -1 | 1) { this.forkPick = side; }
  private toggleLock(source: Device) {
    if (this.menuOpen) return;
    if (this.lockToggle) this.clearBossViewLock();
    else { this.lockToggle = true; this.lockSource = source; this.paintViewLock(); }
  }

  /** Forget everything a controller was holding (it was unplugged, ran flat or dropped off Bluetooth). */
  private dropPad() {
    if (this.lockSource === 'pad') this.clearBossViewLock();
    for (const a of ACTIONS) this.held['pad_' + a] = false;
    this.padMove.x = this.padMove.y = this.padLook.x = this.padLook.y = 0;
    this.padPrev = []; this.padNav.x = this.padNav.y = 0; this.padIndex = -1;
  }
  /** A menu is opening: a stick or D-pad that is still held must not start walking through it. */
  holdNav() { this.navHold = true; }

  releaseAll() {
    this.clearBossViewLock();
    this.lockedViewTarget = null;
    this.manualCameraLook = false;
    this.navHold = true;
    this.touchLook.dx = this.touchLook.dy = 0;
    this.keys.clear(); this.held = {}; this.touchHeld = {}; this.touchPointers.clear();
    this.clearTouchCombatEdges();
    this.touchMove.id = -1; this.touchMove.x = this.touchMove.y = 0; this.touchLook.id = -1;
    this.moveX = this.moveY = 0; this.mouseDX = this.mouseDY = 0;
    this.stickBase.style.opacity = '0';
    for (const k in this.btns) this.btns[k].classList.remove('down');
    this.paintViewLock();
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
        for (const a of ACTIONS) if (this.bindings[a].includes(code)) { this.pressed.add(a); if (a === 'lock' && this.lockTap) this.toggleLock('kbm'); }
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
    if (gp && this.capturePad) {
      // remapping: the first fresh press is the answer, and it does nothing else
      const g = gp, b = (i: number) => !!g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > 0.4);
      let got = -1;
      for (const i of [...PAD_REMAPPABLE, PAD_CANCEL]) if (b(i) && !this.padPrev[i]) { got = i; break; }
      for (let i = 0; i < g.buttons.length; i++) this.padPrev[i] = b(i);
      for (const a of ACTIONS) this.held['pad_' + a] = false;
      if (got >= 0) { this.setDevice('pad'); const cb = this.capturePad; this.capturePad = null; this.clearPresses(); this.navHold = true; cb(got); }
      gp = null;
    }
    if (gp) {
      const b = (i: number) => !!gp!.buttons[i] && (gp!.buttons[i].pressed || gp!.buttons[i].value > 0.4);
      const d = Math.min(0.5, Math.max(0.05, this.deadzone));
      const dz = (x: number, y: number): [number, number] => { const m = Math.hypot(x, y); if (m < d) return [0, 0]; const k = Math.min(1, (m - d) / (0.95 - d)) / m; return [x * k, y * k]; };
      const [mx, my] = dz(gp.axes[0] ?? 0, gp.axes[1] ?? 0), [lx, ly] = dz(gp.axes[2] ?? 0, gp.axes[3] ?? 0);
      let active = Math.abs(mx) + Math.abs(my) + Math.abs(lx) + Math.abs(ly) > 0.05;
      let fresh = false;
      for (let i = 0; i < gp.buttons.length; i++) if (b(i) && !this.padPrev[i]) fresh = true;
      const dU = b(12), dD = b(13), dL = b(14), dR = b(15);
      this.padMove.x = mx + (dR ? 1 : 0) - (dL ? 1 : 0); this.padMove.y = -my + (dU ? 1 : 0) - (dD ? 1 : 0);
      this.padLook.x = lx; this.padLook.y = ly;
      for (const a of ACTIONS) {
        const i = this.padBindings[a], now = b(i), was = !!this.padPrev[i];
        this.held['pad_' + a] = now;
        if (now && !was) { this.pressed.add(a); active = true; if (a === 'pause') this.ui.pause = true; if (a === 'lock' && this.lockTap) this.toggleLock('pad'); }
      }
      // menus keep the Xbox convention whatever the gameplay mapping: A chooses, B goes back
      if (b(0) && !this.padPrev[0]) this.ui.confirm = true;
      if (b(1) && !this.padPrev[1]) this.ui.back = true;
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
    // Detect a deliberate drag or stick movement before frame time and sensitivity scale the deltas.
    this.manualCameraLook = Math.hypot(this.mouseDX, this.mouseDY) >= 1
      || Math.hypot(this.touchLook.dx, this.touchLook.dy) >= 1
      || Math.hypot(this.padLook.x, this.padLook.y) >= .16;
    const ts = 0.0062 * sens * this.touchSens;
    this.lookX = this.mouseDX * 0.0024 * sens + this.padLook.x * dt * 2.7 * sens + this.touchLook.dx * ts;
    this.lookY = this.mouseDY * 0.0024 * sens + this.padLook.y * dt * 1.9 * sens + this.touchLook.dy * ts;
    this.manualCameraLook ||= Math.hypot(this.lookX, this.lookY) > .002;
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
    s.railX = this.forkPick || this.moveX; s.menuY = this.moveY; this.forkPick = 0;
    this.take('lock');   // View lock is resolved after the step. Re-center is consumed by the camera.
    return s;
  }

  combatRumble(result: CombatResult, strength?: number) {
    if (result === 'hit') this.rumble(strength ?? .5, 68);
    else if (result === 'blocked') this.rumble(strength ?? .32, 42);
    else if (result === 'interrupted') this.rumble(strength ?? .24, 48);
  }

  rumble(strength: number, ms = 160) {
    if (!this.rumbleOn) return;
    if (this.device === 'touch') { try { navigator.vibrate?.(Math.min(45, ms * strength)); } catch { /* unsupported */ } return; }
    if (this.device !== 'pad' || this.padIndex < 0) return;
    const gp = navigator.getGamepads?.()[this.padIndex] as any;
    try {
      const pulse = gp?.vibrationActuator?.playEffect?.('dual-rumble',
        { duration: ms, strongMagnitude: Math.min(1, strength), weakMagnitude: Math.min(1, strength * 0.7) });
      pulse?.catch?.(() => {});
    } catch { /* unsupported */ }
  }

  label(a: Action): string {
    if (this.device === 'pad') return padButtonName(this.padBindings[a]);
    if (this.device === 'touch') return TOUCH_LABEL[a];
    if (a === 'attack') return prettyKey(this.bindings.attack[0]) + ' / Click';
    return prettyKey(this.bindings[a][0]);
  }
  /** Replaces {jump}-style tokens with the label for the active device. */
  tokens(text: string): string {
    return text.replace(/\{(\w+)\}/g, (_, k: string) => {
      if (k === 'lockGesture') return `${this.device === 'touch' || this.lockTap ? 'Tap' : 'Hold'} [${this.label('lock')}]`;
      if (k === 'move') return this.device === 'pad' ? 'Left Stick' : this.device === 'touch' ? (this.lefty ? 'the right-hand stick' : 'the left stick') : 'WASD';
      if (k === 'look') return this.device === 'pad' ? 'Right Stick' : this.device === 'touch' ? (this.lefty ? 'a drag on the left side' : 'a drag on the right side') : 'the mouse';
      if (k === 'fork') return this.device === 'pad' ? 'Left Stick left or right' : this.device === 'touch' ? 'the stick or a tap on a sign' : 'A / D or a click on a sign';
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
        if (toggle) { this.toggleLock('touch'); return; }
        const pointers = this.touchPointers.get(a) ?? new Set<number>();
        pointers.add(e.pointerId); this.touchPointers.set(a, pointers);
        this.touchHeld[a] = true;
        if (a === 'attack' || a === 'jump') this.touchCombatEdges.set(e.pointerId, a);
        else this.pressed.add(a);
        b.classList.add('down');
        if (a === 'pause') this.ui.pause = true;
      });
      const end = (e: PointerEvent) => {
        e.preventDefault(); if (toggle) return;
        const pointers = this.touchPointers.get(a);
        if (!pointers?.delete(e.pointerId)) return;
        if (this.touchCombatEdges.get(e.pointerId) === a) {
          this.touchCombatEdges.delete(e.pointerId);
          // A completed quick tap survives automatic capture loss after pointerup.
          if (e.type === 'pointerup') this.releasedTouchCombatEdges.add(a);
        }
        if (pointers.size === 0) {
          this.touchPointers.delete(a);
          this.touchHeld[a] = false;
          b.classList.remove('down');
        }
      };
      b.addEventListener('pointerup', end);
      b.addEventListener('pointercancel', end);
      b.addEventListener('lostpointercapture', end);
      b.addEventListener('contextmenu', e => e.preventDefault());
    };
    button('jump', 'b-jump', 'JUMP'); button('attack', 'b-attack', TOUCH_LABEL.attack); button('charge', 'b-charge', 'REV');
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
      if (!v[k]) {
        this.touchPointers.delete(k);
        this.touchHeld[k] = false;
        this.takeTouchCombatEdge(k);
        b?.classList.remove('down');
      }
    }
    for (const k in labels) { const el = this.btns[k]?.firstElementChild; if (el && el.textContent !== labels[k]) el.textContent = labels[k]!; }
    this.paintViewLock();
  }

  setAttackReady(fraction: number, queued: boolean) {
    const button = this.btns.attack;
    button.style.setProperty('--poke-ready', String(fraction));
    button.classList.toggle('cooling', fraction < 1);
    button.classList.toggle('queued', queued);
    button.setAttribute('aria-label', queued ? 'Attack queued' : fraction >= 1 ? 'Attack ready' : 'Attack recovering');
  }
}
