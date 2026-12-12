import { hasScaregroundBackstage } from '../sim/scareground-backstage';
import * as THREE from 'three/webgpu';
import type {Game} from '../sim/game';
import {SI_RING,SI_HUMAN,SI_FOREWOMAN,SI_JIG_TARGET,SI_WORKS,SI_JIG,SI_HIGH} from '../sim/scareground-industrial';
import {at,box,cyl,sph,torus,cone,merge,plane} from './geo';
import { DispatchFloorView } from './scareground-dispatch-floor';
const cream=0xe9d6a8,ink=0x343038,red=0xa24c43,steel=0x74848b,green=0x879a83;
const material=new THREE.MeshBasicMaterial({vertexColors:true});
const mesh=(p:THREE.BufferGeometry[])=>new THREE.Mesh(merge(p),material);
function seat(ghost=false){
  const g=new THREE.Group();g.add(mesh([at(box(1.5,.18,1.1,red),0,.8,0),at(box(1.5,1.2,.16,red),0,1.35,-.5),...[-.6,.6].map(x=>at(box(.13,.8,.15,steel),x,.4,.1)),at(box(1.6,.08,.08,cream),0,1.15,.45)]));
  if(ghost)g.add(mesh([at(cone(.45,1.1,8,0xa8bcb6),0,1.5,.05),at(sph(.3,0xd0d6bc),0,2.15,.04),at(sph(.07,ink),-.11,2.2,.3),at(sph(.07,ink),.11,2.2,.3)]));return g;
}
function person(kind:number){
  const g=new THREE.Group();const parts:THREE.BufferGeometry[]=[];
  if(kind===0){
    parts.push(at(torus(.8,.23,red),0,1.4,0),at(box(.9,.16,.65,ink),0,2.45,0),at(cyl(.32,.45,.6,8,ink),0,2.8,0));
    for(const side of [-1,1])parts.push(at(sph(.16,cream),side*.27,1.95,.22),at(sph(.06,ink),side*.27,1.95,.36),at(box(.22,.6,.25,ink),side*.48,.3,0),at(box(.4,.15,.65,ink),side*.48,.08,.2),at(sph(.2,cream),side*1.02,1.4,.05));
  }else if(kind===1){
    parts.push(at(box(.7,1.2,.4,steel),0,1.1,0),at(sph(.33,0xc8a58c),0,1.98,0),at(sph(.12,red),0,1.98,.32),at(box(.75,.1,.5,ink),0,2.24,0),at(box(.72,.8,.17,cream),0,1.13,.25));
    for(const side of [-1,1])parts.push(at(box(.18,.7,.18,ink),side*.2,.36,0),at(box(.25,.14,.6,ink),side*.2,.1,.15),at(sph(.055,ink),side*.12,2.06,.28));
  }else{
    parts.push(at(sph(.6,green),0,1.3,0,0,0,0,1,1.4,.7),at(box(.82,.6,.6,green),0,2.23,0),at(box(1,.16,.8,cream),0,2.64,0),at(box(.9,.8,.13,ink),0,1.35,.44));
    for(const side of [-1,1])parts.push(at(box(.3,.65,.3,steel),side*.38,.32,0),at(sph(.08,ink),side*.2,2.3,.32),at(cyl(.16,.18,1.3,8,green),side*.76,1.18,.05,0,0,side*.3));
    parts.push(at(box(.7,.16,.2,cream),.85,.73,.25));
  }
  g.add(mesh(parts));return g;
}
function inspectionReturnHousing() {
  // The former marker is the factory frame's junction box.
  const marker = mesh([
    at(box(.56,.48,2.5,steel),.28,-.29,0),
    at(box(.7,1.64,1.9,ink),.96,.77,0),
    at(box(.94,.82,1.9,steel),.59,.61,0),
    at(box(1.28,.22,2.12,steel),.72,1.12,0),
    at(box(.86,.2,2.04,steel),1.02,1.63,0),
    at(box(.06,.38,1.48,0x68746c),.09,.72,0),
    at(box(.06,.1,1.48,0x594944),.09,.44,0),
  ]);
  marker.name = 'Inspection passage junction box';
  return marker;
}
const inspectionPortalDoors = [
  { doorId: 'si_high_park', factory: true },
  { doorId: 'si_high_factory', factory: false },
];

