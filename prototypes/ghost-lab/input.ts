import { emptyInput, type SimInput } from '../../src/sim/player';

export type Command = 'start' | 'pause' | 'reset' | 'retry' | 'camera' | 'ghost' | 'back' | 'forward';
const keyAction: Record<string, string> = { Space: 'jump', ShiftLeft: 'charge', ShiftRight: 'charge', KeyC: 'form' };
const keyCommand: Record<string, Command> = { Enter: 'start', Escape: 'pause', KeyP: 'pause', KeyR: 'reset', KeyT: 'retry', KeyV: 'camera', KeyG: 'ghost', BracketLeft: 'back', BracketRight: 'forward' };

export class LabInput {
  keys = new Set<string>();
  edges = new Set<string>();
  pointers = new Map<number, string>();
  stick = { x: 0, z: 0, id: -1 };
  pad = { x: 0, z: 0, jump: false, charge: false };
  padPrevious: boolean[] = [];
  device = 'Keyboard';
  constructor(public command: (command: Command) => void, public interrupted: () => void) {
    window.addEventListener('keydown', e => {
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      if ((e.target as HTMLElement)?.tagName === 'BUTTON' && e.code === 'Enter') return;
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
      this.device = 'Keyboard'; this.keys.add(e.code);
      if (!e.repeat) { if (keyAction[e.code]) this.edges.add(keyAction[e.code]); if (keyCommand[e.code]) this.command(keyCommand[e.code]); }
    });
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.release(); this.interrupted(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.release(); this.interrupted(); } });
    window.addEventListener('gamepaddisconnected', () => { this.release(); this.interrupted(); });
    document.querySelectorAll<HTMLElement>('[data-hold]').forEach(el => {
      el.addEventListener('pointerdown', e => {
        e.preventDefault(); this.device = 'Touch'; el.setPointerCapture(e.pointerId);
        const a = el.dataset.hold!; this.pointers.set(e.pointerId, a); this.edges.add(a); el.classList.add('pressed');
      });
      const up = (e: PointerEvent) => { this.pointers.delete(e.pointerId); if (![...this.pointers.values()].includes(el.dataset.hold!)) el.classList.remove('pressed'); };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
    });
    const stick = document.getElementById('stick')!;
    const knob = document.getElementById('knob')!;
    const move = (e: PointerEvent) => {
      if (e.pointerId !== this.stick.id) return;
      const box = stick.getBoundingClientRect(), radius = box.width * .32;
      let x = (e.clientX - box.left - box.width / 2) / radius, z = (e.clientY - box.top - box.height / 2) / radius;
      const n = Math.max(1, Math.hypot(x, z)); x /= n; z /= n;
      this.stick.x = x; this.stick.z = z; knob.style.transform = `translate(${x * radius}px, ${z * radius}px)`;
    };
    stick.addEventListener('pointerdown', e => { if (this.stick.id !== -1) return; e.preventDefault(); this.device = 'Touch'; this.stick.id = e.pointerId; stick.setPointerCapture(e.pointerId); move(e); });
    stick.addEventListener('pointermove', move);
    const end = (e: PointerEvent) => { if (e.pointerId === this.stick.id) { this.stick = { x: 0, z: 0, id: -1 }; knob.style.transform = ''; } };
    stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end); stick.addEventListener('lostpointercapture', end);
  }
  release() { this.keys.clear(); this.edges.clear(); this.pointers.clear(); this.stick = { x: 0, z: 0, id: -1 }; this.pad = { x: 0, z: 0, jump: false, charge: false }; document.getElementById('knob')!.style.transform = ''; document.querySelectorAll('.pressed').forEach(el => el.classList.remove('pressed')); }
  held(action: string) { return [...this.pointers.values()].includes(action) || [...this.keys].some(k => keyAction[k] === action); }
  take(action: string) { const on = this.edges.has(action); this.edges.delete(action); return on; }
  pollPad() {
    const pad = Array.from(navigator.getGamepads?.() ?? []).find(p => p?.connected && p.mapping === 'standard');
    if (!pad) { this.pad = { x: 0, z: 0, jump: false, charge: false }; this.padPrevious = []; return; }
    const buttons = pad.buttons.map(b => b.pressed);
    const fresh = (n: number) => buttons[n] && !this.padPrevious[n];
    const dz = (n: number) => Math.abs(n) < .18 ? 0 : Math.sign(n) * (Math.abs(n) - .18) / .82;
    this.pad = { x: dz(pad.axes[0] ?? 0), z: dz(pad.axes[1] ?? 0), jump: !!buttons[0], charge: !!buttons[7] };
    if (fresh(0)) this.edges.add('jump'); if (fresh(4)) this.edges.add('form');
    if (fresh(1)) this.command('start'); if (fresh(9)) this.command('pause'); if (fresh(8)) this.command('reset');
    if (fresh(2)) this.command('retry');
    if (fresh(3)) this.command('ghost'); if (fresh(11)) this.command('camera');
    if (fresh(14)) this.command('back'); if (fresh(15)) this.command('forward');
    if (buttons.some(Boolean) || this.pad.x || this.pad.z) this.device = 'Xbox / standard pad';
    this.padPrevious = buttons;
  }
  read(): SimInput {
    const k = (a: string, b: string) => this.keys.has(a) || this.keys.has(b) ? 1 : 0;
    let mx = k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft') + this.stick.x + this.pad.x;
    let mz = k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp') + this.stick.z + this.pad.z;
    const n = Math.max(1, Math.hypot(mx, mz)); mx /= n; mz /= n;
    return { ...emptyInput(), mx, mz, jump: this.take('jump'), jumpHeld: this.held('jump') || this.pad.jump, charge: this.held('charge') || this.pad.charge, form: this.take('form') };
  }
}
