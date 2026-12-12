import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { archiveIndexPose, archiveReliefPose, archivePoint, ARCHIVE_INDEX, ARCHIVE_RECORDS, type IndexMark } from '../sim/necropolis-archive';
import { at, box, cyl, merge, torus } from './geo';
import { CivicReliefTable } from './necropolis-archive-relief';

const iron = 0x405055, ink = 0x37423f, wood = 0x6c4c38, softwood = 0xa27650, copper = 0xb47a50;
const page = 0xe0cda0, blue = 0x6e9b9d, wine = 0x8d5550;
const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
const mesh = (parts: THREE.BufferGeometry[]) => new THREE.Mesh(merge(parts), mat);

function glyph(mark: IndexMark, color: number): THREE.BufferGeometry[] {
  switch (mark) {
    case 'ring': return [torus(.142, .041, color, Math.PI * 2, 5, 12)];
    case 'wave': return [
      at(box(.13,.055,.033,color),-.101,-.043,0,0,0,.67),
      at(box(.13,.055,.033,color),0,-.003,0,0,0,-.35),
      at(box(.13,.055,.033,color),.101,.042,0,0,0,.67),
    ];
    case 'bars': return [-.09,0,.09].map((x,i)=>at(box(.051,.12+.087*i,.039,color),x,-.06+.025*i,0));
  }
}

function book(color: number, w: number, h: number, depth: number) {
  return [
    at(box(w,h,depth,page),0,h/2,0),
    ...[-1,1].map(side=>at(box(w+.025,.026,depth+.028,color),0,side < 0 ? .012 : h,0)),
    at(box(.035,h,depth+.022,color),-w/2,h/2,0),
  ];
}

function stack(color: number) {
  const parts = [
    ...[-2.58,2.58].map(z=>at(box(.94,2.36,.1,wood),0,1.18,z)),
    ...[.13,.71,1.27,1.82,2.32].map(y=>at(box(.94,.08,5.25,softwood),0,y,0)),
    at(box(.065,2.29,5.19,wood),0,1.17,0),
  ];
  for (const side of [-1,1]) for (let row=0; row<4; row++) {
    for (let i=0; i<13; i++) {
      if ((i + row * 3) % 11 === 0) continue;
      const z = -2.33 + i*.388, y = .19 + row*.565;
      const tall = .25 + ((i*3+row*7)%5)*.049;
      const tone = (i+row)%3 ? color : (row%2 ? ink : softwood);
      parts.push(at(box(.31,tall,.235,tone),side*.221,y+tall/2,z));
      if (i%2===0) parts.push(at(box(.024,.041,.135,page),side*.385,y+tall*.66,z));
    }
  }
  return mesh(parts);
}

function cards(color: number) {
  return mesh([
    at(box(.57,.05,.45,wood),0,.015,0),
    at(box(.45,.025,.35,page),-.025,.05,.015,0,.18),
    at(box(.3,.025,.24,color),.06,.065,-.024,0,-.3),
  ]);
}

class IndexDrum {
  readonly group = new THREE.Group();
  private readonly notch = mesh([at(box(.052,.084,.065,copper),0,.198,.095)]);
  private readonly faces = {
    ring: mesh(glyph('ring', page)), wave: mesh(glyph('wave', page)), bars: mesh(glyph('bars', page)),
  };

  constructor(p: {x:number; y:number; z:number}) {
    this.group.position.set(p.x,p.y+1.31,p.z-.39);
    this.group.add(mesh([
      at(cyl(.287,.287,.24,12,ink),0,0,-.035,Math.PI/2),
      at(torus(.245,.028,copper),0,0,.09),
      at(box(.075,.092,.09,copper),0,.29,0),
      ...[-1,1].map(side=>at(box(.103,.41,.29,wood),side*.29,-.085,-.076)),
    ]));
    this.group.add(this.notch);
    for (const face of Object.values(this.faces)) {
      face.position.z = .11;
      this.group.add(face);
    }
  }

  show(mark: IndexMark) {
    this.notch.rotation.z = mark === 'ring' ? -.79 : mark === 'wave' ? 0 : .79;
    for (const key of ['ring','wave','bars'] as const) this.faces[key].visible = key === mark;
  }
}

export class NecropolisArchiveView {
  readonly group = new THREE.Group();
  private readonly cabinet = new THREE.Group();
  private readonly district = new IndexDrum(ARCHIVE_INDEX.district);
  private readonly section = new IndexDrum(ARCHIVE_INDEX.section);
  private readonly posted = cards(blue);
  private readonly pending = cards(wine);
  private readonly catchLever = new THREE.Group();
  private relief?: CivicReliefTable;

