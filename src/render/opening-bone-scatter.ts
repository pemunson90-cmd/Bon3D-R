import * as THREE from 'three/webgpu';
import { arenaAt, BIG_FINISH, OPENING_IMPACT_TIME } from '../sim/dead-end-region-origin';
import { clamp, lerp, smooth, type V3 } from '../sim/math';
import { at, box, cyl, merge, sph } from './geo';

export const OPENING_BONE_IMPACT = {
  origin: arenaAt(0, 2.5, 12),
  strikeFrom: arenaAt(-6, 0, -1),
  floorY: BIG_FINISH.y,
} as const;

export interface OpeningBoneScatterFrame {
  readonly time: number;
  readonly origin: Readonly<V3>;
  readonly strikeFrom: Readonly<V3>;
  readonly floorY: number;
  readonly reducedMotion?: boolean;
}

type FragmentKind = 'thigh' | 'shin' | 'forearm' | 'knuckles' | 'rib';
type Pair = readonly [across: number, forward: number];
type Beat = {
  readonly kind: FragmentKind;
  readonly delay: number;
  readonly start: readonly [across: number, up: number, forward: number];
  readonly fall: Pair;
  readonly skid: Pair;
  readonly flight: number;
  readonly arc: number;
  readonly spin: number;
  readonly restYaw: number;
  readonly scale: number;
  readonly fade: readonly [start: number, end: number];
};

// All offsets are in the impulse frame. Legs fan right, arms fan left, and short
// rib chips stay below the retreating skull-holder and outside Bon's nose line.
const BREAKUP: readonly Beat[] = [
  { kind: 'thigh', delay: .02, start: [.31, -.40, .04], fall: [4.78, 2.65], skid: [1.49, .73],
    flight: 1.12, arc: 2.05, spin: 1.64, restYaw: .8, scale: 1.20, fade: [2.72, 4.35] },
  { kind: 'shin', delay: .08, start: [.39, -.66, -.05], fall: [3.62, 4.08], skid: [.78, 1.02],
    flight: 1.26, arc: 2.54, spin: -2.40, restYaw: -.67, scale: 1.11, fade: [2.90, 4.50] },
  { kind: 'shin', delay: .10, start: [-.29, -.54, .05], fall: [5.9, 2.44], skid: [.73, .45],
    flight: .99, arc: 1.81, spin: 1.93, restYaw: 1.7, scale: .94, fade: [2.48, 4.06] },
  { kind: 'forearm', delay: .04, start: [-.53, .12, -.05], fall: [-4.80, .65], skid: [-.72, .48],
    flight: .94, arc: 1.29, spin: -2.12, restYaw: -.95, scale: 1.19, fade: [2.42, 4.18] },
  { kind: 'forearm', delay: .14, start: [.54, .02, -.04], fall: [-3.15, 1.42], skid: [-.68, .75],
    flight: 1.06, arc: .91, spin: 1.70, restYaw: 1.25, scale: 1.11, fade: [2.60, 4.20] },
  { kind: 'knuckles', delay: .17, start: [-.65, -.09, .14], fall: [-5.74, -.85], skid: [-.42, .16],
    flight: .78, arc: .81, spin: 2.37, restYaw: -.53, scale: .97, fade: [2.17, 3.92] },
  { kind: 'rib', delay: .18, start: [-.25, -.13, .23], fall: [-1.26, -.22], skid: [-.23, .02],
    flight: .56, arc: .55, spin: -1.38, restYaw: -.52, scale: .88, fade: [9.83, 10.70] },
  { kind: 'rib', delay: .22, start: [.26, -.18, .24], fall: [1.22, .57], skid: [.15, .13],
    flight: .66, arc: .48, spin: 1.25, restYaw: .64, scale: .82, fade: [9.93, 10.66] },
  { kind: 'rib', delay: .27, start: [.23, -.33, .12], fall: [1.82, 1.31], skid: [.23, .17],
    flight: .58, arc: .38, spin: -1.40, restYaw: 1.18, scale: .65, fade: [9.72, 10.64] },
];

const bone = 0xecdfbb, shadow = 0xab946e, edge = 0xcbba93;

function boneShape(kind: FragmentKind): THREE.BufferGeometry {
  if (kind === 'thigh') return merge([
    at(cyl(.088, .120, .59, 7, bone, shadow), 0, .045, 0, 0, 0, -.10),
    at(sph(.143, bone, edge, 7, 5), .124, .362, .011, 0, 0, -.38, 1.13, .85, .92),
    at(cyl(.071, .087, .22, 7, edge, shadow), .072, .285, .005, 0, 0, -.61),
    ...[-.065, .072].map(x => at(sph(.096, bone, shadow, 7, 5), x, -.277, .016, 0, 0, 0, 1.12, .80, 1)),
  ]);
  if (kind === 'shin' || kind === 'forearm') {
    const forearm = kind === 'forearm';
    const long = forearm ? .40 : .53;
    const distance = forearm ? .061 : .076;
    return merge([
      at(cyl(.049, .076, long, 6, bone, shadow), -distance, 0, 0, 0, 0, -.17),
      at(cyl(.053, .039, long * .90, 6, edge, shadow), distance, .031, .023, 0, 0, .23),
      at(sph(forearm ? .075 : .101, bone, edge, 6, 5), -distance * .72, -long * .53, .012, 0, 0, 0, 1.12, .74, .90),
      at(sph(.065, bone, edge, 6, 5), distance * .63, long * .51, .008),
    ]);
  }
  if (kind === 'knuckles') return merge([
    at(box(.162, .190, .070, edge, shadow), 0, -.047, 0, 0, 0, .2),
    ...[-.064, 0, .061].map((x, i) => at(cyl(.032, .027, .115 - i * .009, 5, bone, shadow), x, .089, .008, 0, 0, (1 - i) * .16)),
  ]);
  const points = [[-.20, -.038], [-.15, .051], [-.066, .104], [.035, .114], [.123, .071], [.174, -.006]] as const;
  return merge(points.slice(1).map(([x, y], i) => {
    const [ax, ay] = points[i];
    return at(cyl(.025 - i * .002, .028 - i * .002, Math.hypot(x - ax, y - ay) + .013, 5, bone, shadow),
      (x + ax) / 2, (y + ay) / 2, 0, 0, 0, -Math.atan2(x - ax, y - ay));
  }));
}

