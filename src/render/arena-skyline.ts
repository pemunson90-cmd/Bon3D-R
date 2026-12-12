import * as THREE from 'three/webgpu';
import { at, box, cyl, cone, merge, sph, torus } from './geo';

// The same five buildings beyond the arena, down to their original footprints.
// Apply each window to the wall's local face before positioning the tower.
export function arenaSkyline() {
  const blocks: THREE.BufferGeometry[] = [];
  const ink = 0x201931, slate = 0x554263, copper = 0x9f695f;
  const tower = (x: number, z: number, w: number, h: number, index: number) => {
    const top = h - 20, r = w / 2;
    const pieces = [at(box(w, h, w, index % 2 ? 0x493654 : 0x403854, 0x201d36), 0, h/2 - 20)];
    const skirt = (width: number, y: number, c: number) =>
      pieces.push(at(box(width, .64, width, c, ink), 0, y));
    skirt(w + 1.6, top, copper);
    skirt(w + .8, top - 1.1, slate);
    for (let a = 0; a < 4; a++) {
      const face: THREE.BufferGeometry[] = [];
      // The clock's hands end in paired knuckles. Its quarter hours are missing teeth.
      const clock = !index && a !== 3;
      if (clock) {
        const cy = top - 8, brass = 0xf4bf70;
        face.push(at(cyl(5.7,5.7,.65,24,0xfbd687,0xa36645),0,cy,.22,Math.PI/2),
          at(torus(5.68,.48,ink,2*Math.PI,5,24),0,cy,.57),
          at(torus(4.2,.14,copper,2*Math.PI,4,24),0,cy,.58));
        for (let k = 0; k < 12; k++) {
          const t = k*Math.PI/6;
          face.push(at(box(k%3 ? .28 : .72,k%3 ? .52 : .96,.15,ink),4.78*Math.sin(t),cy+4.78*Math.cos(t),.62,0,0,-t));
        }
        for (const [angle,length] of [[-1.03,2.8],[.64,3.8]]) {
          const hand = [at(box(.48,length,.18,ink),0,length/2)];
          for (const side of [-1,1]) hand.push(at(sph(.34,ink,ink,5,4),side*.23,length));
          face.push(at(merge(hand),0,cy,.8,0,0,angle));
        }
        face.push(at(sph(.57,ink),0,cy,.96),at(sph(.24,brass),0,cy,1.41));
      }
      for (let y=top-(clock ? 18 : 5), story=0; y>3; y-=6.2, story++) {
        const count = w>=12 ? 3 : 2;
        for (let i=0;i<count;i++) {
          const sx = (i-(count-1)/2)*w/(count+1);
          const lit = (a*3+13*i+story*7+index*5)%11;
          const c = lit < 3 ? 0xffc46e : lit === 4 ? 0xbd7059 : 0x1c1b32;
          face.push(at(box(1.55,3.36,.21,ink),sx,y,.05),
            at(box(1.1,2.7,.24,c),sx,y,.12),
            at(cone(.83,1,4,c),sx,y+1.66,.1,0,Math.PI/4,0,1,1,.22),
            at(box(2,.34,.54,slate),sx,y-1.65,.11));
          if (lit<3) face.push(at(box(1.32,.22,.16,ink),sx,y+.35,.28));
        }
        if (!(story%2)) face.push(at(box(w,.41,.66,slate),0,y-2.32,.09));
      }
      face.push(at(box(.95,h,.97,slate,ink),-r+.25,h/2-20));
      const yaw=a*Math.PI/2;
      pieces.push(at(merge(face),Math.sin(yaw)*r,0,Math.cos(yaw)*r,0,yaw));
    }
    // A lead skirt, a steep second pitch and a pin at the very top.
    const pitch=w*(index===3 ? .77 : 1.32);
    pieces.push(at(cyl(w*.48,w*.83,w*.33,4,ink,0x69435a),0,top+.165*w,0,0,Math.PI/4),
      at(cone(w*.51,pitch,4,0x684158,ink),0,top+.33*w+pitch*.5,0,0,Math.PI/4),
      at(cyl(.08,.3,6,6,copper,ink),0,top+.33*w+pitch+1),
      at(sph(.68,copper),0,top+.33*w+pitch+.5));
    for (const side of [-1,1]) for (const end of [-1,1]) {
      const tx=r*side, tz=r*end;
      pieces.push(at(cyl(1.12,.85,6,6,slate,ink),tx,top+.7,tz),
        at(cone(1.5,4.6,6,copper,ink),tx,top+6,tz));
    }
    blocks.push(at(merge(pieces),x,0,z));
  };
  tower(-250,10,16,70,0); tower(-262,40,12,50,1); tower(-240,-24,12,56,2);
  tower(-270,-10,20,40,3); tower(-255,70,9,36,4);
  blocks.push(at(box(30,28,110,0x332b48,0x181c31),-258,-6,20));
  // The ribs of the viaduct emerge through the fog below the battlements.
  for (let i=0;i<9;i++) {
    const z=-29+i*12;
    blocks.push(at(torus(5.7,1.05,0x574667,Math.PI,5,12),-242.7,1,z,0,Math.PI/2),
      at(box(2.3,18,2,slate,ink),-242.5,-7,z+5.9),
      at(box(2.4,1.1,12,slate),-242.6,8,z));
    for (let k=0;k<4;k++) blocks.push(at(box(1.7,1.38,1.7,slate),-242.6,9,z+3*k-4.5));
  }
  for (const [x,z,r] of [[-300,150,80],[-320,-140,100],[-230,-230,70],[-210,230,60]]) {
    blocks.push(at(cone(r,r*1.1,6,0x655073,0x222641),x,r*.55-25,z));
  }
  return new THREE.Mesh(merge(blocks),new THREE.MeshBasicMaterial({vertexColors:true,fog:false}));
}