  constructor() {
    const fixed: THREE.BufferGeometry[] = [];
    for (const [i, record] of ARCHIVE_RECORDS.entries()) {
      const colors = [blue,wine,copper];
      const shelves = stack(colors[i]);
      const p = archivePoint(record.x,0,7.45);
      shelves.position.set(p.x,p.y,p.z);
      this.group.add(shelves);
      const plaque = mesh([
        at(box(.44,.49,.061,ink),0,0,-.024),
        ...glyph(record.mark,page),
      ]);
      const side = i === 2 ? -1 : 1;
      plaque.rotation.y = side*Math.PI/2;
      plaque.position.set(p.x+side*.48,1.68,record.pos.z);
      this.group.add(plaque);
    }
    const crest = mesh([
      at(box(1.58,1.05,.13,ink),0,0,0),
      ...[-1,1].flatMap(s=>[at(box(.64,.67,.08,page),s*.334,.05,.11,0,0,s*.13),
        at(box(.43,.045,.025,blue),s*.334,.08,.166,0,0,s*.13)]),
      at(box(.13,.86,.115,copper),0,.04,.129),
    ]);
    const facade = archivePoint(-.26,5.84,11.9);
    crest.position.set(facade.x,facade.y,facade.z);
    crest.rotation.y=-Math.PI/2;
    this.group.add(crest);

    for (const [x,y,z,color] of [[2.52,1.13,8.73,blue],[4.51,1.13,8.46,wine]]) {
      const p = archivePoint(x,y,z);
      fixed.push(...book(color,.46,.13,.59).map(part=>at(part,p.x,p.y,p.z,0,x*.19)));
    }
    for (const [x,z] of [[2.85,12.2],[5.18,13.16],[6.98,14.06],[8.87,14.94],[10.76,15.82],[12.65,16.7],[14.54,17.58]]) {
      const p = archivePoint(x,.037,z);
      fixed.push(at(box(.43,.018,.093,copper),p.x,p.y,p.z,0,-.43));
    }
    this.group.add(mesh(fixed));

    const { cabinetHalf:d, handle } = ARCHIVE_INDEX;
    this.cabinet.add(mesh([
      box(d.x*2,d.y*2,d.z*2,wood),
      ...[-1,1].flatMap(side=>[
        at(box(.17,d.y*2,.085,iron),side*(d.x-.092),0,d.z-.04),
        at(box(.28,.19,.11,iron),side*1.18,-d.y+.09,d.z-.025),
      ]),
      ...[-.81,-.27,.27,.81].flatMap(y=>[
        at(box(d.x*2-.39,.45,.063,softwood),0,y,d.z-.026),
        at(box(.28,.072,.086,copper),0,y,d.z-.006),
        at(box(.205,.083,.012,page),.42,y+.095,d.z+.004),
      ]),
    ]));
    this.catchLever.position.set(handle.x,handle.y+1.13,handle.z-.43);
    this.catchLever.add(mesh([
      at(cyl(.083,.083,.3,8,iron),0,0,0,0,0,Math.PI/2),
      at(box(.087,.38,.08,copper),0,.15,0),
      at(box(.22,.09,.11,ink),0,.33,0),
    ]));
    const deskSlip = archivePoint(1.06,1.13,8.56);
    for (const docket of [this.pending,this.posted]) docket.position.set(deskSlip.x,deskSlip.y,deskSlip.z);
    this.posted.add(mesh([at(cyl(.084,.084,.018,9,wine),.108,.087,.044)]));
    this.group.add(this.cabinet,this.district.group,this.section.group,this.catchLever,this.posted,this.pending);
    this.group.visible = false;
  }

  update(game: Game, title: boolean) {
    const pose = archiveIndexPose(game);
    this.group.visible = !title && !!pose;
    if (!pose || title) return;
    if (!this.relief) {
      this.relief = new CivicReliefTable(game.level);
      this.group.add(this.relief.group);
    }
    const reliefPose = archiveReliefPose(game);
    this.relief.update(reliefPose.bridgeOpen, reliefPose.selected);
    this.cabinet.position.set(pose.cabinet.x,pose.cabinet.y,pose.cabinet.z);
    this.district.show(pose.district);
    this.section.show(pose.section);
    this.pending.visible = !pose.repaired;
    this.posted.visible = pose.repaired;
    this.catchLever.rotation.x = pose.repaired ? .64 : -.3;
  }
}
