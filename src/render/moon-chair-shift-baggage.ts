import * as THREE from 'three/webgpu';
import type { MoonBaggageRest } from '../sim/moon-chair-shift';
import type { V3 } from '../sim/math';
import { at, box, cyl, merge, paint, sph, torus } from './geo';

export type BaggageKind = MoonBaggageRest['id'];

const felt = 0x444065;
const skin = 0xc8b5c6;
const dark = 0x322e42;
const brass = 0xbc9862;
const paper = 0xeadaba;
const leather = 0x6e4d45;

export const BAG_PROFILES = {
  ring: { height: .435, side: -1, carryY: .74, carryZ: .08 },
  square: { height: .628, side: 1, carryY: .81, carryZ: .15 },
  hall: { height: .356, side: -1, carryY: .64, carryZ: .26 },
} as const;

function form(parts: THREE.BufferGeometry[], mat: THREE.Material) {
  return new THREE.Mesh(merge(parts), mat);
}

function keyBit(x: number, y: number, z: number, rz: number) {
  return [
    at(torus(.038, .011, brass, Math.PI * 2, 4, 8), x, y, z, 0, 0, rz),
    at(box(.021, .098, .018, brass), x + .062 * Math.sin(rz), y - .064 * Math.cos(rz), z, 0, 0, rz),
    at(box(.044, .027, .022, brass), x + .105 * Math.sin(rz), y - .106 * Math.cos(rz), z, 0, 0, rz),
  ];
}

export function makeMoonBag(kind: BaggageKind, tint: number, mat: THREE.Material) {
  const height = BAG_PROFILES[kind].height;
  const parts = kind === 'ring' ? [
    at(box(.51, .36, .29, leather), 0, .18),
    at(box(.51, .091, .30, tint), 0, .30),
    at(box(.089, .064, .035, brass), 0, .24, .168),
    ...[-.18, .18].map(x => at(box(.041, .33, .302, dark), x, .182)),
    ...keyBit(.14, .29, .176, .39), ...keyBit(.22, .27, .176, -.25),
  ] : kind === 'square' ? [
    at(box(.44, .52, .23, 0x485663), 0, .26),
    at(box(.40, .46, .048, tint), 0, .27, .119),
    at(box(.31, .064, .055, paper), -.03, .408, .153, 0, 0, -.10),
    at(box(.34, .068, .057, paper), 0, .345, .157, 0, 0, -.10),
    ...[-.15, .15].map(x => at(box(.041, .52, .25, dark), x, .26)),
  ] : [
    at(box(.65, .24, .35, leather), 0, .12),
    at(box(.64, .074, .36, tint), 0, .205),
    ...[-.22, -.11, 0, .11, .22].map(x => at(box(.031, .19, .363, 0xa47d63), x, .103, 0, 0, 0, .11)),
    at(box(.22, .076, .03, brass), .014, .157, .193),
    at(box(.148, .032, .034, dark), .014, .162, .211),
  ];
  parts.push(at(box(.17, .056, .069, dark), 0, height),
    ...[-.071, .071].map(x => at(box(.037, .094, .055, dark), x, height - .058)));
  return form(parts, mat);
}

export function makeMoonBaggageRest(rest: MoonBaggageRest, mat: THREE.Material) {
  const { width, depth, top, id, at: point } = rest;
  const group = new THREE.Group();
  group.position.set(point.x, point.y, point.z);
  const label = id === 'ring' ? 'RING / OBSERVATORY' : id === 'square' ? 'SQUARE / APPOINTMENT' : 'HALL / STAY HERE';
  const burgundy = 0x70514d;
  const parts = [
    at(box(width, .12, depth, 0x897260), 0, top - .06, 0),
    at(box(.50, .16, .42, burgundy), 0, .08),
    at(box(.42, .27, .35, dark), 0, .24),
    at(box(width - .05, .024, depth - .045, 0xb9a47d), 0, top - .011),
    ...[-1, 1].map(side => at(box(.045, .04, depth - .06, brass), side * (width / 2 - .026), top + .006)),
  ];
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 72;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#35374b'; ctx.fillRect(0, 0, 256, 72);
  ctx.strokeStyle = '#c4a378'; ctx.lineWidth = 3; ctx.strokeRect(5, 5, 246, 62);
  ctx.lineWidth = 4; ctx.beginPath();
  if (id === 'ring') ctx.arc(28, 35, 12, 0, Math.PI * 2);
  else if (id === 'square') ctx.rect(16, 23, 24, 24);
  else { ctx.moveTo(16, 34); ctx.lineTo(40, 34); ctx.moveTo(18, 35); ctx.lineTo(18, 45); ctx.moveTo(38, 35); ctx.lineTo(38, 45); }
  ctx.stroke();
  ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  ctx.fillStyle = '#f4e5c9'; ctx.font = 'bold 25px sans-serif';
  ctx.fillText(label, 145, 36, 186);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  const text = new THREE.MeshBasicMaterial({ map: texture });
  for (const side of [-1, 1]) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(width - .075, .195), text);
    face.position.set(0, .283, side * .227);
    face.rotation.y = side > 0 ? 0 : Math.PI;
    group.add(face);
  }
  group.add(form(parts, mat));
  return group;
}

