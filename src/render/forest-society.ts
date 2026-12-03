import * as THREE from 'three/webgpu';
import { at, box, cyl, sph, cone, torus, merge } from './geo';
import type { Game } from '../sim/game';
import { AC_CAST, AC_FLUME, AC_WATER_BRANCHES, AC_NURSERY_GRIP, AC_INTAKE, AC_BRACE, AC_CROP,
  AC_UPPER_WATER, AC_NURSERY_WATER, AC_PHIPPS_WALK, AC_PHIPPS_AIR, AC_CANOPY_RETURN } from '../sim/forest-society';
import type { V3 } from '../sim/math';

const bark=0x796047, barkDark=0x3d352b, cut=0xbc9d6a, leaf=0x84a25f, cream=0xede1b3;
const mesh=(parts:THREE.BufferGeometry[],mat:THREE.Material)=>new THREE.Mesh(merge(parts),mat);
function beam(a:V3,b:V3,width:number,depth:number,color:number) {
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
  return at(box(width,depth,Math.hypot(dx,dy,dz),color),(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,
    -Math.atan2(dy,Math.hypot(dx,dz)),Math.atan2(dx,dz));
}
function eyes(mat:THREE.Material,width:number,y:number,z:number) {
  return mesh([-1,1].flatMap(side=>[
    at(sph(.13,cream,0xc9bc8f,8,6),side*width,y,z,0,0,0,.8,1,.45),
    at(sph(.06,0x22201c,0x22201c,6,5),side*width,y-.015,z+.06,0,0,0,.8,1,.45),
  ]),mat);
}
function widow(mat:THREE.Material) {
  const root=new THREE.Group(),face=new THREE.Group(),leaves=new THREE.Group(),drinking=new THREE.Group();
  const parts=[at(cyl(.72,1.05,4.2,11,bark,barkDark),0,2.1,0),at(cyl(.45,.7,.8,8,cut,bark),0,4.05,0)];
  for(let i=0;i<6;i++) {
    const a=i*Math.PI/3;
    parts.push(at(cone(.34,2.2,5,bark,barkDark),Math.sin(a)*.87,.38,Math.cos(a)*.87,0,-a,.95));
  }
  for(const side of [-1,1]) {
    parts.push(at(cyl(.13,.22,1.7,6,bark,barkDark),side*1.15,2.2,0,0,0,-side*.8));
    for(let i=0;i<3;i++) parts.push(at(cyl(.045,.07,.65,5,bark),side*(1.7+i*.13),2.85+i*.12,.05,0,0,side*.2));
  }
  // A mourning veil is caught on a living twig, with a worn ring on the sawn branch.
  parts.push(at(box(.85,.5,.11,0x504b55),.23,4.25,.42,0,0,-.18),at(torus(.23,.045,0xb59b59),-1.66,2.73,0,.3,Math.PI/2));
  root.add(mesh(parts,mat));face.position.set(0,2.55,.7);face.add(eyes(mat,.25,.18,.12));
  const mouth=mesh([at(box(.4,.045,.07,0x26211a),0,-.23,.15)],mat);face.add(mouth);root.add(face);
  for(let i=0;i<7;i++) leaves.add(mesh([at(sph(.38,leaf,0x4b603b,7,5),Math.sin(i*1.4)*1.1,3.8+Math.cos(i*.8)*.25,Math.cos(i*1.4)*.5,0,0,i*.6,1,.22,.6)],mat));
  root.add(leaves);
  drinking.add(mesh([at(cyl(.09,.14,1.8,6,bark),.7,.12,.5,0,0,1.4),at(sph(.2,bark),1.5,.06,.55,0,0,0,1,.4,1)],mat));root.add(drinking);
  return {root,face,mouth,leaves,drinking};
}
function woodpecker(mat:THREE.Material) {
  const root=new THREE.Group(),head=new THREE.Group(),wings=new THREE.Group(),tail=new THREE.Group();
  root.add(mesh([at(sph(.43,0x484947,0x202827),0,.9,0,0,0,0,.9,1.5,.85),
    at(sph(.32,cream),0,.92,.25,0,0,0,.85,1.25,.4),...[-.18,.18].flatMap(x=>[
      at(cyl(.025,.035,.45,5,0xbca06b),x,.25,0),at(box(.16,.045,.27,0xbca06b),x,.03,.08)])],mat));
  head.position.set(0,1.45,.15);
  head.add(mesh([sph(.31,0x454c49),at(sph(.25,cream),0,-.03,.14,0,0,0,1,.8,.5),
    at(cone(.12,.72,5,0xc3a66b),0,-.01,.57,Math.PI/2),at(cone(.18,.55,5,0xc15b34),0,.36,-.04,0,0,-.2)],mat));
  head.add(eyes(mat,.14,.09,.29));
  const brows=mesh([-1,1].map(s=>at(box(.2,.055,.07,0x252622),s*.15,.25,.28,0,0,-s*.3)),mat);head.add(brows);root.add(head);
  for(const s of [-1,1]) wings.add(mesh([at(sph(.28,0x343d3b),s*.35,.95,-.06,0,0,s*.25,.3,1.8,.8),
    at(box(.08,.35,.05,cream),s*.41,.93,.08,0,0,s*.25)],mat));root.add(wings);
  tail.add(mesh([at(cone(.22,.8,4,0x2b3433),0,.55,-.43,-.65)],mat));root.add(tail);
  return {root,head,wings,tail,brows};
}
function grower(mat:THREE.Material) {
  const root=new THREE.Group(),head=new THREE.Group(),basket=new THREE.Group();
  root.add(mesh([at(cyl(.28,.38,1.2,9,cream,0xbca879),0,.62,0),at(box(.59,.64,.12,0x637b72),0,.51,.3),
    at(box(.22,.17,.04,0xc7ceb0),.13,.57,.39),...[-.23,.23].map(x=>at(sph(.2,0xa49365),x,.12,.09,0,0,0,1,.5,1.2))],mat));
  head.position.y=1.15;
  head.add(mesh([at(sph(.68,0xa65f43,0x613e32,12,6),0,.2,0,0,0,0,1,.48,1),
    at(cyl(.66,.6,.09,12,0xd8c499),0,.1,0),...[-.3,.1,.35].map((x,i)=>at(sph(.11,0xdfb273),x,.42,Math.sin(i)*.23,0,0,0,1,.22,1))],mat));
  head.add(eyes(mat,.13,-.04,.28));const mouth=mesh([at(box(.17,.035,.04,0x4d3a2d),0,-.19,.33)],mat);head.add(mouth);root.add(head);
  basket.add(mesh([at(cyl(.3,.26,.37,8,0xa9844a),.52,.42,.16),at(torus(.28,.035,0xc6a467),.52,.42,.16,Math.PI/2),
    ...[-.15,0,.15].map((x,i)=>at(sph(.12,0xb1a56b),.52+x,.65,.16+Math.sin(i)*.12))],mat));root.add(basket);
  root.add(mesh([at(cyl(.055,.065,.65,5,cream),-.46,.7,.07,0,0,-.7),at(cyl(.055,.065,.55,5,cream),.4,.75,.1,0,0,.8)],mat));
  return {root,head,mouth,basket};
}

/** The district owns all its residents, flow surfaces and changing branch geometry. */
export class ForestSocietyView {
  readonly group=new THREE.Group();
  private readonly phipps:ReturnType<typeof widow>;
  private readonly alf:ReturnType<typeof woodpecker>;
  private readonly celia:ReturnType<typeof grower>;
  private readonly upper=new THREE.Group();private readonly lower=new THREE.Group();
  private readonly plug=new THREE.Group();private readonly crop=new THREE.Group();
  private readonly peg=new THREE.Group();private readonly brace=new THREE.Group();
  private readonly raised=new THREE.Group();private readonly branch:THREE.Mesh;
  private beads:{obj:THREE.Mesh,a:V3,b:V3,phase:number,upper:boolean}[]=[];
  static ownsNpc(id:string) {return AC_CAST.some(n=>n.id===id);}
  constructor(g:Game) {
    const mat=new THREE.MeshLambertMaterial({vertexColors:true}),staticMat=new THREE.MeshBasicMaterial({vertexColors:true});
    const waterMat=new THREE.MeshBasicMaterial({color:0x81bab0,transparent:true,opacity:.7,depthWrite:false});
    this.phipps=widow(mat);this.alf=woodpecker(mat);this.celia=grower(mat);
    for(const [i,rig] of [this.phipps,this.alf,this.celia].entries()) {
      const def=AC_CAST[i];rig.root.position.set(def.pos.x,def.pos.y,def.pos.z);rig.root.rotation.y=def.yaw;this.group.add(rig.root);
    }
    const staticParts:THREE.BufferGeometry[]=[];
    for(let i=1;i<AC_FLUME.length;i++) {
      const col=g.level.colliders.find(c=>c.id==='ac_flume_'+i)!;
      staticParts.push(at(box(col.h.x*2,col.h.y*2,col.h.z*2,bark,cut),col.c.x,col.c.y,col.c.z,col.pitch,col.yaw));
      const a=AC_FLUME[i-1],b=AC_FLUME[i];
      // The shallow rim sits inside the same supported cross-section, below a standing footstep.
      if(a.y>4.2) for(const s of [-1,1]) {
        const yaw=Math.atan2(b.x-a.x,b.z-a.z),ox=Math.cos(yaw)*s*.6,oz=-Math.sin(yaw)*s*.6;
        staticParts.push(beam({x:a.x+ox,y:a.y+.04,z:a.z+oz},{x:b.x+ox,y:b.y+.04,z:b.z+oz},.08,.08,cut));
      }
      if(a.y>4.4 && a.x<407) for(const zoff of [-.43,.43]) staticParts.push(at(cyl(.09,.13,a.y+1,6,bark),a.x,(a.y-1)/2,a.z+zoff));
    }
    const waterPath=(path:V3[],group:THREE.Group,upper:boolean)=>{
      for(let i=1;i<path.length;i++) {
        const a=path[i-1],b=path[i];group.add(new THREE.Mesh(beam({...a,y:a.y+.018},{...b,y:b.y+.018},upper ? .95 : .55,.016,0xffffff),waterMat));
        const dot=new THREE.Mesh(sph(.07,0xc9e5c5),staticMat);group.add(dot);this.beads.push({obj:dot,a,b,phase:i*.27,upper});
      }
    };
    waterPath(AC_FLUME,this.upper,true);for(const path of AC_WATER_BRANCHES) waterPath(path,this.lower,false);
    // A fitted outlet board and striped pull rail use the exact GripSystem displacement.
    this.plug.add(mesh([at(box(1.65,1.5,.38,bark,cut),0,.75,0),
      ...[-.48,.48].map(x=>at(cyl(.07,.07,.7,6,cream),x,1.12,.02,0,0,Math.PI/2)),
      at(box(1.5,.12,.04,cream),0,.82,.21)],mat));this.plug.rotation.y=-Math.PI/2;
    for(const zoff of [-.62,.62]) staticParts.push(at(box(5.8,.1,.12,bark),348,4.05,-240+zoff));
    for(let x=347;x<=349;x++) staticParts.push(at(cone(.16,.45,3,cream),x,4.035,-240,0,0,Math.PI/2));
    for(const side of [-1,1]) staticParts.push(at(box(.35,1.7,.16,bark),350.4,4.85,-240+side*1.02));
    staticParts.push(at(box(.35,.18,2.2,bark),350.4,5.65,-240));
    // Alf's beak reaches the paired cheeks of the peg housing before it is freed.
    staticParts.push(at(box(.2,1.4,.65,bark),407.45,8.7,-253),at(box(.2,1.4,.65,bark),406.55,8.7,-253),
      at(box(1.1,.12,.7,cut),407,9.4,-253),at(cyl(1.25,1.4,.25,12,0x576756),407,8.12,-255.2));
    this.peg.add(mesh([at(cyl(.09,.09,1.1,6,0x88938c),0,.85,0),at(torus(.2,.045,0xa8b1a4),0,1.4,0)],mat));
    this.peg.position.set(AC_INTAKE.x,AC_INTAKE.y,AC_INTAKE.z);
    staticParts.push(at(cyl(2.1,2.1,17,13,bark,barkDark),344,7.5,-274),at(cyl(2.12,2.12,.08,13,cut),344,16.04,-274));
    for(let i=0;i<6;i++) staticParts.push(at(torus(.3+i*.28,.025,0x80603c),344,16.09,-274,Math.PI/2));
    for(let i=0;i<5;i++) staticParts.push(beam({x:344,y:10,z:-274},{x:344+Math.sin(i*1.4)*6,y:12,z:-271+Math.cos(i*1.4)*5},.8,.7,bark));
    const col=g.level.rootWalks.find(w=>w.flag===AC_PHIPPS_WALK)!.col;
    this.branch=mesh([box(col.h.x*2,col.h.y*2,col.h.z*2,0x8a8b50,bark)],staticMat);
    this.branch.position.set(col.c.x,col.c.y,col.c.z);this.branch.rotation.set(col.pitch,col.yaw,0,'YXZ');
    this.raised.add(mesh([beam({x:342,y:4,z:-242},{x:341,y:15,z:-244},.55,.65,bark),
      beam({x:341,y:15,z:-244},{x:344,y:19,z:-247},.4,.45,bark),at(sph(1.6,leaf),344,19,-247,0,0,0,1,.35,1)],mat));
    this.brace.add(mesh([at(box(.18,1.7,.18,cut),0,.85,0),at(box(.7,.12,.3,bark),0,1.1,.1),at(torus(.15,.04,cream),0,1.4,.2)],mat));
    this.brace.position.set(AC_BRACE.x,AC_BRACE.y,AC_BRACE.z);
    for(let i=0;i<7;i++) {
      const a=i*2.4,r=i===0 ? 0 : 1.05;
      const cap=new THREE.Group();cap.position.set(Math.sin(a)*r,0,Math.cos(a)*r);
      cap.add(mesh([at(cyl(.12,.18,.3,6,cream),0,.15,0),at(sph(.52,0xb5aa78,0x705e40,9,5),0,.37,0,0,0,0,1,.35,1)],mat));this.crop.add(cap);
    }
    this.crop.position.set(AC_CROP.x,AC_CROP.y,AC_CROP.z);
    staticParts.push(at(torus(1.9,.08,cream),AC_CROP.x,4.035,AC_CROP.z,Math.PI/2));
    this.group.add(mesh(staticParts,staticMat),this.upper,this.lower,this.plug,this.crop,this.peg,this.branch,this.brace,this.raised);
  }
  update(g:Game,time:number) {
    const source=g.flags.has(AC_UPPER_WATER),wet=g.flags.has(AC_NURSERY_WATER),air=g.flags.has(AC_PHIPPS_AIR);
    this.upper.visible=source;this.lower.visible=wet;this.branch.visible=g.flags.has(AC_PHIPPS_WALK);this.raised.visible=air;
    const amount=g.grips.amount(AC_NURSERY_GRIP),start=AC_NURSERY_GRIP.start;
    this.plug.position.set(start.x-amount,start.y,start.z);
    this.peg.position.y=AC_INTAKE.y+(source ? .9 : 0);this.peg.rotation.z=source ? -.6 : 0;
    this.brace.rotation.z=g.flags.has(AC_CANOPY_RETURN) ? .9 : 0;
    for(const bead of this.beads) {
      const t=(time*.8+bead.phase)%1;bead.obj.position.set(bead.a.x+(bead.b.x-bead.a.x)*t,bead.a.y+(bead.b.y-bead.a.y)*t+.035,bead.a.z+(bead.b.z-bead.a.z)*t);
    }
    const line=g.dialogue?.lines[g.dialogue.i],talk=(name:string)=>line?.who===name && g.dialogue!.shown<line.text.length ? Math.sin(time*19) : 0;
    this.phipps.mouth.scale.y=1+Math.max(0,talk('Mrs. Phipps'))*3;
    this.phipps.leaves.rotation.z=wet ? Math.sin(time*.6)*.025 : -.22;this.phipps.leaves.scale.setScalar(wet ? 1 : .72);
    this.phipps.drinking.scale.y=wet ? 1+Math.sin(time*2.4)*.22 : .7;
    this.phipps.face.rotation.y=Math.max(-.3,Math.min(.3,(g.player.pos.x-343)*.04));
    this.alf.head.rotation.x=source ? (air ? -.25 : .03)+Math.sin(time*1.8)*.08+talk('Alf')*.06 : .35+Math.sin(time*12)*.13;
    this.alf.head.position.z=source ? .15 : .42;
    this.alf.wings.rotation.z=source ? Math.sin(time)*.035 : Math.sin(time*15)*.18;
    this.alf.tail.rotation.x=source ? -.12 : Math.sin(time*10)*.2;
    this.alf.brows.rotation.z=source ? .12 : 0;
    this.celia.mouth.scale.y=1+Math.max(0,talk('Celia'))*3;
    this.celia.head.rotation.z=wet ? Math.sin(time*.8)*.035 : -.12;
    this.celia.basket.rotation.z=wet ? air ? -.22 : -.1+Math.sin(time*1.5)*.1 : .18;
    this.crop.children.forEach((cap,i)=>cap.scale.y=wet ? 1+Math.sin(time*2+i*.7)*.24 : .35);
  }
}
