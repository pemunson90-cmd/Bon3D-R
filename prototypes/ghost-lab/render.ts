import * as THREE from 'three/webgpu';
import { surfaceBelow, type Collider } from '../../src/sim/colliders';
import type { Pose } from './core';
import type { Course } from './routes';

export interface LabView {
  backend: string;
  render(player: Pose, ghost: Pose | null, nextGate: number, trail: Pose[], overview: boolean, dt: number, course: Course): void;
  resize(): void;
  dispose(): void;
}

const TAU = Math.PI * 2;
const NIGHT = 0x191d36;
const GOLD = 0xffce79;
const CYAN = 0x83f2e9;
const UP = new THREE.Vector3(0, 1, 0);

function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function mesh<M extends THREE.Material>(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: M, x = 0, y = 0, z = 0) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

function lit(color: number) {
  return new THREE.MeshLambertMaterial({ color, flatShading: true });
}

function ink(color: number, opacity = 1) {
  return new THREE.MeshBasicMaterial({ color, opacity, transparent: opacity < 1, depthWrite: opacity === 1, side: THREE.DoubleSide, forceSinglePass: true });
}

function faceted(positions: number[], colors: number[]) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

type Surface = (x: number, z: number, from?: number, drop?: number) => number | null;

function panelStrips(parent: THREE.Group, collider: Collider, cube: THREE.BoxGeometry, color: THREE.Material) {
  const { h } = collider;
  const count = Math.max(2, Math.min(6, Math.floor(h.z * 2)));
  for (let i = 0; i < count; i++) {
    const marking = mesh(parent, cube, color, 0, h.y + 0.009, h.z * (2 * (i + 0.5) / count - 1));
    marking.scale.set(h.x * 1.78, 0.012, 0.045);
  }
}

function hopStripes(parent: THREE.Group, collider: Collider, cube: THREE.BoxGeometry, color: THREE.Material) {
  const { h } = collider;
  for (let i = -3; i <= 3; i++) {
    const marking = mesh(parent, cube, color, i * h.x * 0.27, h.y + 0.009);
    marking.scale.set(h.x * 0.17, 0.012, h.z * 1.67);
    marking.rotation.y = -0.26;
  }
}

