import * as THREE from 'three/webgpu';
import type { Level } from '../sim/level';
import type { Game } from '../sim/game';
import { BATH_ATTENDANT_HEAD, BATHING_STEPS_SEA_OPENING, COAST_BATHING_STEPS, coastBathingRinseFlow, hasCoastBathingSteps } from '../sim/coast-bathing-steps';
import { v3 } from '../sim/math';
import { at, box, cyl, merge, plane, sph } from './geo';
import { activeShoreWorkSpeech, poseShoreWorkFace, poseShoreWorkHand } from './shore-stone-speaking';

import type { SeaOpening } from './coast-outboard-works';
export function bathingStepsSeaOpenings(level: Level, baseline: readonly SeaOpening[]): readonly SeaOpening[] {
  return hasCoastBathingSteps(level)
    ? [...baseline, BATHING_STEPS_SEA_OPENING].sort((a, b) => a.west - b.west)
    : baseline;
}

const coral = 0xaa685f, pale = 0xead8b5, blue = 0x628e92, brass = 0xae7d58;

const bath = COAST_BATHING_STEPS;
const dye = 0xab8e6d, ink = 0x413932;
const sweep = v3(bath.sweepX, -.30, 242.89);
const landings = v3(bath.surfX, -.51, 242.87);
const spout = v3(bath.rinse.x, bath.rinse.y + 1.054, bath.rinse.z + .088);

function bathAttendant(material: THREE.Material) {
  const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), material);
  const root = new THREE.Group();
  root.position.set(bath.attendant.x, bath.attendant.y, bath.attendant.z);
  root.add(mesh([
    at(box(.62, .74, .42, pale), 0, .68),
    at(box(.63, .29, .455, coral), 0, .72),
    ...[-.19, .19].map(x => at(box(.17, .35, .24, blue), x, .19, .02)),
  ]));
  const head = new THREE.Group();
  const h = BATH_ATTENDANT_HEAD;
  head.position.set(h.x, h.y, h.z);
  head.add(mesh([
    at(sph(.26, dye), 0, -.030, 0),
    ...[-.09, .09].map(x => at(sph(.033, ink), x, 0, .242)),
    at(cyl(.34, .35, .079, 9, pale), 0, .16, -.032),
    at(cyl(.18, .24, .17, 8, coral), 0, .26, -.032),
  ]));
  const mouth = mesh([at(box(.126, .031, .02, ink), 0, -.119, .244)]);
  head.add(mouth);
  const arms = [-1, 1].map(side => {
    const pivot = new THREE.Group();
    pivot.position.set(side * .345, .96, .045);
    pivot.add(mesh([
      at(cyl(.088, .103, .31, 7, pale), 0, -.14, 0),
      at(cyl(.086, .086, .075, 7, coral), 0, -.29, 0),
      at(box(.14, .166, .111, dye), .018 * side, -.385, .014, -.19),
      at(sph(.053, dye), -.049 * side, -.35, .035),
    ]));
    root.add(pivot);
    return pivot;
  });
  root.add(head);
  return { root, head, mouth, arms };
}

export class CoastBathingStepsView {
  readonly group = new THREE.Group();
  private readonly rinseStream = new THREE.Group();
  private readonly host?: ReturnType<typeof bathAttendant>;
  private readonly reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

  constructor(level: Level) {
    if (!hasCoastBathingSteps(level)) return;
    const { water, bounds, rinse, bathers } = COAST_BATHING_STEPS;
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    const wet = new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xd0ffff, transparent: true, opacity: .56,
      depthWrite: false, side: THREE.DoubleSide });
    const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), material);
    const width = bounds.east - bounds.west, depth = bounds.north - bounds.south;
    const surface = new THREE.Mesh(plane(width, depth, 0x529fa3), wet);
    surface.rotation.x = -Math.PI / 2;
    surface.position.set((bounds.west + bounds.east) / 2, water.surfaceY, (bounds.south + bounds.north) / 2);
    this.group.add(surface);

    const fitting = mesh([
      at(box(1.44, .10, .96, brass), 0, .68),
      at(box(1.31, .58, .86, 0x968575), 0, .33),
      ...[-.37, -.19, 0, .19, .37].map(x => at(box(.033, .022, .73, blue), x, .744)),
      at(cyl(.065, .082, 1.20, 8, brass), 0, .60, -.37),
      at(box(.119, .14, .51, brass), 0, 1.16, -.15),
      at(box(.13, .12, .13, brass), 0, 1.115, .088),
    ]);
    fitting.position.set(rinse.x, rinse.y, rinse.z);
    this.group.add(fitting);
    this.rinseStream.position.set(rinse.x, rinse.y + 1.054, rinse.z + .088);
    this.rinseStream.add(new THREE.Mesh(at(cyl(.035, .027, .31, 7, 0xa2e5d7), 0, -.155), wet));
    this.rinseStream.visible = false;
    this.group.add(this.rinseStream);

    this.host = bathAttendant(material);
    this.group.add(this.host.root);
    for (const [i, guest] of bathers.entries()) {
      const body = mesh([
        at(sph(.31, i ? blue : coral), 0, .35),
        at(sph(.25, i ? 0xa8aa84 : 0xc0aa8d), 0, .73, .08),
        ...[-.073, .073].map(x => at(sph(.034, 0x413932), x, .77, .315)),
        ...[-.24, .24].map(x => at(sph(.17, pale), x, .22, .22, 0, 0, 0, 1, .61, 1.27)),
        at(box(.48, .10, .15, i ? coral : pale), 0, .46, .25),
      ]);
      body.position.set(guest.x, guest.y, guest.z);
      body.rotation.y = i ? -Math.PI / 2 : .31;
      this.group.add(body);
    }
  }

  update(game: Game, title: boolean) {
    this.group.visible = !title;
    const flow = coastBathingRinseFlow(game);
    this.rinseStream.visible = flow > .01;
    this.rinseStream.scale.set(.58 + .42 * flow, flow, .58 + .42 * flow);
    const host = this.host;
    if (title || !host) return;
    const speech = activeShoreWorkSpeech(game);
    const line = speech?.who === 'Bath attendant' ? speech : undefined;
    const reduced = this.reducedMotion?.matches ?? false;
    const p = game.player.pos;
    const checkingRinse = game.mode === 'play' && flow > 0 && flow < 1
      && Math.hypot(p.x - bath.pedal.x, p.z - bath.pedal.z) < 2.2
      && Math.abs(p.y - bath.pedal.y) < 1.25;
    const target = line?.beat === 'bath-paths' ? (!reduced && line.shown > 38 ? landings : sweep)
      : line?.beat === 'bath-rinse' || checkingRinse ? spout : undefined;
    poseShoreWorkFace(host.head, host.mouth, line, reduced, line?.beat === 'bath-rinse' ? .09 : -.04);
    poseShoreWorkHand(host.arms[0], bath.attendant, target === sweep ? target : undefined);
    poseShoreWorkHand(host.arms[1], bath.attendant, target === sweep ? undefined : target,
      checkingRinse && !reduced ? .10 * Math.sin(flow * Math.PI) : 0);
  }
}
