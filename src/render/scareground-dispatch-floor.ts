import * as THREE from 'three/webgpu';
import { smooth } from '../sim/math';
import { at, box, cyl, merge } from './geo';

const iron = 0x3c4347, steel = 0x687d80, brass = 0xc39d55, rub = 0xa8a599;
const material = new THREE.MeshBasicMaterial({ vertexColors: true });
const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), material);

const ENTRY = 2741, SPAN = 15, TOP = 5.8, AXIS = 359;

export class DispatchFloorView {
  readonly group = new THREE.Group();
  private readonly indexer = new THREE.Group();
  private readonly dial = new THREE.Group();
  private readonly press = new THREE.Group();
  private readonly pointer = mesh([at(box(.09,.27,.065,brass),0,.09,.12)]);
  private readonly cargo: readonly { seat: THREE.Group; shoe: THREE.Group }[];

  constructor(seats: readonly THREE.Group[]) {
    const fixed = [
      at(box(17.5,.25,1.42,iron),2748.5,TOP-.14,AXIS),
      ...[-.59,.59].map(z=>at(box(17.3,.055,.082,rub),2748.5,TOP-.016,AXIS+z)),
      ...[2740.25,2756.5].flatMap(x=>[
        at(box(3.12,2.66,.17,iron),x,TOP+1.26,AXIS-1.04),
        at(box(3.12,2.66,.17,iron),x,TOP+1.26,AXIS+1.04),
        at(box(3.26,.19,2.22,steel),x,TOP+2.59,AXIS),
        at(box(.14,2.13,2.12,steel),x<2745?x-1.39:x+1.39,TOP+1.07,AXIS),
        ...[-1.21,1.21].map(dx=>at(box(.15,1.94,.24,brass),x+dx,TOP+.98,AXIS+1.17)),
      ]),
      ...[-1,1].map(side=>at(box(.36,2.65,.42,steel),2746.1,TOP+1.31,AXIS+side*1.23)),
      at(box(.81,.43,3.02,iron),2746.1,TOP+2.65,AXIS),
      at(box(.23,.25,1.37,brass),2757.77,TOP+.12,AXIS),
      at(box(8.9,.043,.13,iron),2727,.026,367.28),
      ...[2728.9,2729.27,2729.64,2730.01].map(x=>at(box(.12,.027,.39,rub),x,.026,363.39)),
      ...[2734.6,2735.65,2736.7].map(x=>at(box(.53,.023,.1,brass),x,.027,352.72)),
    ];
    this.group.add(mesh(fixed));
    this.indexer.position.set(2746.1, TOP+2.47, AXIS);
    this.indexer.add(mesh([
      at(cyl(.53,.53,.24,10,steel),0,0,0),
      ...[-1,1].map(s=>at(box(.11,.19,.81,brass),s*.33,-.13,0)),
    ]));
    this.press.add(mesh([at(box(.67,.21,1.39,steel),0,0,0), at(box(.38,.29,.2,brass),0,.05,.64)]));
    this.press.position.set(2746.1,TOP+2.19,AXIS);
    this.dial.position.set(2736.8,2.03,352.62);
    this.dial.add(mesh([at(cyl(.38,.44,.19,10,iron),0,0,0,Math.PI/2)]));
    this.dial.add(this.pointer);
    this.group.add(this.indexer,this.press,this.dial);
    this.cargo = seats.map(seat => {
      const shoe = new THREE.Group();
      shoe.add(mesh([
        at(box(1.26,.11,.89,steel),0,.055,0),
        ...[-1,1].map(s=>at(box(.15,.22,.11,brass),s*.53,.15,.37)),
      ]));
      seat.add(shoe);
      this.group.add(seat);
      return { seat, shoe };
    });
  }

  update(running: boolean, jigged: boolean, time: number) {
    this.pointer.rotation.z = running ? -.83 : jigged ? 0 : .83;
    let engagement = 0, angle = 0;
    for (const [i, {seat, shoe}] of this.cargo.entries()) {
      // The original freight speed, cycle, rest positions and direction remain authoritative.
      const travel = ((running ? time * 2 : 0) + i * 5) % SPAN;
      const x = ENTRY + travel;
      const turn = running ? smooth((x - 2744.75) / 2.7) : 0;
      const contact = running ? smooth((x - 2744.5) / .85) * (1 - smooth((x - 2746.8) / .95)) : 0;
      const release = running ? smooth((x - 2752.8) / 1.55) : 0;
      seat.position.set(x,TOP,AXIS);
      seat.rotation.y = Math.PI * turn;
      shoe.position.y = -.05 * release;
      shoe.scale.z = 1 + release * .28;
      if (contact > engagement) { engagement = contact; angle = Math.PI * turn; }
    }
    this.indexer.rotation.y = angle;
    this.press.position.y = TOP + 2.19 - engagement * .19;
  }
}
