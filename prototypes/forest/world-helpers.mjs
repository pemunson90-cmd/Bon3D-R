import * as THREE from 'three/webgpu';

export const C = {
  bark: 0x59473f, barkDark: 0x302f30, barkLight: 0x89705b,
  moss: 0x819663, leaf: 0x466858, leafLight: 0x729168,
  soil: 0x48493a, root: 0x797358, bone: 0xf0dfad,
  teal: 0x7bdec8, amber: 0xffca7a, plum: 0x7e506b,
};

export const seeded = (seed = 8171) => () => {
  seed = Math.imul(1664525, seed) + 1013904223 | 0;
  return (seed >>> 0) / 4294967296;
};

export function colorGeometry(source, top, bottom = top) {
  const g = source.index ? source.toNonIndexed() : source;
  g.computeBoundingBox();
  const p = g.getAttribute('position');
  const colors = new Float32Array(p.count * 3);
  const a = new THREE.Color(top), b = new THREE.Color(bottom);
  const min = g.boundingBox.min.y, span = g.boundingBox.max.y - min || 1;
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) - min) / span;
    colors[i * 3] = b.r + (a.r - b.r) * t;
    colors[i * 3 + 1] = b.g + (a.g - b.g) * t;
    colors[i * 3 + 2] = b.b + (a.b - b.b) * t;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

export function transform(g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
  return g.applyMatrix4(m);
}

export function mergeGeometry(parts) {
  const positions = [], normals = [], colors = [];
  for (const part of parts) {
    const g = part.index ? part.toNonIndexed() : part;
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), c = g.getAttribute('color');
    for (let i = 0; i < p.count; i++) {
      positions.push(p.getX(i), p.getY(i), p.getZ(i));
      normals.push(n?.getX(i) ?? 0, n?.getY(i) ?? 1, n?.getZ(i) ?? 0);
      colors.push(c?.getX(i) ?? 1, c?.getY(i) ?? 1, c?.getZ(i) ?? 1);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  out.computeBoundingSphere();
  return out;
}

export const box = (w, h, d, color, bottom = color) => colorGeometry(new THREE.BoxGeometry(w, h, d), color, bottom);
export const cylinder = (rt, rb, h, color, bottom = color, n = 8) => colorGeometry(new THREE.CylinderGeometry(rt, rb, h, n), color, bottom);
export const ball = (r, color, bottom = color, detail = 0) => colorGeometry(new THREE.IcosahedronGeometry(r, detail), color, bottom);
export const ring = (radius, tube, color, arc = Math.PI * 2, n = 18) => colorGeometry(new THREE.TorusGeometry(radius, tube, 5, n, arc), color);

export function branch(a, b, ra, rb, color = C.bark, bottom = C.barkDark, n = 7) {
  const av = new THREE.Vector3(...a), bv = new THREE.Vector3(...b), dir = bv.clone().sub(av);
  const g = cylinder(rb, ra, dir.length(), color, bottom, n);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  const center = av.add(bv).multiplyScalar(0.5);
  g.translate(center.x, center.y, center.z);
  return g;
}

export function leafGeometry(length, width, color = C.leafLight) {
  const verts = [0, 0, 0, -width * 0.5, 0.07, length * 0.48, 0, 0.2, length * 0.6,
    0, 0, 0, 0, 0.2, length * 0.6, width * 0.5, 0.07, length * 0.48,
    -width * 0.5, 0.07, length * 0.48, 0, 0, length, 0, 0.2, length * 0.6,
    0, 0.2, length * 0.6, 0, 0, length, width * 0.5, 0.07, length * 0.48];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.computeVertexNormals();
  return colorGeometry(g, color, C.leaf);
}

export function mesh(geometry, material, parent, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  parent?.add(m);
  return m;
}

export function ribbon(path, width, color = C.moss, thickness = 0.32) {
  const p = [];
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
    const nx = -dz / len * width / 2, nz = dx / len * width / 2;
    const aa = [a.x + nx, a.y, a.z + nz], ab = [a.x - nx, a.y, a.z - nz];
    const ba = [b.x + nx, b.y, b.z + nz], bb = [b.x - nx, b.y, b.z - nz];
    const down = v => [v[0], v[1] - thickness, v[2]];
    p.push(...aa, ...ba, ...ab, ...ab, ...ba, ...bb);
    p.push(...aa, ...down(aa), ...ba, ...ba, ...down(aa), ...down(ba));
    p.push(...ab, ...bb, ...down(ab), ...bb, ...down(bb), ...down(ab));
    p.push(...down(aa), ...down(ab), ...down(ba), ...down(ab), ...down(bb), ...down(ba));
    p.push(...aa, ...ab, ...down(aa), ...ab, ...down(ab), ...down(aa));
    p.push(...ba, ...down(ba), ...bb, ...bb, ...down(ba), ...down(bb));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  return colorGeometry(g, color, C.barkDark);
}