function addIsland(scene: THREE.Group, ground: Collider, colliders: Collider[]) {
  const rng = random(51073);
  const { c, h } = ground;
  const top = c.y + h.y;
  const colors: number[] = [];
  const positions: number[] = [];
  const turf = new THREE.Color(0x65758d);
  const muted = new THREE.Color(0x3e5c65);
  const stone = new THREE.Color(0x353348);
  const mineral = new THREE.Color(0x547276);
  const triangle = (vertices: number[][], color: THREE.Color) => {
    for (const point of vertices) {
      positions.push(...point);
      colors.push(color.r, color.g, color.b);
    }
  };
  const columns = Math.max(20, Math.ceil(h.x / 1.6));
  const rows = Math.max(18, Math.ceil(h.z * 0.6));
  const points = Array.from({ length: columns + 1 }, (_, i) => Array.from({ length: rows + 1 }, (_, j) => [
    c.x - h.x + h.x * 2 * i / columns + (i === 0 || i === columns ? 0 : (rng() - 0.5) * 1.5),
    top,
    c.z - h.z + h.z * 2 * j / rows + (j === 0 || j === rows ? 0 : (rng() - 0.5) * 1.5),
  ]));
  for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) {
    const a = points[i][j], b = points[i + 1][j], d = points[i][j + 1], e = points[i + 1][j + 1];
    const blend = Math.sin(i * 0.36 + j * 0.46) * 0.24 + 0.43;
    triangle([a, d, b], turf.clone().lerp(muted, blend + rng() * 0.14));
    triangle([b, d, e], turf.clone().lerp(muted, blend + rng() * 0.14));
  }

  const edge = [
    ...points.map(column => column[0]).slice(0, -1),
    ...points[columns].slice(0, -1),
    ...points.map(column => column[rows]).reverse().slice(0, -1),
    ...points[0].slice().reverse().slice(0, -1),
  ];
  const band = edge.map(([x, , z]) => [x, top - 0.36 - rng() * 0.22, z]);
  const cliff = edge.map(([x, , z]) => [c.x + (x - c.x) * (0.91 + rng() * 0.07), top - 3 - rng() * 2.6, c.z + (z - c.z) * (0.91 + rng() * 0.07)]);
  const talus = edge.map(([x, , z]) => [c.x + (x - c.x) * (0.57 + rng() * 0.15), top - 8 - rng() * 3, c.z + (z - c.z) * (0.57 + rng() * 0.15)]);
  const bottom = edge.map(([x, , z]) => [c.x + (x - c.x) * 0.33, top - 12 - rng() * 3, c.z + (z - c.z) * 0.36]);
  const layers = [edge, band, cliff, talus, bottom];
  for (let level = 0; level < layers.length - 1; level++) for (let i = 0; i < edge.length; i++) {
    const j = (i + 1) % edge.length;
    const a = layers[level][i], b = layers[level][j], d = layers[level + 1][i], e = layers[level + 1][j];
    const color = stone.clone().lerp(level === 0 ? turf : mineral, level === 0 ? 0.58 : rng() * 0.34);
    triangle([a, b, d], color);
    triangle([b, e, d], color.clone().multiplyScalar(0.79 + rng() * 0.32));
  }
  for (let i = 0; i < bottom.length; i++) {
    triangle([bottom[i], bottom[(i + 1) % bottom.length], [c.x, top - 16, c.z]], stone);
  }
  mesh(scene, faceted(positions, colors), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }));

  const cube = new THREE.BoxGeometry(1, 1, 1);
  const deck = lit(0x6b637a);
  const trim = ink(0xceb2a0, 0.68);
  const hurdle = lit(0x967351);
  const canopies: ((camera: THREE.Vector3, player: Pose, ghost: Pose | null, dt: number) => void)[] = [];
  for (const collider of colliders) {
    if (collider === ground || !collider.on || collider.hidden || collider.kind !== 'box') continue;
    const piece = new THREE.Group();
    piece.position.set(collider.c.x, collider.c.y, collider.c.z);
    piece.rotation.set(collider.pitch, collider.yaw, 0, 'YXZ');
    const roof = collider.mat === 'roof';
    const roofMaterial = roof ? new THREE.MeshLambertMaterial({ color: 0x65798d, flatShading: true, transparent: true, opacity: 0.94, depthWrite: false }) : null;
    const roofTrim = roof ? ink(0xb4ccd2, 0.83) : null;
    const shape = mesh(piece, cube, roofMaterial ?? (collider.mat === 'hurdle' ? hurdle : deck));
    shape.scale.set(2 * collider.h.x, 2 * collider.h.y, 2 * collider.h.z);
    if (collider.mat === 'hurdle') hopStripes(piece, collider, cube, trim);
    else panelStrips(piece, collider, cube, roofTrim ?? trim);
    scene.add(piece);
    if (roofMaterial && roofTrim) canopies.push(canopyFade(piece, collider, roofMaterial, roofTrim));
  }
  return (camera: THREE.Vector3, player: Pose, ghost: Pose | null, dt: number) => {
    for (const fade of canopies) fade(camera, player, ghost, dt);
  };
}

function canopyFade(piece: THREE.Group, collider: Collider, roof: THREE.Material, trim: THREE.Material) {
  const { h } = collider;
  const half = new THREE.Vector3(h.x + 0.35, h.y, h.z + 0.5);
  const box = new THREE.Box3(half.clone().negate(), half);
  const inverse = piece.quaternion.clone().invert();
  const cameraLocal = new THREE.Vector3();
  const intersection = new THREE.Vector3();
  const ray = new THREE.Ray();
  const covers = (pose: Pose) => {
    ray.origin.set(pose.x, pose.y, pose.z).sub(piece.position).applyQuaternion(inverse);
    ray.direction.subVectors(cameraLocal, ray.origin);
    const distance = ray.direction.length();
    ray.direction.normalize();
    return ray.intersectBox(box, intersection) !== null && intersection.distanceTo(ray.origin) < distance;
  };
  return (camera: THREE.Vector3, player: Pose, ghost: Pose | null, dt: number) => {
    cameraLocal.copy(camera).sub(piece.position).applyQuaternion(inverse);
    const faded = covers(player) || (ghost !== null && covers(ghost));
    roof.opacity = THREE.MathUtils.damp(roof.opacity, faded ? 0.23 : 0.94, 15, dt);
    trim.opacity = THREE.MathUtils.damp(trim.opacity, faded ? 0.23 : 0.83, 15, dt);
  };
}

