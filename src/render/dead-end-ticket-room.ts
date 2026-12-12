import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import {
  deadEndTicketRoom, sortedTicketCount, TICKET_BATCH, TICKET_TRAYS, type TicketMark,
} from '../sim/dead-end-ticket-room';
import { at, box, cyl, merge, torus } from './geo';
import { textTexture } from './textures';

const oak = 0x67472e;
const iron = 0x323941;
const bronze = 0xaf8a4c;
const paper = 0xf0dca3;
const punch = 0x201d1b;
const front = Math.PI;

function punchShape(mark: TicketMark) {
  if (mark === 'bar') return [box(.22, .06, .012, punch)];
  if (mark === 'ring') return [torus(.067, .018, punch, Math.PI * 2, 8, 20)];
  return [-.057, .057].map(x => at(cyl(.036, .036, .013, 12, punch), x, 0, 0, Math.PI / 2));
}

function board(text: string, width: number, height: number, ready = false) {
  const map = textTexture(text, { w: 512, h: 96, bg: ready ? '#253e34' : '#302722', fg: '#fff0bb', border: '#9c7640' });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map }));
}

export class DeadEndTicketRoomView {
  readonly group = new THREE.Group();
  private readonly room: ReturnType<typeof deadEndTicketRoom>;
  private readonly material = new THREE.MeshBasicMaterial({ vertexColors: true });
  private readonly shutter: THREE.Mesh;
  private readonly tickets: THREE.Mesh[];
  private readonly waiting = new THREE.Group();
  private readonly ready = new THREE.Group();
  private lastCount = -1;

  constructor(game: Game) {
    this.room = deadEndTicketRoom(game.level);
    this.tickets = TICKET_BATCH.map(mark => this.mesh([
      box(.49, .34, .024, paper),
      ...punchShape(mark).map(shape => at(shape, 0, 0, -.022)),
      at(box(.031, .31, .01, bronze), -.188, 0, -.019),
    ]));
    const window = this.room?.window;
    this.shutter = this.mesh(window ? [
      box(window.h.x * 2, window.h.y * 2, window.h.z * 2, oak),
      ...[-.43, .43].map(y => at(box(window.h.x * 2, .085, .18, iron), 0, y)),
      at(box(.22, .10, .08, bronze), 0, -.27, -.11),
    ] : []);
    if (!this.room) return;

    this.group.add(this.shutter, this.waiting, this.ready, ...this.tickets);
    const { trays, clip, lowerNotice, upperNotice } = this.room;
    const clipStand = this.mesh([
      at(box(.52, .027, .4, iron), 0, .018, 0),
      at(box(.074, .39, .055, iron), 0, .19, .08),
      at(box(.13, .081, .093, bronze), 0, .385, -.055),
    ]);
    clipStand.position.copy(clip);
    this.group.add(clipStand);

    for (const [i, tray] of trays.entries()) {
      const mesh = this.mesh([
        at(box(.96, .038, .57, iron), 0, .025, 0),
        ...[-.46, .46].map(x => at(box(.035, .105, .57, bronze), x, .061, 0)),
        at(box(.96, .105, .05, bronze), 0, .061, .26),
        at(box(.9, .40, .068, oak), 0, .33, .26),
        ...punchShape(tray.mark).map(shape => at(shape, 0, .35, .219)),
      ]);
      mesh.position.copy(tray.top);
      this.group.add(mesh);
      const label = board(TICKET_TRAYS[i].destination, .98, .15);
      label.position.set(tray.top.x, tray.top.y + .153, tray.top.z + .208);
      label.rotation.y = front;
      this.group.add(label);
    }

    const register = this.mesh([
      at(box(.13, 1.48, .15, oak), -.58, .74, .02),
      at(box(.13, 1.48, .15, oak), .58, .74, .02),
      at(box(2.15, .76, .12, oak), 0, 1.48, 0),
    ]);
    register.position.copy(upperNotice);
    this.group.add(register);
    this.addBoard(this.group, 'LOWER TICKET WALK', upperNotice, 1.67, -.085, 1.94, .27);
    this.addBoard(this.waiting, 'WET BATCH WAITING', upperNotice, 1.32, -.085, 1.94, .27);
    this.addBoard(this.ready, 'COLLECTION WINDOW OPEN', upperNotice, 1.32, -.085, 1.94, .27, true);
    this.addBoard(this.waiting, 'AWAITING SORT', lowerNotice, .74, .64, 1.18, .19);
    this.addBoard(this.ready, 'READY TO COLLECT', lowerNotice, .74, .64, 1.18, .19, true);
    this.update(game);
  }

  private mesh(parts: THREE.BufferGeometry[]) {
    return new THREE.Mesh(parts.length ? merge(parts) : new THREE.BufferGeometry(), this.material);
  }

  private addBoard(group: THREE.Group, text: string, at: { x: number; y: number; z: number },
    height: number, depth: number, width: number, size: number, ready = false) {
    const sign = board(text, width, size, ready);
    sign.position.set(at.x, at.y + height, at.z + depth);
    sign.rotation.y = front;
    group.add(sign);
  }

  update(game: Game) {
    if (!this.room) return;
    const count = sortedTicketCount(game);
    if (count === this.lastCount) return;
    this.lastCount = count;
    const { window, trays, clip } = this.room;
    this.shutter.position.copy(window.c);
    this.waiting.visible = count < TICKET_BATCH.length;
    this.ready.visible = !this.waiting.visible;

    const collecting = count === TICKET_BATCH.length;
    const stacks = new Map<TicketMark, number>();
    for (const [i, ticket] of this.tickets.entries()) {
      ticket.visible = i <= count;
      ticket.scale.setScalar(collecting ? .78 : 1);
      if (i === count) {
        ticket.position.set(clip.x, clip.y + .224, clip.z - .055);
        ticket.rotation.set(-.18, 0, 0);
      } else if (i < count) {
        const mark = TICKET_BATCH[i];
        const tray = trays.find(item => item.mark === mark)!;
        const stack = stacks.get(mark) ?? 0;
        if (collecting) {
          const column = TICKET_TRAYS.findIndex(item => item.mark === mark) - 1;
          ticket.position.set(window.c.x + column * .42, this.room.entry.y + .983 + stack * .024, window.c.z - .1);
        } else {
          ticket.position.set(tray.top.x + stack * .065, tray.top.y + .083 + stack * .032, tray.top.z - .037);
        }
        ticket.rotation.set(Math.PI / 2, stack * .23, 0);
        stacks.set(mark, stack + 1);
      }
    }
  }
}
