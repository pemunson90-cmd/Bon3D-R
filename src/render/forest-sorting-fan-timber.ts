import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { sortingFanTimberView } from '../sim/forest-sorting-fan-timber';
import { at, box, merge } from './geo';

import { sortingFanTexture } from './forest-sorting-fan-textures';

function stockMaterial(key: string) {
  return new THREE.MeshBasicMaterial({ map: sortingFanTexture(key) });
}
const iron = 0x434d47;
const brass = 0xd0a250;
const ink = 0xf9e3ac;

export class SortingFanTimberView {
  private readonly material = new THREE.MeshBasicMaterial({ vertexColors: true });
  private readonly bark = stockMaterial('fan_stock_bark');
  private readonly sawn = stockMaterial('fan_stock_sawn');
  private readonly grain = stockMaterial('fan_stock_end');
  private readonly round = new THREE.Mesh(
    new THREE.CylinderGeometry(.34, .34, 2.12, 10).rotateX(Math.PI / 2).translate(0, .34, 0),
    [this.bark, this.grain, this.grain]);
  private readonly square = new THREE.Mesh(
    new THREE.BoxGeometry(.40, .40, 2.18).translate(0, .24, 0),
    [this.sawn, this.sawn, this.sawn, this.sawn, this.grain, this.grain]);
  private readonly gauge = new THREE.Group();
  private readonly finger = new THREE.Mesh(merge([
    at(box(.14, .55, .13, iron), 0, 0, 0),
    at(box(.43, .11, .17, brass), 0, -.26, 0),
    at(box(.22, .09, .18, 0x814127), 0, .28, 0),
  ]), this.material);
  private readonly runners = new THREE.Mesh(merge([
    ...[-.22, .22].map(x => at(box(.10, .09, 2.26, iron), x, -.02, 0)),
    ...[-.79, .79].map(z => at(box(.53, .10, .13, 0x76502f), 0, .035, z)),
  ]), this.material);
  private readonly latch = new THREE.Mesh(merge([
    at(box(.46, .15, .34, iron), 0, 0, 0),
    at(box(.09, .36, .09, brass), 0, .20, 0, .44),
    at(box(.30, .095, .12, 0x814127), 0, .38, .08),
  ]), this.material);
  private readonly docket = new THREE.Mesh(merge([
    at(box(.62, .43, .09, iron), 0, 0, 0),
    at(box(.45, .32, .024, 0xddc296), 0, 0, -.057),
    ...[-.072, 0, .072].map(y => at(box(.28, .018, .02, 0x644d31), -.035, y, -.075)),
  ]), this.material);
  private readonly stamp = new THREE.Mesh(merge([
    at(box(.07, .027, .012, 0x39735b), .04, -.056, -.092, 0, 0, -.75),
    at(box(.16, .027, .012, 0x39735b), .105, -.022, -.092, 0, 0, .78),
  ]), this.material);

  readonly group = new THREE.Group();

  constructor() {
    this.group.visible = false;
    this.square.add(this.runners, new THREE.Mesh(at(box(.20, .014, .31, ink), 0, .448, .61), this.material));
    this.gauge.add(new THREE.Mesh(merge([
      ...[-.29, .29].map(z => at(box(.19, .56, .13, iron), 0, .64, z)),
      at(box(.25, .14, .71, iron), 0, .95, 0),
      at(box(.26, .11, .41, brass), .02, .97, 0),
    ]), this.material), this.finger);
    this.group.add(this.gauge);
    this.docket.add(this.stamp);
    this.group.add(this.round, this.square, this.latch, this.docket);
  }

  update(game: Game) {
    const job = sortingFanTimberView(game);
    this.group.visible = job !== null;
    if (!job) return;
    for (const [mesh, pose] of [[this.round, job.round], [this.square, job.square]] as const) {
      mesh.position.set(pose.pos.x, pose.pos.y, pose.pos.z);
      mesh.rotation.set(pose.pitch, pose.yaw, 0, 'YXZ');
    }
    const gauge = job.gauge;
    this.gauge.position.set(gauge.x + .99, gauge.y, gauge.z);
    const distance = Math.hypot(job.square.pos.x - gauge.x, job.square.pos.z - gauge.z);
    const square = job.onSkid ? 0 : Math.max(0, 1 - distance / 1.48);
    this.finger.position.y = 1.11 - Math.max(job.roundTravel * .11, square * .35);
    this.latch.position.set(job.latch.x, job.latch.y + 1, job.latch.z);
    this.latch.rotation.x = job.ready ? -.42 : .14;
    this.docket.position.set(job.docket.x, job.docket.y + .98, job.docket.z);
    this.stamp.visible = job.received;
    this.runners.visible = job.onSkid;
  }
}