function addSky(scene: THREE.Scene) {
  const skydome = new THREE.SphereGeometry(168, 20, 12);
  const points = skydome.getAttribute('position');
  const lower = new THREE.Color(NIGHT);
  const upper = new THREE.Color(0x0b102a);
  const dawn = new THREE.Color(0x443650);
  const colors: number[] = [];
  for (let i = 0; i < points.count; i++) {
    const y = points.getY(i) / 168;
    const color = lower.clone().lerp(upper, Math.max(0, y));
    color.lerp(dawn, Math.max(0, 1 - Math.abs(y + 0.04) * 5) * 0.48);
    colors.push(color.r, color.g, color.b);
  }
  skydome.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const sky = mesh(scene, skydome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -10;

  const rng = random(602);
  const star = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xd7cde5, fog: false }), 100);
  const stamp = new THREE.Object3D();
  for (let i = 0; i < star.count; i++) {
    const angle = rng() * TAU, altitude = -0.1 + rng() * 0.87;
    stamp.position.set(Math.cos(angle) * 132, altitude * 102, Math.sin(angle) * 132);
    stamp.scale.setScalar(0.08 + rng() * 0.2);
    stamp.updateMatrix();
    star.setMatrixAt(i, stamp.matrix);
  }
  scene.add(star);
  const moon = mesh(scene, new THREE.IcosahedronGeometry(5.4, 2), new THREE.MeshBasicMaterial({ color: 0xddd0e5, fog: false }), -44, 19, -94);
  moon.scale.set(1, 1, 0.64);
}

function addOutskirts(scene: THREE.Group, ground: Collider) {
  const rng = random(26569);
  const rock = new THREE.IcosahedronGeometry(1, 0);
  const bark = new THREE.CylinderGeometry(0.10, 0.25, 1, 5);
  const bough = new THREE.ConeGeometry(1, 1, 5);
  const rockMaterial = lit(0x3e4257);
  const barkMaterial = lit(0x574158);
  const branches = [lit(0x315858), lit(0x41736c), lit(0x5f9290)];
  for (let i = 0; i < 17; i++) {
    const angle = i / 17 * TAU + rng() * 0.11;
    const rx = Math.cos(angle), rz = Math.sin(angle);
    const edge = Math.min((ground.h.x + 1.8) / Math.abs(rx), (ground.h.z + 1.8) / Math.abs(rz));
    const distance = edge + rng() * 2.8;
    const x = ground.c.x + rx * distance, z = ground.c.z + rz * distance;
    const y = -1.5 - rng() * 2.8;
    const island = mesh(scene, rock, rockMaterial, x, y - 1.35, z);
    island.scale.set(1.1 + rng() * 1.5, 1.8 + rng() * 1.25, 1.1 + rng() * 1.6);
    island.rotation.y = rng() * TAU;
    if (i % 5 === 0) continue;
    const tree = new THREE.Group();
    tree.position.set(x, y, z);
    tree.rotation.set(0.07 * rz, rng() * TAU, 0.15 * rx);
    scene.add(tree);
    const size = 0.85 + rng() * 0.53;
    tree.scale.setScalar(size);
    const trunk = mesh(tree, bark, barkMaterial, 0, 0.95, 0);
    trunk.scale.y = 2.1;
    for (let layer = 0; layer < branches.length; layer++) {
      const crown = mesh(tree, bough, branches[layer], layer * 0.17, 1.64 + layer * 0.67, layer * -0.08);
      crown.rotation.y = layer * 0.7;
      crown.scale.set(1.36 - layer * 0.24, 1.65 - layer * 0.08, 1.06 - layer * 0.09);
    }
  }
}

