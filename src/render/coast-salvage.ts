import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { COAST_SALVAGE, coastSalvageGradeMarks } from '../sim/coast-salvage';
import { at, box, cyl, merge, plane, torus } from './geo';

export class CoastSalvageView {
  readonly group = new THREE.Group();
  private readonly crate = new THREE.Group();
  private readonly cable = new THREE.Mesh(box(.06, 1, .06, 0xffffff), new THREE.MeshBasicMaterial({ color: 0x8b7355 }));
  private readonly signal = new THREE.MeshBasicMaterial({ color: 0xc89757 });
  private lifting = false;
  private liftStartedAt = 0;

  constructor() {
    const { bounds, volume, loader, receiver, highCatch } = COAST_SALVAGE;
    const metal = new THREE.MeshBasicMaterial({ vertexColors: true });
    const pieces: THREE.BufferGeometry[] = [];
    const water = new THREE.Mesh(plane(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ, 0x53a3aa),
      new THREE.MeshBasicMaterial({ vertexColors: true, opacity: .39, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    water.rotation.x = -Math.PI / 2;
    water.position.set((bounds.minX + bounds.maxX) / 2, volume.surfaceY, (bounds.minZ + bounds.maxZ) / 2);
    this.group.add(water);

    for (const { pos, pitch, returning } of coastSalvageGradeMarks()) {
      const paint = returning ? 0xe7e0b8 : 0xcba36a;
      for (const side of [-1, 1]) {
        pieces.push(at(box(.58, .035, .14, paint), pos.x + side * 2.25, pos.y, pos.z, pitch));
      }
    }
    for (const x of [bounds.minX + .012, bounds.maxX - .012]) {
      pieces.push(at(box(.028, .105, bounds.maxZ - bounds.minZ, 0xaac7ba), x, volume.surfaceY, (bounds.maxZ + bounds.minZ) / 2));
    }

    // The guide frame is behind the approach ring, with no overhead obstruction on either ramp.
    for (const side of [-1, 1]) {
      const x = loader.x + side * 1.95;
      pieces.push(at(box(.24, 6.4, .24, 0x6d846d), x, loader.y + 3.2, loader.z - .45));
      pieces.push(at(box(.64, .12, .39, 0xe0c899), x, volume.surfaceY + .11, loader.z - .45));
      pieces.push(at(box(.17, .65, 1.12, 0xb48e59), loader.x + side * .92, loader.y + .57, loader.z));
    }
    pieces.push(at(box(4.42, .32, .44, 0x596f60), loader.x, loader.y + 6.45, loader.z - .45));
    pieces.push(at(torus(.42, .105, 0xdbaf6c), loader.x, loader.y + 5.92, loader.z - .18));
    pieces.push(at(box(1.35, .11, .84, 0xe2c48b), loader.x, loader.y + .37, loader.z));
    for (const side of [-1, 1]) {
      pieces.push(at(box(.12, .88, .12, 0x796f51), receiver.x + side * .73, receiver.y + .99, receiver.z));
      pieces.push(at(box(.12, .13, 1.15, 0xb1966c), receiver.x + side * .73, receiver.y + .77, receiver.z));
    }
    // A raised catch line makes the optional surface pickup legible from the lower grade.
    pieces.push(at(cyl(.035, .035, 2.3, 6, 0xb5ac83), highCatch.x, highCatch.y - 1.55, highCatch.z));
    pieces.push(at(torus(.33, .055, 0xd9ba7e), highCatch.x, highCatch.y - .4, highCatch.z));
    this.group.add(new THREE.Mesh(merge(pieces), metal));
    const light = new THREE.Mesh(box(.4, .24, .27, 0xffffff), this.signal);
    light.position.set(loader.x, volume.surfaceY + .7, loader.z);
    this.group.add(light);

    const crate = merge([at(box(1.16, .66, .76, 0x987555), 0, .33, 0),
      ...[-.39, .39].map(x => at(box(.095, .72, .84, 0xe0b46a), x, .35, 0)),
      at(box(.28, .2, .035, 0xeee1bb), 0, .42, .397)]);
    this.crate.add(new THREE.Mesh(crate, metal));
    this.group.add(this.crate, this.cable);
  }

  update(game: Game, time: number) {
    const { activity, done, loader, receiver } = COAST_SALVAGE;
    const received = game.flags.has(done);
    // The cradle starts lifting once the loading ring is reached. The dry rack is durable.
    const loaded = game.activity?.id === activity && game.activity.stage >= 3;
    const lifting = loaded && !received;
    if (lifting && !this.lifting) this.liftStartedAt = time;
    this.lifting = lifting;
    const lowY = loader.y + .43;
    const raisedY = COAST_SALVAGE.volume.surfaceY - .24;
    const height = lifting ? Math.min(raisedY, lowY + Math.max(0, time - this.liftStartedAt) * 1.85) : lowY;
    if (received) this.crate.position.set(receiver.x, receiver.y + .69, receiver.z);
    else this.crate.position.set(loader.x, height, loader.z);
    const hookY = loader.y + 5.94;
    const crateTop = height + .7;
    this.cable.visible = !received;
    this.cable.scale.y = Math.max(.04, hookY - crateTop);
    this.cable.position.set(loader.x, hookY - this.cable.scale.y / 2, loader.z);
    this.signal.color.setHex(received ? 0x90d094 : loaded ? 0xf6d88b : 0xc89757);
  }
}
