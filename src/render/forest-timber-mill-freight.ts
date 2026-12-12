import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { millFreightPose, MILL_FREIGHT_HALF } from '../sim/forest-timber-mill-freight';
import { at, box, merge } from './geo';

/** The cargo mesh and its local solid share the same dimensions and pose. */
export class TimberMillFreightView {
  private readonly beam = new THREE.Mesh(merge([
    at(box(.85, .34, 2.98, 0xd4ae6a), 0, .32, 0),
    ...[-.36, .36].map(x => at(box(.13, .18, MILL_FREIGHT_HALF.z * 2, 0x614127), x, .10, 0)),
    ...[-.81, .81].flatMap(z => [
      at(box(1.02, .12, .18, 0x765133), 0, .16, z),
      at(box(.91, .07, .16, 0x303935), 0, .52, z),
      ...[-.44, .44].map(x => at(box(.08, .35, .16, 0x303935), x, .34, z)),
    ]),
    at(box(.34, .022, .46, 0xe9cd91), .13, .502, .34),
    at(box(.19, .015, .08, 0x835037), .13, .52, .35),
  ]), new THREE.MeshBasicMaterial({ vertexColors: true }));
  readonly group = new THREE.Group();

  constructor() {
    this.beam.visible = false;
    this.group.add(this.beam);
  }

  update(game: Game) {
    const pose = millFreightPose(game);
    this.beam.visible = pose !== null;
    if (!pose) return;
    this.beam.position.set(pose.pos.x, pose.pos.y, pose.pos.z);
    this.beam.rotation.set(pose.pitch, pose.yaw, 0, 'YXZ');
  }
}