function addClock(scene: THREE.Group, ground: Collider) {
  const clock = new THREE.Group();
  clock.position.set(ground.c.x, ground.c.y + ground.h.y + 0.018, ground.c.z + 4);
  scene.add(clock);
  const dial = ink(0x333e59);
  const brass = ink(0xb08c78, 0.87);
  const silver = ink(0x8eaab6, 0.82);
  const disk = mesh(clock, new THREE.CircleGeometry(3.8, 48), dial);
  disk.rotation.x = -Math.PI / 2;
  for (const radius of [3.49, 3.73]) {
    const ring = mesh(clock, new THREE.RingGeometry(radius - 0.035, radius + 0.035, 64), brass, 0, 0.005);
    ring.rotation.x = -Math.PI / 2;
  }
  const tickGeometry = new THREE.PlaneGeometry(0.08, 0.39);
  tickGeometry.rotateX(-Math.PI / 2);
  const hourMarks = new THREE.InstancedMesh(tickGeometry, brass, 12);
  const minuteMarks = new THREE.InstancedMesh(tickGeometry, silver, 48);
  const mark = new THREE.Object3D();
  let minuteIndex = 0;
  for (let i = 0; i < 60; i++) {
    const angle = i / 60 * TAU;
    const major = i % 5 === 0;
    mark.position.set(Math.sin(angle) * 3.22, 0.01, Math.cos(angle) * 3.22);
    mark.rotation.y = angle;
    mark.scale.set(major ? 1.7 : 0.65, 1, major ? 1 : 0.29);
    mark.updateMatrix();
    if (major) hourMarks.setMatrixAt(i / 5, mark.matrix);
    else minuteMarks.setMatrixAt(minuteIndex++, mark.matrix);
  }
  clock.add(hourMarks, minuteMarks);
  const handGeometry = new THREE.BufferGeometry();
  handGeometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.23, -0.17, 0, 0.3, 0, 0, 2.58, 0.17, 0, 0.3], 3));
  handGeometry.setIndex([0, 1, 2, 0, 2, 3]);
  const hour = mesh(clock, handGeometry, brass, 0, 0.015);
  hour.scale.z = 0.68;
  hour.rotation.y = -2.18;
  const minute = mesh(clock, handGeometry, silver, 0, 0.017);
  const hub = mesh(clock, new THREE.CircleGeometry(0.19, 12), brass, 0, 0.021);
  hub.rotation.x = -Math.PI / 2;
  return minute;
}

function gateLabel(index: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const context = canvas.getContext('2d')!;
  context.beginPath();
  context.arc(48, 48, 36, 0, TAU);
  context.fillStyle = '#171b2d';
  context.fill();
  context.strokeStyle = '#fcf7e8';
  context.lineWidth = 3;
  context.stroke();
  context.fillStyle = '#fcf7e8';
  context.font = '700 45px system-ui, sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(String(index + 1), 48, 49);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: texture, color: 0xbab0c5, transparent: true, depthWrite: false, fog: false });
}

function flatPolygon(parent: THREE.Object3D, points: number[], material: THREE.Material) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  return mesh(parent, geometry, material);
}