function arm(side: number, cuff: number, mat: THREE.Material) {
  return {
    start: new THREE.Vector3(side * .23, 1.145, .06),
    upper: form([cyl(.080, .104, 1, 7, felt)], mat),
    lower: form([cyl(.073, .083, 1, 7, felt)], mat),
    hand: form([at(cyl(.092, .080, .07, 8, cuff), 0, .061), at(sph(.075, skin), 0, -.012, .014)], mat),
    side,
  };
}

function boot(mat: THREE.Material) {
  return form([at(box(.165, .137, .29, dark), 0, .068, .053)], mat);
}

export function makeMoonPassenger(kind: BaggageKind, tint: number, mat: THREE.Material) {
  const root = new THREE.Group(), cloak = new THREE.Group(), head = new THREE.Group();
  const left = arm(-1, kind === 'square' ? paper : tint, mat), right = arm(1, kind === 'square' ? paper : tint, mat);
  const boots = [boot(mat), boot(mat)] as const;
  const coat = new THREE.LatheGeometry([new THREE.Vector2(.47, .04), new THREE.Vector2(.43, .48),
    new THREE.Vector2(.27, 1.16), new THREE.Vector2(.17, 1.30)], 12);
  cloak.add(form([paint(coat, felt, 0x383454),
    at(box(.15, .24, .055, tint), .185, .89, .30, 0, .10, -.17)], mat));
  coat.dispose();
  head.position.set(0, 1.50, .027);
  const eyes = [-.085, .085].map(x => at(sph(.035, dark), x, .015, .223));
  const hatHeight = kind === 'ring' ? .57 : kind === 'square' ? .67 : .41;
  head.add(form([
    sph(.25, skin),
    at(cyl(.484, .455, .073, 14, felt), 0, .238),
    at(cyl(.025, .285, hatHeight, 12, felt), kind === 'hall' ? -.105 : -.043, .27 + hatHeight / 2, 0, 0, 0,
      kind === 'hall' ? .32 : .15),
    at(cyl(.276, .286, .067, 12, tint), 0, .278),
    ...eyes,
    at(box(.13, .057, .024, dark), 0, -.081, .223),
  ], mat));
  const jaw = form([box(.137, .048, .039, skin)], mat);
  jaw.position.set(0, -.099, .233);
  head.add(jaw);
  for (const limb of [left, right]) root.add(limb.upper, limb.lower, limb.hand);
  root.add(cloak, head, ...boots);
  return { root, cloak, head, jaw, left, right, boots };
}

export type MoonPassengerRig = ReturnType<typeof makeMoonPassenger>;
type Arm = MoonPassengerRig['left'];
const vertical = new THREE.Vector3(0, 1, 0);
const along = new THREE.Vector3(), elbow = new THREE.Vector3(), bend = new THREE.Vector3(), delta = new THREE.Vector3();
function sleeve(link: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) {
  delta.subVectors(b, a);
  const distance = delta.length();
  link.scale.y = distance;
  link.quaternion.setFromUnitVectors(vertical, delta.multiplyScalar(1 / Math.max(.001, distance)));
  link.position.copy(a).lerp(b, .5);
}

export function moonArmPose(arm: Arm, hand: V3, wrist: number) {
  const { start } = arm;
  along.set(hand.x - start.x, hand.y - start.y, hand.z - start.z);
  const distance = Math.max(.09, along.length());
  along.normalize();
  bend.set(arm.side, -.58, -.25).addScaledVector(along, -(arm.side * along.x - .58 * along.y - .25 * along.z)).normalize();
  // Keep the visible hand on the handle. Most reaches stay inside both sleeves' combined rest length.
  elbow.copy(start).addScaledVector(along, distance * .49)
    .addScaledVector(bend, Math.sqrt(Math.max(.002, .295 * .295 - (distance / 2) ** 2)));
  arm.hand.position.set(hand.x, hand.y, hand.z);
  arm.hand.rotation.set(-.13, arm.side * .21, wrist);
  sleeve(arm.upper, start, elbow);
  sleeve(arm.lower, elbow, arm.hand.position);
}
