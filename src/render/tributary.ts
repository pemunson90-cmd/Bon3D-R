import * as THREE from 'three/webgpu';
import { at, box, cyl, merge, paint, sph } from './geo';
import { CITY_WALK, SITES, TREE_WALK } from '../sim/tributary';
import type { Game } from '../sim/game';

function bough(points: number[][], radius: number, top: number, underside: number) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x,y,z]) => new THREE.Vector3(x,y,z)));
  return paint(new THREE.TubeGeometry(curve, points.length * 3, radius, 7, false), top, underside);
}

export function tributaryProp(type: string) {
  switch (type) {
    case 'tributary_tree': {
      const parts = [at(cyl(.54,.85,3.8,9,0x735447),0,1.9,0)];
      for (let i=0; i<6; i++) {
        const a = i*2.4, x=Math.cos(a), z=Math.sin(a);
        parts.push(at(cyl(.13,.31,1.9,7,0x75624b), x*.8,3.3+i*.17,z*.8,0,-a,-.72),
          at(sph(1.45, i%2 ? 0x6d8558 : 0x446b57),x*1.26,4.2+i*.22,z*1.26,0,a,0,1.3,.64,1),
          bough([[x*.4,2.2,z*.4],[x*.5,.85,z*.55],[x, .25,z],[x*1.5,.03,z*1.3]],.21,0x9b805f,0x574536),
          at(sph(.34,0x8e795c),x*1.25,.12,z*1.1,0,-a,0,1.5,.5,.50));
      }
      return parts;
    }
    case 'tributary_shelf':
      return [at(cyl(.42,.65,1.4,9,0x77584d),0,.7,0),
        ...[0,1,2].map(i=>at(sph(.69,0xd59972),Math.cos(i*2)*.34,.58+i*.32,Math.sin(i*2)*.34,0,i,0,1,.28,.73))];
    case 'tributary_quay_bed':
      return [at(box(2.3,.09,2.1,0x463727),0,.18,0),
        ...[-1,1].flatMap(k=>[at(box(2.45,.28,.16,0x9c8965),0,.14,k*1.03),
          at(box(.16,.28,1.95,0x9c8965),k*1.14,.14,0)]),
        at(box(.12,.02,.8,0x241e1b),-.3,.23,.35,0,.65)];
    case 'tributary_bed':
      return [at(sph(1.25,0x463727),0,.06,0,0,0,0,1,.13,.7),
        ...[-1,1].map(k=>at(box(2.1,.14,.10,0x9c8965),0,.12,k*.64))];
    case 'tributary_gate':
      return [at(box(.28,2,.35,0x9f7955),-.76,1,0),at(box(.28,2,.35,0x9f7955),.76,1,0),
        at(box(1.9,.28,.39,0x805b47),0,1.84,0),at(cyl(.065,.065,1.2,8,0xb69a72),0,1.55,0),
        at(box(.7,.12,.2,0xd3b281),0,2.16,0)];
    case 'tributary_stream':
      return [box(17.8,.03,47.96,0x427478), ...Array.from({length:43},(_,i)=>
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
      // Other regions own the visible decks matching their own walk colliders.
      if (flag !== TREE_WALK && flag !== CITY_WALK) continue;
      const parts: THREE.BufferGeometry[] = [];
      for (let rib = -3; rib <= 3; rib++) {
        const points = Array.from({length: 11}, (_, i) => {
          const t = i / 10, twist = Math.sin(t * Math.PI * 3 + rib * .8);
          return [rib * (col.h.x - .3) / 3 + Math.sin(t * Math.PI) * twist * .16,
            -.18 + .075 * Math.cos(t * Math.PI * 3 + rib), (2 * t - 1) * col.h.z];
        });
        parts.push(bough(points, .35, rib % 2 ? 0xa78b69 : 0x8a7655, 0x493e34));
      }
      for (let side = -1; side <= 1; side += 2) {
        const points = Array.from({length:9},(_,i)=>[
          side*(col.h.x - .03 + .28*Math.sin(i*1.6)), -.28 + .22*Math.cos(i*1.6), (i/4-1)*col.h.z]);
        parts.push(bough(points,.13,0x758549,0x4e5035));
      }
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
    const furrow = [[317.6,-180],[313,-180],[312.6,-177],[310.7,-173],[311,-168]];
    for (let i = 1; i < furrow.length; i++) {
      const [x0,z0] = furrow[i-1], [x1,z1] = furrow[i], dx=x1-x0, dz=z1-z0;
      const length = Math.hypot(dx,dz), center = {x:(x0+x1)/2,y:.032,z:(z0+z1)/2};
      const pieces = [box(.49,.034,length+.1,0x574b3b),
        ...[-.3,.3].map(x=>at(box(.10,.11,length+.12,0x877155),x,.035,0))];
      add(pieces,center,()=>true).rotation.y = Math.atan2(dx,dz);
      add([box(.46,.025,length+.06,0x87c4b6)],{...center,y:.069},f=>f.has('wood_water')).rotation.y = Math.atan2(dx,dz);
    }
    add([box(1.24,.75,.23,0x8b684e)],{x:313,y:.53,z:-180},f=>!f.has('wood_water'));
  }
  update(flags:Set<string>) {
    for (const {mesh,shown} of this.objects) mesh.visible=shown(flags);
  }
}
