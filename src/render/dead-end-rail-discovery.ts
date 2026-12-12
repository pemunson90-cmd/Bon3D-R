import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { RAIL_DISCOVERY_LAYOUT as L, railDiscoveryStage } from '../sim/dead-end-rail-discovery';
import { at, box, cyl, merge } from './geo';

const leather = 0x664034;
const blue = 0x66879c;
const brown = 0x985c44;
const brass = 0xc49b54;
const paper = 0xe3d09b;
const ink = 0x423d38;

function caseParts(matches: boolean) {
  const strap = matches ? blue : brown;
  const caseCorners = [-1, 1].flatMap(x => [-1, 1].flatMap(z => {
    if (matches && x === 1 && z === 1) return [];
    return [at(box(.085, .094, .09, brass), x * .315, .053, z * .182)];
  }));
  return [
    at(box(.72, .295, .45, leather), 0, .15, 0),
    at(box(.73, .028, .46, 0x452f2a), 0, .222, 0),
    ...caseCorners,
    ...[-.12, .12].map(x => at(box(.052, .09, .055, ink), x, .34, .045)),
    at(box(.25, .05, .059, ink), 0, .382, .045),
    at(box(.061, .019, .33, strap), .02, .308, .054),
    at(box(.062, .12, .035, strap), .02, .359, .168),
    at(box(.065, .14, .035, strap), .02, .24, .236),
  ];
}

export class DeadEndRailDiscoveryView {
  readonly group = new THREE.Group();
  private readonly material = new THREE.MeshLambertMaterial({ vertexColors: true });
  private readonly matched: THREE.Mesh;
  private readonly attachedClaim: THREE.Mesh;
  private readonly closedMark: THREE.Mesh;

  constructor() {
    const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), this.material);
    this.matched = mesh(caseParts(true));
    const lookAlike = mesh(caseParts(false));
    lookAlike.position.set(L.wrong.x, L.wrong.y, L.wrong.z);
    lookAlike.rotation.y = L.yaw;
    const claim = new THREE.Group();
    const stand = mesh([
      at(box(.79, .046, .43, leather), 0, .023, 0),
      ...[-.31, .31].map(x => at(box(.06, .39, .07, leather), x, .19, -.09)),
    ]);
    const card = mesh([
      box(.72, .43, .029, paper),
      at(box(.32, .146, .013, leather), -.105, -.02, .021),
      at(box(.042, .19, .014, blue), -.12, .004, .031),
      ...[-.08, .02, .12].map(y => at(box(.17, .017, .012, ink), .224, y, .025)),
      at(box(.05, .042, .014, brass), -.247, -.088, .032),
      at(box(.05, .042, .014, paper), .026, -.088, .032),
    ]);
    card.position.set(0, .253, .06);
    card.rotation.x = -.43;
    claim.position.set(L.claim.x, L.claim.y, L.claim.z);
    claim.rotation.y = L.yaw;
    claim.add(stand, card);
    this.closedMark = mesh([
      at(cyl(.091, .091, .02, 9, 0x917c45), .235, -.105, .035, Math.PI / 2),
      at(box(.116, .017, .01, paper), .236, -.11, .05, 0, 0, -.58),
    ]);
    card.add(this.closedMark);
    this.attachedClaim = mesh([
      at(box(.217, .16, .021, paper), .115, .28, .244, 0, 0, -.16),
      at(box(.128, .02, .012, ink), .115, .28, .26, 0, 0, -.16),
      at(box(.09, .045, .027, brass), .082, .367, .213),
    ]);
    this.matched.add(this.attachedClaim);
    this.group.add(lookAlike, claim, this.matched);
  }

  update(game: Game, title: boolean) {
    this.group.visible = !title;
    if (title) return;
    const stage = railDiscoveryStage(game.flags);
    const returned = stage === 'returned';
    this.closedMark.visible = returned;
    this.attachedClaim.visible = returned;
    this.matched.visible = stage !== 'carrying' || game.zone === 'town';
    if (stage === 'carrying') {
      const p = game.player;
      const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
      this.matched.position.set(p.pos.x - .61 * c + .12 * s, p.pos.y + (p.form === 'upright' ? .35 : -.16),
        p.pos.z + .61 * s + .12 * c);
      this.matched.rotation.y = p.yaw;
      this.matched.scale.setScalar(.78);
    } else {
      const point = returned ? L.counter : L.correct;
      this.matched.position.set(point.x, point.y, point.z);
      this.matched.rotation.y = L.yaw;
      this.matched.scale.setScalar(1);
    }
  }
}