export function hasInspectionPortal(doorId: string) {
  return inspectionPortalDoors.some(portal => portal.doorId === doorId);
}

function inspectionPortal(factory: boolean) {
  const group = new THREE.Group();
  group.name = factory ? 'Inspection passage to Scareground' : 'Inspection passage to Seat Dispatch';
  // The folded lintel and inset jambs use the same fabrication at both ends.
  const frame = [at(box(2.6,.28,.55,ink),0,2.54,0), at(box(1.95,.13,.48,steel),0,2.72,0)];
  for (const side of [-1,1]) {
    frame.push(
      at(box(.32,2.42,.44,ink),side*1.03,1.21,0),
      at(box(.42,.13,.54,steel),side*1.03,.065,0),
      at(box(.17,.68,.54,steel),side*1.03,2.12,0),
    );
  }
  group.add(mesh(frame));
  if (factory) {
    const housing = inspectionReturnHousing();
    housing.scale.set(.8,.75,.28);
    housing.position.set(-2.04,.42,-.89);
    group.add(housing, mesh([at(box(.58,.19,.81,ink),-1.29,1.38,-.47)]));
  }

  const fieldMaterial = new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide,
  });
  const shimmerMaterial = new THREE.MeshBasicMaterial({
    vertexColors: true, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide,
  });
  const field = new THREE.Mesh(at(plane(1.72,2.32,0x99bbb0),0,1.21,0),fieldMaterial);
  const shimmer = new THREE.Mesh(merge([
    at(plane(1.58,.035,cream),0,.52,0),
    at(plane(1.68,.075,cream),0,1.18,0),
    at(plane(1.48,.04,cream),0,1.87,0),
  ]),shimmerMaterial);
  const aperture = new THREE.Group();
  aperture.visible = false;
  aperture.add(field,shimmer);
  field.renderOrder = 1;
  shimmer.renderOrder = 2;
  group.add(aperture);
  return { group, aperture, shimmer };
}
export class ScaregroundIndustrialView{
  readonly group=new THREE.Group();
  private readonly people=[person(0),person(1),person(2)];
  private readonly arms=new THREE.Group();
  private readonly seats=[seat(true),seat(true)];
  private readonly jig=new THREE.Group();
  private readonly drive=new THREE.Group();
  private readonly fan=new THREE.Group();
  private readonly dispatch=new DispatchFloorView([seat(),seat(),seat()]);
  private readonly bridge:THREE.Mesh;
  private readonly inspectionPortals = inspectionPortalDoors.map(({ doorId, factory }) => ({
    doorId, ...inspectionPortal(factory),
  }));
  constructor(g:Game){
    for(const [i,p]of [SI_RING,SI_HUMAN,SI_FOREWOMAN].entries()){this.people[i].position.set(p.x,p.y,p.z);this.group.add(this.people[i]);}
    for(const side of [-1,1])this.arms.add(mesh([at(box(.17,.9,.17,steel),side*.55,0,0,0,0,-side*.9),at(sph(.14,0xc8a58c),side*.85,.35,.02)]));
    this.arms.position.y=1.45;this.people[1].add(this.arms);
    for (const [i, s] of this.seats.entries()) {
      s.visible = !hasScaregroundBackstage(g.level);
      s.position.set(2587, 0, 331 + i * 3);
      this.group.add(s);
    }
    this.jig.add(seat(),mesh([at(box(1,.25,2.6,steel),0,.2,0),...[-.7,.7].map(z=>at(torus(.23,.06,cream),.5,1,z,0,Math.PI/2))]));this.group.add(this.jig);
    const fixed:THREE.BufferGeometry[]=[];
    for(const z of [363.8,366.2])fixed.push(at(box(9,.1,.1,steel),2727,.08,z));
    for(let i=0;i<=6;i++)for(const z of [363.65,366.35])fixed.push(at(box(.1,.025,.45,cream),2724+i,.03,z));
    for(const x of [2740,2758])fixed.push(at(box(.35,9,.35,steel),x,4.5,359));
    fixed.push(at(box(19,.4,.5,steel),2749,8.7,359));
    this.group.add(mesh(fixed));
    this.drive.add(mesh([at(cyl(.55,.55,.3,10,red),0,0,0,Math.PI/2),at(box(.15,1.2,.15,cream),0,0,.25),at(box(.9,.16,.16,cream),0,.6,.25)]));this.drive.position.set(2736,.7,350);this.group.add(this.drive);
    for(let i=0;i<5;i++)this.fan.add(mesh([at(box(3,.07,.6,cream),Math.sin(i*Math.PI*.4)*1.4,0,Math.cos(i*Math.PI*.4)*1.4,0,i*Math.PI*.4)]));
    this.fan.position.set(2750,.12,381);this.group.add(this.fan,mesh([at(torus(3,.15,steel),2750,.13,381,Math.PI/2)]));
    this.group.add(this.dispatch.group);
    this.dispatch.update(g.flags.has(SI_WORKS),g.flags.has(SI_JIG),0);
    const col=g.level.rootWalks.find(w=>w.col.id==='si_loading_bridge')!.col;
    this.bridge=new THREE.Mesh(box(col.h.x*2,col.h.y*2,col.h.z*2,steel),material);this.bridge.position.set(col.c.x,col.c.y,col.c.z);this.bridge.rotation.set(col.pitch,col.yaw,0,'YXZ');this.group.add(this.bridge);
    for (const portal of this.inspectionPortals) {
      const passage = g.level.doors.find(door => door.id === portal.doorId);
      if (!passage) continue;
      portal.group.position.set(passage.at.x, passage.at.y, passage.at.z);
      portal.group.rotation.y = -Math.PI / 4;
      this.group.add(portal.group);
    }
    this.updateInspectionPortals(g.flags.has(SI_WORKS) && g.flags.has(SI_HIGH), 0);
    // A stretched cloth face makes the covered route a specific place, with a visible exit.
    const face=mesh([at(box(9,4,.15,cream),2540,7.8,281),...[-2.1,2.1].map(x=>at(sph(.9,ink),2540+x,8.4,281.1,0,0,0,1,1,.2)),at(box(3.4,.3,.2,red),2540,6.9,281.2)]);this.group.add(face);
  }
  private updateInspectionPortals(active: boolean, time: number) {
    for (const { aperture, shimmer } of this.inspectionPortals) {
      aperture.visible = active;
      if (!active) continue;
      shimmer.position.y = Math.sin(time * 1.8) * .22;
      shimmer.material.opacity = .45 + Math.sin(time * 2.3) * .11;
    }
  }
  update(g:Game,time:number){
    const running=g.flags.has(SI_WORKS),jigged=g.flags.has(SI_JIG);
    this.updateInspectionPortals(running && g.flags.has(SI_HIGH), time);
    for(const [i,p]of [SI_RING,SI_HUMAN,SI_FOREWOMAN].entries()){
      const dx=g.player.pos.x-p.x,dz=g.player.pos.z-p.z;
      this.people[i].rotation.y=Math.hypot(dx,dz)<7?Math.atan2(dx,dz):i===1?Math.PI/2:0;
      this.people[i].rotation.z=Math.sin(time*1.6+i)*.025;
    }
    this.people[1].rotation.x=running?0:.12;this.arms.rotation.z=running?Math.sin(time*3)*.35:-.8;
    for(const s of this.seats)s.rotation.y=running?-Math.PI/2:Math.PI/2;
    this.jig.position.set(SI_JIG_TARGET.start.x+g.grips.amount(SI_JIG_TARGET),0,SI_JIG_TARGET.start.z);this.jig.rotation.y=jigged?Math.PI:0;
    this.drive.rotation.z=running?time*2:0;this.fan.rotation.y=running?time*5:0;this.bridge.visible=running;
    this.dispatch.update(running,jigged,time);
  }
}
