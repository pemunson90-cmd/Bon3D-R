import * as THREE from 'three/webgpu';
import { at, sph, box, merge, paint } from './geo';
import { tube } from './model';

// Two meshes, one jaw pivot. The same silhouette serves the ledge, the
// presentation card and the recovered skull on Bon's shoulders.
export function finalSkull(mat: THREE.Material) {
  const group = new THREE.Group();
  const ivory = 0xfff4d6, worn = 0xb6a07c, hollow = 0x201d28;
  const ridge = (path: number[][], radii: number[]) => paint(tube(path, radii, 6, 3), ivory, worn);
  const parts = [
    at(sph(.3, ivory, worn, 14, 10), 0, .07, -.01, 0, 0, 0, 1, 1.07, .91),
    at(sph(.18, ivory, worn, 10, 7), 0, -.092, .145, 0, 0, 0, 1.04, .54, .72),
    at(sph(.05, hollow, 0x0e0d14, 7, 5), 0, -.051, .271, 0, 0, 0, .76, 1.02, .28),
  ];
  const chin = [
    ridge([[-.163,-.031,.084],[-.111,-.079,.172],[0,-.089,.192],[.111,-.079,.172],[.163,-.031,.084]], [.04,.048,.044,.048,.04]),
  ];
  for (const side of [-1,1]) {
    parts.push(
      at(sph(.096, hollow, 0x110e18, 11, 7), side*.118, .052, .228, 0, side*.29, 0, 1, 1.07, .61),
      ridge([[side*.026,.137,.264],[side*.101,.163,.252],[side*.186,.16,.192],[side*.229,.109,.14]], [.033,.046,.032,.018]),
      ridge([[side*.046,-.026,.245],[side*.123,-.049,.236],[side*.213,-.023,.189],[side*.244,.012,.129]], [.028,.029,.045,.029]),
      ridge([[side*.216,-.01,.178],[side*.241,-.033,.068],[side*.229,-.073,-.021]], [.035,.018,.032]),
    );
    chin.push(ridge([[side*.159,-.04,.108],[side*.178,-.011,.029],[side*.186,.054,-.012]], [.035,.025,.042]));
  }
  for (let i = -2; i <= 2; ++i) {
    const x = .054 * i, z = .246 - .009 * i * i;
    parts.push(at(box(.049,.049,.048,ivory,worn), x, -.135, z, 0, i * .21));
    chin.push(at(box(.045,.052,.043,ivory,worn), x, -.055, z - .017, .09, i*.21));
  }
  group.add(new THREE.Mesh(merge(parts), mat));
  const jaw = new THREE.Group();
  jaw.name = 'jaw';
  jaw.position.set(0,-.13,.01);
  jaw.add(new THREE.Mesh(merge(chin), mat));
  group.add(jaw);
  return group;
}
