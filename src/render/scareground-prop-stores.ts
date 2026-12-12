import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import {
  SCAREGROUND_PROP_FIXTURES, SCAREGROUND_PROP_STORES as P, scaregroundPropStoresPose,
} from '../sim/scareground-prop-stores';
import { at, box, cone, cyl, merge, sph, torus } from './geo';

const timber = 0x6b544d;
const copper = 0x9f7f57;
const cream = 0xd8c498;
const iron = 0x555e60;
const mauve = 0x805e72;
const teal = 0x637e74;

export class ScaregroundPropStoresView {
  readonly group = new THREE.Group();
  private readonly drum = new THREE.Group();

  constructor() {
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
    const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);
    const art: THREE.BufferGeometry[] = [];
    for (const { name, center: c, size: s, color } of SCAREGROUND_PROP_FIXTURES) {
      if (name === 'drum_cage') {
        for (const x of [c.x - s.x / 2 + .035, c.x + s.x / 2 - .035]) {
          for (const z of [c.z - s.z / 2 + .037, c.z + s.z / 2 - .037]) {
            art.push(at(box(.07, s.y, .075, iron), x, c.y, z));
          }
        }
        for (const y of [c.y - s.y / 2 + .052, c.y + s.y / 2 - .052]) {
          art.push(at(box(s.x, .104, .13, color), c.x, y, c.z - s.z / 2 + .066),
            at(box(s.x, .104, .13, color), c.x, y, c.z + s.z / 2 - .066),
            at(box(.14, .104, s.z, color), c.x - s.x / 2 + .071, y, c.z),
            at(box(.14, .104, s.z, color), c.x + s.x / 2 - .071, y, c.z));
        }
      } else {
        art.push(at(box(s.x, s.y, s.z, color), c.x, c.y, c.z));
      }
      if (name.endsWith('_mask')) {
        const front = c.z - s.z / 2 - .025;
        const back = c.z + s.z / 2 + .021;
        const isHeel = name === 'heel_mask';
        art.push(at(box(s.x * .90, s.y * .76, .045, isHeel ? mauve : teal), c.x, c.y + .06, front),
          at(box(s.x * .86, .12, .048, cream), c.x, c.y - .68, front - .014),
          at(box(.12, s.y * .90, .095, timber), c.x - s.x * .28, c.y, back, 0, 0, .32),
          at(box(.12, s.y * .90, .095, timber), c.x + s.x * .28, c.y, back, 0, 0, -.32));
        if (isHeel) {
          for (const x of [-1.74, -.69, .36, 1.41]) {
            art.push(at(box(.89, 1.34, .061, 0x645569), c.x + x, c.y - .07, front - .03),
              at(cone(.466, .48, 4, 0xb88c76), c.x + x, c.y + .58, front - .04, 0, Math.PI / 4));
          }
        } else {
          for (const z of [front, front - .034]) {
            art.push(at(cyl(.54, .46, .064, 7, 0xc7a974), c.x - .97, c.y + .49, z, Math.PI / 2));
          }
          for (const x of [-1.44, -.72, 0, .72, 1.44]) {
            art.push(at(box(.66, .14, .075, 0x91a497), c.x + x, c.y - .32 + Math.sin(x * 3) * .07, front - .05, 0, 0, Math.sin(x) * .13));
          }
        }
      }
      if (name.startsWith('drying_')) {
        for (let i = 0; i < 7; i++) {
          const x = c.x - s.x * .42 + (s.x * .84 * i) / 6;
          art.push(at(box(.31, .098, s.z - .07, i % 2 ? teal : mauve), x, c.y + s.y / 2 + .04, c.z));
        }
      }
    }

    // Narrow bands mark the foot route. The enemy view alone owns its attack cue.
    for (const x of [2600.72, 2604.13, 2607.31, 2610.47, 2613.64, 2616.85, 2620.01, 2623.12]) {
      art.push(at(box(.51, .022, .106, cream), x, P.workY + .017, 317.55));
    }
    for (const x of [2598.41, 2602.66, 2606.90, 2611.12, 2615.36, 2619.60, 2623.36]) {
      art.push(at(box(.66, .027, .094, copper), x, P.publicY + .025, 327.86));
    }
    for (const x of [2605.1, 2607.43, 2609.76, 2612.09, 2614.42, 2616.75]) {
      art.push(at(box(1.10, .28, .64, 0x847061), x, P.publicY + 1.08, 326.08),
        at(box(.62, .065, .65, cream), x, P.publicY + 1.23, 326.08));
    }
    art.push(at(box(.82, .16, .56, mauve), 2605.19, P.workY + 1.14, 311.53),
      at(torus(.135, .031, copper, Math.PI * 2, 5, 9), 2602.80, P.workY + .995, 312.127));
    this.group.add(mesh(art));

    // Opposite proofs occupy the same rotating disc within the fixed guard frame.
    const screen: THREE.BufferGeometry[] = [
      at(cyl(.58, .58, .113, 9, timber), 0, 0, 0, Math.PI / 2),
      at(cyl(.545, .545, .028, 9, mauve), 0, 0, .068, Math.PI / 2),
      at(cyl(.545, .545, .028, 9, teal), 0, 0, -.068, Math.PI / 2),
      at(box(.72, .095, .032, cream), 0, -.24, .092),
      at(box(.31, .41, .039, 0x665466), -.20, -.026, .094),
      at(box(.27, .49, .039, 0x665466), .187, -.013, .094),
      at(cone(.208, .22, 4, copper), -.20, .262, .094, 0, Math.PI / 4),
      at(cone(.194, .22, 4, copper), .187, .299, .094, 0, Math.PI / 4),
      at(sph(.163, cream, 0xbab080, 8, 6), .146, .226, -.085, 0, 0, 0, 1, 1, .13),
      at(box(.66, .105, .035, 0xa3ab95), -.03, -.21, -.090, 0, 0, -.08),
      at(box(.51, .075, .039, 0x90a69b), -.107, -.34, -.090, 0, 0, .12),
    ];
    this.drum.add(mesh(screen));
    this.drum.position.set(P.drum.x, P.drum.y, P.drum.z);
    this.group.add(this.drum);
    this.group.visible = false;
  }

  update(game: Game, title: boolean) {
    const panel = scaregroundPropStoresPose(game);
    this.group.visible = panel !== undefined && !title;
    if (panel === undefined || title) return;
    this.drum.rotation.y = panel * Math.PI;
  }
}
