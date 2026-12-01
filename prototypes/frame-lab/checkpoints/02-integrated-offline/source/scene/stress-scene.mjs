import * as THREE from 'three/webgpu';
import data from './representative.json' with { type: 'json' };
import { backingSize } from '../core/quality.mjs';

export const sceneData = data;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
const colors = {
  arena: 0x566276, ruin: 0x768397, spire: 0xc6996a, column: 0x93949e,
  stone: 0x657b83, cobble: 0x6c627e, brick: 0x87667a, plaster: 0xc5a88d,
  plaster2: 0x9b93ac, plank: 0x94714f, iron: 0x59687c, dirt: 0x5b694d,
  yard: 0x536c69, copper: 0xb98152, works: 0x7b7494, tower: 0x776a91,
  crate: 0x9d7651, pipe: 0x7e8d93, deck: 0x8f7d65, belfry: 0x9a87b1,
  hollow: 0x866981, gothic: 0x8a6e87, b1_terrain: 0x65734c,
};
const materialColor = key => colors[key] ?? (/grass|terrain|moss/.test(key) ? 0x758455 : /path|stone|rock/.test(key) ? 0x85837b : 0x817771);

// This scene is a workload adapter, with no collision, geometry packing, streaming,
// game input, save access or world ownership. The frozen source snapshot is read-only.
export async function createScene(canvas, { forceWebGL = false, onLost = () => {} } = {}) {
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: false, forceWebGL, powerPreference: 'default' });
  try { await renderer.init(); }
  catch (error) { try { await renderer.dispose(); } catch { /* retain initialization failure */ } throw error; }
  const backend = renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL2 fallback';
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.info.autoReset = false;
  const priorLost = renderer.onDeviceLost?.bind(renderer);
  let lost = false;
  renderer.onDeviceLost = info => {
    lost = true;
    try { priorLost?.(info); } finally { onLost(`Graphics device lost: ${info?.message ?? info?.reason ?? 'unknown'}`); }
  };
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101b29);
  scene.fog = new THREE.Fog(0x101b29, 100, 260);
  const camera = new THREE.PerspectiveCamera(49, 1, 0.3, 420);
  scene.add(new THREE.HemisphereLight(0xcbdcff, 0x292b20, 2.1));
  const moon = new THREE.DirectionalLight(0xa9c6ff, 2.0);
  moon.position.set(-45, 90, 22); scene.add(moon);
  const warm = new THREE.DirectionalLight(0xffce8f, 1.2);
  warm.position.set(60, 25, 5); scene.add(warm);
  const materials = new Map();
  const geometries = new Set();
  const textures = new Set();
  const geo = g => { geometries.add(g); return g; };
  const mat = (key, color = materialColor(key)) => {
    if (!materials.has(key)) materials.set(key, new THREE.MeshLambertMaterial({ color, flatShading: true }));
    return materials.get(key);
  };
  const cube = geo(new THREE.BoxGeometry(1, 1, 1));
  const cylinder = geo(new THREE.CylinderGeometry(1, 1, 1, 16));
  const cone = geo(new THREE.ConeGeometry(1, 1, 8));
  const gem = geo(new THREE.IcosahedronGeometry(1, 0));
  function object(g, material, x, y, z, sx, sy, sz, yaw = 0, pitch = 0) {
    const mesh = new THREE.Mesh(g, material);
    mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz);
    mesh.rotation.order = 'YXZ'; mesh.rotation.set(pitch, yaw, 0);
    scene.add(mesh); return mesh;
  }
  for (const s of data.surfaces) {
    if (s.kind === 'terrain') {
      // Draw the already-authored triangles exactly; no alternative triangulation.
      const positions = [], normals = [], rgb = [];
      for (const f of s.faces) {
        const color = new THREE.Color(materialColor(f.mat));
        for (const p of [f.a, f.b, f.c]) { positions.push(p.x,p.y,p.z); normals.push(f.n.x,f.n.y,f.n.z); rgb.push(color.r,color.g,color.b); }
      }
      const g = geo(new THREE.BufferGeometry());
      g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
      g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
      const m = new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true}); materials.set('terrain',m);
      object(g,m,0,0,0,1,1,1); continue;
    }
    object(s.kind === 'cyl' ? cylinder : cube, mat(s.mat), s.c.x,s.c.y,s.c.z,
      s.h.x * (s.kind === 'cyl' ? 1 : 2),s.h.y*2,s.h.z*(s.kind === 'cyl' ? 1 : 2),s.yaw,s.pitch);
  }
  // Authored prop positions are retained. Small diagnostic shapes replace bespoke
  // production art so this lab does not fork its material or assembly pipelines.
  for (const p of data.props) {
    const s = p.s || 1;
    if (/tree/.test(p.type)) {
      object(cylinder,mat('bark',0x5a454a),p.x,p.y+1.7*s,p.z,.25*s,3.4*s,.25*s);
      object(cone,mat('foliage',0x3b6563),p.x,p.y+4*s,p.z,1.5*s,3.5*s,1.5*s,p.yaw);
    } else if (/roof|shed/.test(p.type)) {
      object(cone,mat('roof',0x87678e),p.x,p.y+1.3*s,p.z,2.9*s,2.6*s,2.9*s,p.yaw+Math.PI/4);
    } else if (/lamp|torch/.test(p.type)) {
      object(cylinder,mat('iron'),p.x,p.y+1.5*s,p.z,.1*s,3*s,.1*s);
      object(gem,mat('lantern',0xffca78),p.x,p.y+3*s,p.z,.3*s,.5*s,.3*s);
    } else if (/spiretop|coiltop|bell/.test(p.type)) {
      object(cone,mat('copper'),p.x,p.y+2*s,p.z,1.5*s,4*s,1.5*s,p.yaw);
    } else if (/bench|tombstone|pedestal|pumpkin|debris/.test(p.type)) {
      object(p.type==='pumpkin'?gem:cube,mat('props',0xb8a184),p.x,p.y+.45*s,p.z,.9*s,.9*s,.6*s,p.yaw);
    }
  }
  const collectibles = [];
  for (const p of data.collectibles) {
    const mesh = object(gem,mat('pickup',0xf6de9f),p.pos.x,p.pos.y,p.pos.z,.26,.5,.26);
    collectibles.push({mesh,base:p.pos.y});
  }
  for (const l of data.landmarks) {
    object(cylinder,mat('marker',0x68e8d1),l.pos.x,l.pos.y+.08,l.pos.z,.8,.12,.8);
  }
  // Labels are generated locally, with no remote fonts or image fetches.
  for (const v of data.views.filter(v=>v.id!=='overview')) {
    const label = document.createElement('canvas'); label.width=512; label.height=64;
    const ctx=label.getContext('2d');
    if (!ctx) continue;
    ctx.fillStyle='rgba(9,17,27,.8)'; ctx.fillRect(0,0,512,64);
    ctx.fillStyle='#e8f2ed'; ctx.font='600 30px system-ui, sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(v.label,256,32);
    const texture=new THREE.CanvasTexture(label); textures.add(texture);
    const m=new THREE.SpriteMaterial({map:texture,depthTest:false}); materials.set(`label-${v.id}`,m);
    const sprite=new THREE.Sprite(m); sprite.position.set(v.center[0],v.center[1]+12,v.center[2]); sprite.scale.set(19,2.4,1); scene.add(sprite);
  }
  const capacity=12000;
  const dustGeometry=geo(new THREE.IcosahedronGeometry(.16,1));
  const dustMaterial=new THREE.MeshLambertMaterial({color:0x6ed8cf,flatShading:true}); materials.set('dust',dustMaterial);
  const dust=new THREE.InstancedMesh(dustGeometry,dustMaterial,capacity);
  dust.instanceMatrix.setUsage(THREE.DynamicDrawUsage); dust.frustumCulled=false; scene.add(dust);
  const phases=new Float32Array(capacity*4);
  let seed=0xb03d1234;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  for(let i=0;i<capacity;i++){phases[i*4]=rand()*Math.PI*2;phases[i*4+1]=2+rand()*24;phases[i*4+2]=rand()*13;phases[i*4+3]=.5+rand();}
  const transform=new THREE.Object3D();
  let width=800,height=600,dpr=1,scale=1,detail=1,pixelRatio=1,bufferWidth=800,bufferHeight=600;
  let maxDpr=1.5,pixelBudget=1800000;
  const drawingSize=new THREE.Vector2();
  let selected=data.views[0], lastCount=0, disposed=false;
  function applySize(){
    pixelRatio=backingSize(width,height,dpr,{scale,maxDpr,pixelBudget}).pixelRatio;
    renderer.setPixelRatio(pixelRatio); renderer.setSize(width,height,false);
    camera.aspect=width/height; camera.updateProjectionMatrix();
    renderer.getDrawingBufferSize(drawingSize); bufferWidth=drawingSize.x; bufferHeight=drawingSize.y;
  }
  return {
    backend,
    setQuality(q={}){
      const next=clamp(q.scale??scale,.4,1),nextDpr=clamp(q.maxDpr??maxDpr,.25,4),nextBudget=clamp(q.pixelBudget??pixelBudget,1,16000000);
      detail=clamp(q.detail??detail,.05,1);
      if(next!==scale||nextDpr!==maxDpr||nextBudget!==pixelBudget){scale=next;maxDpr=nextDpr;pixelBudget=nextBudget;applySize();}
    },
    resize(w,h,pixelDpr=1){width=clamp(w,1,8192);height=clamp(h,1,8192);dpr=clamp(pixelDpr,.25,4);applySize();},
    render({time=0,alpha=0,stress=0,view='town'}={}){
      if(disposed||lost)return;
      selected=data.views.find(v=>v.id===view)??data.views[0];
      const t=Math.max(0,time)+clamp(alpha,0,1)/60, intensity=clamp(stress,0,1);
      const angle=t*.055+.72;
      camera.position.set(selected.center[0]+Math.cos(angle)*selected.radius,selected.center[1]+selected.elevation,selected.center[2]+Math.sin(angle)*selected.radius);
      camera.lookAt(...selected.center);
      for(let i=0;i<collectibles.length;i++){const o=collectibles[i];o.mesh.position.y=o.base+Math.sin(t*2+i)*.16;o.mesh.rotation.y=t;}
      dust.count=Math.min(capacity,Math.floor((240+intensity*(capacity-240))*detail));lastCount=dust.count;
      for(let i=0;i<dust.count;i++){
        const p=i*4,a=phases[p]+t*.13*phases[p+3],r=phases[p+1];
        transform.position.set(selected.center[0]+Math.cos(a)*r,selected.center[1]+phases[p+2]+Math.sin(t*.6+phases[p])*1.3,selected.center[2]+Math.sin(a)*r);
        transform.rotation.set(a,t*.3,phases[p]);transform.scale.setScalar(phases[p+3]);transform.updateMatrix();dust.setMatrixAt(i,transform.matrix);
      }
      dust.instanceMatrix.needsUpdate=true;
      renderer.info.reset();renderer.render(scene,camera);
    },
    stats(){return {
      backend,threeRevision:THREE.REVISION,lost,
      drawCalls:renderer.info.render.drawCalls,triangles:renderer.info.render.triangles,
      geometries:renderer.info.memory.geometries,reportedGpuBytes:renderer.info.memory.total,
      decorativeInstances:lastCount,sourceSurfaces:data.surfaces.length,
      scale,detail,dpr,maxDpr,pixelBudget,pixelRatio,width,height,bufferWidth,bufferHeight,
      gpuMs:null,gpuTiming:'Unavailable: CPU submission and callback spacing are not GPU duration.',
      view:selected.label,
    };},
    async dispose(){if(disposed)return;disposed=true;for(const g of geometries)g.dispose();for(const m of materials.values())m.dispose();for(const t of textures)t.dispose();await renderer.dispose();},
  };
}
