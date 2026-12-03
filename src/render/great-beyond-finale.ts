import * as THREE from 'three/webgpu';
import type {Game} from '../sim/game';
import {GB_ANCHOR,GB_MANTLE,GB_TETHER,GB_DEFEATED,GB_CLAIM,GB_RECONCILED,GB_BOSS,GB_SKULL,GB_MANTLE_GRIP,GB_HOME_MARK,gbFight} from '../sim/great-beyond-finale';
import {FrancisView,BatView,LilithView,villainModel,type Mats} from './characters';
import {finalSkull} from './final-skull';
import {at,box,cyl,torus,sph,merge} from './geo';
const brass=0xc19252,ivory=0xf0dfba,ink=0x323447,pink=0xdd7892;
export class GbFinaleView {
  readonly group=new THREE.Group();
  private readonly villain:THREE.Group;
  private readonly anchor=new THREE.Group();
  private readonly guard=new THREE.Group();
  private readonly haul=new THREE.Group();
  private readonly tether:THREE.Mesh;
  private readonly clasp:THREE.Mesh;
  private readonly skull:THREE.Group;
  private readonly warning:THREE.Mesh;
  private readonly strike:THREE.Mesh;
  private readonly decks:{flag:string;mesh:THREE.Mesh}[]=[];
  private readonly endingCast:THREE.Group[];
  private readonly homeCast:THREE.Group[];
  private readonly homeChair=new THREE.Group();
  private readonly draftVanes:THREE.Mesh[]=[];
  constructor(game:Game){
    const mat=new THREE.MeshBasicMaterial({vertexColors:true}),m:Mats={vc:mat,vc2:new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),glow:mat};
    this.villain=villainModel(m);this.villain.scale.setScalar(.72);this.villain.position.set(GB_BOSS.x,GB_BOSS.y,GB_BOSS.z);this.group.add(this.villain);
    this.anchor.add(new THREE.Mesh(merge([at(cyl(.7,.7,.95,12,brass),0,.48,0),at(torus(.72,.12,ivory),0,.1,0,Math.PI/2),at(torus(.72,.12,ivory),0,1,0,Math.PI/2),at(box(.12,.9,.06,ink),0,.55,.71)]),mat));this.anchor.position.set(2230,0,414);this.group.add(this.anchor);
    this.guard.add(new THREE.Mesh(merge([at(box(6,4,.22,ink),0,2,0),...[-2.8,0,2.8].map(x=>at(box(.16,4.3,.3,brass),x,2,0)),at(box(6.3,.25,.4,brass),0,4,0)]),mat));this.guard.position.set(2230,1,400);this.group.add(this.guard);
    const track=[];for(const side of [-1,1])track.push(at(box(.16,.12,5.2,brass),2212+side*.8,6.08,384.5));
    this.haul.add(new THREE.Mesh(merge([at(box(1.5,.65,.38,brass),0,.45,0),...[-.48,.48].map(x=>at(torus(.22,.06,ivory),x,1.13,.02))]),mat));this.group.add(this.haul,new THREE.Mesh(merge(track),mat));
    this.tether=new THREE.Mesh(merge([torus(.58,.12,pink),at(box(.2,.6,.1,pink),0,-.4,0)]),mat);this.tether.position.set(2246,9.2,391);this.group.add(this.tether);
    this.clasp=new THREE.Mesh(merge([torus(.42,.1,brass),at(sph(.2,pink),0,0,0)]),mat);this.clasp.position.set(2230,5,401);this.group.add(this.clasp);
    this.skull=finalSkull(mat);this.skull.position.set(GB_SKULL.x,GB_SKULL.y+.7,GB_SKULL.z);this.group.add(this.skull);
    this.warning=new THREE.Mesh(torus(2.35,.1,0xeb6b4d),mat);this.warning.rotation.x=Math.PI/2;this.group.add(this.warning);
    this.strike=new THREE.Mesh(cyl(.35,.65,8,9,0xf3b187),mat);this.group.add(this.strike);
    for(const w of game.level.rootWalks.filter(w=>['gb_west_bridge','gb_front_ramp','gb_front_ledge','gb_resolution_terrace'].includes(w.col.id))){const c=w.col,mesh=new THREE.Mesh(box(c.h.x*2,c.h.y*2,c.h.z*2,c.mat==='metal'?0x7c8e99:0xb3a993),mat);mesh.position.set(c.c.x,c.c.y,c.c.z);mesh.rotation.set(c.pitch,c.yaw,0,'YXZ');this.group.add(mesh);this.decks.push({flag:w.flag,mesh});}
    const cast=()=>[new FrancisView(m).root,new BatView(m).root,new LilithView(m).root];
    this.endingCast=cast();this.homeCast=cast();
    for(const [i,r]of this.endingCast.entries()){r.position.set(2234+i*4,4,413);this.group.add(r);}
    for(const [i,r]of this.homeCast.entries()){r.position.set(-4,0,10+i*3);this.group.add(r);}
    this.homeChair.add(new THREE.Mesh(merge([at(box(1.4,.2,1.2,0x617f8a),0,.55,0),at(box(1.4,1.8,.15,0x617f8a),0,1.4,-.5),...[-.6,.6].map(x=>at(box(.12,1,.12,brass),x,.5,0)),at(torus(.95,.08,brass),0,1.4,0)]),mat));this.homeChair.position.set(GB_HOME_MARK.x+1.2,0,GB_HOME_MARK.z);this.group.add(this.homeChair);
    for(let i=0;i<7;i++){const v=new THREE.Mesh(box(.14,.8,.05,ivory),mat);v.position.set(2244+(i%2?3:-3),1+i*1.3,399);this.draftVanes.push(v);this.group.add(v);}
  }
  update(game:Game,time:number){
    const f=game.flags,done=f.has(GB_DEFEATED),state=gbFight(game);
    this.villain.rotation.x=done?-.65:state.warning>0?-.12*Math.sin(state.warning*4):0;
    this.villain.rotation.z=done?.32:0;this.villain.position.y=done?-1:Math.sin(time*.8)*.04;
    this.villain.getObjectByName('skull')!.visible=!done;
    this.anchor.visible=!f.has(GB_ANCHOR);this.guard.position.y=f.has(GB_MANTLE)?-4:1;this.guard.rotation.z=f.has(GB_MANTLE)?.8:0;
    this.haul.position.set(2212,6,383+game.grips.amount(GB_MANTLE_GRIP));
    this.tether.visible=f.has(GB_MANTLE)&&!f.has(GB_TETHER);this.tether.rotation.z=Math.sin(time*2)*.12;
    this.clasp.visible=f.has(GB_TETHER)&&!done;this.clasp.rotation.z=time;
    this.skull.visible=done&&!f.has(GB_CLAIM);this.skull.position.y=GB_SKULL.y+.7+Math.sin(time*2)*.07;
    this.warning.visible=state.active&&state.warning>0;this.warning.position.set(state.target.x,state.target.y+.05,state.target.z);this.warning.scale.setScalar(1+.08*Math.sin(time*18));
    this.strike.visible=state.active&&state.impact>0;this.strike.position.set(state.target.x,state.target.y+4,state.target.z);
    for(const {flag,mesh}of this.decks)mesh.visible=f.has(flag);
    for(const [i,r]of this.endingCast.entries()){r.visible=done;r.rotation.y=Math.atan2(game.player.pos.x-r.position.x,game.player.pos.z-r.position.z);r.position.y=4+(i===1?Math.sin(time*3)*.08:0);}
    for(const [i,r]of this.homeCast.entries()){r.visible=f.has(GB_RECONCILED);r.rotation.y=Math.atan2(game.player.pos.x-r.position.x,game.player.pos.z-r.position.z);r.position.y=i===1?Math.sin(time*3)*.08:0;}
    this.homeChair.visible=f.has(GB_RECONCILED);
    for(const [i,v]of this.draftVanes.entries())v.rotation.x=f.has(GB_MANTLE)?.4+Math.sin(time*6+i)*.4:0;
  }
}
