import * as THREE from 'three/webgpu';
import { ROUTINES } from '../data/funny-bones';
import { BONES } from '../data/defs';
import { REHEARSAL, type RehearsalCue } from '../data/body-notes';
import { Player, TUNE, emptyInput } from '../sim/player';
import { HEART_COOLDOWN } from '../sim/anatomy-motion';
import { makeBox } from '../sim/colliders';
import { GripSystem } from '../sim/grip';
import { wrapAngle } from '../sim/math';
import type { BonState } from './bon-state';
import { PlayerView } from './characters';
import { at, box, cyl, merge, paint, sph, torus } from './geo';
import { tube } from './model';
import { BonShadow } from './bon-shadow';
import type { AudioSys } from '../audio/audio';

const tau = Math.PI*2;
const step = 1/60;

// A real three-dimensional travelling stage. Drapes, footlights, fringe and
// the measuring ring can share a single vertex-coloured mesh.
function proscenium() {
  const pieces:THREE.BufferGeometry[]=[];
  const ink=0x251627, brass=0xcf8447, bone=0xffecb7;
  const line=(radius:number,height:number,thick:number,colour:number)=>
    at(torus(radius,thick,colour,tau,5,72),0,height,0,Math.PI/2);
  pieces.push(at(cyl(2.56,2.73,.34,64,0x774447,ink),0,-.193),
    at(cyl(2.42,2.55,.046,64,0x77514b,0x342035),0,-.023),
    line(2.45,-.007,.025,brass), line(2.54,-.188,.044,brass),
    line(1.75,.002,.009,brass),line(1.79,.002,.005,brass));
  // Brass tabs and pairs of small knuckles replace numbered divisions.
  for (let i=0;i<72;i++) {
    const a=i*tau/72, x=Math.sin(a), z=Math.cos(a);
    pieces.push(at(box(i%6 ? .016 : .038,.012,i%6 ? .09 : .24,brass),x*1.95,.006,z*1.95,0,a));
    if (!(i%6)) for(const s of [-1,1]) pieces.push(at(sph(.03,bone),2.08*x+.025*s*z,.012,2.08*z-.025*s*x));
  }
  for(let i=0;i<13;i++) {
    const x=(i-6)*.39;
    const z=-Math.sqrt(6.25-x*x);
    pieces.push(at(cyl(.105,.086,.115,10,brass,ink),x,.058,z),
      at(sph(.072,0xfff7cb,0xef8039),x,.14,z));
  }
  // Scalloped crimson velvet, lit fold by fold. A dent at knee height
  // catches a pool of copper footlight under the lower edge.
  const cloth = new THREE.PlaneGeometry(22,9,460,30);
  const pos = cloth.attributes.position;
  const colour = new THREE.BufferAttribute(new Float32Array(pos.count*3),3);
  const c = new THREE.Color();
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i), y=pos.getY(i)+3.45;
    const theta=x*10.9+.47*Math.sin(y*.87+x*2);
    const fold=(Math.cos(theta)+1)*.5;
    const scallop=Math.cos(2.4*x)*.105;
    const z=-3.5+.21*Math.sin(theta)+.16*Math.cos(2.4*x);
    const footlight=Math.exp(-Math.abs(y-.52-scallop)*1.14);
    pos.setXYZ(i,x,y+scallop,z);
    c.setRGB(.023+.18*fold**1.6+.35*footlight*fold,.005+.015*fold+.043*footlight,.028+.041*fold+.017*footlight);
    colour.setXYZ(i,c.r,c.g,c.b);
  }
  cloth.setAttribute('color',colour);
  pieces.push(cloth.toNonIndexed());
  for (const side of [-1,1]) {
    for(let i=0;i<8;i++) {
      const x=side*(2.65+.33*i);
      pieces.push(at(cyl(.58,.36,8,12,0x741939,0x260f29),x,2.8,-2+.26*Math.sin(i*1.7)));
    }
    // Twin cords turn into a tassel at the inner lip of each wing.
    const tip=side*2.05;
    for (const dy of [0,.08]) {
      const points=[[side*3.69,1.83+dy,-1.19],[side*2.88,1.59+dy,-1.22],
        [side*2.33,1.57+dy,-1.33],[tip,1.65,-1.55],[tip,1.37,-1.53]];
      pieces.push(paint(tube(points,.019,6,4),bone,brass));
    }
    pieces.push(at(sph(.074,bone,brass),tip,1.63,-1.55),
      at(sph(.069,0xffce68,0x953b22),tip,1.35,-1.53),
      at(cyl(.041,.085,.227,12,bone,brass),tip,1.2,-1.53));
    for (let i=0;i<9;i++) {
      const a=i*tau/9;
      pieces.push(at(cyl(.009,.013,.08,6,brass),tip+.068*Math.sin(a),1.053,-1.53+.068*Math.cos(a)));
    }
  }
  // A pin-striped disc with a soft spotlight baked across the boards.
  const floor=new THREE.CircleGeometry(1.73,72,0,tau);
  const pool=paint(floor,0x5a3940,0x5a3940);
  const p=pool.attributes.position, col=pool.attributes.color;
  for(let i=0;i<p.count;i++) {
    c.setHex(Math.hypot(p.getX(i),p.getY(i))<.1 ? 0xc18962 : 0x563442);
    col.setXYZ(i,c.r,c.g,c.b);
  }
  pieces.push(at(pool,0,.002,0,-Math.PI/2));
  for(let i=-6;i<7;i++) {
    const x=i*.248;
    pieces.push(at(box(.009,.003,Math.sqrt(1.73**2-x*x)*2,0x593c3d),x,.004));
  }
  return new THREE.Mesh(merge(pieces),new THREE.MeshBasicMaterial({vertexColors:true}));
}

