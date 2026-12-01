// One device-independent action surface. Look values are radian deltas per sample.
const KEYS = {
  Space: 'jump', KeyE: 'grab', KeyQ: 'heart', KeyC: 'form',
  ShiftLeft: 'charge', ShiftRight: 'charge', KeyR: 'reset',
  KeyP: 'pause', Escape: 'pause', KeyV: 'recenter', KeyO: 'view',
};
const MOVE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight']);
const PAD_ACTIONS = { jump: 0, grab: 1, heart: 3, form: 4, charge: 7, pause: 9, recenter: 11 };
const EDGE_ACTIONS = ['jump', 'grab', 'heart', 'form', 'reset', 'pause', 'recenter', 'view'];
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));

export function createControls(canvas) {
  const keys = new Set();
  const edges = new Set();
  const touchHeld = new Map();
  const touchPointers = new Map();
  const padHeld = new Set();
  const shortHeld = new Set();
  const removers = [];
  const stick = document.getElementById('stick');
  const knob = document.getElementById('knob');
  const toggle = document.getElementById('touch-toggle');
  const actionButtons = [...document.querySelectorAll('[data-action]')];
  let device = 'keyboard';
  let padPrevious = [];
  let padIndex = -1;
  let padInhibited = false;
  let stickPointer = null;
  let stickOrigin = { x: 0, y: 0 };
  let stickRadius = 42;
  let moveTouch = { x: 0, z: 0 };
  let lookPointer = null;
  let lookPrevious = { x: 0, y: 0 };
  let lookX = 0;
  let lookY = 0;
  let touchVisible = false;

  function listen(target, type, handler, options) {
    if (!target) return;
    target.addEventListener(type, handler, options);
    removers.push(() => target.removeEventListener(type, handler, options));
  }
  function isField(target) {
    return !!target?.closest?.('input,select,textarea,[contenteditable="true"]');
  }
  function uiHasPriority(target = document.activeElement) {
    if (isField(target)) return true;
    return ['help-panel', 'results', 'error'].some(id => {
      const element = document.getElementById(id);
      return element && !element.hidden;
    });
  }
  function buttonFocus(target) {
    return !!target?.closest?.('button');
  }
  function setDevice(next) { device = next; }
  function zeroStick() {
    moveTouch = { x: 0, z: 0 };
    if (knob) knob.style.transform = 'translate(0px, 0px)';
  }
  function held(action) {
    if (touchHeld.get(action)?.size || padHeld.has(action) || shortHeld.has(action)) return true;
    for (const code of keys) if (KEYS[code] === action) return true;
    return false;
  }
  function updateTouchClasses() {
    for (const button of actionButtons) {
      button.classList.toggle('down', !!touchHeld.get(button.dataset.action)?.size);
    }
  }
  function clear() {
    keys.clear(); edges.clear(); touchHeld.clear(); touchPointers.clear(); padHeld.clear(); shortHeld.clear();
    stickPointer = null; lookPointer = null; lookX = 0; lookY = 0;
    padPrevious = []; padInhibited = true;
    zeroStick(); updateTouchClasses();
  }
  function touchVisibility(value) {
    touchVisible = value;
    document.body.classList.toggle('touch-enabled', value);
    toggle?.setAttribute('aria-pressed', String(value));
    if (toggle) toggle.textContent = value ? 'Touch on' : 'Touch';
    try { localStorage.setItem('bon3dr-anatomy-touch-v1', value ? '1' : '0'); } catch { /* File-mode storage can be unavailable. */ }
  }
  let storedTouch = null;
  try { storedTouch = localStorage.getItem('bon3dr-anatomy-touch-v1'); } catch { /* Optional preference only. */ }
  touchVisibility(storedTouch === null ? window.matchMedia?.('(pointer: coarse)').matches === true : storedTouch === '1');
  listen(toggle, 'click', () => { clear(); touchVisibility(!touchVisible); canvas.focus({ preventScroll: true }); });

  listen(window, 'keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || isField(event.target)) return;
    // Escape remains a UI dismissal request. Buttons keep normal keyboard activation.
    if (uiHasPriority() || buttonFocus(event.target)) {
      if (event.code === 'Escape' && !event.repeat) { edges.add('pause'); event.preventDefault(); }
      return;
    }
    if (!MOVE_KEYS.has(event.code) && !KEYS[event.code]) return;
    event.preventDefault();
    setDevice('keyboard');
    if (!keys.has(event.code) && KEYS[event.code]) edges.add(KEYS[event.code]);
    keys.add(event.code);
  });
  listen(window, 'keyup', event => { keys.delete(event.code); });
  listen(window, 'blur', clear);
  listen(document, 'visibilitychange', () => { if (document.hidden) clear(); });
  listen(window, 'orientationchange', clear);
  listen(document, 'focusin', event => { if (isField(event.target) || buttonFocus(event.target)) clear(); });

  function releaseTouch(pointerId) {
    const action = touchPointers.get(pointerId);
    if (action) {
      touchHeld.get(action)?.delete(pointerId);
      touchPointers.delete(pointerId);
      updateTouchClasses();
    }
    if (stickPointer === pointerId) { stickPointer = null; zeroStick(); }
    if (lookPointer === pointerId) lookPointer = null;
  }
  for (const button of actionButtons) {
    const action = button.dataset.action;
    listen(button, 'pointerdown', event => {
      if (uiHasPriority() || (event.pointerType === 'mouse' && event.button !== 0)) return;
      event.preventDefault();
      event.stopPropagation();
      canvas.focus({ preventScroll: true });
      setDevice(event.pointerType === 'mouse' ? 'keyboard' : 'touch');
      if (!touchHeld.has(action)) touchHeld.set(action, new Set());
      touchHeld.get(action).add(event.pointerId);
      touchPointers.set(event.pointerId, action);
      edges.add(action);
      button.setPointerCapture?.(event.pointerId);
      updateTouchClasses();
    });
    listen(button, 'pointerup', event => { event.preventDefault(); releaseTouch(event.pointerId); });
    listen(button, 'pointercancel', clear);
    listen(button, 'lostpointercapture', event => releaseTouch(event.pointerId));
    listen(button, 'contextmenu', event => event.preventDefault());
    listen(button, 'click', event => {
      // Keyboard or assistive activation has no pointerdown. Pointer clicks were already handled.
      if (event.detail !== 0 || uiHasPriority()) return;
      edges.add(action); shortHeld.add(action);
    });
  }
  function moveStick(event) {
    let x = (event.clientX - stickOrigin.x) / stickRadius;
    let z = -(event.clientY - stickOrigin.y) / stickRadius;
    const length = Math.hypot(x, z);
    if (length > 1) { x /= length; z /= length; }
    const dead = .08;
    const magnitude = Math.hypot(x, z);
    const scale = magnitude > dead ? (magnitude - dead) / ((1 - dead) * magnitude) : 0;
    moveTouch = { x: x * scale, z: z * scale };
    if (knob) knob.style.transform = `translate(${x * stickRadius}px, ${-z * stickRadius}px)`;
  }
  listen(stick, 'pointerdown', event => {
    if (stickPointer !== null || uiHasPriority() || (event.pointerType === 'mouse' && event.button !== 0)) return;
    event.preventDefault(); canvas.focus({ preventScroll: true }); setDevice('touch');
    stickPointer = event.pointerId;
    const rect = stick.getBoundingClientRect();
    stickOrigin = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    stickRadius = Math.max(20, rect.width * .34);
    stick.setPointerCapture?.(event.pointerId);
    moveStick(event);
  });
  listen(stick, 'pointermove', event => {
    if (event.pointerId !== stickPointer) return;
    event.preventDefault(); moveStick(event);
  });
  listen(stick, 'pointerup', event => releaseTouch(event.pointerId));
  listen(stick, 'pointercancel', clear);
  listen(stick, 'lostpointercapture', event => releaseTouch(event.pointerId));
  listen(stick, 'contextmenu', event => event.preventDefault());

  listen(canvas, 'pointerdown', event => {
    if (lookPointer !== null || uiHasPriority() || (event.pointerType === 'mouse' && ![0, 2].includes(event.button))) return;
    event.preventDefault();
    canvas.focus({ preventScroll: true });
    lookPointer = event.pointerId;
    lookPrevious = { x: event.clientX, y: event.clientY };
    setDevice(event.pointerType === 'mouse' ? 'keyboard' : 'touch');
    canvas.setPointerCapture?.(event.pointerId);
  });
  listen(canvas, 'pointermove', event => {
    if (lookPointer !== event.pointerId) return;
    event.preventDefault();
    lookX -= (event.clientX - lookPrevious.x) * .005;
    lookY += (event.clientY - lookPrevious.y) * .004;
    lookPrevious = { x: event.clientX, y: event.clientY };
  });
  listen(canvas, 'pointerup', event => releaseTouch(event.pointerId));
  listen(canvas, 'pointercancel', clear);
  listen(canvas, 'lostpointercapture', event => releaseTouch(event.pointerId));
  listen(canvas, 'contextmenu', event => event.preventDefault());
  listen(window, 'pointerup', event => releaseTouch(event.pointerId));
  listen(window, 'gamepaddisconnected', event => {
    if (event.gamepad.index !== padIndex) return;
    padIndex = -1; padPrevious = []; padHeld.clear();
  });

  function axisPair(x, y) {
    const magnitude = Math.hypot(x, y);
    if (magnitude < .18) return [0, 0];
    const scale = Math.min(1, (magnitude - .18) / .82) / magnitude;
    return [x * scale, y * scale];
  }
  function readPad(dt, blocked) {
    let pads = [];
    try { pads = navigator.getGamepads?.() ?? []; } catch { /* Keyboard and touch stay available. */ }
    let pad = padIndex >= 0 ? pads[padIndex] : null;
    if (!pad?.connected) {
      pad = [...pads].find(candidate => candidate?.connected) ?? null;
      if (pad?.index !== padIndex) padPrevious = [];
      padIndex = pad?.index ?? -1;
    }
    padHeld.clear();
    if (!pad) { padPrevious = []; return { x: 0, z: 0, lx: 0, ly: 0 }; }
    const down = index => !!pad.buttons[index] && (pad.buttons[index].pressed || pad.buttons[index].value > .42);
    const [x, y] = axisPair(pad.axes[0] ?? 0, pad.axes[1] ?? 0);
    const [lx, ly] = axisPair(pad.axes[2] ?? 0, pad.axes[3] ?? 0);
    const buttonStates = pad.buttons.map((_, index) => down(index));
    const any = buttonStates.some(Boolean) || Math.abs(x) + Math.abs(y) + Math.abs(lx) + Math.abs(ly) > .01;
    if (blocked) padInhibited = true;
    if (padInhibited && !any) padInhibited = false;
    if (blocked || padInhibited) { padPrevious = buttonStates; return { x: 0, z: 0, lx: 0, ly: 0 }; }
    for (const [action, index] of Object.entries(PAD_ACTIONS)) {
      if (down(index)) padHeld.add(action);
      if (down(index) && !padPrevious[index]) edges.add(action);
    }
    padPrevious = buttonStates;
    if (any) setDevice('controller');
    return {
      x: x + Number(down(15)) - Number(down(14)),
      z: -y + Number(down(12)) - Number(down(13)),
      lx: -lx * dt * 2.25,
      ly: ly * dt * 1.65,
    };
  }
  function sample(dt) {
    const focusedButton = document.activeElement?.closest?.('button');
    const blocked = uiHasPriority() || !!(focusedButton && !focusedButton.dataset.action);
    const pad = readPad(Math.min(.1, Math.max(0, dt)), blocked);
    let mx = (Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'))) + moveTouch.x + pad.x;
    let mz = (Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown'))) + moveTouch.z + pad.z;
    const length = Math.hypot(mx, mz);
    if (length > 1) { mx /= length; mz /= length; }
    const result = {
      mx: blocked ? 0 : mx, mz: blocked ? 0 : mz,
      lookX: blocked ? 0 : clamp(lookX + pad.lx, -1, 1),
      lookY: blocked ? 0 : clamp(lookY + pad.ly, -.7, .7),
      jumpHeld: !blocked && held('jump'), grabHeld: !blocked && held('grab'),
      heartHeld: !blocked && held('heart'), charge: !blocked && held('charge'),
    };
    for (const action of EDGE_ACTIONS) result[action] = edges.has(action) && (!blocked || action === 'pause');
    edges.clear(); shortHeld.clear(); lookX = 0; lookY = 0;
    return result;
  }
  return {
    sample,
    clear,
    get device() { return device; },
    destroy() { clear(); for (const remove of removers) remove(); },
  };
}
