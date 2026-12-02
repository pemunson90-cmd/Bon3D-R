// A root bending under load, then lodging against the bank. Original mono PCM.
export function makeRootSeat(ctx: BaseAudioContext): AudioBuffer {
  const rate = 22050;
  const buffer = ctx.createBuffer(1, Math.round(rate * 0.83), rate);
  const samples = buffer.getChannelData(0);
  const turn = 2 * Math.PI;

  // A short excitation rings three damped, inharmonic modes of the same piece of wood.
  function knock(start: number, pitch: number, level: number, decay: number) {
    const first = Math.round(start * rate);
    const frames = Math.min(samples.length - first, Math.ceil(9 * decay * rate));
    for (let i = 0; i < frames; i++) {
      const t = i / rate;
      const phase = turn * pitch * t;
      const body = Math.sin(phase) + 0.48 * Math.sin(2.61 * phase) * Math.exp(-t / 0.018)
        + 0.22 * Math.sin(5.13 * phase) * Math.exp(-t / 0.006);
      samples[first + i] += level * Math.min(1, t / 0.0015) * Math.exp(-t / decay) * body;
    }
  }

  // Grain catches more rapidly as the root flexes. The heavier seating knock
  // lands after Heart On's rising pulse, leaving its attack legible.
  for (let i = 0; i < 16; i++) {
    const u = i / 15;
    knock(0.025 + 0.43 * (1.65 * u - 0.65 * u * u), 184 + 145 * u,
      0.13 + 0.08 * Math.sin(Math.PI * u), 0.013);
  }
  knock(0.50, 143, 0.53, 0.037);
  knock(0.565, 202, 0.21, 0.024);
  return buffer;
}
