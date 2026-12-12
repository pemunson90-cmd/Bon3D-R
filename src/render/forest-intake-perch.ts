import * as THREE from 'three/webgpu';
import { AC_UPPER_WATER } from '../sim/forest-society';
import { FOREST_INTAKE_PERCH as layout, forestIntakePerchFlap } from '../sim/forest-intake-perch';
import type { Game } from '../sim/game';
import type { Level } from '../sim/level';
import { at, box, cone, cyl, merge, torus } from './geo';

const ash = 0xb79464, bark = 0x71543f, heartwood = 0x97764e;
const iron = 0x485352, copper = 0xb57d56, lime = 0xded6a2;

export class ForestIntakePerchView {
  readonly group = new THREE.Group();
  private readonly flap = new THREE.Group();
  private readonly float = new THREE.Group();
  private readonly hook = new THREE.Group();

  constructor(level: Level) {
    if (!forestIntakePerchFlap(level)) return;
    const { bench, hinge, flapHalf, bridge, deck, gauge, handle } = layout;
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);
    this.flap.add(mesh([
      box(flapHalf.x * 2, flapHalf.y * 2, flapHalf.z * 2, bark),
      ...[-.49, -.245, 0, .245, .49].map(x => at(box(.213, 1.22, .037, ash), x, 0, .064)),
      ...[-.44, .44].map(y => at(box(1.51, .11, .047, iron), 0, y, .081)),
      at(torus(.12, .024, copper), -.50, -.42, .122),
      at(box(.14, .28, .048, lime), .38, -.24, .098, 0, 0, .45),
    ]));

    const parts = [
      at(cyl(.058, .058, 1.71, 8, iron), hinge.x, hinge.y, hinge.z, Math.PI / 2),
      at(box(1.66, .058, .80, ash), bench.x, bench.y + .03, bench.z),
      at(box(1.54, .13, .34, heartwood), bench.x, bench.y + .12, bench.z - .23),
      at(box(.18, .15, .13, iron), handle.x, handle.y + .40, handle.z - .145),
      at(box(.12, .64, .14, bark), handle.x, handle.y + .32, handle.z - .145),
      at(box(.72, .098, .23, bark), gauge.x - .26, gauge.y + .088, gauge.z),
      at(box(.12, 1.34, .24, iron), gauge.x, gauge.y + .66, gauge.z),
      at(box(.19, .10, .32, copper), gauge.x, gauge.y + 1.18, gauge.z),
      ...[.33, .59, .85].map(y => at(box(.24, .026, .16, lime), gauge.x, gauge.y + y, gauge.z + .065)),
    ];
    for (const [i, x] of [-.53, -.20, .18, .48].entries()) {
      const z = bench.z + (i % 2 ? .13 : -.08);
      parts.push(at(cone(.096 + .012 * i, .39 + .038 * i, 7, i % 2 ? ash : heartwood),
        bench.x + x, bench.y + .14, z, Math.PI / 2, 0, .13 * (i - 1)));
      parts.push(at(cyl(.055, .055, .032, 7, iron), bench.x + x, bench.y + .14, z - .17, Math.PI / 2));
    }
    for (let i = 0; i < 7; i++) {
      const x = bridge.x0 + .24 + i * .47;
      parts.push(at(box(.045, .013, bridge.z1 - bridge.z0 - .24, heartwood), x, deck + .008, (bridge.z0 + bridge.z1) / 2));
    }
    for (const z of [-252.83, -252.34, -251.84, -251.34, -250.84]) {
      parts.push(at(box(3.69, .105, .092, bark), 412.08, 11.40, z, 0, 0, .158));
    }
    this.hook.add(mesh([
      at(box(.065, .45, .062, iron), 0, .175, 0),
      at(box(.227, .096, .08, copper), 0, .39, .024),
    ]));
    this.hook.position.set(handle.x, handle.y + .56, handle.z - .145);
    this.float.add(mesh([
      at(cyl(.19, .15, .16, 8, ash), 0, .05, 0),
      at(box(.16, .10, .10, copper), 0, .18, .06),
      at(box(.057, .30, .061, iron), -.21, .095, 0),
    ]));
    this.group.add(mesh(parts), this.flap, this.float, this.hook);
  }

  update(game: Game, title: boolean) {
    const collider = forestIntakePerchFlap(game.level);
    this.group.visible = !!collider && !title;
    if (!collider || title) return;
    this.flap.position.set(collider.c.x, collider.c.y, collider.c.z);
    this.flap.rotation.set(collider.pitch, collider.yaw, 0, 'YXZ');
    this.hook.rotation.x = collider.pitch > 0 ? -.65 : .05;
    const { gauge } = layout;
    const wet = game.flags.has(AC_UPPER_WATER);
    this.float.position.set(gauge.x + .31, gauge.y + (wet ? .72 : .16), gauge.z + .16);
  }
}