// A fitting uses a separate motor, floor, body and clock. Never acquire a
// campaign item, touch a save slot, or borrow the live character's joints.
export class DressRehearsal {
  readonly scene=new THREE.Scene();
  readonly camera=new THREE.PerspectiveCamera(36,1,.05,40);
  private state:BonState={
    player:new Player(),mode:'play',deadT:0,grips:new GripSystem([]),
    bones:new Set(),collected:new Set(),flags:new Set(),prompt:null,cart:{riding:false},card:null,dialogue:null
  };
  private actor=new PlayerView({
    vc:new THREE.MeshPhongMaterial({vertexColors:true,specular:0x45331e,shininess:21}),
    vc2:new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide}),
    glow:new THREE.MeshBasicMaterial({vertexColors:true})
  });
  private shadow=new BonShadow();
  private up=new THREE.Vector3(0,1,0);
  private light=new THREE.Color(0xffefcf);
  private ground=[makeBox('boards',0,-.5,0,80,.5,80,'wood')];
  private rig=new THREE.Group();
  private take=-1;
  private beat=0;
  private elapsed=0;
  private yaw=.49;
  private acc=0;
  private reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  private sfx=(id:string)=>this.audio.sfx(id,.58,this.state.bones);

  constructor(private audio:AudioSys) {
    const main=new THREE.DirectionalLight(0xfff2d1,2.45);
    main.position.set(4,5,3);
    const edge=new THREE.DirectionalLight(0xff995b,3.1);
    edge.position.set(-3,2,-3);
    this.rig.add(this.actor.root);
    this.scene.background=new THREE.Color(0x150e20);
    this.scene.add(new THREE.HemisphereLight(0xf4edff,0xb17c9a,1.6),main,edge,proscenium(),
      this.rig,this.shadow.mesh);
  }

  private reset(cue:RehearsalCue, fit:boolean) {
    const s=this.state, p=s.player=new Player(), id=REHEARSAL[cue.part];
    this.take=cue.take; this.beat=0; this.acc=0;
    s.bones=new Set(); s.collected=new Set();
    s.repeatBit=cue.action===4 ? ROUTINES[cue.bit] : id==='spare_rib' && cue.action===0 ? 'upgrade_rib' : undefined; s.bones.add('ribcage'); s.bones.add('pelvis');
    for (let i=1;i<=cue.part;i++) {
      const part=REHEARSAL[i];
      if (part==='spare_rib') {
        s.collected.add('upgrade_rib'); p.caps.add(part); p.health=p.maxHealth=5;
      } else {
        s.bones.add(part);
        for (const cap of BONES[part].grantsCapabilityIds) p.caps.add(cap);
      }
    }
    p.caps.add('roll'); p.caps.add('bounce');
    const upright=s.bones.has('legs');
    p.form=upright ? 'upright' : 'torso';
    p.r=upright ? TUNE.uprightR : TUNE.torsoR;
    p.teleport(0,p.r,0,0); p.grounded=true;
    this.actor.heading=this.actor.rb=this.actor.visRoll=this.actor.lastRoll=this.actor.idleT=0;
    this.actor.lastForm='';
    s.card=fit && cue.action===0 && cue.part>0 ? {boneId:id,t:0} : null;
    s.mode=s.card ? 'card' : 'play';
    if(s.card) this.sfx('fit_'+id);
  }

  private move(cue:RehearsalCue) {
    const s=this.state, p=s.player;
    if(s.card) {
      s.card.t+=step;
      if(s.card.t>=1.4) {s.mode='play';s.card=null;}
      return;
    }
    const id=REHEARSAL[cue.part], action=cue.action;
    const i=this.beat++, input=emptyInput();
    // The same input path as live play. Give him time to inspect the new
    // part before the first take, and enough rest for subsequent business.
    const n=action===0 ? i-193 : i;
    if(action!==1 && action!==4 && n>=0) {
      const t=n%552, rev=action===0 && id==='lumbar';
      const jump=action===3 || (action===0 && (id==='wing'|| id==='legs'||id==='spare_rib'||id==='ribcage'));
      if(t<146) {
        const angle=action===0 && id==='skull' && t>66 ? Math.PI : .98*Math.sin(t*.065);
        input.mx=Math.sin(angle); input.mz=Math.cos(angle);
      }
      if(rev && t<43) input.charge=true;
      if(jump) {
        input.jump=t===36 || (id==='wing' && t===65);
        input.jumpHeld=(t>=36 && t<48) || (id==='wing' && t>=65 && t<114);
        input.charge=t>54 && t<85 && id!=='wing';
      }
      if(id==='kissmark' && t===43 && action===0) {p.heartCd=HEART_COOLDOWN;this.sfx('heart');}
      if(t>=146 && t<157) input.charge=true;
      if(t>=175 && t<=209) p.yaw-=wrapAngle(p.yaw)*.16;
      if(t===225) {
        // The turntable returns to its mark between takes.
        p.teleport(0,p.r,0,p.yaw);
        p.grounded=true;
      }
    }
    p.step(step,input,this.ground,this.sfx);
  }

  update(cue:RehearsalCue,dt:number,aspect:number) {
    if(cue.take!==this.take) this.reset(cue,true);
    this.elapsed+=dt;
    this.acc+=dt;
    while(this.acc>=step) {this.move(cue);this.acc-=step;}
    const s=this.state,p=s.player, view=this.actor;
    view.update(s,dt,this.acc/step,this.elapsed);
    const upright=p.form==='upright', wide=aspect>=1.2 && window.innerWidth>=590;
    const angle=[.58,Math.PI/2,Math.PI,0][cue.view];
    this.yaw+=wrapAngle(angle-this.yaw)*(this.reduced?.matches ? 1 : 1-Math.exp(-9*dt));
    this.rig.rotation.y=this.yaw;
    const r=view.root.position;
    this.rig.position.set(-r.x,0,-r.z).applyQuaternion(this.rig.quaternion);
    this.shadow.update(view.root,.007,r.y-p.r,this.up,this.light,dt,true);
    const cam=this.camera, air=Math.max(0,r.y-p.r);
    const height=(upright ? 1.14 : .55)+air*.76;
    const fullSpan=(upright ? 3.95 : 2.16)+air*.74;
    const span=wide ? Math.max(fullSpan,s.bones.has('wing') ? 6.5/aspect : 0)
      : Math.max(fullSpan*2.22,(s.bones.has('wing') ? 3.92 : 2.04)/aspect);
    const dist=span/(2*Math.tan(Math.PI/10));
    cam.position.set(0,height+dist*.128,dist);
    cam.lookAt(0,height,0);
    cam.setViewOffset(aspect,1,wide ? .22*aspect : 0,wide ? -.052 : .214,aspect,1);
    this.audio.loops(dt,{bones:s.bones,charging:p.charging,charge:p.charge,gliding:p.gliding,
      rolling:!upright && p.grounded && p.speedH()>1.7 ? p.rollPhase : undefined,rail:false,railSpeed:0});
  }

  leave() { this.take=-1; }
}
