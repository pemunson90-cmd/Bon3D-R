import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { at, box, cyl, merge, torus } from './geo';
import { textTexture } from './textures';
import { CABINET, CHAIR_KEYS, DIAL_STOPS, LAMP_CONTROLS, type ChairKey } from '../sim/moon-lamp-walk-layout';
import { lunarLampDisplay } from '../sim/moon-lamp-walk';

const brass = 0xad864d;
const iron = 0x323741;
const timber = 0x785335;
const ink = 0x27231c;
const pale = 0xffe6a0;
const cooled = 0x8c9b99;
const shade = 0xfff0b3;

function glyph(mark: ChairKey, color: number): THREE.BufferGeometry[] {
  switch (mark) {
    case 'ring': return [torus(.165, .032, color, Math.PI * 2, 7, 20)];
    case 'square': return [
      ...[-.13, .13].map(x => at(box(.047, .30, .034, color), x)),
      ...[-.13, .13].map(y => at(box(.29, .047, .034, color), 0, y)),
    ];
    case 'bar': return [box(.30, .055, .034, color)];
  }
}

function nameplate(label: string, width: number, height: number) {
  const map = textTexture(label, { w: 512, h: 90, bg: '#342820', fg: '#fff3c9', border: '#967749' });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map }));
}

export class LunarLampWalkView {
  readonly group = new THREE.Group();
  private readonly material = new THREE.MeshBasicMaterial({ vertexColors: true });
  private readonly drumFaces: Map<ChairKey, THREE.Group>[] = [];
  private readonly lit: THREE.MeshBasicMaterial[] = [];
  private readonly shutter: THREE.Mesh;
  private readonly card = new THREE.Group();
  private readonly attached: boolean;

  constructor(game: Game) {
    const display = lunarLampDisplay(game);
    this.attached = display !== null;
    const panel = display?.site.shutter;
    this.shutter = panel
      ? this.mesh([
        box(panel.h.x * 2, panel.h.y * 2, panel.h.z * 2, iron),
        at(box(.095, .25, .08, brass), .52, 0, .12),
        at(box(1.40, .043, .034, brass), 0, .18, .105),
      ])
      : new THREE.Mesh();
    if (!display) return;
    this.group.add(this.shutter, this.card);

    for (const item of display.site.chairMarks) {
      const post = this.mesh([
        at(box(.11, 1.4, .11, brass), 0, -.67),
        box(.54, .54, .09, iron),
        ...glyph(item.mark, pale).map(piece => at(piece, 0, 0, .06)),
        ...glyph(item.mark, pale).map(piece => at(piece, 0, 0, -.06, 0, Math.PI)),
      ]);
      post.position.copy(item.at);
      this.group.add(post);
      for (const direction of [-1, 1]) {
        const label = nameplate(CHAIR_KEYS[item.mark].destination.toUpperCase(), 1.38, .24);
        label.position.set(item.at.x, item.at.y - .42, item.at.z + direction * .073);
        label.rotation.y = direction < 0 ? Math.PI : 0;
        this.group.add(label);
      }
    }

    for (const control of LAMP_CONTROLS) {
      const bezel = this.mesh([
        at(cyl(.43, .43, .17, 14, brass), 0, 0, 0, Math.PI / 2),
        at(cyl(.366, .366, .18, 14, ink), 0, 0, -.025, Math.PI / 2),
        at(box(.07, .16, .095, brass), .43, -.12, -.12),
      ]);
      bezel.position.copy(control.face);
      this.group.add(bezel);
      const name = nameplate(control.name.toUpperCase(), 1.18, .25);
      name.position.set(control.face.x, control.face.y + .66, control.face.z - .07);
      name.rotation.y = Math.PI;
      this.group.add(name);

      const markSet = new Map<ChairKey, THREE.Group>();
      for (const value of DIAL_STOPS) {
        const face = new THREE.Group();
        face.add(this.mesh(glyph(value, pale)));
        face.position.set(control.face.x, control.face.y, control.face.z - .134);
        face.rotation.y = Math.PI;
        this.group.add(face);
        markSet.set(value, face);
      }
      this.drumFaces.push(markSet);

      const lens = new THREE.MeshBasicMaterial({ color: cooled });
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(.24, .072, .05), lens);
      bulb.position.set(control.face.x, control.face.y + .47, control.face.z - .082);
      this.lit.push(lens);
      this.group.add(bulb);
    }

    const cabinetBack = this.mesh([
      at(box(1.6, .52, .10, timber), 0, 1.29, -.09),
      at(box(1.85, .07, .26, brass), 0, 1.56, .03),
      at(box(3.07, .06, .24, brass), .67, 1.035, .065),
    ]);
    cabinetBack.position.copy(CABINET);
    this.group.add(cabinetBack);
    this.card.position.copy(CABINET);
    this.card.add(this.mesh([
      at(box(1.19, .32, .038, pale), 0, 1.29, .15),
      ...glyph('ring', ink).map(piece => at(piece, -.31, 1.29, .181, 0, 0, 0, .60)),
      ...glyph('square', ink).map(piece => at(piece, .31, 1.29, .181, 0, 0, 0, .60)),
    ]));
    this.update(game);
  }

  private mesh(parts: THREE.BufferGeometry[]) {
    return new THREE.Mesh(merge(parts), this.material);
  }

  update(game: Game) {
    if (!this.attached) return;
    const display = lunarLampDisplay(game);
    if (!display) return;
    this.shutter.position.copy(display.site.shutter.c);
    this.card.visible = display.open;
    for (const [i, group] of this.drumFaces.entries()) {
      for (const [key, face] of group) face.visible = key === display.marks[i];
      this.lit[i].color.setHex(display.marks[i] === LAMP_CONTROLS[i].key ? shade : cooled);
    }
  }
}
