import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import type { HazardDef, Level } from '../sim/level';
import type { Collider } from '../sim/colliders';
import { lerp, smooth } from '../sim/math';
import { at, box, cyl, merge, torus } from './geo';

const PREHEAT_SECONDS = .7; // Same warning interval as the shared steam emitter.
const COOLING_SECONDS = .55; // The pressure arm settles after damage has stopped.
const POT_COLORS: Readonly<Record<string, number>> = {
  ck_steam_0: 0x754b45,
  ck_steam_1: 0x9d7454,
  ck_steam_2: 0x557870,
};
const ink = 0x343d43;
const enamel = 0xd9d8b9;
const brass = 0xc99c65;
const water = 0xa2cdcb;
const cold = 0x526d6c;
const warning = 0xbc8b50;
const active = 0xb14939;
const cooling = 0x747d76;
const metal = new THREE.MeshBasicMaterial({ vertexColors: true });
const up = new THREE.Vector3(0, 1, 0);
const rodDirection = new THREE.Vector3();

function spanRod(rod: THREE.Mesh, ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
  rod.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
  rodDirection.set(bx - ax, by - ay, bz - az);
  rod.scale.y = rodDirection.length();
  rod.quaternion.setFromUnitVectors(up, rodDirection.normalize());
}

class Burner {
  readonly group = new THREE.Group();
  private readonly lid = new THREE.Group();
  private readonly lever = new THREE.Group();
  private readonly piston: THREE.Mesh;
  private readonly lidLink: THREE.Mesh;
  private readonly face = new THREE.MeshBasicMaterial();
  private readonly fins: THREE.Mesh;
  private readonly potTop: number;
  private readonly potX: number;
  private readonly lidPinX: number;
  private readonly potZ: number;
  private readonly leverX: number;
  private readonly leverZ: number;
  private readonly leverY: number;
  private readonly pistonFootY: number;
  private readonly pinOffset = .58;
  private readonly linkOffset = .42;

