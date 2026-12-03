import * as THREE from 'three/webgpu';
import {at,sph,box,merge} from './geo';
export function finalSkull(mat:THREE.Material){
  const group=new THREE.Group(),ivory=0xf0e6c9,dark=0x201d28;
  group.add(new THREE.Mesh(merge([at(sph(.3,ivory),0,.07,0,0,0,0,1,1.07,.88),at(box(.38,.15,.17,ivory),0,-.12,.15),...[-1,1].map(s=>at(sph(.087,dark),s*.115,.06,.224)),at(box(.075,.09,.03,dark),0,-.05,.25),at(box(.16,.055,.08,ivory),-.13,.17,.23,0,0,-.12),at(box(.16,.055,.08,ivory),.13,.17,.23,0,0,.12)]),mat));
  const jaw=new THREE.Group();jaw.name='jaw';jaw.position.set(0,-.13,.01);
  jaw.add(new THREE.Mesh(merge([at(box(.32,.085,.21,ivory),0,-.075,.09),...[-.12,-.06,0,.06,.12].map(x=>at(box(.04,.06,.06,ivory),x,-.02,.19))]),mat));group.add(jaw);return group;
}
