// Bellweather Grove is original provisional content, isolated from the preview runtime.
import * as THREE from 'three/webgpu';
import { GROVE, GROVE_RETURN_PATH, terrainHeight, PATH_WIDTH, EXTENT } from './layout.mjs';
import { C, seeded, colorGeometry, transform, mergeGeometry, box, cylinder, ball, ring, branch, leafGeometry, mesh } from './world-helpers.mjs';

const TAU = Math.PI * 2;
const chalk = 0xd4c7ab, plum = 0x947589, pink = 0xc6a1a0, rose = 0xe6b6b0;

function groundDisc(x, z, radius, color) {
  const vertices = [], segments = 48;
  for (let i = 0; i < segments; i++) {
    const a = i / segments * TAU, b = (i + 1) / segments * TAU;
    const points = [[x, z], [x + Math.cos(b) * radius, z + Math.sin(b) * radius], [x + Math.cos(a) * radius, z + Math.sin(a) * radius]];
    for (const [xx, zz] of points) vertices.push(xx, terrainHeight(xx, zz) + .035, zz);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3)); geometry.computeVertexNormals();
  return colorGeometry(geometry, color, color);
}

function buildWidow(lit, glow) {
  const group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  const pieces = [];
  pieces.push(transform(cylinder(.26, .32, 1.2, 0xb2a18a, 0x6f6658), 0, .62, 0));
  pieces.push(transform(cylinder(.32, .58, .67, 0x655564, 0x3e4243, 9), 0, .96, 0));
  pieces.push(transform(ball(.42, chalk, 0x8a816d, 1), 0, 1.34, .04, 0, 0, 0, 1, 1, .85));
  const cap = colorGeometry(new THREE.SphereGeometry(.95, 11, 6, 0, TAU, 0, Math.PI / 2), plum, 0x594c59);
  pieces.push(transform(cap, -.04, 1.59, -.06, .06, 0, -.12, 1, .58, .85));
  pieces.push(transform(ball(.27, 0xc4a681, 0x8f7469), .48, 1.78, .06, 0, 0, 0, 1.1, .2, 1));
  for (const side of [-1, 1]) {
    pieces.push(transform(box(.21, .11, .35, 0x5d514d), side * .25, .08, .1));
    pieces.push(branch([side * .3, 1.16, .02], [side * .54, .71, .17], .065, .04, chalk));
    pieces.push(transform(ball(.06, 0x252e2c), side * .14, 1.4, .36, 0, 0, 0, 1, .7, .5));
    pieces.push(branch([side * .08, 1.48, .35], [side * .23, 1.45, .34], .025, .018, 0x685d50));
  }
  pieces.push(branch([.64, .03, .3], [.64, 1.43, .3], .04, .035, C.barkLight));
  pieces.push(branch([.64, 1.43, .3], [.85, 1.58, .3], .035, .02, C.barkLight));
  pieces.push(branch([-.57, .76, .17], [-.69, .65, .26], .035, .02, chalk));
  mesh(mergeGeometry(pieces), lit, body);
  const lantern = mesh(ball(.105, C.amber), glow, body, -.68, .49, .26);
  mesh(cylinder(.14, .14, .03, C.barkLight), lit, body, -.68, .37, .26);
  mesh(cylinder(.14, .09, .05, C.barkLight), lit, body, -.68, .62, .26);
  const shawl = mesh(leafGeometry(.45, .3, 0x8a7889), lit, body, -.15, .78, .45); shawl.rotation.x = -1.3;
  const marker = mesh(transform(ring(.22, .025, C.amber, TAU, 20), 0, 2.5, 0), glow, group);
  return { group, body, lantern, marker };
}

