import * as THREE from 'three/webgpu';
import type {Game} from '../sim/game';
import {GB_MANTLE,GB_DEFEATED,GB_CLAIM,GB_RECONCILED,GB_BOSS,GB_SKULL,GB_HOME_MARK,GB_FINALE_STRIKE_RADIUS,gbFinaleNext,gbFight} from '../sim/great-beyond-finale';
import {villainModel,type Mats} from './characters';
import {GreatBeyondEndingEnsemble} from './great-beyond-ending-ensemble';
import {finalSkull} from './final-skull';
import {poseSkullHolder} from './skull-holder-acting';
import { FinaleEquipmentView, finaleDeckGeometry } from './great-beyond-finale-equipment';
import {at,box,cyl,torus,merge} from './geo';
const brass=0xc19252,ivory=0xf0dfba;
export class GbFinaleView {
  readonly group=new THREE.Group();
  private readonly villain:THREE.Group;
  private readonly equipment=new FinaleEquipmentView();
  private readonly skull:THREE.Group;
  private readonly objective:THREE.Mesh;
  private readonly warning:THREE.Mesh;
  private readonly strike:THREE.Mesh;
  private readonly decks:{flag:string;mesh:THREE.Mesh}[]=[];
  private readonly ensemble:GreatBeyondEndingEnsemble;
  private readonly homeChair=new THREE.Group();
  private readonly draftVanes:THREE.Mesh[]=[];
  constructor(game:Game){
    const mat=new THREE.MeshBasicMaterial({vertexColors:true}),m:Mats={vc:mat,vc2:new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),glow:mat};
    this.villain=villainModel(m);this.villain.scale.setScalar(.72);this.villain.position.set(GB_BOSS.x,GB_BOSS.y,GB_BOSS.z);this.group.add(this.villain);
    this.group.add(this.equipment.group);
    this.equipment.update(game);
    this.skull=finalSkull(mat);this.skull.position.set(GB_SKULL.x,GB_SKULL.y+.7,GB_SKULL.z);this.group.add(this.skull);
    this.objective=new THREE.Mesh(merge([
      at(box(.14,.54,.14,ivory),-.36,0,0),at(box(.14,.54,.14,ivory),.36,0,0),
      at(box(.86,.12,.14,brass),0,-.28,0)
    ]),mat);this.group.add(this.objective);
    this.warning=new THREE.Mesh(torus(GB_FINALE_STRIKE_RADIUS-.1,.1,0xeb6b4d),mat);this.warning.rotation.x=Math.PI/2;this.group.add(this.warning);
    this.strike=new THREE.Mesh(cyl(.35,.65,8,9,0xf3b187),mat);this.group.add(this.strike);
    for(const w of game.level.rootWalks.filter(w=>['gb_west_bridge','gb_front_ramp','gb_front_ledge','gb_clasp_plate','gb_resolution_terrace'].includes(w.col.id))){const c=w.col,mesh=new THREE.Mesh(finaleDeckGeometry(c),mat);mesh.position.set(c.c.x,c.c.y,c.c.z);mesh.rotation.set(c.pitch,c.yaw,0,'YXZ');this.group.add(mesh);this.decks.push({flag:w.flag,mesh});}
    this.ensemble=new GreatBeyondEndingEnsemble(game,m);this.group.add(this.ensemble.group);
    this.homeChair.add(new THREE.Mesh(merge([at(box(1.4,.2,1.2,0x617f8a),0,.55,0),at(box(1.4,1.8,.15,0x617f8a),0,1.4,-.5),...[-.6,.6].map(x=>at(box(.12,1,.12,brass),x,.5,0)),at(torus(.95,.08,brass),0,1.4,0)]),mat));this.homeChair.position.set(GB_HOME_MARK.x+1.2,0,GB_HOME_MARK.z);this.group.add(this.homeChair);
    for(let i=0;i<7;i++){const v=new THREE.Mesh(box(.14,.8,.05,ivory),mat);v.position.set(2244+(i%2?3:-3),1+i*1.3,399);this.draftVanes.push(v);this.group.add(v);}
  }
  update(game:Game,time:number){
    const f=game.flags,done=f.has(GB_DEFEATED),state=gbFight(game);
    this.villain.rotation.x=done?-.65:state.warning>0?-.12*Math.sin(state.warning*4):0;
    this.villain.rotation.z=done?.32:0;this.villain.position.y=done?-1:Math.sin(time*.8)*.04;
    poseSkullHolder(this.villain,time,done,state.warning,state.impact,true);
    this.equipment.update(game);
    this.skull.visible=done&&!f.has(GB_CLAIM);this.skull.position.y=GB_SKULL.y+.7+Math.sin(time*2)*.07;
    this.warning.visible=state.active&&state.warning>0;this.warning.position.set(state.target.x,state.target.y+.05,state.target.z);this.warning.scale.setScalar(1);
    const next=gbFinaleNext(game);
    this.objective.visible=!!next;
    if(next){this.objective.position.set(next.target.x,next.target.y+1.65,next.target.z);
      this.objective.rotation.y=Math.atan2(game.player.pos.x-next.target.x,game.player.pos.z-next.target.z);}
    this.strike.visible=state.active&&state.impact>0;this.strike.position.set(state.target.x,state.target.y+4,state.target.z);
    for(const {flag,mesh}of this.decks)mesh.visible=f.has(flag);
    this.ensemble.update(game,time);
    this.homeChair.visible=f.has(GB_RECONCILED);
    for(const [i,v]of this.draftVanes.entries())v.rotation.x=f.has(GB_MANTLE)?.4+Math.sin(time*6+i)*.4:0;
  }
}
