import * as THREE from 'three/webgpu';
import { at, box, cyl, sph, merge } from './geo';
import { AIRFLOW, FAN, INSPECTION_POINTS, BELTS, CLUTCH, FREIGHT, ROTOR, SERVICE, SERVICE_CATCH, SOCKET, PRESS, WINCH } from '../sim/industrial';
import type { Game } from '../sim/game';
import { playerCameraOpacity } from './characters';

export class IndustrialView {
  readonly group = new THREE.Group();
  private treads: { mesh: THREE.Mesh; belt: typeof BELTS[number]; offset: number }[] = [];
  private socket: THREE.Mesh;
  private part: THREE.Mesh;
  private fitted: THREE.Mesh;
  private coupling: THREE.Mesh;
  private catchHandle: THREE.Mesh;
  private fan = new THREE.Group();
  private airVanes: THREE.Group[] = [];
  constructor() {
    const mat = new THREE.MeshBasicMaterial({vertexColors:true});
    for (const belt of BELTS) {
      const length = belt.x1-belt.x0;
      for (let offset=0;offset<length;offset+=1) {
        const mesh = new THREE.Mesh(merge([box(.13,.026,belt.z1-belt.z0-.35,0xd9c48c),
          at(box(.5,.028,.12,0xefe1ad),.16,0,.24,0,-.7), at(box(.5,.028,.12,0xefe1ad),.16,0,-.24,0,.7)]),mat);
        mesh.position.y=belt.y+.022; mesh.position.z=(belt.z0+belt.z1)/2;
        if (belt.speed<0) mesh.rotation.y=Math.PI;
        this.group.add(mesh); this.treads.push({mesh,belt,offset});
      }
    }
    const ring = (radius:number) => new THREE.Mesh(new THREE.TorusGeometry(radius,.12,6,16),new THREE.MeshBasicMaterial({color:0xf5c367}));
    this.socket=ring(.85); this.socket.rotation.x=Math.PI/2; this.socket.position.set(SOCKET.x,.12,SOCKET.z);
    this.part=ring(.5); this.part.position.set(PRESS.x,5.15,PRESS.z);
    this.fitted=ring(.35); this.fitted.rotation.x=Math.PI/2;
    this.catchHandle = new THREE.Mesh(merge([box(.15,.6,.15,0xefc272),at(box(.15,.12,.55,0xefc272),0,.3,0)]),mat);
    this.catchHandle.position.set(SERVICE_CATCH.x,.5,SERVICE_CATCH.z);
    this.coupling = new THREE.Mesh(merge([cyl(.35,.35,.5,10,0xf5c367),at(box(1.2,.18,.18,0xd9c48c),0,.3,0)]),mat);
    this.coupling.position.set(WINCH.x + 1.5, 1.2, WINCH.z);
    this.group.add(this.socket,this.part,this.fitted,this.coupling,this.catchHandle);
    const rim = ring(2.5); rim.rotation.x=Math.PI/2; rim.position.set(FAN.x,FAN.y+.04,FAN.z);
    this.fan.position.set(FAN.x,FAN.y+.035,FAN.z);
    for(let i=0;i<5;i++) {
      const blade=new THREE.Mesh(box(2.2,.025,.7,0x97adae),mat);
      const a=i*Math.PI*2/5;
      blade.position.set(Math.cos(a)*1.15,0,Math.sin(a)*1.15);blade.rotation.y=-a;
      this.fan.add(blade);
    }
    this.group.add(rim,this.fan);
    for(let i=-2;i<=2;i++) {
      const grate=new THREE.Mesh(box(4.6,.04,.07,0x5c6768),mat);
      grate.position.set(FAN.x,FAN.y+.075,FAN.z+i*.7);this.group.add(grate);
    }
    // Permanent inspection frames preview the later flight, outside the target radius.
    for (const [i,p] of INSPECTION_POINTS.entries()) {
      const frame = new THREE.Mesh(new THREE.TorusGeometry(1.85,.14,6,24),new THREE.MeshBasicMaterial({color:0xe5e8cf}));
      frame.position.set(p.x,p.y,p.z);
      const previous=i===0 ? {x:631,z:29} : INSPECTION_POINTS[i-1];
      frame.rotation.y=Math.atan2(p.x-previous.x,p.z-previous.z);
      this.group.add(frame);
      // Dark ground projections locate each suspended gauge without adding a platform.
      const shadow=new THREE.Mesh(new THREE.RingGeometry(1.65,1.95,24),new THREE.MeshBasicMaterial({color:0x252b30,side:THREE.DoubleSide}));
      shadow.rotation.x=-Math.PI/2;shadow.position.set(p.x,-2.97,p.z);this.group.add(shadow);
    }
    // Paired fabric vanes flank the ascent, leaving the flight and camera corridor open.
    for (const x of [615.8,622.2]) for (const [i,z] of [21,25,29].entries()) {
      const y=-2.8+i*2.6;
      const support=new THREE.Mesh(cyl(.045,.045,y+3,6,0x53616a),mat);
      support.position.set(x,(y-3)/2,z);this.group.add(support);
      const pivot=new THREE.Group();pivot.position.set(x,y,z);
      const strap=new THREE.Mesh(merge([at(box(.24,1.5,.08,0xf0eee0),0,.75,0),at(box(.26,.26,.1,0x204b60),0,1.05,0)]),mat);
      pivot.add(strap);this.group.add(pivot);this.airVanes.push(pivot);
    }
    for (const x of [616.5,621.5]) {
      const lip=new THREE.Mesh(merge([box(.35,.035,2.3,0xf0eee0),at(box(.7,.04,.28,0x204b60),0,0,.65)]),mat);
      lip.position.set(x,4.205,30);this.group.add(lip);
    }
    // Replacement limbs hang well above the walkable catch floor. No imported assets or new characters.
    for (const [i,x] of [614,621,628].entries()) {
      const limb = new THREE.Mesh(merge([
        at(cyl(.045,.045,2.5,5,0x897c65),0,2.75,0),
        at(cyl(.16,.23,1.6,7,0xc9c5ad),0,.6,0,0,0,.17*(i-1)),
        at(sph(.3,0xdbcfa9),0,1.5,0),at(sph(.3,0xdbcfa9),0,-.3,0),
        at(cyl(.12,.2,1.3,7,0xbfc6bd),.2,-1.05,0,0,0,-.25),
        at(box(.6,.24,1.1,0xbfc6bd),.35,-1.75,.3),
      ]),mat);
      limb.position.set(x,8,21); this.group.add(limb);
    }
  }
  update(game:Game,time:number) {
    this.airVanes.forEach((v,i)=>{v.rotation.x=game.flags.has(AIRFLOW) ? .18*Math.sin(game.time*7+i) : Math.PI*.42;});
    this.fan.rotation.y=game.flags.has(AIRFLOW) ? game.time*4 : 0;
    for (const {mesh,belt,offset} of this.treads) {
      const length=belt.x1-belt.x0;
      mesh.position.x=belt.x0+((offset+game.time*belt.speed)%length+length)%length;
    }
    this.socket.position.y=game.flags.has(ROTOR) ? .04 : .12;
    this.socket.rotation.z=game.flags.has(ROTOR) ? time*2 : 0;
    this.part.visible=!game.flags.has(CLUTCH); this.part.rotation.y=time;
    this.fitted.visible=game.flags.has(CLUTCH);
    this.fitted.position.set(game.player.pos.x,game.player.pos.y+(game.player.form==='upright'?.95:.1),game.player.pos.z);
    this.coupling.visible=game.flags.has(FREIGHT);
    this.catchHandle.rotation.x=game.flags.has(SERVICE) ? Math.PI/2 : 0;
  }
  followPlayer(root: THREE.Object3D, game: Game, cameraDistance: number) {
    this.fitted.position.copy(root.position);
    this.fitted.position.y += game.player.form==='upright' ? .95 : .1;
    this.fitted.visible=game.flags.has(CLUTCH) && root.visible && !game.cart.riding;
    const material=this.fitted.material as THREE.MeshBasicMaterial;
    material.alphaHash=true;
    material.opacity=playerCameraOpacity(cameraDistance,game.player.form==='upright');
  }
}