function addCourse(scene: THREE.Group, course: Course, surface: Surface) {
  const track = ink(0xa2b6bb, 0.28);
  const arrow = ink(GOLD, 0.9);
  const ring = ink(0xafa2b4);
  const trim = ink(0x67607a, 0.74);
  const cleared = ink(0x639d9c, 0.62);
  const active = ink(GOLD);
  const aura = ink(GOLD, 0.19);
  active.fog = aura.fog = arrow.fog = false;
  const labelPlate = new THREE.PlaneGeometry(1.24, 1.24);
  const route = course.gates.map((gate, index) => {
    const previous = index === 0 ? course.spawn : course.gates[index - 1];
    const dx = gate.x - previous.x, dz = gate.z - previous.z;
    const distance = Math.hypot(dx, dz);
    const ux = dx / distance, uz = dz / distance;
    const routePoints: number[] = [];
    const arrows: number[] = [];
    const pointOnSurface = (x: number, z: number, offset: number) => [x, (surface(x, z, 1.25) ?? 0) + offset, z];
    const parts = Math.ceil(distance / 0.42);
    for (let step = 0; step < parts; step++) {
      if (step % 6 === 5) continue;
      const x1 = previous.x + dx * step / parts, z1 = previous.z + dz * step / parts;
      const x2 = previous.x + dx * (step + 1) / parts, z2 = previous.z + dz * (step + 1) / parts;
      const half = 0.18;
      const a = pointOnSurface(x1 + uz * half, z1 - ux * half, 0.032);
      const b = pointOnSurface(x1 - uz * half, z1 + ux * half, 0.032);
      const c = pointOnSurface(x2 + uz * half, z2 - ux * half, 0.032);
      const d = pointOnSurface(x2 - uz * half, z2 + ux * half, 0.032);
      if (Math.abs(a[1] - c[1]) < 0.38 && Math.abs(b[1] - d[1]) < 0.38) routePoints.push(...a, ...b, ...c, ...b, ...d, ...c);
    }
    for (let gap = 2.4; gap < distance - 1; gap += 3.2) {
      const x = previous.x + ux * gap, z = previous.z + uz * gap;
      const a = pointOnSurface(x + ux * 0.5, z + uz * 0.5, 0.052);
      const b = pointOnSurface(x - ux * 0.33 + uz * 0.35, z - uz * 0.33 - ux * 0.35, 0.052);
      const c = pointOnSurface(x - ux * 0.16, z - uz * 0.16, 0.052);
      const d = pointOnSurface(x - ux * 0.33 - uz * 0.35, z - uz * 0.33 + ux * 0.35, 0.052);
      if (Math.max(a[1], b[1], c[1], d[1]) - Math.min(a[1], b[1], c[1], d[1]) < 0.43) arrows.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
    flatPolygon(scene, routePoints, track);
    const segmentArrows = flatPolygon(scene, arrows, arrow);
    const group = new THREE.Group();
    group.position.set(gate.x, gate.y, gate.z);
    group.rotation.y = ux * 0.27;
    scene.add(group);
    const gateRing = mesh(group, new THREE.TorusGeometry(gate.r, 0.105, 6, 42), ring);
    mesh(group, new THREE.TorusGeometry(gate.r + 0.19, 0.035, 5, 42), trim);
    const halo = mesh(group, new THREE.TorusGeometry(gate.r, 0.25, 6, 42), aura);
    halo.renderOrder = 2;
    const plaque = mesh(scene, labelPlate, gateLabel(index), gate.x, gate.y + gate.r + 0.62, gate.z);
    const lane = mesh(scene, new THREE.RingGeometry(gate.r - 0.04, gate.r + 0.035, 36), trim, gate.x, (surface(gate.x, gate.z) ?? 0) + 0.045, gate.z);
    lane.rotation.x = -Math.PI / 2;
    return { gateRing, halo, plaque, lane, segmentArrows };
  });
  const { x, z } = course.spawn;
  const start = mesh(scene, new THREE.RingGeometry(0.92, 1.01, 36), ink(0xbab4c8, 0.75), x, (surface(x, z) ?? 0) + 0.052, z);
  start.rotation.x = -Math.PI / 2;
  const direction = flatPolygon(scene, [0, 0, -0.5, -0.34, 0, 0.32, 0, 0, 0.17, 0, 0, -0.5, 0, 0, 0.17, 0.34, 0, 0.32], arrow);
  return { route, direction, ring, cleared, active, trim };
}

function boneBetween(parent: THREE.Object3D, material: THREE.Material, from: THREE.Vector3, to: THREE.Vector3, width: number) {
  const delta = to.clone().sub(from);
  const center = from.clone().addScaledVector(delta, 0.5);
  const bone = mesh(parent, new THREE.CylinderGeometry(width * 0.83, width, delta.length(), 6), material, center.x, center.y, center.z);
  bone.quaternion.setFromUnitVectors(UP, delta.normalize());
}

function addRunner(scene: THREE.Group, ghost: boolean, surface: Surface) {
  const root = new THREE.Group();
  const torso = new THREE.Group();
  root.add(torso);
  scene.add(root);
  const ivory = ghost ? ink(CYAN, 0.54) : lit(0xffefc2);
  const joint = ghost ? ivory : lit(0xe1bd91);
  const membrane = ink(ghost ? 0x64dbeb : 0xbc7ead, ghost ? 0.3 : 0.69);
  const ball = new THREE.IcosahedronGeometry(1, 1);
  const core = mesh(torso, ball, ink(ghost ? 0xabf7ff : 0xffb975, ghost ? 0.62 : 1), 0, 0.03, 0);
  core.scale.setScalar(0.105);
  for (let i = 0; i < 6; i++) {
    const y = 0.29 - i * 0.093, rx = [0.19, 0.24, 0.28, 0.29, 0.26, 0.21][i], rz = rx * 0.79;
    for (const side of [-1, 1]) {
      const rib = Array.from({ length: 7 }, (_, step) => {
        const angle = step / 6 * (i < 4 ? 2.88 : 2.37);
        return new THREE.Vector3(side * rx * Math.sin(angle), y - 0.03 * angle, rz * Math.cos(angle));
      });
      const arc = new THREE.CatmullRomCurve3(rib);
      mesh(torso, new THREE.TubeGeometry(arc, 8, 0.031, 5), ivory);
    }
    const vertebra = mesh(torso, ball, joint, 0, y, 0.19);
    vertebra.scale.set(0.074, 0.059, 0.076);
  }
  boneBetween(torso, ivory, new THREE.Vector3(0, -0.25, 0.16), new THREE.Vector3(0, 0.31, 0.17), 0.061);
  boneBetween(torso, ivory, new THREE.Vector3(0, -0.19, -0.22), new THREE.Vector3(0, 0.24, -0.18), 0.043);
  const neck = new THREE.Group();
  torso.add(neck);
  for (const y of [0.35, 0.43]) mesh(neck, ball, joint, 0, y, 0.17).scale.setScalar(0.068);
  for (const side of [-1, 1]) {
    const pelvis = mesh(torso, ball, joint, side * 0.128, -0.294, 0.011);
    pelvis.scale.set(0.15, 0.1, 0.133);
    pelvis.rotation.z = side * 0.49;
  }
  const socket = mesh(torso, ball, ivory, 0, -0.303, -0.045);
  socket.scale.set(0.165, 0.082, 0.1);
  const legs = [-1, 1].map(side => {
    const hip = new THREE.Group();
    const knee = new THREE.Group();
    hip.position.set(side * 0.14, 0.423, 0.01);
    knee.position.y = -0.37;
    hip.add(knee);
    root.add(hip);
    boneBetween(hip, ivory, new THREE.Vector3(), new THREE.Vector3(0, -0.37, 0), 0.055);
    boneBetween(knee, ivory, new THREE.Vector3(), new THREE.Vector3(0, -0.36, 0), 0.044);
    boneBetween(knee, joint, new THREE.Vector3(side * 0.049, -0.02, 0), new THREE.Vector3(side * 0.036, -0.34, 0), 0.019);
    mesh(knee, ball, joint).scale.setScalar(0.064);
    mesh(knee, ball, ivory, 0, -0.36, -0.084).scale.set(0.082, 0.047, 0.15);
    return { hip, knee };
  });
  const wing = new THREE.Group();
  wing.position.set(0, 0.122, 0.149);
  torso.add(wing);
  for (const side of [-1, 1]) {
    const root = new THREE.Vector3(side * 0.12, 0, 0);
    const tip = new THREE.Vector3(side * 0.85, 0.19, 0.04);
    const middle = new THREE.Vector3(side * 0.5, -0.04, 0.44);
    const heel = new THREE.Vector3(side * 0.21, -0.1, 0.45);
    boneBetween(wing, ivory, root, tip, 0.032);
    boneBetween(wing, ivory, root, middle, 0.023);
    boneBetween(wing, joint, root, heel, 0.017);
    flatPolygon(wing, [...root.toArray(), ...tip.toArray(), ...middle.toArray(), ...root.toArray(), ...middle.toArray(), ...heel.toArray()], membrane);
  }
  const shadowMaterial = ink(ghost ? 0x72dde4 : 0x14182d, ghost ? 0.21 : 0.42);
  const shadow = mesh(scene, new THREE.CircleGeometry(0.62, 16), shadowMaterial);
  shadow.rotation.x = -Math.PI / 2;
  const previous = new THREE.Vector2();
  let hasPrevious = false;
  let gait = 0;
  let stride = 0;
  return {
    draw(pose: Pose | null, dt: number) {
      root.visible = shadow.visible = pose !== null;
      if (!pose) {
        hasPrevious = false;
        return;
      }
      const upright = pose.form === 'upright';
      const floor = surface(pose.x, pose.z, pose.y, 8);
      const airborne = pose.y - (floor ?? -10) > 0.72;
      const distance = hasPrevious ? Math.hypot(pose.x - previous.x, pose.z - previous.y) : 0;
      previous.set(pose.x, pose.z);
      hasPrevious = true;
      if (distance > 3) gait = stride = 0;
      else gait += distance * 7.4;
      const strideTarget = airborne || distance > 3 ? 0 : Math.min(1, distance / Math.max(0.008, dt) / 3.4);
      stride = THREE.MathUtils.damp(stride, strideTarget, 13, dt);
      root.position.set(pose.x, pose.y, pose.z);
      root.rotation.y = pose.yaw + Math.PI;
      torso.position.y = upright ? 0.74 + Math.sin(gait * 2) * stride * 0.025 : 0;
      torso.rotation.x = upright ? (pose.gliding ? 0.36 : -stride * 0.11) : -pose.roll;
      torso.scale.setScalar(upright ? 1.03 : 1.22 - pose.charge * 0.08);
      core.scale.setScalar(0.105 + 0.09 * pose.charge);
      neck.visible = upright;
      wing.visible = pose.gliding;
      for (let i = 0; i < legs.length; i++) {
        const { hip, knee } = legs[i];
        const phase = gait + i * Math.PI;
        hip.visible = upright;
        hip.rotation.x = pose.gliding ? -0.72 : airborne ? 0.16 - i * 0.35 : Math.sin(phase) * stride * 0.53;
        knee.rotation.x = airborne ? 0.54 : Math.max(0, Math.cos(phase)) * stride * 0.73;
      }
      shadow.visible = floor !== null;
      if (floor !== null) {
        const altitude = Math.max(0, pose.y - floor - 0.42);
        shadow.position.set(pose.x, floor + 0.044, pose.z);
        shadow.scale.setScalar(1 + altitude * 0.17);
        shadowMaterial.opacity = (ghost ? 0.21 : 0.42) / (1 + altitude);
      }
    },
  };
}

function addTrail(scene: THREE.Group) {
  const count = 84;
  const marks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 0), ink(0x8aece1, 0.63), count);
  marks.count = 0;
  marks.frustumCulled = false;
  scene.add(marks);
  const stamp = new THREE.Object3D();
  let previous: Pose[] | null = null;
  let previousLength = -1;
  let previousLast: Pose | undefined;
  return (trail: Pose[]) => {
    if (previous === trail && previousLength === trail.length && previousLast === trail[trail.length - 1]) return;
    previous = trail;
    previousLength = trail.length;
    previousLast = trail[trail.length - 1];
    const step = Math.max(1, Math.ceil(trail.length / count));
    let drawn = 0;
    let last: Pose | undefined;
    for (let i = 0; i < trail.length; i += step) {
      const pose = trail[i];
      if (last && Math.hypot(pose.x - last.x, pose.y - last.y, pose.z - last.z) < 0.31) continue;
      stamp.position.set(pose.x, pose.y - 0.22, pose.z);
      stamp.rotation.set(i * 0.1, i * 0.17, 0);
      stamp.scale.set(1, 0.68, 1);
      stamp.updateMatrix();
      marks.setMatrixAt(drawn++, stamp.matrix);
      last = pose;
    }
    marks.count = drawn;
    marks.instanceMatrix.needsUpdate = true;
  };
}

