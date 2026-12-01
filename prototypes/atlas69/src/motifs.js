import * as THREE from '../vendor/three.webgpu.js';

// Original silhouettes for the atlas districts. Motif y is the base elevation.
// Static pieces are merged by material within each articulated group, reducing
// draw calls without removing the moving wheel, gear or orbital silhouette.
export function createMotif(spec, palette) {
  const root = new THREE.Group(), animations = [], materials = new Map();
  const primary = spec.color || palette.secondary, accent = palette.accent;
  const ink = '#29323b', ivory = '#eee0ba', brass = '#ba8755';
  function part(geometry, color, parent = root, x = 0, y = 0, z = 0) {
    let material = materials.get(color);
    if (!material) {
      material = new THREE.MeshLambertMaterial({ color, flatShading: true });
      materials.set(color, material);
    }
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z); parent.add(mesh); return mesh;
  }
  const box = (x, y, z, w, h, d, color, parent = root) => part(new THREE.BoxGeometry(w, h, d), color, parent, x, y, z);
  const cylinder = (x, y, z, r, h, color, parent = root, top = r, segments = 10) => part(new THREE.CylinderGeometry(top, r, h, segments), color, parent, x, y, z);
  const orb = (x, y, z, r, color, parent = root) => part(new THREE.IcosahedronGeometry(r, 0), color, parent, x, y, z);
  const ring = (x, y, z, r, tube, color, parent = root) => part(new THREE.TorusGeometry(r, tube, 5, 20), color, parent, x, y, z);
  function animated(parent, axis, speed, hideInactive = false) {
    animations.push({ obj: parent, axis, speed, base: parent.rotation[axis], activeFlag: spec.activeFlag, hideInactive });
  }
  function scroll(x, y, z, scale = 1, parent = root) {
    const s = new THREE.Group(); s.position.set(x,y,z);s.scale.setScalar(scale);parent.add(s);
    box(0, .6, 0, 1.25, 1.2, .08, ivory, s);
    for (const dy of [0, 1.2]) cylinder(0,dy,0,.14,1.45,primary,s).rotation.z=Math.PI/2;
    for (let i=0;i<4;i++) box(0,.3+i*.2,.047,.75-(i%2)*.22,.035,.015,'#876c48',s);
    return s;
  }
  function gear(parent, radius, teeth, color) {
    ring(0,0,0,radius*.72,radius*.18,color,parent);
    cylinder(0,0,0,radius*.25,.32,brass,parent).rotation.x=Math.PI/2;
    for(let i=0;i<teeth;i++){
      const a=i/teeth*Math.PI*2;
      const tooth=box(Math.cos(a)*radius,Math.sin(a)*radius,0,radius*.36,radius*.33,.4,color,parent);
      tooth.rotation.z=a;
    }
    for(let i=0;i<3;i++)box(0,0,0,radius*1.5,radius*.12,.18,brass,parent).rotation.z=i*Math.PI/3;
  }
  switch(spec.motif) {
    case 'papyrus': {
      cylinder(0,.18,0,1.25,.36,primary);
      const s=scroll(0,.5,0,1.9);s.rotation.z=-.09;
      cylinder(-1.05,1.1,.05,.06,1.8,'#718658');
      for(let i=0;i<5;i++){
        const leaf=box(-1.05,2.0,.05,.07,.75,.12,'#718658');leaf.rotation.z=(i-2)*.24;
      }
      break;
    }
    case 'sarcophagus': {
      box(0,.16,0,1.8,.32,1.25,brass);
      cylinder(0,1.85,0,.75,3.35,primary,root,.6,6).scale.z=.7;
      orb(0,3.18,.25,.55,ivory).scale.set(1,1.1,.45);
      for(let i=0;i<6;i++)box(0,.65+i*.39,.55,1.05,.1,.08,ivory);
      box(0,2.13,.6,.12,1.25,.08,accent);
      for(const x of [-.17,.17])box(x,3.24,.51,.17,.08,.08,ink);
      for(const side of [-1,1])box(side*.48,2.02,.64,.16,1.05,.13,brass).rotation.z=side*.8;
      break;
    }
    case 'waterwheel': {
      for(const x of [-1.8,1.8])box(x,1.6,0,.4,3.2,.55,primary);
      cylinder(0,2.15,0,.18,4.4,brass).rotation.z=Math.PI/2;
      const wheel=new THREE.Group();wheel.position.set(0,2.15,.04);wheel.rotation.y=Math.PI/2;root.add(wheel);
      ring(0,0,0,1.8,.13,brass,wheel);
      ring(0,0,.55,1.8,.13,brass,wheel);
      for(let i=0;i<10;i++){
        const a=i/10*Math.PI*2;
        const paddle=box(Math.cos(a)*1.8,Math.sin(a)*1.8,.27,.65,.16,.85,primary,wheel);paddle.rotation.z=a;
        box(0,0,.27,3.5,.1,.15,brass,wheel).rotation.z=a;
      }
      animated(wheel,'z',-.28);
      box(0,.03,0,3.4,.05,1.8,'#4b9897');
      break;
    }
    case 'coil': {
      cylinder(0,.2,0,1.1,.4,ink);
      cylinder(0,1.8,0,.42,3.2,primary);
      for(let i=0;i<9;i++)ring(0,.55+i*.31,0,.7,.08,brass).rotation.x=Math.PI/2;
      orb(0,3.8,0,.72,accent);
      for(const side of [-1,1]){
        box(side*.9,2.7,0,.55,.16,.22,primary);
        orb(side*1.17,2.7,0,.2,ivory);
      }
      const corona=new THREE.Group();corona.position.y=3.8;root.add(corona);
      ring(0,0,0,.94,.035,accent,corona).rotation.x=.7;
      ring(0,0,0,1.03,.025,ivory,corona).rotation.y=.8;
      animated(corona,'y',.7,true);
      break;
    }
    case 'crane': {
      box(0,.25,0,2,.5,2,ink);
      for(const x of [-.65,.65])box(x,3.25,0,.23,6,.5,primary);
      for(let i=0;i<5;i++)box(0,1+i*1.05,0,1.55,.14,.2,brass).rotation.z=i%2?.65:-.65;
      box(1.5,6.35,0,5,.35,.55,primary);
      box(-1.3,5.9,0,1.2,.9,1,ink);
      cylinder(3.5,4.65,0,.045,3.2,ivory);
      const hook=ring(3.5,2.8,0,.34,.09,brass);hook.scale.set(1,.9,1);
      box(3.5,3.13,0,.22,.45,.16,primary);
      break;
    }
    case 'gear': {
      box(0,.15,0,2.7,.3,1.25,ink);
      const cog=new THREE.Group();cog.position.y=1.6;root.add(cog);
      gear(cog,1.15,10,primary);animated(cog,'z',.22);
      const small=new THREE.Group();small.position.set(1.65,2.5,0);root.add(small);
      gear(small,.62,8,accent);animated(small,'z',-.41);
      break;
    }
    case 'fork': {
      cylinder(0,.18,0,.85,.36,primary);
      box(0,2.6,0,.28,4.8,.2,'#c1c9bf');
      box(0,4.55,0,1.5,.3,.24,'#c1c9bf');
      for(let i=0;i<4;i++)box(-.6+i*.4,5.1,0,.18,1.2,.22,'#e4e2ca');
      ring(0,.75,0,.4,.08,brass);
      break;
    }
    case 'cake': {
      cylinder(0,.13,0,2.05,.26,ivory);
      cylinder(0,.75,0,1.7,1.1,primary,root,1.65,16);
      cylinder(0,1.36,0,1.73,.23,'#f3d9ae',root,1.73,16);
      cylinder(0,1.95,0,1.15,1.1,primary,root,1.1,16);
      cylinder(0,2.55,0,1.18,.24,'#f3d9ae',root,1.18,16);
      for(let i=0;i<10;i++){
        const a=i/10*Math.PI*2;orb(Math.cos(a)*1.48,1.51,Math.sin(a)*1.48,.15,'#bd5b6a');
      }
      for(const x of [-.45,.45]){cylinder(x,2.94,0,.07,.55,accent);orb(x,3.29,0,.12,'#ffe7a5').scale.y=1.5;}
      break;
    }
    case 'citrus': {
      const fruit=cylinder(0,1.22,0,1.2,.65,primary,root,1.2,14);fruit.rotation.x=Math.PI/2;
      ring(0,1.22,.36,1.05,.12,ivory);
      for(let i=0;i<8;i++){
        const a=i/8*Math.PI*2;const spoke=box(Math.cos(a)*.5,1.22+Math.sin(a)*.5,.38,1.0,.035,.045,ivory);spoke.rotation.z=a;
      }
      const leaf=orb(.35,2.52,.05,.5,'#6b9e66');leaf.scale.set(1,.32,.65);leaf.rotation.z=.4;
      break;
    }
    case 'telescope': {
      for(let i=0;i<3;i++){
        const a=i/3*Math.PI*2;
        const leg=cylinder(Math.cos(a)*.42,.95,Math.sin(a)*.42,.09,1.9,brass);leg.rotation.z=Math.sin(a)*.36;leg.rotation.x=Math.cos(a)*.36;
      }
      cylinder(0,1.8,0,.25,.55,primary);
      const scope=new THREE.Group();scope.position.y=2.2;scope.rotation.z=-.65;root.add(scope);
      cylinder(0,.6,0,.5,2.0,primary,scope,.36);
      cylinder(0,1.7,0,.54,.18,brass,scope);
      cylinder(0,1.81,0,.44,.035,'#a6e5e3',scope);
      cylinder(0,-.55,0,.2,.35,ink,scope);
      ring(0,.62,0,.53,.06,brass,scope).rotation.x=Math.PI/2;
      break;
    }
    case 'orrery': {
      cylinder(0,.3,0,1.6,.6,primary);
      cylinder(0,1.3,0,.17,2.0,brass);
      orb(0,2.4,0,.5,accent);
      const system=new THREE.Group();system.position.y=2.4;root.add(system);
      for(let i=0;i<3;i++){
        const orbit=new THREE.Group();orbit.rotation.z=.25+i*.43;system.add(orbit);
        ring(0,0,0,1.2+i*.48,.035,brass,orbit).rotation.x=Math.PI/2;
        const arm=box(0,0,0,2.3+i*.95,.035,.035,brass,orbit);arm.rotation.y=i;
        orb(Math.cos(i)*(1.2+i*.48),0,-Math.sin(i)*(1.2+i*.48),.17+i*.06,['#aed7e8','#d59aa8','#b7c98e'][i],orbit);
      }
      animated(system,'y',.13);
      break;
    }
    case 'comet': {
      const comet=new THREE.Group();comet.position.y=1.6;comet.rotation.z=-.55;root.add(comet);
      orb(0,0,0,.72,ivory,comet);
      for(let i=0;i<4;i++){
        const tail=part(new THREE.ConeGeometry(.52-i*.08,2.4-i*.3,5),i%2?primary:accent,comet,.16+i*.22,1.45+i*.17,-i*.12);
        tail.rotation.z=-.28-i*.09;
      }
      const orbit=ring(0,1.6,0,1.8,.035,brass);orbit.rotation.x=.9;
      animated(comet,'y',.13);
      break;
    }
    default: return null;
  }
  batchStatic(root);
  root.position.set(spec.x,spec.y,spec.z);root.rotation.y=spec.ry||0;
  root.scale.setScalar(spec.scale ?? 1);
  return { group:root, animations };
}

function batchStatic(group) {
  for(const child of [...group.children])if(child.isGroup)batchStatic(child);
  const batches=new Map();
  for(const child of [...group.children]){
    if(!child.isMesh)continue;
    child.updateMatrix();
    const original=child.geometry,geometry=original.index?original.toNonIndexed():original;
    geometry.applyMatrix4(child.matrix);
    if(original!==geometry)original.dispose();
    const batch=batches.get(child.material)||[];batch.push(geometry);batches.set(child.material,batch);group.remove(child);
  }
  for(const [material,geometries] of batches){
    const merged=new THREE.BufferGeometry();
    for(const name of ['position','normal','uv']){
      const size=geometries[0].getAttribute(name).itemSize;
      const count=geometries.reduce((sum,g)=>sum+g.getAttribute(name).array.length,0);
      const array=new Float32Array(count);let offset=0;
      for(const g of geometries){const source=g.getAttribute(name).array;array.set(source,offset);offset+=source.length;}
      merged.setAttribute(name,new THREE.BufferAttribute(array,size));
    }
    merged.computeBoundingSphere();
    for(const g of geometries)g.dispose();
    group.add(new THREE.Mesh(merged,material));
  }
}
