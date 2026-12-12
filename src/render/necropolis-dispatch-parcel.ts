import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { PARCEL_DISPATCH_MODEL as model, PARCEL_DISPATCH_ACTIVITY_ID, parcelDispatchPose } from '../sim/necropolis-parcel-depot';
import { at, box, merge } from './geo';

export class DispatchParcelView {
  readonly group = new THREE.Group();
  private readonly tag = new THREE.MeshBasicMaterial({ color: model.wrongTagColor });

  constructor() {
    const boxAndStraps = merge([
      box(...model.caseSize, model.caseColor),
      ...model.strapXs.map(x => at(box(...model.strapSize, model.strapColor), x, 0, 0)),
    ]);
    this.group.add(new THREE.Mesh(boxAndStraps, new THREE.MeshBasicMaterial({ vertexColors: true })));
    const tag = new THREE.Mesh(new THREE.BoxGeometry(...model.tagSize), this.tag);
    tag.position.set(...model.tagPosition);
    this.group.add(tag);
  }

  update(game: Game, player: THREE.Object3D, title: boolean) {
    const carried = game.activity?.id === PARCEL_DISPATCH_ACTIVITY_ID;
    this.group.visible = !title && game.zone === 'civic' && (!carried || (player.visible && !game.cart.riding));
    if (!this.group.visible) return;
    const pose = parcelDispatchPose(game, player.position, player.rotation.y);
    this.group.position.set(pose.x, pose.y, pose.z);
    this.group.rotation.y = pose.yaw;
    this.tag.color.setHex(pose.sorted ? model.correctedTagColor : model.wrongTagColor);
  }
}
