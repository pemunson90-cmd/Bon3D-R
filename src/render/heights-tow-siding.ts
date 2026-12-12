import * as THREE from 'three/webgpu';
import type { Game } from '../sim/game';
import { TOW_SIDING_WHEEL_HEIGHT, towSidingEquipment, towSidingTrayPose } from '../sim/heights-tow-siding';
import { at, box, cyl, merge, torus } from './geo';

const iron=0x364e59, steel=0x72949d, oak=0x825742, brass=0xc89553, chalk=0xdce8de;
const mat=new THREE.MeshBasicMaterial({vertexColors:true});
const mesh=(parts:THREE.BufferGeometry[])=>new THREE.Mesh(merge(parts),mat);
const up=new THREE.Vector3(0,1,0);

export class HeightsTowSidingView {
  readonly group=new THREE.Group();
  private readonly winch=new THREE.Group();
  private readonly wheel=new THREE.Group();
  private readonly rack=new THREE.Group();
  private readonly ready=new THREE.Group();
  private readonly spans:THREE.Mesh[]=[];
  private readonly a=new THREE.Vector3();
  private readonly b=new THREE.Vector3();
  private readonly axis=new THREE.Vector3();

  constructor() {
    this.winch.add(mesh([
      ...[-.31,.31].map(x=>at(box(.145,.88,.43,steel),x,.59,0)),
      at(cyl(.15,.15,.73,10,iron),0,.73,0,0,0,Math.PI/2),
      ...[-.32,.32].map(x=>at(cyl(.23,.23,.10,10,brass),x,.73,0,0,0,Math.PI/2)),
      at(box(.78,.13,.39,oak),0,.37,0),
      at(box(.66,.48,.11,iron),0,1.3,-.25,0,.18),
      at(box(.49,.083,.025,chalk),0,1.45,-.187,0,.18),
    ]));
    this.wheel.add(mesh([
      torus(.33,.05,brass),
      at(box(.61,.054,.07,iron),0,0,0),at(box(.054,.61,.07,iron),0,0,0),
      at(cyl(.053,.053,.20,7,oak),.29,.09,.073,Math.PI/2),
    ]));
    this.winch.add(this.wheel);
    this.rack.add(mesh([
      ...[-.59,.59].map(x=>at(box(.16,.32,1.25,oak),x,.18,-.21)),
      at(box(1.32,.14,.19,brass),0,.14,.47),
      at(cyl(.13,.13,.22,10,steel),-.67,.52,.4,0,0,Math.PI/2),
      at(box(.12,.62,.16,iron),-.67,.33,.4),
      at(box(.08,.69,.08,steel),-.75,.38,-.38),
    ]));
    this.ready.add(mesh([
      at(box(.12,.6,.09,oak),0,.36,0),
      at(box(.44,.26,.07,chalk),.19,.62,0,0,0,-.10),
      at(box(.26,.063,.085,brass),.24,.60,.01,0,0,-.10),
    ]));
    this.rack.add(this.ready);
    this.ready.position.set(-.75,.35,-.38);
    for(let i=0;i<7;i++) {
      const span=new THREE.Mesh(cyl(.025,.025,1,6,0x708c92),mat);
      this.spans.push(span);this.group.add(span);
    }
    this.group.add(this.winch,this.rack);this.group.visible=false;
  }

  update(game:Game,title:boolean,earned:boolean) {
    const equipment=towSidingEquipment(game),pose=towSidingTrayPose(game);
    this.group.visible=!!equipment&&!title;
    if(!equipment||!pose||title) return;
    const {site,racked,angle,distance}=equipment;
    this.winch.position.set(site.shelf.x,site.shelf.y,site.shelf.z);
    this.wheel.position.set(.33,TOW_SIDING_WHEEL_HEIGHT,.22);
    this.wheel.rotation.z=-angle;
    const load=site.load, before=site.cable[site.cable.length-2].pos;
    this.rack.position.set(load.x,load.y,load.z);
    this.rack.rotation.y=Math.atan2(load.x-before.x,load.z-before.z);
    this.ready.rotation.z=racked?-.14:1.27;
    for(const span of this.spans) span.visible=false;
    if(!earned||game.activity?.id==='hn_tray_descent') return;

    // The cable visibly shortens along the same runners that guide the parked tray.
    let index=0;
    for(const [i,p] of site.cable.entries()) {
      if(p.distance<=distance||racked) continue;
      const prev=site.cable[i-1];
      if(prev.distance<=distance) this.a.set(pose.pos.x,pose.pos.y+.105,pose.pos.z);
      else this.a.set(prev.pos.x,prev.pos.y+.173,prev.pos.z);
      this.b.set(p.pos.x,p.pos.y+.173,p.pos.z);
      const span=this.spans[index++];
      this.axis.subVectors(this.b,this.a);
      const len=this.axis.length();
      if(len<.05) continue;
      span.visible=true;
      span.position.copy(this.a).lerp(this.b,.5);
      span.scale.y=len;
      span.quaternion.setFromUnitVectors(up,this.axis.divideScalar(len));
    }
  }
}
