// Original oscillator score and feedback. Nothing is downloaded or sampled.
export function createAudio() {
  let ctx, master, enabled = false, next = 0, beat = 0;
  function open() {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return false;
    ctx ||= new AC();
    if (!master) { master = ctx.createGain(); master.gain.value = 0.13; master.connect(ctx.destination); }
    ctx.resume().catch(() => {});
    return true;
  }
  function note(freq, duration = .3, volume = .35, type = 'sine', delay = 0) {
    if (!enabled || !ctx) return;
    const oscillator = ctx.createOscillator(), envelope = ctx.createGain(), t = ctx.currentTime + delay;
    oscillator.type = type; oscillator.frequency.value = freq;
    envelope.gain.setValueAtTime(0, t); envelope.gain.linearRampToValueAtTime(volume, t + .018);
    envelope.gain.exponentialRampToValueAtTime(.001, t + duration);
    oscillator.connect(envelope); envelope.connect(master); oscillator.start(t); oscillator.stop(t + duration + .03);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
  }
  return {
    get enabled() { return enabled; },
    toggle() { enabled = !enabled; if (enabled && !open()) enabled = false; if (master) master.gain.setTargetAtTime(enabled ? .13 : 0, ctx.currentTime, .1); return enabled; },
    tick(state, suspended) {
      if (!enabled || !ctx || suspended || ctx.currentTime < next) return;
      const rail = !!state.ride, pace = rail ? .24 : .57;
      next = ctx.currentTime + pace;
      const notes = state.scene === 'office' ? [48,55,60,63,62,55,58,55] : [43,50,55,58,57,50,53,50];
      const n = notes[beat % notes.length];
      note(440 * 2 ** ((n - 69) / 12), rail ? .17 : .65, .28, 'triangle');
      if (beat % 4 === 0) note(440 * 2 ** ((n - 81) / 12), .9, .25);
      if (beat % 8 === 6) note(440 * 2 ** ((n - 57) / 12), .8, .1);
      beat++;
    },
    effect(event) {
      if (/recover|fall/.test(event)) { note(98, .5, .5, 'triangle'); return; }
      if (/jump/.test(event)) { note(250, .12, .15); return; }
      if (/parcel|permit|complete|souvenir|unlock|discov|pickup/.test(event)) { [392,494,587].forEach((f,i) => note(f,.5,.4,'sine',i*.1)); return; }
      if (/rail|ride|transit/.test(event)) { note(196,.5,.4,'triangle'); note(294,.5,.4,'triangle',.18); return; }
      note(330,.12,.18);
    },
  };
}
