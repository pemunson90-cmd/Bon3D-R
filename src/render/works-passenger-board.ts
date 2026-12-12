import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import type { Level } from '../sim/level';
import { worksPassengerNoticeLines, worksPassengerNotices } from '../sim/works-passenger-board';
import { at, box, cyl, merge } from './geo';

type Notice = ReturnType<typeof worksPassengerNotices>[number];
const alloy = 0x434a4c;
const blue = 0x556b6f;
const copper = 0xb48c53;
const legs = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92 });

class NoticeBoard {
  readonly group = new THREE.Group();
  private readonly sheet = document.createElement('canvas');
  private readonly print = new THREE.CanvasTexture(this.sheet);
  private signature = '';
  private pollAt = 0;

  constructor(private readonly notice: Notice) {
    const y = notice.clip === 'post' ? .49 : notice.clip === 'hanging' ? .99 : 1.24;
    this.sheet.width = 384;
    this.sheet.height = 176;
    this.print.colorSpace = THREE.SRGBColorSpace;
    this.print.magFilter = THREE.NearestFilter;
    this.group.position.set(notice.mount.x, notice.mount.y, notice.mount.z);
    this.group.rotation.y = notice.yaw;
    this.group.name = notice.title;

    const frame = [
      at(box(2.36, .99, .12, blue), 0, y, .16),
      ...[-1.09, 1.09].flatMap(x => [
        at(cyl(.041, .041, .027, 8, copper), x, y + .42, .24, Math.PI / 2),
        at(cyl(.041, .041, .027, 8, copper), x, y - .42, .24, Math.PI / 2),
      ]),
    ];
    if (notice.clip === 'post') {
      frame.push(at(box(.17, .45, .10, alloy), 0, y + .43, .055), at(box(.28, .10, .16, copper), 0, y + .49, .04));
    } else if (notice.clip === 'hanging') {
      for (const x of [-.72, .72]) frame.push(at(box(.085, .49, .085, alloy), x, y + .69, .20));
    } else {
      for (const x of [-.91, .91]) {
        frame.push(at(box(.10, y + .14, .11, alloy), x, (y + .14) / 2, .14),
          at(box(.31, .09, .29, blue), x, .047, .13));
      }
      frame.push(at(box(1.95, .068, .14, alloy), 0, y - .51, .14));
    }
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2.11, .901),
      new THREE.MeshBasicMaterial({ map: this.print }));
    face.position.set(0, y, .223);
    this.group.add(new THREE.Mesh(merge(frame), legs), face);
  }

  update(game: Game, title: boolean) {
    const p = game.player.pos, mount = this.notice.mount;
    this.group.visible = !title && Math.abs(p.y - mount.y) < 12 && Math.hypot(p.x - mount.x, p.z - mount.z) < 45;
    if (!this.group.visible) { this.pollAt = 0; return; }
    if (game.time < this.pollAt && this.pollAt - game.time <= .24) return;
    this.pollAt = game.time + .22;
    const rows = worksPassengerNoticeLines(game, this.notice.rows);
    const signature = rows.map(({ plate, line }) => plate + (line?.available ? '+' : '-')).join('|');
    if (this.signature === signature) return;
    this.signature = signature;

    const ctx = this.sheet.getContext('2d')!;
    ctx.fillStyle = '#343e43';
    ctx.fillRect(0, 0, 384, 176);
    ctx.strokeStyle = '#c39758';
    ctx.lineWidth = 2;
    ctx.strokeRect(5, 5, 374, 166);
    ctx.fillStyle = '#f7e3a8';
    ctx.font = 'bold 25px sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(this.notice.title, 192, 23, 354);

    for (const [i, { plate, line }] of rows.entries()) {
      const y = 60 + i * 40;
      const open = line?.available === true;
      ctx.fillStyle = open ? '#e8d7a7' : '#674a42';
      ctx.fillRect(9, y - 15, 366, 29);
      ctx.fillStyle = open ? '#263c39' : '#fae1ba';
      ctx.beginPath();
      if (open) {
        ctx.moveTo(15, y - 4); ctx.lineTo(25, y - 4); ctx.lineTo(25, y - 9);
        ctx.lineTo(36, y); ctx.lineTo(25, y + 9); ctx.lineTo(25, y + 4); ctx.lineTo(15, y + 4);
        ctx.closePath(); ctx.fill();
      } else {
        ctx.fillRect(15, y - 7, 20, 14);
      }
      ctx.textAlign = 'left';
      ctx.font = 'bold 19px sans-serif';
      ctx.fillText(plate, 42, y, 245);
      ctx.textAlign = 'right';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(open ? 'OPEN' : 'HELD', 366, y);
    }
    this.print.needsUpdate = true;
  }
}

export class WorksPassengerBoardsView {
  readonly group = new THREE.Group();
  private readonly boards: NoticeBoard[];

  constructor(level: Level) {
    this.boards = worksPassengerNotices(level).map(notice => new NoticeBoard(notice));
    for (const board of this.boards) this.group.add(board.group);
  }

  update(game: Game, title: boolean) {
    for (const board of this.boards) board.update(game, title);
  }
}
