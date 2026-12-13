// Fitted to the recovery pose in seconds. The part seats at .38 and Bon
// checks the fit from .54 onward. One short mono source per pickup lets the
// normal effects mute and suspend logic stop the entire performance.
type Fit = 'fit_spare_rib' | 'fit_lumbar' | 'fit_sword' | 'fit_legs' | 'fit_arms' | 'fit_wing' | 'fit_kissmark' | 'fit_skull';

export function makeBoneFoley(ctx: BaseAudioContext, id: Fit): AudioBuffer {
  const rate = 24000, turn = 2 * Math.PI;
  const clip = ctx.createBuffer(1, rate, rate);
  const pcm = clip.getChannelData(0);

  // A struck, damped resonance. Pitch settles over the first few milliseconds.
  function ring(at: number, hz: number, level: number, decay: number, bend = 0) {
    const start = Math.round(at * rate);
    const n = Math.min(pcm.length - start, Math.ceil(7 * decay * rate));
    const fade = Math.exp(-1 / (rate * decay));
    const settle = Math.exp(-1 / (rate * .012));
    let phase = 0, pitch = bend;
    for (let i = 0; i < n; i++) {
      phase += turn * hz * (1 + pitch) / rate;
      const edge = Math.min(1, i / 23, (n - i) / 140);
      pcm[start + i] += level * edge * Math.sin(phase);
      pitch *= settle;
      level *= fade;
    }
  }

  function joint(at: number, hz: number, level: number) {
    ring(at, hz, level, .016, .23);
    ring(at, hz * 2.62, level * .58, .008);
    ring(at, hz * 4.11, level * .37, .004);
  }

  // Sweep a band of air through the folds. Local seed keeps the score's
  // percussion and the order in which pieces were found independent.
  let seed = 8247;
  function brush(at: number, duration: number, from: number, to: number, level: number) {
    const start = Math.round(at * rate);
    const n = Math.min(pcm.length - start, Math.round(duration * rate));
    let low = 0, high = 0;
    for (let i = 0; i < n; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const u = i / n, k = turn * (from + (to - from) * u) / rate;
      const sample = seed / 2147483648 - 1;
      low += (sample - low) * k * .39;
      high += (sample - high) * k * 1.35;
      pcm[start + i] += (high - low) * level * Math.sin(Math.PI * u);
    }
  }

  const seat = .38;
  switch (id) {
    case 'fit_spare_rib':
      joint(.22,564,.19);
      joint(seat,422,.27);
      for (const [i, hz] of [1105, 869, 640, 461, 328].entries()) {
        ring(.47+i*.066,hz,.17,.056,.07);
      }
      break;
    case 'fit_lumbar':
      // Vertebrae zip together from the pelvis up. One lags behind.
      for (const [i, step] of [.19, .253, .305, .347, seat].entries()) {
        joint(step, 323 + i * 104, .16 + i * .052);
      }
      ring(seat, 176, .26, .045, .63);
      joint(.586, 870, .22);
      joint(.749, 396, .16);
      break;
    case 'fit_sword':
      // Heavy socket. A lightly damped vibration catches a second time.
      brush(.197, .175, 760, 2450, .23);
      joint(seat, 265, .39);
      ring(seat, 1194, .13, .092);
      ring(seat, 3093, .065, .043);
      joint(.61, 383, .21);
      ring(.614, 1194, .092, .079);
      break;
    case 'fit_legs':
      // The second knee snaps home. Put one heel down, then try the other.
      joint(.275, 417, .24);
      joint(seat, 495, .33);
      for (const [t, hz] of [[.554, 454], [.754, 526]]) {
        ring(t, 137, .26, .035, .66);
        joint(t, hz, .23);
        joint(t + .03, hz * 1.71, .11);
      }
      break;
    case 'fit_arms':
      joint(.31, 385, .24);
      joint(seat, 479, .31);
      // Check all ten fingers in two opposing sweeps.
      for (let i = 0; i < 5; i++) {
        joint(.536 + i * .019, 673 + 109 * i, .145);
        joint(.706 + i * .022, 996 - 113 * i, .15);
      }
      break;
    case 'fit_wing':
      brush(.147, .22, 440, 2060, .24);
      joint(seat, 352, .34);
      joint(.424, 695, .18);
      brush(.524, .185, 2360, 470, .4);
      brush(.692, .194, 590, 1570, .23);
      joint(.795, 727, .15);
      break;
    case 'fit_kissmark':
      // A pop at the sternum, then a heartbeat felt through empty ribs.
      brush(.257, .123, 450, 2600, .15);
      ring(seat, 992, .24, .024, -.63);
      ring(seat + .006, 1860, .09, .012, -.52);
      for (const [t, strength] of [[.55, .31], [.704, .23]]) {
        ring(t, 126, strength, .043, .61);
        ring(t, 237, strength * .51, .029, .36);
      }
      break;
    case 'fit_skull':
      // The jaw is loose. The second attempt to shut it takes.
      joint(seat, 244, .36);
      ring(seat, 498, .18, .043, .09);
      for (const [t, level] of [[.536, .23], [.58, .14], [.612, .09], [.769, .32]]) {
        joint(t, 740, level);
        joint(t + .008, 1173, level * .56);
      }
      ring(.776, 312, .19, .041);
      break;
  }
  return clip;
}
