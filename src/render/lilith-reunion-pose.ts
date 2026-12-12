import { LILITH_WAVE, type Lilith } from '../sim/bosses';
import { clamp } from '../sim/math';

type Pair = [number, number];
type Pose = {
  lean: number; hover: number; sway: number; headX: number; headY: number; headZ: number;
  armX: Pair; armZ: Pair; foreX: Pair; foreZ: Pair; legX: Pair;
  wing: Pair; tailCurl: number; tailSide: number; face: number; spin: number | null;
};

const ease = (x: number) => { const t = clamp(x, 0, 1); return t * t * (3 - 2 * t); };
const wind = (remaining: number, total: number) => ease(1 - remaining / total);
const pulse = (t: number, span: number) => Math.sin(Math.PI * clamp(t / span, 0, 1));

export class LilithActing {
  private lastState = '';
  private previousSpeech = false;
  private speechAge = 8;
  private releaseAge = 8;
  private kissAge = 8;

  sample(b: Lilith, dt: number, time: number, speaking: boolean, mouthOpen: boolean): Pose {
    const state = b.state;
    const entry = this.lastState !== state;
    if (speaking && (!this.previousSpeech || entry)) this.speechAge = 0;
    else this.speechAge += dt;
    if (entry) this.releaseAge = 0;
    else this.releaseAge += dt;
    const wasKiss = entry && this.lastState === 'kissTele';
    this.lastState = state;
    this.previousSpeech = speaking;
    const p: Pose = {
      lean: .02, hover: 0, sway: Math.sin(time * 1.15) * .026, headX: 0, headY: 0, headZ: .055,
      armX: [.27, .30], armZ: [.50, -.50], foreX: [-1.54, -1.62], foreZ: [-.88, .88], legX: [0, 0],
      wing: [.25, .25], tailCurl: .25, tailSide: .04, face: 0, spin: null,
    };

    switch (state) {
      case 'approach': {
        const step = Math.sin(b.t * 9);
        Object.assign(p, { lean: .24, hover: .05, armX: [.42 + step * .31, .42 - step * .31],
          armZ: [.23, -.23], foreX: [-.55, -.55], foreZ: [0, 0], legX: [step * .39, -step * .39],
          wing: [.53, .48], tailCurl: .09, tailSide: step * .035, face: 2 });
        break;
      }
      case 'sweepTele': {
        const t = wind(b.t, b.hits === 0 ? .75 : .60);
        const locked = b.t <= .25;
        Object.assign(p, { lean: -.08 - .14 * t, sway: -.16 * t, headX: -.08, headY: locked ? 0 : .15 * (1 - t),
          headZ: -.10 * t, armX: [-.45 - .39 * t, .66], armZ: [.82 + .28 * t, -.40],
          foreX: [-.72 + .49 * t, -.77], foreZ: [-.30, .14],
          wing: [.87, .28], tailCurl: -.38 * t, tailSide: -.13 * t, face: 2 });
        break;
      }
      case 'sweep': {
        const t = clamp(b.sweepArc, 0, 1);
        Object.assign(p, { spin: t * Math.PI * 2, lean: .10 * pulse(t, 1), sway: 0,
          armX: [-.16, .14], armZ: [1.35, -1.29], foreX: [-.06, -.19], foreZ: [0, 0],
          wing: [.88, .84], tailCurl: -.05, tailSide: -.06, face: 2 });
        break;
      }
      case 'toCenter':
        Object.assign(p, { hover: .40, lean: .16, armX: [.58, .48], foreX: [-.61, -.72],
          wing: [.80, .75], tailCurl: .03, face: 2 });
        break;
      case 'waveTele': {
        const t = wind(b.t, LILITH_WAVE.windup);
        Object.assign(p, { hover: .15 + .61 * t, lean: -.12 * t, sway: 0, headX: -.22 * t,
          armX: [-.80 - 1.9 * t, -.77 - 1.8 * t], armZ: [.32, -.32],
          foreX: [-.78 + .56 * t, -.78 + .56 * t], foreZ: [0, 0], wing: [.98, .98], tailCurl: -.16, face: 2 });
        break;
      }
      case 'recover': {
        const lateWave = b.wave2 > 0;
        const pending = lateWave ? wind(b.wave2, LILITH_WAVE.followup) : 0;
        const settling = ease((1.9 - b.t) / 1.6);
        Object.assign(p, { lean: .44 - .28 * settling, sway: .06, headX: .26 - .19 * settling,
          headZ: -.10, armX: [.58, .62 - 1.9 * pending], armZ: [.27, -.27],
          foreX: [-.36, -.40 - .27 * pending], foreZ: [0, .10],
          wing: [.23, .23 + pending * .42], tailCurl: .51 - .24 * settling,
          tailSide: .06, face: settling > .62 ? 4 : 3 });
        break;
      }
      case 'kissTele': {
        const t = wind(b.t, .7);
        Object.assign(p, { lean: .09, headX: -.12, headZ: -.09,
          armX: [-.62 - .57 * t, .32], armZ: [.31 - .11 * t, -.52],
          foreX: [-1.35 - .38 * t, -1.52], foreZ: [-.19, .84],
          wing: [.41, .23], tailCurl: .23, tailSide: .10, face: 0 });
        break;
      }
      case 'blinkTele': {
        const t = wind(b.t, .80);
        Object.assign(p, { lean: .17 + .30 * t, hover: .14 - .08 * t, sway: 0,
          armX: [.27 + .59 * t, .38 + .54 * t], armZ: [.38, -.30], foreX: [-.74, -.48], foreZ: [0, 0],
          headX: -.13, wing: [.86, .86], tailCurl: -.07, face: 2 });
        break;
      }
      case 'dash':
        Object.assign(p, { lean: 1.12, hover: .42, sway: 0, armX: [1.22, 1.33], armZ: [.18, -.18],
          foreX: [-.15, -.04], foreZ: [0, 0], legX: [.86, 1.06], headX: -.16,
          wing: [1, .93], tailCurl: .025, face: 2 });
        break;
      case 'hurt': {
        const shock = clamp(b.t / .90, 0, 1);
        Object.assign(p, { lean: -.34 * shock, sway: -.10 * shock, headX: -.32 * shock,
          armX: [-.52 * shock, -.65 * shock], armZ: [.48 + .46 * shock, -.50 - .34 * shock],
          foreX: [-.58, -.59], foreZ: [-.16, .10], wing: [.40 * shock, .52 * shock],
          tailCurl: .18 + .23 * shock, face: 3 });
        break;
      }
      case 'defeated':
      case 'friend': {
        const defeated = state === 'defeated';
        const beckon = speaking ? pulse(this.speechAge, 1.45) : 0;
        const breath = defeated ? 1 - ease(this.releaseAge / .77) : 0;
        Object.assign(p, { hover: -.035 * breath, lean: .15 * breath + .11 * beckon,
          headX: .20 * breath + .11 * beckon, headZ: .13 - .07 * beckon, headY: .11 * beckon,
          armX: [.26 - .78 * beckon, .40], armZ: [.29 + .10 * beckon, -.28],
          foreX: [-1.12 + .54 * beckon, -1.66], foreZ: [-.34 + .23 * beckon, 1.03],
          wing: [.14 + .12 * beckon, .12], tailCurl: .35, tailSide: .035, face: 4 });
        break;
      }
    }
    // Follow the visible release into idle. The simulation creates the kisses on this edge.
    this.kissAge = wasKiss ? 0 : this.kissAge + dt;
    if (state === 'idle' && b.kisses.some(kiss => kiss.opensGuard) && this.kissAge < .40) {
      const t = 1 - ease(this.kissAge / .40);
      p.armX[0] -= .79 * t;
      p.foreX[0] += 1.09 * t;
      p.armZ[0] -= .17 * t;
      p.headX -= .1 * t;
    }
    if (speaking) {
      p.face = mouthOpen ? 1 : b.friendly ? 4 : 0;
      p.headX -= mouthOpen ? .036 : 0;
      if (state === 'dormant') p.headY += .13 * pulse(this.speechAge, 1.55);
    }
    return p;
  }
}