function disposeMeshes(root: THREE.Object3D, unusedMaterials: THREE.Material[] = []) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set(unusedMaterials);
  root.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    geometries.add(object.geometry);
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material);
    if (object instanceof THREE.InstancedMesh) object.dispose();
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) {
    if ('map' in material && material.map instanceof THREE.Texture) material.map.dispose();
    material.dispose();
  }
}

function createCourseView(course: Course) {
  const group = new THREE.Group();
  const ground = course.colliders.reduce((largest, collider) => largest.h.x * largest.h.z >= collider.h.x * collider.h.z ? largest : collider);
  const surface: Surface = (x, z, from = 24, drop = 32) => surfaceBelow(course.colliders, x, from, z, drop);
  const updateCanopy = addIsland(group, ground, course.colliders);
  addOutskirts(group, ground);
  const clockHand = addClock(group, ground);
  const courseMarks = addCourse(group, course, surface);
  const ghostView = addRunner(group, true, surface);
  const playerView = addRunner(group, false, surface);
  const drawTrail = addTrail(group);
  return { id: course.id, group, surface, updateCanopy, clockHand, courseMarks, ghostView, playerView, drawTrail };
}

function disposeCourseView(view: ReturnType<typeof createCourseView>) {
  view.group.removeFromParent();
  const { active, cleared, ring, trim } = view.courseMarks;
  disposeMeshes(view.group, [active, cleared, ring, trim]);
}

