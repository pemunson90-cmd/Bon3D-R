import * as THREE from 'three/webgpu';
import type { PlayerView } from './characters';
import type { Game } from '../sim/game';

const rows = 24;
const lead = new THREE.Vector3(), side = new THREE.Vector3();

// Two tapering strips, sampled from the last fraction of a second of actual
// travel. The wrist can fold, bank or flap while the shed air stays behind.
export class Slipstream {
  private reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  private pos = new THREE.BufferAttribute(new Float32Array(rows*4*3),3).setUsage(THREE.DynamicDrawUsage);
  private samples = Array.from({length:rows},()=>({
    at:-10, left:new THREE.Vector3(), right:new THREE.Vector3()
  }));
  private time=0;
  private mode=0;
  readonly mesh: THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>;
  constructor() {
    const geometry=new THREE.BufferGeometry();
    const index:number[]=[];
    for(let i=0;i<rows-1;i++) for(const j of [4*i,4*i+2]) {
      index.push(j,j+1,j+4,j+1,j+4,j+5);
    }
    geometry.setAttribute('position',this.pos);
    geometry.setIndex(index);
    this.mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({
      color:0xfff6ca,transparent:true,opacity:.5,depthWrite:false,side:THREE.DoubleSide
    }));
    this.mesh.frustumCulled=false;
    this.mesh.visible=false;
    this.mesh.material.forceSinglePass=true;
  }

  update(g: Game, view: PlayerView, dt: number, enabled: boolean) {
    const p=g.player, speed=p.speedH();
    const fly=p.gliding && view.wings[0].root.visible;
    const spin=p.form==='torso' && (p.boostT>0 || speed>5.7) && speed>3;
    const mode=enabled && !this.reduced?.matches && g.mode==='play' && g.deadT<=0 &&
      !p.diveState && view.root.visible ? fly ? 2 : spin ? 1 : 0 : 0;
    const mesh=this.mesh, history=this.samples;
    if(!mode) { mesh.visible=false; this.mode=0; return; }
    if(dt<=0) return;
    this.time+=dt;
    if(mode!==this.mode || history[0].left.distanceToSquared(view.root.position)>16) {
      for (const h of history) h.at=-10;
      this.mode=mode;
    }
    // Keep a moving end even on 120 Hz displays.
    if(this.time-history[1].at>=1/48) history.unshift(history.pop()!);
    const head=history[0];
    head.at=this.time;
    if(fly) {
      for(const wing of view.wings) {
        const point=wing.side<0 ? head.left : head.right;
        wing.fore.localToWorld(point.set(1,0,-.06));
      }
    } else {
      lead.copy(view.root.position);
      side.set(p.vel.z,0,-p.vel.x).normalize();
      lead.y-=.036;
      head.left.copy(lead).addScaledVector(side,-.24);
      head.right.copy(lead).addScaledVector(side,.24);
    }
    const boosted=!fly && p.boostT>0;
    const ageLimit=fly ? .31 : boosted ? .195 : .12;
    const strength=fly ? .024 : boosted ? .042 : .018;
    mesh.material.color.setHex(fly ? 0xcdf0ff : boosted ? 0xffd071 : 0xfff6cf);
    mesh.material.opacity=fly || boosted ? .55 : .33;
    let count=0;
    for(const h of history) {
      const t=(this.time-h.at)/ageLimit;
      if(t>=1) break;
      const r=strength*(1-t*t);
      const drift=fly ? -.15*t*t : .095*t;
      for(let j=0;j<2;j++) {
        const a=j ? h.right : h.left, k=count*4+j*2;
        this.pos.setXYZ(k,a.x,a.y+drift+r,a.z);
        this.pos.setXYZ(k+1,a.x,a.y+drift-r,a.z);
      }
      count++;
    }
    mesh.visible=count>1;
    mesh.geometry.setDrawRange(0,Math.max(0,count-1)*12);
    this.pos.needsUpdate=true;
  }
}
