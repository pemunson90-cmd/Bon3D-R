import * as THREE from 'three/webgpu';
import { finalSkull } from './final-skull';
import { at, box, cone, cyl, merge } from './geo';

const cloth = 0x1e1630, lining = 0x120e1c, glove = 0x493a44;
const up = new THREE.Vector3(0, 1, 0);
const reach = new THREE.Vector3();
const shoulder = new THREE.Vector3(1.08, 6.54, .22);
const elbow = new THREE.Vector3();
type Holder = {
  skull: THREE.Group; hand: THREE.Group; brace: THREE.Group;
  sleeve: THREE.Mesh; forearm: THREE.Mesh; cloak: THREE.Group;
};
const holders = new WeakMap<THREE.Group, Holder>();
const reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

export function attachSkullHolder(root: THREE.Group, material: THREE.Material, skullMaterial: THREE.Material) {
  const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), material);
  const skull = finalSkull(skullMaterial);
  skull.name = 'skull';
  root.add(skull);

  const hand = new THREE.Group();
  hand.add(mesh([
    box(.36, .23, .27, glove),
    ...[-.13, -.043, .043, .13].map(x => at(box(.073, .10, .27, glove), x, .102, .13, -.21)),
    at(box(.105, .23, .13, glove), .16, .145, .032, 0, 0, -.28),
  ]));
  const sleeve = mesh([cyl(.28, .37, 1, 7, cloth, lining)]);
  const forearm = mesh([
    cyl(.19, .275, 1, 7, cloth, lining),
    at(cyl(.224, .224, .105, 7, 0x433348), 0, .426),
  ]);
  const cloak = new THREE.Group();
  cloak.position.set(-.81, 6.12, -.35);
  cloak.add(mesh([at(cone(.63, 4.6, 5, cloth, lining), -.24, -2.08, .03, 0, 0, -.15)]));
  const brace = new THREE.Group();
  brace.position.set(-.87, 5.84, .57);
  brace.add(mesh([
    at(cyl(.29, .21, 1.24, 7, cloth, lining), -.21, -.42, 0, .23, 0, -.2),
    at(box(.27, .28, .23, glove), -.33, -.92, .13),
  ]));
  root.add(sleeve, forearm, hand, cloak, brace);
  holders.set(root, { skull, hand, sleeve, forearm, cloak, brace });
  poseSkullHolder(root, 0, false);
}

function span(object: THREE.Mesh, from: THREE.Vector3, to: THREE.Vector3) {
  reach.subVectors(to, from);
  object.position.copy(from).addScaledVector(reach, .5);
  object.scale.y = reach.length() + .085;
  object.quaternion.setFromUnitVectors(up, reach.normalize());
}

/** The wrist and its two sleeve segments derive from the same carried position. */
export function poseSkullHolder(root: THREE.Group, time: number, caught: boolean, warning = 0, impact = 0, finale = false) {
  const h = holders.get(root);
  if (!h) return;
  const reduced = reducedMotion?.matches ?? false;
  const drift = reduced ? 0 : Math.sin(time * 5) * .12;
  const gathering = warning > 0 ? Math.max(0, 1 - warning / 1.35) : 0;
  const pull = reduced ? 0 : Math.max(gathering, Math.min(1, impact / .30));
  const size = finale ? 1 / .72 : 1.13;
  h.skull.visible = !caught;
  h.skull.scale.setScalar(size);
  h.skull.position.set(3.3 - .47 * pull, 8.3 + drift - .25 * pull, 1.2 + .13 * pull);
  h.skull.rotation.y = -.15 + .17 * pull;

  if (caught) {
    elbow.set(1.49, 5.88, .61);
    h.hand.position.set(1.19, 5.48, 1.63);
  } else {
    elbow.set(2.18 - .34 * pull, 7.06 - .28 * pull, .72);
    h.hand.position.copy(h.skull.position);
    h.hand.position.y -= .29 * size;
    h.hand.position.z -= .034;
  }
  h.hand.rotation.set(caught ? -.39 : -.09, caught ? -.28 : -.13, caught ? -.5 : .14 * pull);
  span(h.sleeve, shoulder, elbow);
  span(h.forearm, elbow, h.hand.position);
  h.brace.rotation.x = caught ? -.72 : -.23 - .26 * pull;
  h.cloak.rotation.x = caught ? -.29 : (reduced ? .04 : .075 + Math.sin(time * 2) * .044 + .13 * pull);
  h.cloak.rotation.z = caught ? .25 : -.07 - .14 * pull;
}

/** Opening-only offsets on the existing carry rig. Finale staging uses its own pose. */
export function poseOpeningSkullHolder(root: THREE.Group, beat: {
  follow: number; carry: number; cloakSwing: number; trail: number;
}) {
  const h = holders.get(root);
  if (!h) return;
  const { follow, carry, cloakSwing, trail } = beat;
  const size = 1.13;
  h.skull.visible = true;
  h.skull.scale.setScalar(size);
  h.skull.position.set(3.30 - .22 * follow - .62 * carry, 8.30 - .24 * follow - .42 * carry,
    1.20 + .20 * follow + .12 * carry);
  h.skull.rotation.set(-.07 * follow, -.15 + .21 * carry, -.06 * follow);
  h.hand.position.copy(h.skull.position);
  h.hand.position.y -= .29 * size;
  h.hand.position.z -= .034;
  h.hand.rotation.set(-.09 + .06 * follow, -.13 + .15 * carry, .13 * follow);
  elbow.set(2.18 - .20 * follow - .35 * carry, 7.06 - .19 * follow - .29 * carry, .72 + .13 * follow);
  span(h.sleeve, shoulder, elbow);
  span(h.forearm, elbow, h.hand.position);
  h.brace.rotation.set(-.32 - 1.12 * follow + .13 * carry, -.17 - .24 * follow, -.11 - .19 * follow);
  h.cloak.rotation.set(.058 + .19 * cloakSwing + .10 * trail, -.07 * trail, -.075 - .14 * cloakSwing - .14 * trail);
}
