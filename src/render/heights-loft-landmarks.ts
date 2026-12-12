import * as THREE from 'three/webgpu';
import type { Level } from '../sim/level';
import { terrainHeight } from '../sim/terrain';
import { at, box, cyl, merge, paint } from './geo';

const timber = 0x664d43, iron = 0x344c59, canvas = 0xe8d6a9, hem = 0xa44749;

export function loftLandmarkProp(type: string): THREE.BufferGeometry[] | undefined {
  switch (type) {
    case 'hn_loft_drying_frame':
      return [
        ...[-.9, .9].flatMap(x => [at(box(.16, 2.49, .21, timber), x, 1.24, 0),
          at(box(.24, .21, .48, iron), x, .11, 0)]),
        at(box(2.1, .17, .28, timber), 0, 2.42, 0),
        at(box(2.16, .057, .31, 0xc8d8d3), 0, 2.53, 0),
        ...[-1, 1].flatMap(s => [
          at(box(.66, s < 0 ? 1.1 : .82, .055, canvas), s * .44, s < 0 ? 1.85 : 1.97, .08, 0, s * .12),
          at(box(.65, .095, .079, hem), s * .44, s < 0 ? 1.33 : 1.59, .083, 0, s * .12),
          at(box(.08, .16, .1, iron), s * .49, 2.39, .09),
        ]),
      ];
    case 'hn_loft_bend_standard':
      return [
        at(box(.14, 1.84, .17, timber), 0, .92, 0, 0, 0, -.13),
        at(box(.54, .86, .08, canvas), .32, 1.39, 0, 0, 0, -.18),
        at(box(.13, .86, .09, hem), .55, 1.35, 0, 0, 0, -.18),
        at(box(.63, .12, .11, iron), .31, 1.87, 0, 0, 0, -.18),
      ];
    case 'hn_loft_drag_stack':
      return [
        ...[-.54, .54].map(x => at(box(.18, .88, .92, timber), x, .41, 0)),
        ...[-.24, 0, .24].map((z, i) => at(box(1.55 - i * .09, .18, .17, iron), 0, .76 + i * .085, z)),
        at(cyl(.26, .27, .38, 9, canvas), -.27, 1.18, -.05, 0, 0, Math.PI / 2),
        at(box(.1, .43, .46, hem), -.25, 1.15, -.05),
      ];
    case 'hn_loft_grit_bin':
      return [
        at(box(.68, .73, .51, timber), 0, .37, 0),
        at(box(.73, .12, .55, canvas), 0, .75, 0, -.12),
        at(box(.72, .11, .55, iron), 0, .19, 0),
        at(box(.088, 1.61, .085, timber), .24, .84, .2, 0, 0, -.24),
        at(box(.31, .24, .09, iron), .41, .22, .2, 0, 0, -.24),
      ];
  }
}

/** Short wear patches follow the same height triangles the player touches. */
export function buildLoftWear(level: Level): THREE.Mesh | undefined {
  const ground = level.colliders.find(c => c.id === 'hn_mountain')?.terrain;
  if (!ground) return;
  const patches: THREE.BufferGeometry[] = [];
  for (const p of level.props) {
    const blade = p.type === 'hn_loft_blade_wear';
    if (!blade && p.type !== 'hn_loft_boot_wear') continue;
    const width = blade ? .076 : .19, length = blade ? 1.02 : .31;
    const sx = Math.sin(p.yaw), cz = Math.cos(p.yaw);
    const strips = blade ? [-.53, .53] : [p.a ?? 0];
    for (const side of strips) {
      const positions: number[] = [];
      const indices: number[] = [];
      for (let row = 0; row <= 4; row++) {
        for (const lateral of [side - width / 2, side + width / 2]) {
          const along = (row / 4 - .5) * length;
          const x = p.x + sx * along + cz * lateral, z = p.z + cz * along - sx * lateral;
          const y = terrainHeight(ground, x, z) ?? p.y;
          positions.push(x, y + .024, z);
        }
        if (row < 4) {
          const i = row * 2;
          indices.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      g.setIndex(indices);
      g.computeVertexNormals();
      patches.push(paint(g, blade ? 0xaddaDF : 0x84908a));
    }
  }
  if (!patches.length) return;
  return new THREE.Mesh(merge(patches), new THREE.MeshBasicMaterial({
    vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1,
  }));
}