  constructor(private readonly h: HazardDef, pot: Collider, bodyColor: number) {
    const { x: halfX, y: halfY, z: halfZ } = h.half;
    const radius = pot.h.x;
    const potHeight = 2 * pot.h.y;
    this.potTop = pot.c.y + pot.h.y - h.pos.y;
    this.potZ = pot.c.z - h.pos.z;
    this.potX = pot.c.x - h.pos.x;
    this.leverX = this.potX + radius + .08;
    this.lidPinX = radius * .88;
    this.leverZ = this.potZ - radius * .24;
    this.leverY = this.potTop + .20;
    this.pistonFootY = this.potTop - .69;
    this.group.position.set(h.pos.x, h.pos.y, h.pos.z);

    // The rectangular lip terminates at the actual hazard box. Wait marks sit
    // .8 outside it, where the unmodified upright and torso spheres clear it.
    const staticPieces = [
      at(box(halfX * 2, .036, halfZ * 2, ink), 0, .017, 0),
      ...[-1, 1].flatMap(s => [
        at(box(.085, .046, halfZ * 2 - .12, enamel), s * (halfX - .0425), .031, 0),
        at(box(halfX * 2, .046, .10, enamel), 0, .031, s * (halfZ - .05)),
        at(box(.13, .025, .76, brass), s * (halfX + .80), .021, -.40),
        at(box(.13, .025, .76, brass), s * (halfX + .98), .021, -.40),
        at(box(.55, .025, .12, brass), s * .34, .021, -halfZ - .80),
        at(box(.55, .025, .12, enamel), s * .34, .021, -halfZ - 1.02),
      ]),
      at(cyl(radius * .98, radius * .79, potHeight - .17, 12, bodyColor), this.potX, this.potTop - potHeight / 2 - .085, this.potZ),
      at(torus(radius - .085, .075, brass), this.potX, this.potTop - .08, this.potZ, -Math.PI / 2),
      at(cyl(radius * .84, radius * .84, .028, 12, water), this.potX, this.potTop - .077, this.potZ),
      at(box(.31, .31, .39, ink), this.leverX, this.pistonFootY - .07, this.leverZ - this.pinOffset),
      at(box(.22, .54, .28, brass), this.leverX, this.leverY - .28, this.leverZ),
      at(cyl(.091, .091, .38, 8, ink), this.leverX, this.leverY, this.leverZ, 0, 0, Math.PI / 2),
    ];
    const ventSlots = [-.66, 0, .66];
    for (const slot of ventSlots) {
      const z = slot * halfZ;
      staticPieces.push(
        at(box(halfX * 1.48, .036, .18, brass), 0, .048, z),
        at(box(halfX * 1.18, .043, .081, ink), 0, .056, z),
      );
    }
    this.group.add(new THREE.Mesh(merge(staticPieces), metal));

    this.face.color.setHex(cold);
    // The signal face sits inside the lip, below all vent slots.
    const face = new THREE.Mesh(new THREE.BoxGeometry(2 * halfX - .20, .022, 2 * halfZ - .25), this.face);
    face.position.y = .037;
    this.group.add(face);

    this.lid.add(new THREE.Mesh(merge([
      cyl(radius * .69, radius * .94, .18, 12, bodyColor, ink),
      at(torus(radius * .94, .048, enamel), 0, -.056, 0, -Math.PI / 2),
      at(cyl(.117, .18, .20, 8, brass), 0, .19, 0),
      at(box(.63, .10, .18, ink), 0, .29, 0),
      at(box(.29, .09, .17, brass), this.lidPinX, .10, .15),
    ]), metal));
    this.lid.position.set(this.potX, this.potTop + .025, this.potZ);

    // The front pin on the rocker is carried by a telescoping piston. The
    // rear two-prong paddle is readable from both approaches and from above.
    this.lever.add(new THREE.Mesh(merge([
      at(box(.135, .14, 1.27, ink), 0, 0, .045),
      at(cyl(.09, .09, .23, 8, brass), 0, 0, -this.pinOffset, 0, 0, Math.PI / 2),
      at(box(.44, .11, .15, brass), 0, 0, .53),
      ...[-1, 1].map(s => at(box(.10, .10, .33, enamel), s * .16, 0, .70)),
    ]), metal));
    this.lever.position.set(this.leverX, this.leverY, this.leverZ);
    this.piston = new THREE.Mesh(cyl(.065, .083, 1, 7, brass), metal);
    this.lidLink = new THREE.Mesh(cyl(.055, .055, 1, 6, enamel), metal);

    // Fixed surface vents, not particle emitters. The opaque hardware shows
    // the footprint even where the shared drifting puffs begin below deck.
    this.fins = new THREE.Mesh(merge(ventSlots.flatMap(slot => [-1, 1].map(s =>
      at(cyl(.15, .30, halfY - .12, 6, 0xd4eeee, 0xacc8c7),
        s * halfX * .36, (halfY + .08) / 2, slot * halfZ, 0, 0, 0, 1, 1, .55),
    ))), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .33, depthWrite: false }));
    this.fins.visible = false;
    this.group.add(this.lid, this.lever, this.piston, this.lidLink, this.fins);
    this.poseHardware(0, -.08);
  }

  private poseHardware(lift: number, angle: number) {
    this.lid.position.y = this.potTop + .025 + lift;
    this.lever.rotation.x = angle;
    const pinY = this.leverY + Math.sin(angle) * this.pinOffset;
    const pinZ = this.leverZ - Math.cos(angle) * this.pinOffset;
    const baseZ = this.leverZ - this.pinOffset;
    spanRod(this.piston, this.leverX, this.pistonFootY, baseZ, this.leverX, pinY, pinZ);
    const linkY = this.leverY - Math.sin(angle) * this.linkOffset;
    const linkZ = this.leverZ + Math.cos(angle) * this.linkOffset;
    spanRod(this.lidLink, this.leverX, linkY, linkZ,
      this.potX + this.lidPinX, this.lid.position.y + .10, this.potZ + .15);
  }

  update(game: Game, reduced: boolean) {
    const { id, period, on, phase: offset } = this.h;
    const phase = (game.time + offset) % period;
    const hot = game.hazardHot[id];
    this.fins.visible = hot === true;
    if (hot) {
      const rattle = reduced ? 0 : .020 * Math.sin(phase * 22);
      this.fins.scale.y = reduced ? 1 : .94 + .06 * Math.sin(phase * 13);
      this.face.color.setHex(active);
      this.poseHardware(.35 + rattle, -1.14 + rattle);
      return;
    }

    if (hot === false && period - phase < PREHEAT_SECONDS) {
      const rise = reduced ? 1 : smooth(1 - (period - phase) / PREHEAT_SECONDS);
      this.face.color.setHex(warning);
      this.poseHardware(lerp(.025, .13, rise), lerp(.41, .70, rise));
    } else if (hot === false && phase - on < COOLING_SECONDS) {
      const settle = reduced ? .62 : smooth(1 - (phase - on) / COOLING_SECONDS);
      this.face.color.setHex(cooling);
      this.poseHardware(.11 * settle, lerp(-.08, -.61, settle));
    } else {
      this.face.color.setHex(cold);
      this.poseHardware(0, -.08);
    }
  }
}

export class BoneAppetitBurnerSignals {
  readonly group = new THREE.Group();
  private readonly burners: Burner[] = [];
  private readonly reducedMotion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

  constructor(level: Level) {
    for (const hazard of level.hazards) {
      const color = POT_COLORS[hazard.id];
      if (hazard.kind !== 'steam' || color === undefined) continue;
      const pot = level.colliders.find(col => col.id === hazard.id.replace('ck_steam_', 'ck_pot_'));
      if (!pot) continue;
      const burner = new Burner(hazard, pot, color);
      this.burners.push(burner);
      this.group.add(burner.group);
    }
  }

  update(game: Game) {
    const reduced = this.reducedMotion?.matches ?? false;
    for (const burner of this.burners) burner.update(game, reduced);
  }
}
