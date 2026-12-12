import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { smooth } from '../sim/math';
import { DRY_GALLERY_PLAN, dryGalleryState } from '../sim/heights-dry-cave-gallery';
import { at, box, cyl, merge, torus } from './geo';

const ink=0x34434c, bronze=0xc58a50, frost=0xcadacf, blue=0x5a9fab, oak=0x765343;
const mat=new THREE.MeshBasicMaterial({vertexColors:true});
const mesh=(g:THREE.BufferGeometry[])=>new THREE.Mesh(merge(g),mat);

export class DryCaveGalleryView {
  readonly group=new THREE.Group();
  private readonly sampler=new THREE.Group();
  private readonly shutter=new THREE.Group();
  private readonly valve=new THREE.Group();
  private readonly water=new THREE.Mesh(box(.32,1,.065,blue),mat);
  private readonly needle=mesh([at(box(.49,.044,.039,frost),.23,0,0)]);

  constructor() {
    const {floor:y,gaugeBody}=DRY_GALLERY_PLAN;
    this.sampler.position.set(gaugeBody.x,y+1.04,gaugeBody.z);
    this.sampler.add(mesh([
      at(box(.89,1.42,.24,ink),0,.695,-.03),
      at(box(.43,1.04,.045,0x56646a),-.17,.68,.108),
      ...[-.404,.053].map(x=>at(box(.052,1.12,.086,bronze),x,.67,.121)),
      ...[.22,.55,.92,1.1].map(height=>at(box(.13,.031,.061,frost),.123,height,.161)),
      at(box(.79,.093,.29,bronze),0,.10,.007),
      at(cyl(.108,.108,.48,9,ink),.27,1.58,-.045),
      at(cyl(.10,.10,.82,9,bronze),.24,1.78,-.37,Math.PI/2),
    ]));
    this.water.position.set(-.169,.47,.152);
    this.needle.position.set(.10,.23,.193);
    this.shutter.add(mesh([
      at(box(.47,1.03,.065,ink),-.17,.67,.222),
      at(box(.43,.108,.072,bronze),-.17,.97,.235),
      at(box(.16,.085,.077,oak),-.17,.73,.253),
    ]));
    this.valve.add(mesh([
      torus(.20,.036,bronze),at(box(.37,.052,.058,ink),0,0,0),
      at(box(.052,.37,.057,ink),0,0,0),at(cyl(.046,.046,.11,9,oak),.17,.08,.04,Math.PI/2),
    ]));
    this.valve.position.set(.32,.46,.214);
    this.sampler.add(this.water,this.needle,this.shutter,this.valve);
    this.group.add(this.sampler,mesh([
      at(box(.72,.048,.43,frost),1667.03,y+1.095,231.08,0,.155),
      at(box(.41,.013,.116,blue),1667.04,y+1.127,231.13,0,.155),
      at(box(.29,.015,.21,oak),1667.55,y+1.129,231.19,0,-.25),
      ...[1671.64,1672.16,1672.68,1673.2].map((x,i)=>at(box(.35,.21+i*.035,.42,i%2?oak:ink),x,y+.94,234.97)),
      at(box(.18,1.17,.18,oak),1675.20,y+.60,230.55),
      at(box(.81,.44,.095,blue),1675.52,y+1.15,230.55,0,.51),
      at(box(.59,.066,.111,frost),1675.52,y+1.19,230.61,0,.51),
    ]));
    this.group.visible=false;
  }

  update(game:Game,title:boolean,drained:boolean) {
    const state=dryGalleryState(game);
    this.group.visible=!!state&&!title;
    if(!state||title) return;
    const amount=state.openSince===undefined ? 0 : smooth((game.time-state.openSince)/.58);
    const depth=drained ? .28 : .90;
    const height=.12+depth*amount;
    this.water.visible=amount>.03;
    this.water.scale.y=height;
    this.water.position.y=.16+height/2;
    this.shutter.position.y=amount*.99;
    this.shutter.visible=amount<.998;
    this.needle.visible=amount>.42;
    this.needle.position.y=.16+height;
    this.valve.rotation.z=-amount*Math.PI*.76;
  }
}
