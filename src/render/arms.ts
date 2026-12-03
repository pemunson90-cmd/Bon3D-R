import * as THREE from 'three/webgpu';
import { at, cyl, sph, box, merge } from './geo';
import type { Game } from '../sim/game';
import { AC_ARMS, AC_TARGETS, AC_PRACTICE, AC_RETURN } from '../sim/arms-grove';

export interface ArmRig { shoulder:THREE.Group; elbow:THREE.Group; hand:THREE.Group; side:number }
const ivory=0xf2ebd4, worn=0xb5a988;
export function originalArm(mat:THREE.Material,side:number):ArmRig {
  const shoulder=new THREE.Group(),elbow=new THREE.Group(),hand=new THREE.Group();
  shoulder.add(new THREE.Mesh(merge([
    at(sph(.065,ivory,worn,6,5),0,0,0),at(cyl(.037,.046,.4,6,ivory,worn),0,-.2,0),
    at(sph(.058,ivory,worn,6,5),0,-.4,0),
  ]),mat));
  elbow.position.y=-.4;
  elbow.add(new THREE.Mesh(merge([
    at(cyl(.025,.03,.36,5,ivory,worn),-.025,-.18,0),at(cyl(.021,.027,.36,5,ivory,worn),.026,-.18,.008),
    at(sph(.044,ivory,worn,6,5),0,-.36,0),
  ]),mat));
  hand.position.y=-.38;
  const fingers=[];
  for(let i=0;i<4;i++) {
    const x=(i-1.5)*.035, length=.12-Math.abs(i-1.5)*.018;
    fingers.push(at(cyl(.013,.017,length,4,ivory,worn),x,-.055-length/2,.025));
    fingers.push(at(cyl(.01,.013,.065,4,ivory,worn),x,-.075-length,.047,-.6));
  }
  fingers.push(at(cyl(.016,.02,.11,4,ivory,worn),side*.084,-.04,.035,0,0,-side*.7));
  hand.add(new THREE.Mesh(merge([at(box(.13,.09,.05,ivory,worn),0,-.015,0),...fingers]),mat));
  elbow.add(hand);shoulder.add(elbow);return {shoulder,elbow,hand,side};
}

export function armsPickup(mat:THREE.Material):THREE.Group {
  const group=new THREE.Group();
  for(const side of [-1,1]) {
    const arm=originalArm(mat,side);arm.shoulder.position.set(side*.18,.4,0);
    arm.shoulder.rotation.z=-side*.2;arm.elbow.rotation.x=-.5;group.add(arm.shoulder);
  }
  return group;
}

/** Timber runners, handholds and pinned crossings share the simulation's haul position. */
export class ArmsGroveView {
  readonly group=new THREE.Group();
  private hauls:THREE.Group[]=[];
  private bridges:THREE.Mesh[]=[];
  constructor(game:Game) {
    const mat=new THREE.MeshBasicMaterial({vertexColors:true});
    const wood=0x92704b,edge=0x4f402d,strap=0xdfd0a6;
    const staticParts:THREE.BufferGeometry[]=[];
    for(const t of AC_TARGETS) {
      const yaw=Math.atan2(t.axis.x,t.axis.z);
      const cross=t.length;
      for(const side of [-1,1]) staticParts.push(at(box(.16,.16,cross+1.8,wood,edge),
        t.start.x+Math.cos(yaw)*side*.62+t.axis.x*cross/2,t.start.y+.08,
        t.start.z-Math.sin(yaw)*side*.62+t.axis.z*cross/2,0,yaw));
      const haul=new THREE.Group();
      haul.add(new THREE.Mesh(merge([
        at(box(1.65,.32,.38,wood,edge),0,.75,0),
        ...[-.48,.48].map(x=>at(cyl(.065,.065,.7,6,strap),x,1.12,0,0,0,Math.PI/2)),
        ...[-.65,.65].map(x=>at(box(.2,.95,.32,wood,edge),x,.47,0)),
        at(box(1.45,.12,.16,strap),0,.83,.2),
      ]),mat));
      haul.rotation.y=yaw;this.group.add(haul);this.hauls.push(haul);
      // Wide arrows identify a physical draw direction without a new button glyph.
      for(let i=1;i<=3;i++) {
        const arrow=new THREE.Mesh(merge([box(.12,.025,.55,strap),
          at(box(.12,.025,.35,strap),-.1,0,.16,0,-.7),at(box(.12,.025,.35,strap),.1,0,.16,0,.7)]),mat);
        arrow.position.set(t.start.x+t.axis.x*i,t.start.y+.028,t.start.z+t.axis.z*i);arrow.rotation.y=yaw;this.group.add(arrow);
      }
    }
    // The original bones were doing an ordinary nursery job. The pickup is the only moving ivory pair.
    staticParts.push(at(box(3,.25,2.1,wood,edge),AC_ARMS.x,5.2,AC_ARMS.z));
    for(const side of [-1,1]) staticParts.push(at(cyl(.12,.2,2,7,wood,edge),AC_ARMS.x+side*1.3,6,AC_ARMS.z));
    for(let i=0;i<4;i++) {
      const x=AC_ARMS.x-1+i*.65;
      staticParts.push(at(cyl(.05,.09,1.6,6,0x718c4c,0x495a34),x,6,AC_ARMS.z-.5,0,0,.15));
      staticParts.push(at(sph(.28,0x9dac65,0x51683c,6,4),x+.18,6.8,AC_ARMS.z-.5,0,0,0,1,.65,.6));
    }
    this.group.add(new THREE.Mesh(merge(staticParts),mat));
    // Side rails show where each stowed bridge will slide. The solid deck is the shared collider mesh.
    for(const flag of [AC_PRACTICE,AC_RETURN]) {
      const c=game.level.rootWalks.find(w=>w.flag===flag)!.col;
      const mesh=new THREE.Mesh(box(c.h.x*2,c.h.y*2,c.h.z*2,wood,edge),mat);
      mesh.position.set(c.c.x,c.c.y,c.c.z);mesh.rotation.set(c.pitch,c.yaw,0,'YXZ');
      this.group.add(mesh);this.bridges.push(mesh);
    }
  }
  update(g:Game) {
    for(const [i,t] of AC_TARGETS.entries()) {
      const a=g.grips.amount(t),haul=this.hauls[i];
      haul.position.set(t.start.x+t.axis.x*a,t.start.y,t.start.z+t.axis.z*a);
    }
    this.bridges[0].visible=g.flags.has(AC_PRACTICE);this.bridges[1].visible=g.flags.has(AC_RETURN);
  }
}