export function createGroveView({ scene, lit, glow, routeGeometry, cameraObstacles }) {
  const group = new THREE.Group(); group.name = 'bellweather-grove'; scene.add(group);
  const staticParts = [], accents = [], rng = seeded(55127), pods = [];
  const padY = terrainHeight(GROVE.pad.x, GROVE.pad.z), treeY = terrainHeight(GROVE.tree.x, GROVE.tree.z);
  const widow = buildWidow(lit, glow);
  widow.group.position.set(GROVE.npc.x, terrainHeight(GROVE.npc.x, GROVE.npc.z), GROVE.npc.z);
  widow.group.rotation.y = -.8; widow.group.name = 'widow-wicker'; group.add(widow.group);

  // A split survey-marked stump keeps the grove's local conflict visible.
  // The solid base uses the same radius as grove tree collision.
  const stump = mesh(cylinder(GROVE.tree.radius, GROVE.tree.radius, 5.5, chalk, 0x6d625c, 13), lit, group, GROVE.tree.x, treeY + 2.75, GROVE.tree.z);
  stump.name = 'rowan-split-stump'; cameraObstacles.push(stump);
  for (const side of [-1, 1]) {
    staticParts.push(branch([GROVE.tree.x + side * .7, treeY + 4, GROVE.tree.z], [GROVE.tree.x + side * 1.15, treeY + 8.5, GROVE.tree.z - .7], .48, .12, chalk, 0x80746a));
    staticParts.push(branch([GROVE.tree.x + side * .5, treeY + 3.5, GROVE.tree.z + .2], [GROVE.tree.x + side * 3.4, treeY + 6.6, GROVE.tree.z + .5], .27, .035, chalk, 0x80746a));
  }
  // A blackened split and two diagonal survey cuts are part of the stump, not a doorway.
  staticParts.push(transform(box(.22, 3.6, .04, 0x403d40), GROVE.tree.x, treeY + 3.8, GROVE.tree.z + GROVE.tree.radius + .02));
  staticParts.push(transform(box(1, .1, .04, 0xc49d80), GROVE.tree.x, treeY + 1.9, GROVE.tree.z + GROVE.tree.radius + .04, 0, 0, .5));
  staticParts.push(transform(box(1, .1, .04, 0xc49d80), GROVE.tree.x, treeY + 1.9, GROVE.tree.z + GROVE.tree.radius + .05, 0, 0, -.5));
  staticParts.push(transform(box(1.9, .55, .045, chalk), GROVE.tree.x, treeY + 2.8, GROVE.tree.z + GROVE.tree.radius + .055));
  for (let bundle = 0; bundle < 4; bundle++) {
    const center = GROVE.tree.x - .7 + bundle * .43, count = bundle < 3 ? 4 : 2;
    for (let n = 0; n < count; n++) staticParts.push(transform(box(.025, .28, .02, 0x4b4647), center + n * .075, treeY + 2.8, GROVE.tree.z + GROVE.tree.radius + .09));
    if (bundle < 3) staticParts.push(transform(box(.34, .025, .02, 0x4b4647), center + .11, treeY + 2.8, GROVE.tree.z + GROVE.tree.radius + .095, 0, 0, .45));
  }
  const fallenX = EXTENT + 4, fallenZ = -39;
  staticParts.push(branch([fallenX, treeY + 1.2, fallenZ], [fallenX + 8, treeY + 3, fallenZ - 12], 1.7, .65, chalk, 0x796e64, 10));
  staticParts.push(branch([fallenX + 6, treeY + 2.8, fallenZ - 9], [fallenX + 10, treeY + 3, fallenZ - 5], .55, .04, chalk));

  for (let i = 0; i < 8; i++) {
    const angle = i / 8 * TAU, radius = 2.7 + rng() * .8;
    const x = GROVE.tree.x + Math.cos(angle) * radius, z = GROVE.tree.z + Math.sin(angle) * radius, y = treeY + 5.7 + rng() * 1.7;
    staticParts.push(branch([GROVE.tree.x + Math.cos(angle), treeY + 6.6, GROVE.tree.z + Math.sin(angle)], [x, y + .6, z], .1, .02, chalk));
    staticParts.push(branch([x, y + .6, z], [x, y - .2, z], .018, .018, C.barkLight));
    const pod = new THREE.Group(); pod.position.set(x, y, z); group.add(pod);
    mesh(transform(ball(.44, pink, plum, 1), 0, -.32, 0, 0, 0, 0, 1, 1.15, 1), lit, pod);
    mesh(transform(ring(.3, .035, chalk, TAU, 12), 0, -.55, 0, Math.PI / 2), lit, pod);
    const heart = mesh(ball(.09, C.amber), glow, pod, 0, -.64, 0);
    pods.push({ pod, heart, phase: i * .8 });
  }

  // The chalk trail follows actual terrain from the original east ridge into the new grove.
  const approach = [{ x: 20, z: -10 }, { x: 27, z: -18 }, { x: 31, z: -24 }, GROVE.npc];
  for (let k = 0; k < approach.length - 1; k++) {
    const a = approach[k], b = approach[k + 1], distance = Math.hypot(a.x - b.x, a.z - b.z), count = Math.ceil(distance / 1.8);
    for (let i = 0; i < count; i++) {
      const t = i / count, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
      accents.push(transform(ball(.15, rose), x, terrainHeight(x, z) + .045, z, 0, 0, 0, 1, .24, 1));
      for (const side of [-1, 1]) staticParts.push(transform(leafGeometry(.42, .22, chalk), x + side * .85, terrainHeight(x + side * .85, z) + .02, z, -.22, side * .9, 0));
    }
  }
  for (let i = 0; i < 100; i++) {
    const x = 29 + rng() * 23, z = -41 + rng() * 27;
    if (Math.hypot(x - GROVE.pad.x, z - GROVE.pad.z) < 3.2 || Math.hypot(x - GROVE.npc.x, z - GROVE.npc.z) < 2.2 || Math.hypot(x - GROVE.tree.x, z - GROVE.tree.z) < 2.5) continue;
    staticParts.push(transform(leafGeometry(.45 + rng() * .6, .35, i % 3 === 0 ? pink : chalk), x, terrainHeight(x, z) + .025, z, -.2, rng() * TAU, 0));
  }

  const bouncePad = mesh(groundDisc(GROVE.pad.x, GROVE.pad.z, GROVE.pad.radius, rose), lit, group); bouncePad.name = 'grove-bounce-pad';
  const bounceHaloMat = glow.clone(); bounceHaloMat.transparent = true; bounceHaloMat.depthWrite = false;
  const bounceHalo = mesh(transform(ring(GROVE.pad.radius, .045, chalk, TAU, 40), 0, 0, 0, Math.PI / 2), bounceHaloMat, group, GROVE.pad.x, padY + .07, GROVE.pad.z);
  const bounceCenter = mesh(transform(ball(.36, pink, plum, 1), 0, 0, 0, 0, 0, 0, 1, .12, 1), lit, group, GROVE.pad.x, padY + .025, GROVE.pad.z);
  for (let i = 0; i < 8; i++) {
    const angle = i / 8 * TAU;
    accents.push(transform(ball(.07, chalk), GROVE.pad.x + Math.cos(angle) * GROVE.pad.radius * .7, terrainHeight(GROVE.pad.x + Math.cos(angle) * GROVE.pad.radius * .7, GROVE.pad.z + Math.sin(angle) * GROVE.pad.radius * .7) + .045, GROVE.pad.z + Math.sin(angle) * GROVE.pad.radius * .7, 0, 0, 0, 1, .4, 1));
  }

  const ringViews = GROVE.rings.map((def, i) => {
    const target = new THREE.Group(); target.position.set(def.x, def.y, def.z); target.name = `grove-flight-ring-${i + 1}`; group.add(target);
    const material = new THREE.MeshBasicMaterial({ color: rose, transparent: true, opacity: .48, side: THREE.DoubleSide });
    mesh(new THREE.TorusGeometry(def.radius, .065, 6, 36), material, target);
    for (let n = 0; n <= i; n++) mesh(new THREE.IcosahedronGeometry(.09), material, target, (n - i / 2) * .26, def.radius + .28, 0);
    const next = GROVE.rings[i + 1] ?? GROVE.landing, previous = GROVE.rings[i - 1] ?? GROVE.pad;
    target.lookAt(new THREE.Vector3(def.x + next.x - previous.x, def.y + (next.y ?? padY) - (previous.y ?? padY), def.z + next.z - previous.z));
    return { target, material, def };
  });

  const landing = GROVE.landing;
  const shelf = mesh(cylinder(landing.radius, landing.radius * .83, .45, pink, plum, 40), lit, group, landing.x, landing.y - .225, landing.z); shelf.name = 'grove-landing-shelf'; cameraObstacles.push(shelf);
  for (let i = 0; i < 12; i++) {
    const angle = i / 12 * TAU;
    staticParts.push(transform(leafGeometry(1.1, .65, chalk), landing.x + Math.sin(angle) * landing.radius * .78, landing.y - .35, landing.z + Math.cos(angle) * landing.radius * .78, .7, angle, 0));
  }
  const landingRingMat = new THREE.MeshBasicMaterial({ color: rose, transparent: true, opacity: .7 });
  const landingRing = mesh(new THREE.TorusGeometry(landing.radius * .75, .045, 5, 32), landingRingMat, group, landing.x, landing.y + .045, landing.z); landingRing.rotation.x = Math.PI / 2;
  const landingSeed = mesh(ball(.18, C.amber), glow, group, landing.x, landing.y + .45, landing.z);

  const bridgeMat = lit.clone(); bridgeMat.polygonOffset = true; bridgeMat.polygonOffsetFactor = -1; bridgeMat.polygonOffsetUnits = -1;
  const bridge = mesh(routeGeometry(GROVE_RETURN_PATH, chalk, .38), bridgeMat, group); bridge.name = 'grove-return-spur'; cameraObstacles.push(bridge);
  const bridgeTrim = new THREE.Group(); group.add(bridgeTrim);
  const trimParts = [];
  for (let k = 0; k < GROVE_RETURN_PATH.length - 1; k++) {
    const a = GROVE_RETURN_PATH[k], b = GROVE_RETURN_PATH[k + 1], length = Math.hypot(b.x - a.x, b.z - a.z), count = Math.ceil(length / 2.1), angle = Math.atan2(b.x - a.x, b.z - a.z);
    for (let i = 0; i < count; i++) for (const side of [-1, 1]) {
      const t = (i + .5) / count;
      trimParts.push(transform(leafGeometry(.8, .44, pink), a.x + (b.x - a.x) * t + Math.cos(angle) * side * PATH_WIDTH * .48, a.y + (b.y - a.y) * t - .06, a.z + (b.z - a.z) * t - Math.sin(angle) * side * PATH_WIDTH * .48, -.15, angle + side * 1.2, 0));
    }
  }
  mesh(mergeGeometry(trimParts), lit, bridgeTrim);
  const memorialDraft = new THREE.Group(); memorialDraft.name = 'grove-memorial-draft'; group.add(memorialDraft);
  const draftRings = Array.from({ length: 10 }, () => {
    const m = mesh(new THREE.TorusGeometry(1.4, .025, 4, 28, Math.PI * 1.7), new THREE.MeshBasicMaterial({ color: rose, transparent: true, opacity: .17, side: THREE.DoubleSide, depthWrite: false }), memorialDraft);
    m.rotation.x = Math.PI / 2; return m;
  });
  const memorialSprout = new THREE.Group(); memorialSprout.position.set(GROVE.npc.x - 1.8, terrainHeight(GROVE.npc.x - 1.8, GROVE.npc.z), GROVE.npc.z); group.add(memorialSprout);
  mesh(branch([0, 0, 0], [0, 1.4, 0], .09, .03, chalk, plum), lit, memorialSprout);
  for (const angle of [0, 2.1, 4.2]) mesh(transform(leafGeometry(.7, .4, pink), 0, .8, 0, -.6, angle, 0), lit, memorialSprout);
  mesh(ball(.12, C.amber), glow, memorialSprout, 0, 1.5, 0);
  mesh(mergeGeometry(staticParts), lit, group).name = 'grove-original-scenery';
  mesh(mergeGeometry(accents), glow, group).name = 'grove-trail-markings';

  function update(state, dt, { gentle = false } = {}) {
    const time = state.time * (gentle ? .25 : 1), grove = state.grove ?? {}, completed = !!state.flags.groveComplete;
    const dx = state.player.x - GROVE.npc.x, dz = state.player.z - GROVE.npc.z;
    if (Math.hypot(dx, dz) < 6) widow.group.rotation.y = Math.atan2(dx, dz);
    widow.body.rotation.z = Math.sin(time * 1.4) * .018;
    widow.lantern.scale.setScalar(1 + Math.sin(time * 3) * .05);
    widow.marker.visible = !grove.dialogue;
    widow.marker.rotation.y = time * .45;
    widow.marker.position.y = Math.sin(time * 2) * .06;
    bounceHalo.material.opacity = state.flags.groveAccepted ? .95 : .45;
    bounceHalo.scale.setScalar(1 + Math.sin(time * 3) * .015);
    bounceCenter.scale.y = 1 + Math.sin(time * 3) * .2;
    for (let i = 0; i < ringViews.length; i++) {
      const view = ringViews[i], passed = !grove.active && completed || i < (grove.ring ?? 0), current = grove.active && i === grove.ring;
      view.material.color.setHex(passed ? C.teal : current ? C.amber : rose);
      view.material.opacity = passed ? .24 : current ? 1 : .45;
    }
    landingRingMat.color.setHex(completed ? C.teal : grove.ring >= GROVE.rings.length ? C.amber : rose);
    landingRing.rotation.z = time * .2;
    landingSeed.visible = !completed || grove.active; landingSeed.position.y = landing.y + .5 + Math.sin(time * 2) * .09;
    bridge.visible = grove.choice === 'bridge'; bridgeTrim.visible = bridge.visible;
    memorialDraft.visible = grove.choice === 'memorial'; memorialSprout.visible = memorialDraft.visible;
    for (let i = 0; i < draftRings.length; i++) {
      const t = (time * .1 + i / draftRings.length) % 1, m = draftRings[i];
      m.position.set(GROVE.draft.x, padY + .1 + t * (GROVE.draft.ceiling - padY), GROVE.draft.z);
      m.rotation.z = time * .3 + i; m.scale.setScalar(.7 + t * 1.1);
      m.material.opacity = Math.sin(t * Math.PI) * .28;
    }
    for (const { pod, heart, phase } of pods) {
      pod.rotation.z = Math.sin(time * .7 + phase) * (gentle ? .025 : .08);
      heart.scale.setScalar((grove.choice === 'memorial' ? 1.5 : 1) + Math.sin(time * 2 + phase) * .1);
    }
  }
  return { group, update, bridge, landing: shelf, bouncePad, widow: widow.group };
}
