import * as THREE from 'three/webgpu';
import { at, box, cyl, merge } from './geo';

// A wall scale couples the nearer trolley with the grille across the lobby.
export function bookScale(material: THREE.Material) {
  const brass = 0xbe955b, ink = 0x423637;
  const face = [
    at(cyl(1.14, 1.14, 0.16, 16, brass), 0, 0, 0, Math.PI / 2),
    at(cyl(1.01, 1.01, 0.05, 16, 0xe6d39f), 0, 0, 0.10, Math.PI / 2),
  ];
  for (let i = -3; i <= 3; i++) {
    const a = i * Math.PI / 8;
    face.push(at(box(0.052, i % 3 === 0 ? 0.24 : 0.13, 0.035, ink),
      Math.sin(a) * 0.82, Math.cos(a) * 0.82, 0.15, 0, 0, -a));
  }
  face.push(at(cyl(0.11, 0.11, 0.08, 8, ink), 0, 0, 0.21, Math.PI / 2));
  const dial = new THREE.Mesh(merge(face), material);
  const pointer = new THREE.Mesh(at(box(0.068, 0.75, 0.04, 0x9b341e), 0, 0.34, 0.18), material);
  dial.add(pointer);
  return { dial, pointer };
}

export function bookTrolley(material: THREE.Material) {
  const parts = [at(box(1.18, 0.12, 1.20, 0xac7847), 0, -0.28, 0)];
  for (const x of [-0.48, 0.48]) {
    for (const z of [-0.43, 0.43]) parts.push(at(cyl(0.17, 0.17, 0.11, 8, 0x525966), x, -0.43, z, 0, 0, Math.PI / 2));
    parts.push(at(box(0.08, 0.83, 0.08, 0xc9a063), x, 0.15, 0.50));
  }
  parts.push(at(box(1.05, 0.09, 0.09, 0x99663c), 0, 0.55, 0.50));
  const obj = new THREE.Mesh(merge(parts), material);
  const volumes: THREE.BufferGeometry[] = [];
  for (const [i, cover] of [0x814338, 0x47695a, 0x40576d, 0x884d39].entries()) {
    const y = -0.20 + i * 0.20;
    const angle = i % 2 ? 0.09 : -0.05;
    volumes.push(at(box(0.90, 0.19, 0.72, cover), 0, y + 0.10, -0.06, 0, angle));
    volumes.push(at(box(0.86, 0.13, 0.71, 0xe9d4a4), 0, y + 0.10, -0.10, 0, angle));
  }
  const books = new THREE.Mesh(merge(volumes), material);
  books.visible = false;
  obj.add(books);
  return { obj, books };
}

