import * as THREE from 'three/webgpu';
import type {Game} from '../sim/game';
import {GB_HAUL,GB_ALIGNED,GB_CANTEEN,GB_WEIGHT,GB_PORTER,GB_OBSERVER,GB_COOK,GB_BALLAST_MARKS} from '../sim/great-beyond';
import {at,box,cyl,sph,torus,cone,merge} from './geo';
import {GbFinaleView} from './great-beyond-finale';
const ivory=0xf0e4c5,ink=0x353847,copper=0xb27a49,blue=0x607e8d;
export function gbProp(type:string):THREE.BufferGeometry[]|undefined {
  if(type==='gb_island_base')return [at(cone(1,1.2,7,0x515266),0,-.5,0,Math.PI,0,.08),at(cone(.6,1.9,5,0x353b4b),.1,-.9,.03,Math.PI,0,-.1)];
  if(type==='gb_chair')return [at(box(1.5,.22,1.3,blue),0,.55,0),at(box(1.5,1.9,.18,blue),0,1.5,-.6),...[-.7,.7].map(x=>at(box(.12,1.4,.15,copper),x,.7,0)),at(torus(1.1,.1,copper),0,1.5,0),at(box(.9,.1,1.5,ivory),0,.75,0)];
  if(type==='gb_tube')return [at(torus(2.1,.16,copper),0,2.1,0,0,Math.PI/2),at(torus(2.1,.16,copper),0,2.1,3.8,0,Math.PI/2)];
  if(type==='gb_instrument')return [at(cyl(1.4,1.6,1.6,10,blue),0,.8,0),at(cyl(.32,.55,3.7,10,copper),0,2,0),at(torus(3,.18,copper),0,4.5,0,0,Math.PI/2),at(cyl(.3,.3,3.6,8,copper),0,4.4,0,0,0,Math.PI/2)];
  if(type==='gb_bellows')return [at(cyl(.95,1.25,.28,10,ink),0,.14,0),...[-.55,-.2,.2,.55].map(x=>at(box(.07,.06,1.4,ivory),x,.32,0))];
  if(type==='gb_canteen')return [at(box(2.4,1.6,1.4,copper),0,.8,0),at(box(2.65,.18,1.6,ink),0,1.7,0),at(cyl(.55,.65,.65,12,blue),0,2.1,0),at(torus(.34,.06,ivory),.72,2.2,0,0,Math.PI/2),at(cyl(.18,.18,2.8,8,ink),-.8,2.7,-.5)];
}
function resident(kind:number) {
  const g=new THREE.Group(),mat=new THREE.MeshBasicMaterial({vertexColors:true});
  const parts:THREE.BufferGeometry[]=[];
  if(kind===0) {
    // The porter has a high-backed coat and four short supporting feet.
    parts.push(at(sph(.72,blue),0,1.1,0,0,0,0,1,1.25,.7),at(sph(.5,ivory),0,2.15,.12),at(box(1.1,.18,.75,ink),0,2.54,.05),at(box(.75,.1,.35,ivory),0,1.35,.58));
    for(const x of [-.5,.5])for(const z of [-.25,.3])parts.push(at(box(.27,.3,.5,ink),x,.15,z));
    parts.push(at(sph(.12,ink),-.18,2.2,.53),at(sph(.12,ink),.18,2.2,.53));
  } else if(kind===1) {
    // Oversized spectacles sit on a long neck; the eye can actually face the visitor.
    parts.push(at(cyl(.2,.5,1.2,8,0x9b6f66),0,.6,0),at(cyl(.16,.2,1.35,7,ivory),0,1.75,0),at(sph(.48,ivory),0,2.55,.12),at(torus(.42,.06,copper),0,2.6,.51),at(sph(.24,ink),0,2.6,.5),at(sph(.12,0xc4dae1),0,2.63,.68));
    for(const s of [-1,1])parts.push(at(box(.2,.2,.65,ink),s*.28,.1,.15),at(box(.14,.9,.14,ivory),s*.44,1.1,0,0,0,-s*.3));
  } else {
    parts.push(at(sph(.65,0xe4bda0),0,1.1,0,0,0,0,1,1.3,.8),at(sph(.46,0xa0b7a9),0,2.15,0),at(box(.75,.7,.12,ivory),0,1.25,.5),at(cyl(.54,.4,.5,8,ivory),0,2.63,0));
    for(const s of [-1,1])parts.push(at(box(.2,.7,.2,0xa0b7a9),s*.67,1.2,.1,0,0,-s*.3),at(sph(.075,ink),s*.15,2.2,.39),at(box(.3,.2,.5,ink),s*.3,.1,.16));
    parts.push(at(cyl(.04,.04,1.1,5,copper),.9,1.6,.2),at(sph(.17,copper),.9,2.2,.2,0,0,0,1,1,.35));
  }
  g.add(new THREE.Mesh(merge(parts),mat));return g;
}
export class GreatBeyondView {
  readonly group=new THREE.Group();
  private readonly finale:GbFinaleView;
  private readonly hauler=new THREE.Group();
  private readonly telescope=new THREE.Group();
  private readonly lens:THREE.Mesh;
  private readonly bridge:THREE.Mesh;
  private readonly people=[resident(0),resident(1),resident(2)];
  private readonly steam:THREE.Mesh[]=[];
  private readonly floatVanes:THREE.Mesh[]=[];
  constructor(game:Game) {
    this.finale=new GbFinaleView(game);this.group.add(this.finale.group);
    const mat=new THREE.MeshBasicMaterial({vertexColors:true});
    const parts:THREE.BufferGeometry[]=[];
    for(const side of [-1,1]) {
      parts.push(at(box(.18,.12,6,copper),2061+side*.8,5.08,254));
      for(let i=1;i<=3;i++)parts.push(at(box(.12,.025,.5,ivory),2061+side*.9,5.02,252+i));
    }
    this.hauler.add(new THREE.Mesh(merge([at(box(1.5,.65,.38,copper),0,.45,0),...[-.48,.48].map(x=>at(torus(.22,.06,ivory),x,1.13,.02))]),mat));
    this.group.add(this.hauler,new THREE.Mesh(merge(parts),mat));
    const ballastRivets = GB_BALLAST_MARKS.map(({ x, y, z }) =>
      at(cyl(.13, .17, .16, 8, copper), x, y, z)
    );
    this.group.add(new THREE.Mesh(merge(ballastRivets), mat));
    const c=game.level.rootWalks.find(w=>w.flag===GB_HAUL)!.col;
    this.bridge=new THREE.Mesh(box(c.h.x*2,c.h.y*2,c.h.z*2,blue),mat);this.bridge.position.set(c.c.x,c.c.y,c.c.z);this.bridge.rotation.set(c.pitch,c.yaw,0,'YXZ');this.group.add(this.bridge);
    const barrel=new THREE.Mesh(merge([at(cyl(.9,.66,7.5,14,blue),0,0,0,Math.PI/2),at(torus(.91,.14,copper),0,0,3.8),at(torus(.67,.12,copper),0,0,-3.8),at(cyl(.7,.7,.08,16,0xb2d2d0),0,0,3.84,Math.PI/2)]),mat);
    this.telescope.add(barrel);this.telescope.position.set(2086,15.4,280);this.group.add(this.telescope);
    this.lens=new THREE.Mesh(merge([torus(.4,.09,0xd77795),at(cyl(.3,.3,.11,10,ivory),0,0,0,Math.PI/2)]),mat);this.group.add(this.lens);
    for(const [i,p]of [GB_PORTER,GB_OBSERVER,GB_COOK].entries()){this.people[i].position.set(p.x,p.y,p.z);this.group.add(this.people[i]);}
    for(let i=0;i<5;i++){const s=new THREE.Mesh(sph(.16,0xc8c9b6),mat);this.steam.push(s);this.group.add(s);}
    for(let i=0;i<7;i++){const v=new THREE.Mesh(box(.14,.8,.05,ivory),mat);v.position.set(2111+(i%2?2.6:-2.6),12+i*1.3,292);this.floatVanes.push(v);this.group.add(v);}
  }
  update(game:Game,time:number) {
    this.finale.update(game,time);
    const aligned=game.flags.has(GB_ALIGNED),hauled=game.flags.has(GB_HAUL),hot=game.flags.has(GB_CANTEEN);
    this.hauler.position.set(GB_WEIGHT.start.x,5,GB_WEIGHT.start.z+game.grips.amount(GB_WEIGHT));
    this.bridge.visible=hauled;
    this.telescope.rotation.set(aligned?-.3:.55,aligned?.62:-1.1,0);
    this.lens.position.set(2086,aligned?15.1:12.25,aligned?276.5:278);
    for(const [i,p]of [GB_PORTER,GB_OBSERVER,GB_COOK].entries()) {
      const dx=game.player.pos.x-p.x,dz=game.player.pos.z-p.z;
      this.people[i].rotation.y=Math.hypot(dx,dz)<8?Math.atan2(dx,dz):i===1?Math.PI:0;
      this.people[i].rotation.z=Math.sin(time*(i===2&&hot?3:1.2)+i)*.022;
    }
    this.people[1].rotation.x=aligned?0:.15;
    for(const [i,s]of this.steam.entries()){s.visible=hot;s.position.set(2029+Math.sin(time+i)*.2,-.5+((time*.5+i*.35)%2),273);s.scale.setScalar(.7+((time*.5+i*.35)%2)*.5);}
    for(const [i,v]of this.floatVanes.entries())v.rotation.x=aligned?.4+Math.sin(time*6+i)*.4:0;
  }
}
