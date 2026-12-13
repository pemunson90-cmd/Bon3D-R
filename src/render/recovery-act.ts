import * as THREE from 'three/webgpu';
import { at, merge, paint, sph } from './geo';
import { tube } from './model';
import { GB_CLAIM } from '../sim/great-beyond-finale';
import { smooth } from '../sim/math';
import type { PlayerView } from './characters';
import type { BonState } from './bon-state';

// Old bone with a brass repair band under the lowest pair of ribs.
export function spareRibMesh(material: THREE.Material) {
  const parts: THREE.BufferGeometry[] = [];
  for (const s of [-1,1]) {
    const pts = [];
    for (let i=0; i<=10; i++) {
      const a=i*.28;
      pts.push([s*.285*Math.sin(a),-.243-.074*Math.sin(a),-.219*Math.cos(a)]);
    }
    parts.push(paint(tube(pts,[.037,.036,.039,.025],7,3),0xffe6b8,0x8f6c55));
    for (const i of [1,7]) {
      const [x,y,z]=pts[i];
      parts.push(at(sph(.052,0xffcc66,0x96442c),x,y,z));
    }
  }
  return new THREE.Mesh(merge(parts),material);
}

const beat = (t:number, at:number, width:number) => {
  const phase = (t-at)/width;
  return phase<=0 || phase>=1 ? 0 : Math.sin(Math.PI*phase)**2;
};

export class RecoveryAct {
  private reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  // The last rendered frame becomes the starting pose for a form switch.
  // Restore the underlying rig first, including when the card closed early.
  private joints: {part:THREE.Object3D; pos:THREE.Vector3; rot:THREE.Quaternion; scale:THREE.Vector3}[]=[];
  private used=0;
  private repairTime=1;
  private inventory?: BonState['collected'];
  private fitted=false;

  clear() {
    while (this.used) {
      const {part,pos,rot,scale}=this.joints[--this.used];
      part.position.copy(pos);
      part.quaternion.copy(rot);
      part.scale.copy(scale);
    }
  }
  private save(part:THREE.Object3D) {
    const entry=this.joints[this.used++] ?? {part,pos:new THREE.Vector3(),rot:new THREE.Quaternion(),scale:new THREE.Vector3()};
    entry.part=part;
    entry.pos.copy(part.position); entry.rot.copy(part.quaternion); entry.scale.copy(part.scale);
    this.joints[this.used-1]=entry;
    return part;
  }

  private fitRib(view:PlayerView,t:number) {
    const repair=this.save(view.spareRib);
    const loose=1-smooth((t-.04)/.34);
    repair.position.x+=.71*loose;
    repair.rotation.z+=.91*loose;
    repair.scale.x*=1+.26*beat(t,.49,.29);
  }

