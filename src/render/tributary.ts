import * as THREE from 'three/webgpu';
import { at, box, cyl, merge, sph } from './geo';
import { CITY_WALK, SITES, TREE_WALK } from '../sim/tributary';
import type { Game } from '../sim/game';

export function tributaryProp(type: string) {
  switch (type) {
    case 'tributary_tree': {
      const parts = [at(cyl(.54,.85,3.8,9,0x735447),0,1.9,0)];
      for (let i=0; i<6; i++) {
        const a = i*2.4, x=Math.cos(a), z=Math.sin(a);
        parts.push(at(cyl(.13,.31,1.9,7,0x75624b), x*.8,3.3+i*.17,z*.8,0,-a,-.72),
          at(sph(1.45, i%2 ? 0x6d8558 : 0x446b57),x*1.26,4.2+i*.22,z*1.26,0,a,0,1.3,.64,1),
          at(sph(.64,0x867756),x*.67,.15,z*.67,0,-a,0,1.4,.4,.48));
      }
      return parts;
    }
    case 'tributary_shelf':
      return [at(cyl(.42,.65,1.4,9,0x77584d),0,.7,0),
        ...[0,1,2].map(i=>at(sph(.69,0xd59972),Math.cos(i*2)*.34,.58+i*.32,Math.sin(i*2)*.34,0,i,0,1,.28,.73))];
    case 'tributary_bed':
      return [at(sph(1.25,0x463727),0,.06,0,0,0,0,1,.13,.7),
        ...[-1,1].map(k=>at(box(2.1,.14,.10,0x9c8965),0,.12,k*.64))];
    case 'tributary_gate':
      return [at(box(.28,2,.35,0x9f7955),-.76,1,0),at(box(.28,2,.35,0x9f7955),.76,1,0),
        at(box(1.9,.28,.39,0x805b47),0,1.84,0),at(cyl(.065,.065,1.2,8,0xb69a72),0,1.55,0),
        at(box(.7,.12,.2,0xd3b281),0,2.16,0)];
    case 'tributary_stream':
      return [box(14.98,.03,34.96,0x427478), ...Array.from({length:43},(_,i)=>
        at(box(.12,.02,1.3+(i%4)*.37, i%3 ? 0x69949c : 0x95b4aa),Math.sin(i*2.4)*6.6,.028,-16+i*.75,0,Math.cos(i)*.26))];
  }
}

// Colliders supply each walk's length, slope, width and location to the visible boughs.
export class TributaryView {
  readonly group = new THREE.Group();
  private objects: { mesh: THREE.Object3D; shown: (flags: Set<string>) => boolean }[] = [];

  constructor(game: Game) {
    const mat = new THREE.MeshBasicMaterial({vertexColors:true});
    const add = (parts: THREE.BufferGeometry[], pos: {x:number;y:number;z:number}, shown: (flags:Set<string>)=>boolean) => {
      const mesh = new THREE.Mesh(merge(parts),mat);
      mesh.position.copy(pos); this.group.add(mesh); this.objects.push({mesh,shown}); return mesh;
    };
    for (const {flag,col} of game.level.rootWalks) {
      const parts = [box(col.h.x*2,.23,col.h.z*2,0x927452)];
      for (let i=-2;i<=2;i++) parts.push(at(cyl(.26,.32,col.h.z*2,7,i%2 ? 0xb79966 : 0x9c845c),i*col.h.x*.39,-.11,0,Math.PI/2));
      for (let k=1;k<12;k++) {
        const side=k%2 ? 1:-1, z=(k/12*2-1)*col.h.z;
        parts.push(at(sph(.31,0x97b865),side*(col.h.x+.08),.08,z,0,side*.65,0,1.9,.28,.66));
      }
      const root=add(parts,col.c,flags=>flags.has(flag));
      root.rotation.set(col.pitch,col.yaw,0,'YXZ');
    }
    const seed = (x:number,y:number,z:number,shown:(f:Set<string>)=>boolean) =>
      add([at(sph(.32,0xf4c465),0,0,0,0,0,.2,.75,1.35,.73),
        at(sph(.22,0x95be6a),.19,.33,0,0,0,.58,1.35,.42,.64)],{x,y,z},shown);
    seed(SITES.shelf.x,1.45,SITES.shelf.z,f=>!f.has('wood_seed'));
    seed(SITES.crown.x,4.3,SITES.crown.z,f=>f.has(TREE_WALK)&&!f.has('wood_crown'));
    for (const [place,flag] of [[SITES.bed,'wood_planted'],[SITES.quay,CITY_WALK]] as const) {
      add([at(cyl(.06,.11,.67,6,0xa3b569),0,.35,0),...[-1,1].map(s=>at(sph(.3,0xb6d07d),s*.24,.49,0,0,0,s*.55,1.25,.38,.77))],place,f=>f.has(flag));
    }
    add([box(.65,.025,11.9,0x8bd2be)],{x:312,y:.07,z:-174},f=>f.has('wood_water'));
    const gate=add([box(1.24,.75,.23,0x8b684e)],{x:313,y:.53,z:-180},f=>!f.has('wood_water'));
    gate.rotation.y = 0;
  }
  update(flags:Set<string>) {
    for (const {mesh,shown} of this.objects) mesh.visible=shown(flags);
  }
}
