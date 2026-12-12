import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { at, box, merge, paint } from './geo';
import { circuitSites } from '../sim/dead-end-circuit';
import { wedgeStage } from '../sim/dead-end-circuit-delivery';

const timber = 0x9c6f45;
const iron = 0x535951;

function makeWedge() {
  const outline = new THREE.Shape();
  outline.moveTo(-.37, 0);
  outline.lineTo(.37, 0);
  outline.lineTo(.37, .27);
  outline.lineTo(-.37, .08);
  outline.closePath();
  return at(paint(new THREE.ExtrudeGeometry(outline, { depth: .34, bevelEnabled: false }), timber, 0x674932), 0, 0, -.17);
}

export class DeadEndCircuitView {
  readonly group = new THREE.Group();
  private readonly wedge = new THREE.Group();
  private readonly mark: THREE.Mesh;
  private readonly sites;

  constructor(game: Game) {
    this.group.visible = false;
    this.sites = circuitSites(game.level);
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    this.mark = new THREE.Mesh(box(.49, .025, .04, 0xd0c58e), material);
    this.mark.position.set(.03, .046, .178);
    this.wedge.add(new THREE.Mesh(makeWedge(), material), this.mark);
    this.group.add(this.wedge);
    if (!this.sites) return;
    const p = this.sites.points;
    const mount = (where: typeof p.railCradle, meshes: THREE.BufferGeometry[]) => {
      const mesh = new THREE.Mesh(merge(meshes), material);
      mesh.position.set(where.x, where.y, where.z);
      this.group.add(mesh);
    };
    mount(p.railCradle, [
      at(box(2.13, .11, .44, iron), 0, .77, 0),
      at(box(.19, .45, .35, iron), -.51, .99, 0),
      at(box(.23, .61, .35, iron), .53, 1.06, 0),
      at(box(.12, .09, .37, 0xc6b081), 0, .87, 0, 0, 0, .11),
    ]);
    mount(p.railShoe, [at(box(.38, .09, .48, iron), 0, .05, 0, 0, .45),
      at(box(.27, .021, .036, 0xd0c7a5), .055, .105, -.05, 0, .43)]);
    mount(p.weirFixture, [
      at(box(1.37, .115, .17, iron), 0, .95, 0),
      at(box(.88, .11, .51, iron), 0, .73, 0),
      at(box(.18, .25, .44, iron), -.49, .82, 0),
      at(box(.18, .25, .44, iron), .49, .82, 0),
    ]);
    mount(p.wrongFixture, [
      at(box(.92, .13, .47, iron), 0, .66, 0, 0, 0, -.28),
      at(box(.12, .53, .16, iron), .44, .84, .02),
    ]);
    mount(p.crawlRead, [
      at(box(.38, .024, .034, 0xd9d3a3), -.06, .57, -.58),
      at(box(.18, .028, .033, 0xd9d3a3), -.2, .57, -.57, 0, 0, .51),
      at(box(.18, .028, .033, 0xd9d3a3), -.2, .57, -.57, 0, 0, -.51),
    ]);
    mount(p.gaugeRead, [
      at(box(.68, .14, .28, iron), .1, .83, -.64, 0, 0, -.13),
      at(box(.65, .045, .04, 0xcebd92), .15, .92, -.48),
    ]);
  }

  update(game: Game, hero: THREE.Object3D, title: boolean) {
    this.group.visible = !title && !!this.sites;
    if (title || !this.sites) return;
    const stage = wedgeStage(game.flags);
    const p = this.sites.points;
    this.mark.visible = stage === 'sized' || stage === 'seated';
    this.wedge.visible = stage === 'market' || stage === 'seated' || (game.zone === 'town' && game.deadT <= 0);
    if (stage === 'market') {
      this.wedge.position.set(p.marketShelf.x, p.marketShelf.y, p.marketShelf.z);
      this.wedge.rotation.y = .26;
    } else if (stage === 'seated') {
      this.wedge.position.set(p.weirFixture.x, p.weirFixture.y + .79, p.weirFixture.z);
      this.wedge.rotation.y = 0;
    } else {
      hero.updateWorldMatrix(true, false);
      this.wedge.position.set(.33, game.player.form === 'upright' ? .15 : .16, -.39).applyMatrix4(hero.matrixWorld);
      this.wedge.rotation.y = hero.rotation.y + .37;
    }
  }
}
