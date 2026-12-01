// Bounded CPU geometry check. No renderer, browser, GPU or screenshot is used.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import * as THREE from '../vendor/three.webgpu.js';
import { createMotif } from '../src/motifs.js';
import denile from '../src/worlds/denile.js';
import industrial from '../src/worlds/industrial.js';
import appetit from '../src/worlds/appetit.js';
import beyond from '../src/worlds/beyond.js';

const families=['papyrus','sarcophagus','waterwheel','coil','crane','gear','fork','cake','citrus','telescope','orrery','comet'];
const worlds=[denile,industrial,appetit,beyond];
const rows=[];
function check(spec,palette,label) {
  const result=createMotif(spec,palette);
  assert(result?.group?.isGroup,`${label}: group exists`);
  let meshes=0,triangles=0,vertices=0;
  const geometries=new Set(),materials=new Set(),objects=new Set();
  result.group.updateMatrixWorld(true);
  result.group.traverse(object=>{
    objects.add(object);
    assert(object.matrixWorld.elements.every(Number.isFinite),`${label}: finite world matrix`);
    if(!object.isMesh)return;
    meshes++;
    const g=object.geometry,position=g.getAttribute('position'),normal=g.getAttribute('normal'),uv=g.getAttribute('uv');
    assert(position&&position.count>0,`${label}: vertices exist`);
    assert.equal(position.itemSize,3);
    assert.equal(normal.count,position.count,`${label}: matching normals`);
    assert.equal(uv.count,position.count,`${label}: matching UVs`);
    for(const a of [position,normal,uv])assert(a.array.every(Number.isFinite),`${label}: finite vertex data`);
    for(let i=0;i<normal.count;i++) {
      const length=Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i));
      assert(Math.abs(length-1)<.005,`${label}: normalized vertex normal`);
    }
    const index=g.getIndex();
    if(index){assert.equal(index.count%3,0);assert(index.array.every(i=>Number.isInteger(i)&&i>=0&&i<position.count));}
    else assert.equal(position.count%3,0,`${label}: triangle-aligned nonindexed geometry`);
    triangles+=(index?.count||position.count)/3;vertices+=position.count;
    g.computeBoundingBox();g.computeBoundingSphere();
    assert(!g.boundingBox.isEmpty(),`${label}: nonempty geometry bounds`);
    assert([...g.boundingBox.min.toArray(),...g.boundingBox.max.toArray(),g.boundingSphere.radius].every(Number.isFinite),`${label}: finite bounds`);
    geometries.add(g);
    for(const material of Array.isArray(object.material)?object.material:[object.material])materials.add(material);
  });
  const bounds=new THREE.Box3().setFromObject(result.group),size=bounds.getSize(new THREE.Vector3());
  assert(!bounds.isEmpty()&&size.toArray().every(v=>Number.isFinite(v)&&v>0),`${label}: nonempty transformed bounds`);
  for(const animation of result.animations){
    assert(objects.has(animation.obj),`${label}: animation references retained group`);
    assert(['x','y','z'].includes(animation.axis));
    assert(Number.isFinite(animation.base)&&Number.isFinite(animation.speed));
  }
  rows.push({label,motif:spec.motif,meshes,materials:materials.size,vertices,triangles,animatedGroups:result.animations.length,boundsSize:size.toArray().map(n=>+n.toFixed(3))});
  for(const g of geometries)g.dispose();for(const m of materials)m.dispose();result.group.clear();
}
for(const motif of families)check({motif,x:0,y:0,z:0},denile.palette,`family:${motif}`);
for(const world of worlds)for(const [index,prop] of world.props.entries())if(prop.motif)check(prop,world.palette,`${world.id}:${index}`);
const perWorld=Object.fromEntries(worlds.map(w=>{
  const selected=rows.filter(row=>row.label.startsWith(w.id+':'));
  return [w.id,{instances:selected.length,meshes:selected.reduce((n,r)=>n+r.meshes,0),triangles:selected.reduce((n,r)=>n+r.triangles,0),animatedGroups:selected.reduce((n,r)=>n+r.animatedGroups,0)}];
}));
const receipt={at:new Date().toISOString(),pass:true,command:'node prototypes/atlas69/evidence/motif-check.mjs',method:'CPU construction of production createMotif, finite attributes/bounds, index and normal consistency, retained animation references, explicit disposal',rendered:false,performanceMeasured:false,families:families.length,declaredWorldInstances:rows.length-families.length,perWorld,sourceHashes:Object.fromEntries(['../src/motifs.js','../src/view.js'].map(path=>[path,createHash('sha256').update(readFileSync(new URL(path,import.meta.url))).digest('hex')])),rows};
writeFileSync(new URL('./motif-check.json',import.meta.url),JSON.stringify(receipt,null,2)+'\n');
console.log(JSON.stringify({...receipt,rows:`${rows.length} instance rows in evidence/motif-check.json`},null,2));
