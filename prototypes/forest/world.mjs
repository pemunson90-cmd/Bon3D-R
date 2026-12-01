// Mourning Wood: original procedural view. Shared layout defines every route surface.
import * as THREE from 'three/webgpu';
import { terrainHeight, EXTENT, TREE, SPAWN, OBJECTS, ROOT_TUNNEL, CANOPY, GROWTH_PATH, RETURN_PATH, PATH_WIDTH, SPORES, STREAM_DRAFT } from './layout.mjs';
import { C, seeded, colorGeometry, transform, mergeGeometry, box, cylinder, ball, ring, branch, leafGeometry, mesh, ribbon } from './world-helpers.mjs';
import { createGroveView } from './grove-view.mjs';

const TAU = Math.PI * 2;
const noRaycast = () => {};

function makeTerrain() {
  const verts = [], colors = [];
  const step = 1, lo = -EXTENT, hi = EXTENT;
  const soil = new THREE.Color(0x555d43), moss = new THREE.Color(0x75805a), root = new THREE.Color(0x3c4d46), ridge = new THREE.Color(0x68746a), groveSoil = new THREE.Color(0x8c8176);
  const add = (x, z) => {
    const y = terrainHeight(x, z);
    verts.push(x, y, z);
    const steep = Math.min(1, Math.hypot(terrainHeight(x + .35, z) - terrainHeight(x - .35, z), terrainHeight(x, z + .35) - terrainHeight(x, z - .35)) * 1.2);
    const c = soil.clone().lerp(moss, .5 + .3 * Math.sin(x * .31 + z * .16)).lerp(ridge, steep * .45);
    if (x < -13 && x > -25) c.lerp(root, .48);
    const groveTint = Math.max(0, Math.min(1, (x - 27) / 12)) * Math.max(0, Math.min(1, (-z - 12) / 13));
    c.lerp(groveSoil, groveTint * .8);
    const shade = .95 + .045 * Math.sin(x * 1.1 + z * .8);
    c.multiplyScalar(shade);
    colors.push(c.r, c.g, c.b);
  };
  for (let z = lo; z < hi; z += step) for (let x = lo; x < hi; x += step) {
    add(x, z); add(x, z + step); add(x + step, z);
    add(x + step, z); add(x, z + step); add(x + step, z + step);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

function makeTrunk() {
  const levels = [[-1, 4.1], [2, 4.05], [7, 3.2], [12, 2.9], [18, 2.2], [24, 1.45], [29, .25]];
  const n = 14, p = [];
  const point = (j, i) => {
    const [y, r] = levels[j], a = i / n * TAU;
    const flare = 1 + .035 * Math.sin(i * 2.3 + j * .3);
    return [Math.cos(a) * r * flare + Math.sin(j * .7) * .3, y + terrainHeight(TREE.x, TREE.z), Math.sin(a) * r * flare];
  };
  for (let j = 0; j < levels.length - 1; j++) for (let i = 0; i < n; i++) {
    p.push(...point(j, i), ...point(j + 1, i), ...point(j, i + 1));
    p.push(...point(j, i + 1), ...point(j + 1, i), ...point(j + 1, i + 1));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  const out = colorGeometry(g, C.barkLight, C.barkDark), attr = out.getAttribute('color');
  for (let i = 0; i < attr.count; i++) {
    const side = Math.floor(i / 6) % n, k = side % 3 === 0 ? .72 : 1;
    attr.setXYZ(i, attr.getX(i) * k, attr.getY(i) * k, attr.getZ(i) * k);
  }
  return out;
}

function canopyRing() {
  const p = [], inner = CANOPY.radius - CANOPY.width / 2, outer = CANOPY.radius + CANOPY.width / 2;
  const y = CANOPY.y, segments = 72;
  for (let i = 0; i < segments; i++) {
    const a = i / segments * TAU, b = (i + 1) / segments * TAU;
    const at = (r, angle, yy) => [Math.cos(angle) * r, yy, Math.sin(angle) * r];
    const ai = at(inner, a, y), ao = at(outer, a, y), bi = at(inner, b, y), bo = at(outer, b, y);
    p.push(...ai, ...bi, ...ao, ...ao, ...bi, ...bo);
    for (const [r, invert] of [[outer, false], [inner, true]]) {
      const x = at(r, a, y), xx = at(r, a, y - .7), z = at(r, b, y), zz = at(r, b, y - .7);
      if (invert) p.push(...x, ...z, ...xx, ...xx, ...z, ...zz);
      else p.push(...x, ...xx, ...z, ...xx, ...zz, ...z);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return colorGeometry(g, 0x9daa70, C.barkDark);
}

function tunnelShell() {
  const { x, z, length, width, ceiling, roofThickness } = ROOT_TUNNEL, p = [];
  const hw = width / 2, top = ceiling + roofThickness, nz = 28;
  // The hollow has a clear rectangular cross-section. The crown is a true walkable roof.
  // Sampling each x column follows the same terrain offset used by root-roof collision.
  const point = (xx, yy, zz) => [x + xx, terrainHeight(x + xx, zz) + yy, zz];
  const quad = (a, b, c, d) => p.push(...a, ...b, ...c, ...b, ...d, ...c);
  for (let j = 0; j < nz; j++) {
    const za = z - length / 2 + j / nz * length, zb = z - length / 2 + (j + 1) / nz * length;
    for (let k = 0; k < 8; k++) {
      const xa = -hw + k / 8 * width, xb = -hw + (k + 1) / 8 * width;
      for (const yy of [ceiling, top]) quad(point(xa, yy, za), point(xa, yy, zb), point(xb, yy, za), point(xb, yy, zb));
    }
    for (const side of [-1, 1]) {
      quad(point(side * hw, 0, za), point(side * hw, ceiling, za), point(side * hw, 0, zb), point(side * hw, ceiling, zb));
      quad(point(side * hw, top, za), point(side * (hw + .38), top - .35, za), point(side * hw, top, zb), point(side * (hw + .38), top - .35, zb));
      quad(point(side * (hw + .38), 0, za), point(side * (hw + .38), top - .35, za), point(side * (hw + .38), 0, zb), point(side * (hw + .38), top - .35, zb));
    }
  }
  for (const zz of [z - length / 2, z + length / 2]) {
    for (let k = 0; k < 8; k++) {
      const xa = -hw + k / 8 * width, xb = -hw + (k + 1) / 8 * width;
      quad(point(xa, ceiling, zz), point(xa, top, zz), point(xb, ceiling, zz), point(xb, top, zz));
    }
    for (const side of [-1, 1]) quad(point(side * hw, 0, zz), point(side * (hw + .38), 0, zz), point(side * hw, top, zz), point(side * (hw + .38), top - .35, zz));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return colorGeometry(g, C.barkLight, C.barkDark);
}

function makeHero(mat, glow) {
  const root = new THREE.Group(), body = new THREE.Group(), legs = new THREE.Group(), rollBody = new THREE.Group();
  root.add(body, legs, rollBody);
  const rib = [];
  rib.push(branch([0, .65, 0], [0, 1.55, 0], .075, .065, C.bone, 0xa69e80));
  for (let i = 0; i < 4; i++) {
    const g = ring(.32 - i * .025, .045, C.bone, Math.PI * 1.77, 14);
    g.rotateX(Math.PI / 2); g.scale(1, 1, .72); g.translate(0, 1.42 - i * .15, .015);
    rib.push(g);
  }
  rib.push(transform(ring(.22, .065, C.bone, TAU, 10), 0, .71, 0, Math.PI / 2, 0, 0, 1.5, 1, 1));
  rib.push(branch([-.32, 1.5, 0], [.32, 1.5, 0], .055, .055, C.bone));
  const ribsGeometry = mergeGeometry(rib);
  mesh(ribsGeometry, mat, body);
  const rolledRibs = ribsGeometry.clone(); rolledRibs.translate(0, -1.1, 0); rolledRibs.scale(.72, .72, .72);
  mesh(rolledRibs, mat, rollBody);
  rollBody.position.y = .41;
  mesh(ball(.08, C.amber), glow, rollBody, 0, .05, .03);
  const left = new THREE.Group(), right = new THREE.Group();
  for (const [side, limb] of [[-1, left], [1, right]]) {
    limb.position.set(side * .2, .7, 0);
    mesh(branch([0, 0, 0], [0, -.5, 0], .065, .05, C.bone), mat, limb);
    mesh(ball(.09, C.bone), mat, limb, 0, -.32, 0);
    mesh(box(.17, .11, .32, C.bone, 0x9a947d), mat, limb, 0, -.65, .08);
    legs.add(limb);
  }
  const sash = mesh(box(.13, .61, .05, 0x84718c, 0x493c59), mat, body, .09, 1.15, -.25);
  sash.rotation.z = -.4;
  const heart = mesh(ball(.11, C.amber), glow, body, 0, 1.18, .03);
  const wing = new THREE.Group();
  const bones = [];
  for (const side of [-1, 1]) {
    bones.push(branch([side * .15, 1.38, -.1], [side * .9, 1.5, -.4], .04, .025, C.bone));
    bones.push(branch([side * .9, 1.5, -.4], [side * 1.35, 1.25, -.6], .025, .01, C.bone));
    for (let i = 0; i < 3; i++) bones.push(branch([side * (.45 + i * .25), 1.4, -.3], [side * (.55 + i * .3), 1.1, -.9], .022, .01, C.bone));
  }
  mesh(mergeGeometry(bones), mat, wing); root.add(wing); wing.visible = false;
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x132a25, transparent: true, opacity: .3, depthWrite: false });
  const shadow = mesh(new THREE.CircleGeometry(.58, 20), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  return { root, body, rollBody, legs, left, right, heart, wing, shadow };
}

function routeGeometry(path, color, thickness) {
  const vertices = [], radius = PATH_WIDTH / 2;
  const triangle = (a, b, c) => vertices.push(...a, ...b, ...c);
  const quad = (a, b, c, d) => { triangle(a, b, c); triangle(b, d, c); };
  const under = p => [p[0], p[1] - thickness, p[2]];
  // Match segmentProjection's clamped height: sloping rectangle, flat outward half-caps.
  // Full circular pads would incorrectly extend a high endpoint back over its lower slope.
  // Fine subdivisions also make partially grown geometry follow the terrain beneath it.
  for (let k = 0; k < path.length - 1; k++) {
    const a = path[k], b = path[k + 1], dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
    const ux = dx / length, uz = dz / length, nx = -uz, nz = ux, along = Math.ceil(length / .45), across = 8;
    const at = (t, w) => [a.x + dx * t + nx * w, a.y + (b.y - a.y) * t, a.z + dz * t + nz * w];
    for (let i = 0; i < along; i++) for (let j = 0; j < across; j++) {
      const aa = at(i / along, -radius + PATH_WIDTH * j / across), ab = at(i / along, -radius + PATH_WIDTH * (j + 1) / across);
      const ba = at((i + 1) / along, -radius + PATH_WIDTH * j / across), bb = at((i + 1) / along, -radius + PATH_WIDTH * (j + 1) / across);
      quad(aa, ba, ab, bb); quad(under(aa), under(ab), under(ba), under(bb));
    }
    for (let i = 0; i < along; i++) for (const side of [-radius, radius]) {
      const aa = at(i / along, side), bb = at((i + 1) / along, side);
      quad(aa, under(aa), bb, under(bb));
    }
    const axis = Math.atan2(uz, ux), sectors = 20, rings = 5;
    for (const [p, angle] of [[a, axis + Math.PI / 2], [b, axis - Math.PI / 2]]) {
      const cap = (j, r) => [p.x + Math.cos(angle + j / sectors * Math.PI) * r, p.y, p.z + Math.sin(angle + j / sectors * Math.PI) * r];
      for (let i = 0; i < rings; i++) for (let j = 0; j < sectors; j++) {
        const aa = cap(j, radius * i / rings), ab = cap(j + 1, radius * i / rings), ba = cap(j, radius * (i + 1) / rings), bb = cap(j + 1, radius * (i + 1) / rings);
        if (i === 0) { triangle(aa, ba, bb); triangle(under(aa), under(bb), under(ba)); }
        else { quad(aa, ba, ab, bb); quad(under(aa), under(ab), under(ba), under(bb)); }
      }
      for (let j = 0; j < sectors; j++) {
        const aa = cap(j, radius), bb = cap(j + 1, radius);
        quad(aa, bb, under(aa), under(bb));
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return colorGeometry(geometry, color, C.barkDark);
}

export function createWorld() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x182f36);
  scene.fog = new THREE.FogExp2(0x29433e, .012);
  const lit = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const cameraObstacles = [], staticParts = [], glowParts = [], foliageParts = [];
  const rng = seeded(601212);
  const hemi = new THREE.HemisphereLight(0xc4e7dd, 0x384b38, 2.1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd8aa, 2.1); sun.position.set(-30, 45, 20); scene.add(sun);
  const fill = new THREE.DirectionalLight(0x638ad0, .65); fill.position.set(24, 20, -30); scene.add(fill);
  const terrain = mesh(makeTerrain(), lit, scene); terrain.name = 'shared-sculpted-terrain'; cameraObstacles.push(terrain);
  const trunk = mesh(makeTrunk(), lit, scene, TREE.x, 0, TREE.z); trunk.name = 'central-tree'; cameraObstacles.push(trunk);
  const centralY = terrainHeight(0, 0);

  // High branches preserve the landmark silhouette without concealing its playable collar.
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * TAU + .2, y = centralY + 16 + i % 3 * 2.5;
    const r = 9 + rng() * 5;
    const start = [Math.cos(a), y, Math.sin(a)], end = [Math.cos(a) * r, y + 5, Math.sin(a) * r];
    staticParts.push(branch(start, end, 1.3, .2));
    staticParts.push(branch(end, [end[0] * 1.2, end[1] + 2.4, end[2] * 1.2], .28, .05));
    for (let j = 0; j < 3; j++) {
      foliageParts.push(transform(ball(1, j === 2 ? 0x769467 : 0x3d6550, 0x273f3c, 1), end[0] + (rng() - .5) * 5, end[1] + 1 + rng() * 3, end[2] + (rng() - .5) * 5, 0, rng(), 0, 4.1, 2.2, 3.8));
    }
  }
  foliageParts.push(transform(ball(1, 0x7c946b, 0x3c5d4e, 1), 0, centralY + 29, 0, 0, 0, 0, 8, 3.4, 7));
  // Bark seams and small shelf fungi sit within the solid trunk envelope.
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * TAU;
    staticParts.push(branch([Math.cos(a) * 3.7, centralY + .3, Math.sin(a) * 3.7], [Math.cos(a) * 2.9, centralY + 8, Math.sin(a) * 2.9], .19, .08, C.barkLight, C.bark));
  }
  const crownPath = mesh(canopyRing(), lit, scene); crownPath.name = 'canopy-walk-ring'; cameraObstacles.push(crownPath);
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * TAU;
    // A thin trail around the collar marks its middle rather than suggesting a solid railing.
    glowParts.push(transform(ball(.08, C.amber), Math.cos(a) * CANOPY.radius, CANOPY.y + .045, Math.sin(a) * CANOPY.radius, 0, 0, 0, 1, .3, 1));
    if (i % 3 === 0) staticParts.push(branch([Math.cos(a) * 3, CANOPY.y - 2, Math.sin(a) * 3], [Math.cos(a) * 8.7, CANOPY.y - .7, Math.sin(a) * 8.7], .55, .25));
  }

  // The route ends overlap the collar at exactly y11; a depth bias avoids a coplanar seam.
  const growthMat = lit.clone(); growthMat.polygonOffset = true; growthMat.polygonOffsetFactor = -1; growthMat.polygonOffsetUnits = -1;
  const returnMat = growthMat.clone();
  const growthPath = mesh(routeGeometry(GROWTH_PATH, 0xa3b972, .5), growthMat, scene); growthPath.name = 'grown-walk-path';
  const growthPositions = growthPath.geometry.getAttribute('position'), growthFinal = growthPositions.array.slice();
  let shownGrowth = -1;
  const returnPath = mesh(routeGeometry(RETURN_PATH, 0x81a98b, .4), returnMat, scene); returnPath.name = 'return-walk-path';
  cameraObstacles.push(growthPath, returnPath);
  const growthLeaves = new THREE.Group(), returnLeaves = new THREE.Group(); scene.add(growthLeaves, returnLeaves);
  const dressPath = (path, parent, color) => {
    const parts = [];
    for (let k = 0; k < path.length - 1; k++) {
      const a = path[k], b = path[k + 1], length = Math.hypot(a.x - b.x, a.z - b.z), count = Math.ceil(length / 1.9), angle = Math.atan2(b.x - a.x, b.z - a.z);
      for (let i = 0; i < count; i++) {
        const t = (i + .5) / count;
        for (const side of [-1, 1]) parts.push(transform(leafGeometry(1.1, .6, color), a.x + (b.x - a.x) * t + Math.cos(angle) * side * PATH_WIDTH * .48, a.y + (b.y - a.y) * t - .03, a.z + (b.z - a.z) * t - Math.sin(angle) * side * PATH_WIDTH * .48, 0, angle + side * 1.3, 0));
      }
    }
    mesh(mergeGeometry(parts), lit, parent);
  };
  dressPath(GROWTH_PATH, growthLeaves, 0x9ab37b); dressPath(RETURN_PATH, returnLeaves, 0x82b3a0);
  const seedY = terrainHeight(OBJECTS.seed.x, OBJECTS.seed.z);
  const seed = new THREE.Group(); seed.position.set(OBJECTS.seed.x, seedY, OBJECTS.seed.z); scene.add(seed);
  mesh(branch([0, 0, 0], [0, .65, 0], .12, .08, 0x749460), lit, seed);
  for (const a of [0, 2.1, 4.2]) mesh(transform(leafGeometry(.8, .55), 0, .3, 0, -.6, a, 0), lit, seed);
  const seedOrb = mesh(ball(.22, C.amber), glow, seed, 0, .85, 0);

  const logMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 1 });
  const rootLog = mesh(tunnelShell(), logMat, scene); rootLog.name = 'root-tunnel'; cameraObstacles.push(rootLog);
  for (const dz of [-ROOT_TUNNEL.length / 2, ROOT_TUNNEL.length / 2]) {
    const zz = ROOT_TUNNEL.z + dz;
    for (const side of [-1, 1]) {
      const xx = ROOT_TUNNEL.x + side * (ROOT_TUNNEL.width / 2 + .3), yy = terrainHeight(xx, zz);
      staticParts.push(branch([xx, yy, zz], [xx, yy + 1.4, zz], .12, .08, C.barkLight));
      glowParts.push(transform(ball(.17, C.teal), xx, yy + 1.4, zz));
    }
  }

  function mushroom(x, z, scale = 1, color = C.teal, house = false) {
    const y = terrainHeight(x, z), capHeight = house ? 1.5 : .7;
    staticParts.push(transform(cylinder(.1 * scale, .16 * scale, capHeight * scale, 0xb5b6a0, 0x637c69), x, y + capHeight * scale / 2, z));
    const cap = colorGeometry(new THREE.SphereGeometry(.56 * scale, 9, 5, 0, TAU, 0, Math.PI / 2), color, C.leaf);
    staticParts.push(transform(cap, x, y + capHeight * scale, z, 0, 0, 0, 1, .54, 1));
    if (house) {
      staticParts.push(transform(cylinder(.45 * scale, .5 * scale, .7 * scale, C.barkLight, C.bark), x, y + .36 * scale, z));
      glowParts.push(transform(box(.18 * scale, .23 * scale, .025, C.amber), x, y + .4 * scale, z + .48 * scale));
      staticParts.push(transform(box(.22 * scale, .4 * scale, .06, C.barkDark), x + .17 * scale, y + .2 * scale, z + .48 * scale));
    } else glowParts.push(transform(ball(.07 * scale, color), x, y + (capHeight + .08) * scale, z, 0, 0, 0, 2, .4, 2));
  }
  // Small mushroom homes are off the west approach; no door promises an interior in this prototype.
  for (const [x, z, s] of [[-29, -12, 2.7], [-31, -6, 2], [-27, -18, 1.8]]) mushroom(x, z, s, 0x9daab9, true);
  for (let i = 0; i < 62; i++) {
    const x = (rng() - .5) * 68, z = (rng() - .5) * 68;
    if (Math.hypot(x, z) < 12 || Math.hypot(x - OBJECTS.plate.x, z - OBJECTS.plate.z) < 5 || Math.abs(x - ROOT_TUNNEL.x) < 2.5 && Math.abs(z - ROOT_TUNNEL.z) < 9) continue;
    mushroom(x, z, .4 + rng() * .9, i % 3 ? 0x80b49e : 0xb9928a);
  }

  // Ground-hugging fern cards keep freely traversable ground visually honest.
  for (let i = 0; i < 170; i++) {
    const x = (rng() - .5) * 73, z = (rng() - .5) * 73;
    if (Math.hypot(x, z) < 11 || Math.abs(x - ROOT_TUNNEL.x) < 2.8 && Math.abs(z - ROOT_TUNNEL.z) < 10) continue;
    const y = terrainHeight(x, z) + .025, angle = rng() * TAU;
    foliageParts.push(transform(leafGeometry(.6 + rng() * .6, .3, 0x6a8a68), x, y, z, -.3, angle, 0));
  }

  // Peripheral trunks frame the basin beyond the playable boundary.
  for (let i = 0; i < 33; i++) {
    const a = i / 33 * TAU, radius = EXTENT + 5 + rng() * 10, x = Math.cos(a) * radius, z = Math.sin(a) * radius;
    const y = terrainHeight(Math.max(-EXTENT, Math.min(EXTENT, x)), Math.max(-EXTENT, Math.min(EXTENT, z))), h = 15 + rng() * 16;
    staticParts.push(branch([x, y - 2, z], [x + (rng() - .5) * 3, y + h, z], 1 + rng(), .22, 0x3f514b, 0x253f3b));
    foliageParts.push(transform(ball(1, 0x385448, 0x263f3b, 1), x, y + h, z, 0, 0, 0, 5, 3.5, 5));
  }

  const brookPath = [];
  for (let z = -34; z <= 32; z += 1.5) {
    const x = 27 + Math.sin(z * .13) * 2.8;
    brookPath.push({ x, y: terrainHeight(x, z) + .035, z });
  }
  const waterMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .48, side: THREE.DoubleSide, depthWrite: false });
  mesh(ribbon(brookPath, 1.9, 0x72b8b0, .02), waterMat, scene).name = 'decorative-shallow-brook';
  for (let i = 0; i < 8; i++) {
    const x = 22 + rng() * 7, z = -22 + rng() * 8, y = terrainHeight(x, z);
    staticParts.push(transform(cylinder(.45, .6, .55, 0xa08a6a, C.bark, 9), x, y + .25, z));
    staticParts.push(transform(ring(.3, .025, C.barkDark, TAU, 9), x, y + .54, z, Math.PI / 2));
  }

  const plate = new THREE.Group(), pp = OBJECTS.plate, py = terrainHeight(pp.x, pp.z); plate.position.set(pp.x, py, pp.z); scene.add(plate);
  mesh(cylinder(1.05, 1.16, .18, C.barkLight, C.bark), lit, plate, 0, .09, 0);
  const plateTop = mesh(cylinder(.85, .85, .07, C.teal, C.teal), glow, plate, 0, .21, 0);
  const weight = new THREE.Group(); scene.add(weight);
  mesh(ball(.49, 0xb3a482, 0x776d58, 1), lit, weight);
  mesh(transform(ring(.33, .045, 0x4b7770, TAU, 10), 0, 0, 0, Math.PI / 2), lit, weight);
  const weightHalo = mesh(transform(ring(.66, .025, C.amber, TAU, 24), 0, -.39, 0, Math.PI / 2), glow, weight);
  const vane = new THREE.Group(), vp = OBJECTS.vane, vy = terrainHeight(vp.x, vp.z); vane.position.set(vp.x, vy, vp.z); scene.add(vane);
  mesh(cylinder(.09, .14, 2, C.barkLight), lit, vane, 0, 1, 0);
  const vaneHead = new THREE.Group(); vaneHead.position.y = 1.8; vane.add(vaneHead);
  mesh(branch([0, 0, -.9], [0, 0, 1], .06, .06, C.barkLight), lit, vaneHead);
  mesh(transform(leafGeometry(1.1, .85, C.teal), 0, 0, .05, 0, 0, 0), lit, vaneHead);
  mesh(transform(box(.55, .42, .08, 0xd9b67e), 0, 0, -.6), lit, vaneHead);
  mesh(ball(.15, C.amber), glow, vaneHead, 0, .15, 0);
  const shutter = new THREE.Group(); shutter.position.set(0, .8, -.45); vane.add(shutter);
  mesh(box(.9, .7, .08, 0x8ba898, C.barkLight), lit, shutter, 0, 0, 0);
  mesh(transform(ring(.34, .025, C.amber, TAU, 16), 0, 0, .05), glow, shutter);
  const draft = new THREE.Group(); scene.add(draft);
  const draftRings = [];
  for (let i = 0; i < 7; i++) {
    const material = new THREE.MeshBasicMaterial({ color: C.teal, transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide });
    const m = mesh(new THREE.TorusGeometry(.7, .025, 4, 24, Math.PI * 1.6), material, draft); draftRings.push(m);
  }
  const draftLeaves = Array.from({ length: 6 }, () => mesh(leafGeometry(.24, .12, C.teal), lit, draft));

  const reward = new THREE.Group(); reward.position.set(OBJECTS.reward.x, OBJECTS.reward.y + .7, OBJECTS.reward.z); scene.add(reward);
  const rewardCore = mesh(ball(.42, C.amber, C.amber, 1), glow, reward);
  const rewardLeaves = [];
  for (let i = 0; i < 5; i++) rewardLeaves.push(transform(leafGeometry(.85, .45, 0xd5ce91), 0, -.1, 0, -.65, i / 5 * TAU, 0));
  mesh(mergeGeometry(rewardLeaves), lit, reward);
  const home = new THREE.Group(); home.position.set(SPAWN.x, terrainHeight(SPAWN.x, SPAWN.z), SPAWN.z); scene.add(home);
  const homeRing = mesh(transform(ring(1.25, .045, C.amber, TAU, 36), 0, .04, 0, Math.PI / 2), glow, home);
  const spores = SPORES.map((def, i) => {
    const g = new THREE.Group(), y = (def.y ?? terrainHeight(def.x, def.z)) + .5;
    g.position.set(def.x, y, def.z); scene.add(g);
    mesh(ball(.13, C.teal), glow, g);
    mesh(transform(ring(.23, .02, C.teal, Math.PI * 1.7, 18), 0, 0, 0, .7), glow, g);
    return { def, group: g, y, phase: i * 1.7 };
  });
  const streamDraft = new THREE.Group(); scene.add(streamDraft);
  const streamRings = [];
  for (let i = 0; i < 7; i++) {
    const m = mesh(new THREE.TorusGeometry(1.4, .035, 4, 28, Math.PI * 1.7), new THREE.MeshBasicMaterial({ color: 0x8cdbd4, transparent: true, opacity: .18, depthWrite: false, side: THREE.DoubleSide }), streamDraft);
    m.rotation.x = Math.PI / 2; streamRings.push(m);
  }
  const homePoleX = SPAWN.x - 2.4, homePoleY = terrainHeight(homePoleX, SPAWN.z);
  staticParts.push(branch([homePoleX, homePoleY, SPAWN.z], [homePoleX, homePoleY + 2.2, SPAWN.z], .12, .09));
  staticParts.push(transform(box(.9, .55, .13, C.barkLight, C.bark), homePoleX + .2, homePoleY + 1.7, SPAWN.z));
  glowParts.push(transform(ball(.16, C.amber), homePoleX, homePoleY + 2.2, SPAWN.z));

  // Amber root-route breadcrumb stones. They are small enough to read as ground markings.
  const breadcrumbs = [[-5, 25], [-10, 22], [-15, 17], [-20, 12], [-20, 8], [-20, 2], [-20, -4], [-18, -7], [-14, -10]];
  for (const [x, z] of breadcrumbs) glowParts.push(transform(ball(.12, C.amber), x, terrainHeight(x, z) + .035, z, 0, 0, 0, 1, .25, 1));

  const staticMesh = mesh(mergeGeometry(staticParts), lit, scene); staticMesh.name = 'batched-original-scenery';
  const foliageMesh = mesh(mergeGeometry(foliageParts), lit, scene); foliageMesh.name = 'batched-original-foliage';
  mesh(mergeGeometry(glowParts), glow, scene).name = 'batched-guidance-lights';
  const groveView = createGroveView({ scene, lit, glow, routeGeometry, cameraObstacles });
  const motes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.035), new THREE.MeshBasicMaterial({ color: 0xc3e4b4 }), 70);
  scene.add(motes);
  const moteSeeds = Array.from({ length: 70 }, () => ({ x: (rng() - .5) * 64, z: (rng() - .5) * 64, y: 1 + rng() * 10, phase: rng() * TAU }));
  const dummy = new THREE.Object3D();
  const hero = makeHero(lit, glow); scene.add(hero.root, hero.shadow);
  const player = hero.root; player.name = 'headless-provisional-hero';
  let stride = 0;

  function update(state, dt = 1 / 60, { gentle = false } = {}) {
    const p = state.player, time = (state.time || 0) * (gentle ? .25 : 1);
    const speed = Math.hypot(p.vx || 0, p.vz || 0), torso = p.form === 'torso';
    stride += speed * dt * 3.5;
    player.position.set(p.x, p.y, p.z); player.rotation.y = p.yaw || 0;
    hero.legs.visible = !torso; hero.body.visible = !torso; hero.rollBody.visible = torso;
    hero.body.position.y = Math.sin(stride * 2) * Math.min(.04, speed * .008);
    hero.body.rotation.x = Math.sin(time * 2) * .025;
    hero.body.rotation.z = Math.sin(stride) * Math.min(.035, speed * .008);
    hero.rollBody.rotation.x = stride * .4;
    hero.left.rotation.x = Math.sin(stride) * Math.min(.65, speed * .12);
    hero.right.rotation.x = -hero.left.rotation.x;
    hero.wing.visible = !!p.gliding && !torso;
    hero.wing.rotation.z = Math.sin(time * 6) * .04;
    hero.heart.scale.setScalar(1 + Math.sin(time * 3) * .08);
    const groundY = terrainHeight(p.x, p.z);
    hero.shadow.position.set(p.x, groundY + .035, p.z);
    hero.shadow.scale.setScalar(Math.max(.4, 1 - Math.max(0, p.y - groundY) * .025));
    hero.shadow.material.opacity = .3 / (1 + Math.max(0, p.y - groundY) * .07);
    const ready = !!state.flags?.grown || state.growth >= .999;
    if (shownGrowth !== state.growth) {
      shownGrowth = state.growth;
      for (let i = 0; i < growthPositions.count; i++) {
        const ground = terrainHeight(growthFinal[i * 3], growthFinal[i * 3 + 2]);
        growthPositions.setY(i, ground + (growthFinal[i * 3 + 1] - ground) * shownGrowth);
      }
      growthPositions.needsUpdate = true;
      growthPath.geometry.computeVertexNormals(); growthPath.geometry.computeBoundingSphere();
    }
    growthPath.visible = (state.growth || 0) > .015 || ready;
    growthLeaves.visible = ready;
    growthMat.transparent = false; growthMat.opacity = 1; growthMat.depthWrite = true;
    const back = !!state.flags?.canopyReward;
    returnPath.visible = back; returnLeaves.visible = back;
    seedOrb.position.y = .85 + Math.sin(time * 2) * .07;
    seedOrb.scale.setScalar(ready ? .4 : 1 + Math.sin(time * 3) * .1);
    plateTop.position.y = state.plateActive ? .13 : .21;
    plateTop.material = glow;
    plateTop.scale.setScalar(state.plateActive ? .9 : 1);
    weight.position.set(state.weight.x, state.weight.y + .49, state.weight.z);
    weight.rotation.y = time * (state.weight.carried ? .45 : 0);
    weightHalo.visible = !state.weight.carried && !state.plateActive;
    vaneHead.rotation.y = state.vane === 1 ? Math.atan2(OBJECTS.seed.x - vp.x, OBJECTS.seed.z - vp.z) : Math.PI / 2;
    shutter.rotation.x += ((state.plateActive ? -Math.PI * .44 : 0) - shutter.rotation.x) * Math.min(1, dt * 8);
    const aim = state.vane === 1 ? OBJECTS.seed : { x: vp.x + 8, z: vp.z };
    for (let i = 0; i < draftRings.length; i++) {
      const t = (time * .2 + i / draftRings.length) % 1, m = draftRings[i];
      m.position.set(vp.x + (aim.x - vp.x) * t, vy + 1.1 + Math.sin(t * Math.PI) * 1.1, vp.z + (aim.z - vp.z) * t);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(aim.x - vp.x, -.1, aim.z - vp.z).normalize());
      m.rotateZ(time + i); m.scale.setScalar(.5 + t * .8);
      m.material.opacity = (state.plateActive ? .44 : .1) * Math.sin(t * Math.PI);
    }
    for (let i = 0; i < draftLeaves.length; i++) {
      const t = (time * .3 + i / draftLeaves.length) % 1, m = draftLeaves[i];
      m.visible = state.plateActive;
      m.position.set(vp.x + (aim.x - vp.x) * t, vy + 1.2 + Math.sin(t * Math.PI), vp.z + (aim.z - vp.z) * t);
      m.rotation.set(time * 2 + i, time + i, t * 4);
    }
    streamDraft.visible = state.vane === 0;
    for (let i = 0; i < streamRings.length; i++) {
      const t = (time * .18 + i / streamRings.length) % 1, m = streamRings[i];
      m.position.set(STREAM_DRAFT.x, terrainHeight(STREAM_DRAFT.x, STREAM_DRAFT.z) + .2 + t * 6, STREAM_DRAFT.z);
      m.rotation.z = time * .4 + i; m.scale.setScalar(.8 + t * .8);
      m.material.opacity = Math.sin(t * Math.PI) * .25;
    }
    for (const spore of spores) {
      spore.group.visible = !state.spores.includes(spore.def.id);
      spore.group.position.y = spore.y + Math.sin(time * 2 + spore.phase) * .1;
      spore.group.rotation.y = time * .7;
    }
    const inRoot = Math.abs(p.x - ROOT_TUNNEL.x) < ROOT_TUNNEL.width && Math.abs(p.z - ROOT_TUNNEL.z) < ROOT_TUNNEL.length / 2 + 2;
    logMat.opacity += ((inRoot ? .26 : 1) - logMat.opacity) * Math.min(1, dt * 6);
    logMat.depthWrite = !inRoot;
    // The faded tunnel shell intentionally yields the camera while keeping the route visible.
    rootLog.raycast = inRoot ? noRaycast : THREE.Mesh.prototype.raycast;
    reward.visible = !back;
    reward.rotation.y = time * .7; reward.position.y = OBJECTS.reward.y + .8 + Math.sin(time * 2) * .13;
    rewardCore.scale.setScalar(1 + Math.sin(time * 3) * .06);
    homeRing.scale.setScalar(state.flags?.returned ? 1.2 + Math.sin(time * 2) * .04 : 1);
    for (let i = 0; i < moteSeeds.length; i++) {
      const m = moteSeeds[i], x = m.x + Math.sin(time * .12 + m.phase), z = m.z + Math.cos(time * .11 + m.phase);
      dummy.position.set(x, terrainHeight(x, z) + m.y + Math.sin(time * .4 + m.phase) * .5);
      dummy.scale.setScalar(.65 + Math.sin(time * 1.6 + m.phase) * .3); dummy.updateMatrix(); motes.setMatrixAt(i, dummy.matrix);
    }
    motes.instanceMatrix.needsUpdate = true;
    groveView.update(state, dt, { gentle });
  }

  return { scene, player, update, cameraObstacles, terrain, stats: { terrainTriangles: terrain.geometry.getAttribute('position').count / 3, proceduralOnly: true } };
}