function dustMask() {
  const width = 32;
  const pixels = new Uint8Array(width * width * 4);
  for (let y = 0; y < width; y++) for (let x = 0; x < width; x++) {
    const u = (x + .5 - width / 2) / (width / 2);
    const v = (y + .5 - width / 2) / (width / 2);
    const i = (y * width + x) * 4;
    const edgeMask = Math.max(0, 1 - Math.hypot(u, v));
    const grain = .79 + .21 * Math.sin(x * 2.91 + y * 3.42);
    pixels.set([255, 255, 255, Math.round(235 * edgeMask * edgeMask * grain)], i);
  }
  const map = new THREE.DataTexture(pixels, width, width);
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export class OpeningBoneScatterView {
  readonly group = new THREE.Group();
  private readonly fragments: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[];
  private readonly dust: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[];
  private readonly reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

  constructor() {
    this.group.name = 'Big Finish opening scatter';
    const shapes = new Map<FragmentKind, THREE.BufferGeometry>();
    this.fragments = BREAKUP.map(({ kind, scale }) => {
      let geometry = shapes.get(kind);
      if (!geometry) { geometry = boneShape(kind); shapes.set(kind, geometry); }
      const m = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true }));
      m.scale.setScalar(scale);
      return m;
    });
    const mask = dustMask();
    const patch = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.dust = [0, 1, 2, 3].map(() => new THREE.Mesh(patch, new THREE.MeshBasicMaterial({
      map: mask, color: 0xc3aa83, transparent: true, opacity: 0, depthWrite: false,
    })));
    this.group.add(...this.fragments, ...this.dust);
    this.reset();
  }

  reset() {
    this.group.visible = false;
  }

  update(frame: OpeningBoneScatterFrame | null) {
    if (!frame || !Number.isFinite(frame.time) || frame.time < OPENING_IMPACT_TIME || frame.time >= 11) {
      this.reset();
      return;
    }
    const { origin, strikeFrom, floorY } = frame;
    const clock = frame.time - OPENING_IMPACT_TIME;
    const reduced = frame.reducedMotion ?? this.reduced?.matches ?? false;
    this.group.visible = frame.time < 10.70;
    this.group.position.set(origin.x, floorY, origin.z);
    this.group.rotation.y = Math.atan2(origin.x - strikeFrom.x, origin.z - strikeFrom.z);

    for (const [i, part] of this.fragments.entries()) {
      const beat = BREAKUP[i], t = clock - beat.delay;
      const rest = (beat.kind === 'rib' ? .062 : .147) * beat.scale;
      const alpha = 1 - smooth((frame.time - beat.fade[0]) / (beat.fade[1] - beat.fade[0]));
      const composed = reduced && beat.kind === 'rib';
      // Reduced motion keeps only the small floor arrangement after the impact beat.
      part.visible = alpha > .01 && (reduced ? composed && clock >= .40 : t >= 0);
      if (!part.visible) continue;
      if (part.material.transparent !== (alpha < .999)) {
        part.material.transparent = alpha < .999;
        part.material.depthWrite = alpha >= .999;
        part.material.needsUpdate = true;
      }
      part.material.opacity = alpha;

      const [x, dy, z] = beat.start;
      if (t < beat.flight && !composed) {
        const p = clamp(t / beat.flight, 0, 1);
        const flightY = lerp(origin.y - floorY + dy, rest, p) + 4 * beat.arc * p * (1 - p);
        part.position.set(lerp(x, beat.fall[0], p), flightY, lerp(z, beat.fall[1], p));
        part.rotation.set(beat.spin * p, beat.restYaw * p, .28 + .79 * p, 'YXZ');
      } else {
        const p = composed ? 1 : clamp((t - beat.flight) / .72, 0, 1);
        const skid = 1 - (1 - p) ** 2;
        const bounce = Math.abs(Math.sin(p * Math.PI * 2)) * (1 - p) ** 2 * (beat.kind === 'rib' ? .09 : .22);
        part.position.set(beat.fall[0] + beat.skid[0] * skid, rest + bounce, beat.fall[1] + beat.skid[1] * skid);
        part.rotation.set(lerp(beat.spin, Math.sign(beat.spin) * Math.PI / 2, smooth(p)), beat.restYaw + p * .29, (1 - p) * 1.07, 'YXZ');
      }
    }

    // Four low patches extend along the stone without burying the torso silhouette.
    for (const [i, patch] of this.dust.entries()) {
      const time = clock - i * .045;
      const shapeAge = clamp(time / 1.05, 0, 1);
      const alpha = Math.sin(Math.PI * shapeAge) * (.29 - i * .035);
      patch.visible = !reduced && alpha > .006;
      if (!patch.visible) continue;
      patch.material.opacity = alpha;
      patch.position.set((i - 1.5) * (.24 + shapeAge * .13), .024 + .006 * i, i * .59 + shapeAge * 1.23);
      patch.scale.set(.64 + shapeAge * 1.17, 1, 1.22 + shapeAge * 1.70);
    }
  }
}
