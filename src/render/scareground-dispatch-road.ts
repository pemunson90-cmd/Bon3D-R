import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import type { Level } from '../sim/level';
import { scaregroundDispatchRoadLayout } from '../sim/scareground-dispatch-road';
import { at, box, cyl, merge } from './geo';

const iron = 0x48494e, grey = 0x737b7b, brass = 0xb39459, cream = 0xd7c6a0, red = 0x975144;

export class ScaregroundDispatchRoadView {
  readonly group = new THREE.Group();
  private readonly jaws = [new THREE.Group(), new THREE.Group()];
  private readonly handle = new THREE.Group();

  constructor(level: Level) {
    const site = scaregroundDispatchRoadLayout(level);
    if (!site) return;

    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), material);
    const bench = new THREE.Group();
    bench.position.set(site.gauge.x, site.gauge.y, site.gauge.z);
    bench.add(mesh([
      at(box(3.44, .14, 1.28, iron), 0, .08),
      at(box(3.18, .84, 1.13, grey), 0, .55),
      at(box(3.44, .20, 1.28, iron), 0, 1.04),
      at(box(2.8, .07, .053, cream), 0, 1.01, -.652),
      ...[-.4, .4].map(z => at(box(2.83, .06, .07, brass), 0, 1.17, z)),
      // The sizing reference is one unupholstered seat frame with two exposed skids.
      ...[-.72, .72].map(x => at(box(.16, .12, .98, grey), x, 1.22)),
      ...[-.37, .37].map(z => at(box(1.60, .15, .12, red), 0, 1.28, z)),
      ...[-1.2, -.8, -.4, 0, .4, .8, 1.2].map((x, i) => at(box(.026, i % 2 === 0 ? .13 : .08, .025, cream), x, .969, -.674)),
    ]));
    for (const [i, jaw] of this.jaws.entries()) {
      const side = i === 0 ? -1 : 1;
      jaw.position.set(side * 1.36, 1.16, 0);
      jaw.add(mesh([
        at(box(.36, .12, .99, grey), 0, .08),
        at(box(.15, .47, .79, brass), -side * .13, .25),
      ]));
      bench.add(jaw);
    }
    this.handle.position.set(1.29, .73, -.65);
    this.handle.add(mesh([
      at(cyl(.11, .11, .125, 9, brass), 0, 0, -.035, Math.PI / 2),
      at(box(.068, .46, .068, iron), 0, .20, -.085),
      at(cyl(.079, .079, .12, 8, red), 0, .45, -.085, 0, 0, Math.PI / 2),
    ]));
    bench.add(this.handle);
    this.group.add(bench);

    for (const [i, mark] of site.markers.entries()) {
      const marker = mesh([
        at(box(.37, .018, .82, cream), 0, .021),
        at(box(.10, .028, .67, brass), 0, .032, 0),
        at(box(.19, .035, .23, red), 0, .039, i < 2 ? .23 : -.23),
      ]);
      marker.position.set(mark.x, mark.y, mark.z);
      this.group.add(marker);
    }
  }

  update(game: Game, title: boolean) {
    const site = scaregroundDispatchRoadLayout(game.level);
    this.group.visible = !title && !!site;
    if (!site) return;
    this.jaws[0].position.x = -1.36 + .41 * site.amount;
    this.jaws[1].position.x = 1.36 - .41 * site.amount;
    this.handle.rotation.z = -.76 * site.amount;
  }
}
