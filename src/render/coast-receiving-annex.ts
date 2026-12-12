import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { COAST_RECEIVING_ANNEX as ANNEX } from '../sim/coast-receiving-annex';
import { at, box, cyl, merge, torus } from './geo';
import { COAST_GUEST_BERTH } from '../sim/coast-guest-berth';
import { CoastGuestBerthView, guestBerthSlatPair } from './coast-guest-berth';

const cream = 0xe0cf9d, wood = 0x947356, teal = 0x557b75, brass = 0xbd8f50, dark = 0x4b5650;

export class CoastReceivingAnnexView {
  readonly group = new THREE.Group();
  private readonly material = new THREE.MeshBasicMaterial({ vertexColors: true });
  private readonly gaugeSample: THREE.Mesh;
  private readonly measuredSlats: THREE.Mesh;
  private readonly guestBerth = new CoastGuestBerthView();
  private readonly dial = new THREE.Group();
  private readonly needle = new THREE.Group();
  private readonly lamp = new THREE.Mesh(box(.27, .2, .13, 0xffffff), new THREE.MeshBasicMaterial({ color: 0xaa7c49 }));

  constructor() {
    const parts: THREE.BufferGeometry[] = [];
    const add = (geometry: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) =>
      parts.push(at(geometry, x, y, z, rx, ry, rz));
    const { floorY, scale, dryBench, stampDesk, boardwalk, screen, rails } = ANNEX;

    for (const { x, y, z, width, heading } of rails) {
      const alongX = heading === 'x';
      add(box(alongX ? width : .12, .14, alongX ? .12 : width, teal), x, y + .86, z);
      add(box(alongX ? width : .09, .1, alongX ? .09 : width, wood), x, y + .38, z);
      const intervals = Math.ceil(width / 1.8);
      for (let i = 0; i <= intervals; i++) {
        const t = width * (i / intervals - .5);
        add(box(.15, .95, .15, wood), x + (alongX ? t : 0), y + .475, z + (alongX ? 0 : t));
      }
    }
    for (const x of [1097, 1103, 1108, 1116, 1124, 1132, 1137]) {
      const z = (boardwalk.south + boardwalk.north) / 2;
      add(box(.81, .026, .135, cream), x, floorY + .019, z - .4);
      add(box(.81, .026, .135, cream), x, floorY + .019, z + .4);
    }
    for (const z of [250, 253.2, 256.4, 259.6]) {
      add(box(.14, .024, 1.25, cream), 1103.35, floorY + .024, z);
      add(box(.14, .024, 1.25, cream), 1105.7, floorY + .024, z);
    }

    for (const [pos, hx, hz, top] of [
      [dryBench, 1.65, .58, .88], [stampDesk, 1.08, .62, .78], [scale, 1.23, .8, .96],
    ] as const) {
      add(box(hx * 2, .14, hz * 2, wood), pos.x, pos.y + top - .07, pos.z);
      for (const side of [-1, 1]) {
        add(box(.16, top - .14, hz * 1.78, teal), pos.x + side * (hx - .16), pos.y + (top - .14) / 2, pos.z);
      }
    }
    for (const [i, x] of [-.95, -.12, .72].entries()) {
      add(box(.62, .21, .43, i === 1 ? teal : wood), dryBench.x + x, dryBench.y + 1.01, dryBench.z);
      add(box(.64, .036, .45, cream), dryBench.x + x, dryBench.y + 1.125, dryBench.z);
    }
    add(box(.73, .065, .42, cream), stampDesk.x + .28, stampDesk.y + .82, stampDesk.z);
    add(cyl(.088, .16, .29, 8, brass), stampDesk.x - .5, stampDesk.y + .94, stampDesk.z + .15);
    add(box(2.25, .13, 1.7, teal), scale.x, scale.y + 1.035, scale.z);
    for (const x of [-.96, .96]) {
      add(box(.135, .75, .32, dark), scale.x + x, scale.y + 1.47, scale.z - .35);
    }
    add(box(2.05, .14, .32, brass), scale.x, scale.y + 1.905, scale.z - .43);
    for (let i = -6; i <= 6; i++) {
      add(box(.018, i % 3 === 0 ? .09 : .052, .028, dark), scale.x + i * .13, scale.y + 1.91, scale.z - .254);
    }
    this.group.add(new THREE.Mesh(merge(parts), this.material));

    this.gaugeSample = new THREE.Mesh(merge([
      at(box(.44, .07, .66, brass), 0, .025, 0),
      at(box(.29, .018, .08, dark), 0, .071, .17),
    ]), this.material);
    this.gaugeSample.position.set(scale.x, scale.y + 1.115, scale.z);
    this.measuredSlats = new THREE.Mesh(guestBerthSlatPair(), this.material);
    this.measuredSlats.position.copy(this.gaugeSample.position);
    this.measuredSlats.rotation.y = Math.PI / 2;
    this.gaugeSample.visible = this.measuredSlats.visible = false;
    this.group.add(this.gaugeSample, this.measuredSlats, this.guestBerth.group);

    this.dial.add(new THREE.Mesh(merge([at(cyl(.34, .34, .095, 16, cream), 0, 0, 0, Math.PI / 2),
      torus(.34, .053, teal)]), this.material));
    this.needle.add(new THREE.Mesh(at(box(.032, .24, .032, dark), 0, .116, 0), this.material));
    this.needle.position.z = .066;
    this.dial.add(this.needle);
    this.dial.position.set(scale.x, scale.y + 2.31, scale.z - .41);
    this.group.add(this.dial);
    this.lamp.position.set(screen.x + 2, floorY + 2.9, screen.z + .16);
    this.group.add(this.lamp);
  }

  update(game: Game, time: number) {
    const received = game.flags.has(ANNEX.salvageFlag);
    this.gaugeSample.visible = received;
    this.measuredSlats.visible = received && !game.carryingBerthSlats && !game.flags.has(COAST_GUEST_BERTH.staged) && !game.flags.has(COAST_GUEST_BERTH.fitted);
    this.guestBerth.update(game, time);
    this.needle.rotation.z = received ? -.65 + Math.sin(time * 1.6) * .026 : .79;
    this.lamp.material.color.setHex(received ? 0x9ed096 : 0xaa7c49);
  }
}