  update(view:PlayerView, g:BonState, dt:number) {
    const p=g.player;
    view.spareRib.visible=p.caps.has('spare_rib');
    view.spareRib.position.y=.045*p.motion.landing;
    view.spareRib.scale.setScalar(1+.075*p.motion.landing);
    // A cellar pickup is seamless. Keep the player in control during the fit
    // and skip its entrance when resuming an already repaired save.
    if(this.inventory!==g.collected) {
      this.inventory=g.collected;
      this.repairTime=1;
    } else if(view.spareRib.visible && !this.fitted) this.repairTime=0;
    this.fitted=view.spareRib.visible;
    if(this.repairTime<1 && !g.card) {
      this.repairTime+=dt;
      if(!this.reduced?.matches) this.fitRib(view,this.repairTime);
    }
    if (!g.card || g.mode!=='card' || dt<=0 || this.reduced?.matches) return;
    const {boneId,t}=g.card;
    if (t>1.45) return;
    const loose=1-smooth((t-.04)/.34);
    const click=beat(t,.318,.165), echo=beat(t,.49,.29);
    const chest=this.save(view.torso), hip=this.save(view.pelvis);
    chest.position.y+=.073*echo-.095*click;
    chest.rotation.z+=.066*echo-.083*click;
    chest.scale.y*=1-.1*click;
    hip.rotation.x+=.12*click;
    switch(boneId) {
      case 'spare_rib': {
        this.fitRib(view,t);
        break;
      }
      case 'lumbar': {
        // The gap opens, three discs drop in and the bottom one needs a second try.
        const spine=this.save(view.lumbar);
        const snag=beat(t,.59,.19);
        chest.position.y+=.18*loose+.07*snag;
        spine.position.set(.64*loose,.34*loose+.08*snag,.38*loose);
        spine.rotation.z=loose*1.62;
        spine.scale.y*=1+loose+echo*.52;
        chest.rotation.x+=.32*snag-.23*echo;
        break;
      }
      case 'sword': {
        const pivot=this.save(view.swordPivot);
        pivot.position.z+=.83*loose;
        pivot.rotation.y+=.41*loose-.37*echo;
        hip.rotation.y+=.5*echo-.32*beat(t,.76,.32);
        chest.rotation.y-=hip.rotation.y*.63;
        break;
      }
      case 'legs': {
        // Check left, then right. The unweighted knee rises, the planted foot stays put.
        if(p.form!=='upright') {
          this.save(view.bundle).rotation.z+=.59*echo;
          break;
        }
        for(const [i,leg] of view.legs.entries()) {
          const s=i ? -1 : 1;
          const lift=beat(t,.425+i*.31,.325);
          const joint=this.save(leg.hip);
          joint.position.x+=s*.49*loose;
          joint.rotation.z+=s*(loose*.67+lift*.19);
          joint.rotation.x-=lift*.87;
          this.save(leg.knee).rotation.x+=lift*1.37;
          this.save(leg.ankle).rotation.x-=lift*.53;
          chest.position.x-=s*.12*lift;
          chest.rotation.z+=s*.19*lift;
        }
        break;
      }
      case 'arms':
        for(const a of view.arms) {
          const hold=beat(t,a.side>0 ? .43 : .61,.5);
          const shoulder=this.save(a.shoulder);
          shoulder.position.x+=a.side*loose*.74;
          shoulder.rotation.z+=a.side*(loose*.75+hold*.61);
          this.save(a.elbow).rotation.x-=hold*.74;
          this.save(a.hand).rotation.z+=a.side*hold*.74;
          chest.rotation.y+=a.side*hold*.23;
        }
        break;
      case 'wing':
        for(const wing of view.wings) {
          const spread=beat(t,.34+(wing.side>0 ? .07 : 0),.5);
          const root=this.save(wing.root);
          root.position.y+=loose*.23;
          root.position.x+=wing.side*loose*.43;
          root.rotation.z+=wing.side*(.62*loose+.46*spread-.18*beat(t,.83,.36));
          this.save(wing.fore).rotation.z+=wing.side*(.53*loose-.35*spread);
        }
        break;
      case 'kissmark': {
        const skip=beat(t,.46,.21)+.8*beat(t,.69,.21);
        const lips=this.save(view.kiss);
        lips.position.z+=loose*.73;
        lips.position.y+=loose*.26;
        lips.scale.setScalar(1+loose*1.6+.8*skip);
        chest.rotation.x-=.19*skip;
        chest.scale.x*=1+.11*skip;
        break;
      }
      case 'skull': {
        // The finale already brings the skull from the ledge. Let that shot finish.
        const head=this.save(view.skull);
        if (!g.flags.has(GB_CLAIM)) {
          head.position.x-=.83*loose;
          head.position.y-=.33*loose;
          head.rotation.z-=.97*loose;
        }
        if (t < .64) break;
        head.rotation.y+=.49*beat(t,.64,.37)-.31*beat(t,.955,.39);
        const jaw=head.getObjectByName('jaw');
        if(jaw) this.save(jaw).rotation.x+=.43*beat(t,.65,.19)+.26*beat(t,.87,.24);
      }
    }
  }
}