export async function createView(canvas: HTMLCanvasElement): Promise<LabView> {
  const forceWebGL = new URLSearchParams(window.location.search).get('gl') === '1';
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL, powerPreference: 'high-performance' });
  await renderer.init();
  const backend = 'isWebGPUBackend' in renderer.backend && renderer.backend.isWebGPUBackend === true ? 'WebGPU' : 'WebGL2';
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(NIGHT);
  const fog = new THREE.Fog(NIGHT, 35, 122);
  scene.fog = fog;
  scene.add(new THREE.HemisphereLight(0xc8deff, 0x9c749b, 1.5));
  const light = new THREE.DirectionalLight(0xffddb0, 1.75);
  light.position.set(-12, 22, 6);
  scene.add(light);
  const camera = new THREE.PerspectiveCamera(46, 1, 0.25, 250);
  addSky(scene);
  const cameraPosition = new THREE.Vector3();
  const focus = new THREE.Vector3();
  const cameraTarget = new THREE.Vector3();
  const lastPosition = new THREE.Vector2();
  const overviewOffset = new THREE.Vector3(0, 65, 45);
  const overviewAxis = overviewOffset.clone().normalize();
  let courseView: ReturnType<typeof createCourseView> | undefined;
  let initialized = false;
  let previousGate = -1;
  let time = 0;

  function resize() {
    const width = Math.max(1, canvas.clientWidth);
    const height = Math.max(1, canvas.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  resize();
  return {
    backend,
    resize,
    render(player, ghost, nextGate, trail, overview, dt, course) {
      if (courseView?.id !== course.id) {
        if (courseView) disposeCourseView(courseView);
        courseView = createCourseView(course);
        scene.add(courseView.group);
        initialized = false;
        previousGate = -1;
        time = 0;
      }
      const { clockHand, courseMarks, drawTrail, ghostView, playerView, surface, updateCanopy } = courseView;
      const frame = THREE.MathUtils.clamp(dt, 0, 0.1);
      time += frame;
      playerView.draw(player, frame);
      ghostView.draw(ghost, frame);
      drawTrail(trail);
      clockHand.rotation.y = -time * 0.16 + 2.04;
      const fit = overview ? Math.max(1, 1.22 / camera.aspect) : 1;
      const halfField = Math.tan(THREE.MathUtils.degToRad(23)) * fit;
      const fieldOfView = THREE.MathUtils.radToDeg(2 * Math.atan(halfField));
      if (camera.fov !== fieldOfView) {
        camera.fov = fieldOfView;
        camera.updateProjectionMatrix();
      }
      const fogScale = overview ? Math.max(1, course.bounds.x / 32, course.bounds.z / 30) : 1;
      fog.near = 35 * fogScale;
      fog.far = 122 * fogScale;
      if (overview) {
        const halfWidth = course.bounds.x + 1;
        const halfDepth = course.bounds.z + 1;
        const visibleWidth = halfWidth / (halfField * camera.aspect);
        const visibleDepth = halfDepth * overviewAxis.y / halfField;
        const distance = Math.max(overviewOffset.length(), Math.max(visibleWidth, visibleDepth) + halfDepth * overviewAxis.z);
        cameraPosition.copy(overviewAxis).multiplyScalar(distance);
        cameraTarget.set(0, 0, 0);
      } else {
        const lift = Math.max(0, player.y - course.spawn.y) * 0.48;
        cameraPosition.set(player.x, 17 + lift, player.z + 22);
        cameraTarget.set(player.x, 0.58 + lift, player.z - 4.2);
      }
      const teleported = Math.hypot(player.x - lastPosition.x, player.z - lastPosition.y) > 8;
      lastPosition.set(player.x, player.z);
      const smoothing = !initialized || (teleported && !overview) ? 1 : 1 - Math.exp(-frame * 7.3);
      camera.position.lerp(cameraPosition, smoothing);
      focus.lerp(cameraTarget, smoothing);
      camera.lookAt(focus);
      initialized = true;
      updateCanopy(camera.position, player, ghost, frame);

      if (previousGate !== nextGate) {
        previousGate = nextGate;
        for (let i = 0; i < courseMarks.route.length; i++) {
          const { gateRing, halo, plaque, lane, segmentArrows } = courseMarks.route[i];
          const isActive = i === nextGate;
          gateRing.material = isActive ? courseMarks.active : i < nextGate ? courseMarks.cleared : courseMarks.ring;
          lane.material = isActive ? courseMarks.active : i < nextGate ? courseMarks.cleared : courseMarks.trim;
          plaque.material.color.setHex(isActive ? GOLD : i < nextGate ? 0x78aaa8 : 0xbab0c5);
          halo.visible = segmentArrows.visible = isActive;
        }
      }
      for (const { plaque } of courseMarks.route) plaque.quaternion.copy(camera.quaternion);
      const gate = course.gates[nextGate];
      if (gate) {
        const dx = gate.x - player.x, dz = gate.z - player.z;
        const distance = Math.hypot(dx, dz);
        const x = player.x + dx / Math.max(1, distance) * 1.62;
        const z = player.z + dz / Math.max(1, distance) * 1.62;
        const floor = surface(x, z, player.y + 0.6, 10);
        courseMarks.direction.visible = floor !== null && distance > 3;
        courseMarks.direction.position.set(x, (floor ?? 0) + 0.072, z);
        courseMarks.direction.rotation.y = Math.atan2(-dx, -dz);
      } else courseMarks.direction.visible = false;
      renderer.render(scene, camera);
    },
    dispose() {
      if (courseView) disposeCourseView(courseView);
      courseView = undefined;
      disposeMeshes(scene);
      renderer.dispose();
    },
  };
}
