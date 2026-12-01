import * as THREE from 'three/webgpu';
import data from './representative.json' with { type: 'json' };
import { backingSize } from '../core/quality.mjs';
import { VISUAL_PROFILES, responseState } from './visual-profile.mjs';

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
  scene.add(camera);
  const hemisphere = new THREE.HemisphereLight(0xcbdcff, 0x292b20, 1.55); scene.add(hemisphere);
  const moon = new THREE.DirectionalLight(0xa9c6ff, 1.45);
  moon.position.set(-45, 90, 22); scene.add(moon);
  const warm = new THREE.DirectionalLight(0xffce8f, .8);
  warm.position.set(60, 25, 5); scene.add(warm);
  const focal = new THREE.PointLight(0xffce8f, 95, 70, 1.5); scene.add(focal);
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
  const ridge = geo(new THREE.ConeGeometry(1, 1, 4));
  const ring = geo(new THREE.TorusGeometry(1, .065, 6, 36));
  const bell = geo(new THREE.CylinderGeometry(.48, 1, 1, 12, 1, true));
  const glow = new THREE.MeshBasicMaterial({color:0xffd9a0}); materials.set('glow',glow);
  const mint = new THREE.MeshBasicMaterial({color:0x8bf1d6}); materials.set('mint',mint);
  const skyMaps = new Map();
  for (const [id,profile] of Object.entries(VISUAL_PROFILES)) {
    const sky = document.createElement('canvas'); sky.width=4; sky.height=256;
    const ctx=sky.getContext('2d'); if(!ctx)continue;
    const gradient=ctx.createLinearGradient(0,0,0,256);
    gradient.addColorStop(0,profile.sky[0]);gradient.addColorStop(.56,profile.sky[1]);gradient.addColorStop(1,profile.sky[2]);
    ctx.fillStyle=gradient;ctx.fillRect(0,0,4,256);
    const texture=new THREE.CanvasTexture(sky);texture.colorSpace=THREE.SRGBColorSpace;textures.add(texture);skyMaps.set(id,texture);
  }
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
      const sx=(p.a??2.7)*1.1,sz=(p.b??2.6)*1.1;
      const y=p.type==='stationroof'?p.y+3.7*s:p.y;
      object(ridge,mat('roof',0x806089),p.x,y+1.1*s,p.z,sx*s,2.2*s,sz*s,p.yaw+Math.PI/4);
      object(cube,mat('trim',0xdbbc8e),p.x,y+.04*s,p.z,sx*1.36*s,.15*s,sz*1.36*s,p.yaw);
      if(p.type==='roof'){
        for(const dx of [-.9,.9])object(cube,glow,p.x+dx*s,p.y-1.45*s,p.z+(p.b??2.6)*.8,.65*s,.9*s,.08*s,p.yaw);
      }
    } else if (/lamp|torch/.test(p.type)) {
      object(cylinder,mat('iron'),p.x,p.y+1.5*s,p.z,.1*s,3*s,.1*s);
      object(gem,glow,p.x,p.y+3*s,p.z,.3*s,.5*s,.3*s);
      object(cone,mat('iron'),p.x,p.y+3.65*s,p.z,.48*s,.3*s,.48*s);
    } else if (p.type==='b1_bell') {
      object(bell,mat('copper'),p.x,p.y+.6*s,p.z,1.2*s,1.6*s,1.2*s,p.yaw);
      object(gem,glow,p.x,p.y-.2*s,p.z,.25*s,.45*s,.25*s);
      object(ring,glow,p.x,p.y-.15*s,p.z,1.2*s,1.2*s,1.2*s,0,Math.PI/2);
      for(const dx of [-1.7,1.7])object(cube,mat('bellframe',0x443b4f),p.x+dx*s,p.y+.65*s,p.z,.32*s,3.3*s,.4*s);
      object(cube,mat('bellframe'),p.x,p.y+2.25*s,p.z,3.8*s,.4*s,.4*s);
    } else if (/spiretop|coiltop/.test(p.type)) {
      object(cone,mat('copper'),p.x,p.y+2*s,p.z,1.5*s,4*s,1.5*s,p.yaw);
      for(let i=0;i<3;i++)object(ring,i===1?mint:glow,p.x,p.y+i*.75*s,p.z,(1.6-i*.25)*s,(1.6-i*.25)*s,(1.6-i*.25)*s,0,Math.PI/2);
    } else if (p.type==='belfryarch') {
      for(const dx of [-4.2,4.2])object(cube,mat('belfry'),p.x+dx,p.y+5,p.z,.6,10,.8);
      object(ring,mat('gothic'),p.x,p.y+9,p.z,4.2,4.2,1);
      object(bell,mat('copper'),p.x,p.y+7,p.z,1.2,2,1.2);
    } else if(p.type==='chimney') {
      object(cylinder,mat('brick'),p.x,p.y+4.5*s,p.z,.8*s,9*s,.8*s);
      object(ring,mat('iron'),p.x,p.y+9*s,p.z,1*s,1*s,.8*s,0,Math.PI/2);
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
    object(cylinder,mat('markerbase',0x263c47),l.pos.x,l.pos.y+.06,l.pos.z,1,.1,1);
    object(ring,mint,l.pos.x,l.pos.y+.13,l.pos.z,.85,.85,.85,0,Math.PI/2);
    object(gem,mint,l.pos.x,l.pos.y+.42,l.pos.z,.22,.42,.22);
  }
  // Labels are generated locally, with no remote fonts or image fetches.
  const regionLabels=[];
  for (const v of data.views.filter(v=>v.id!=='overview')) {
    const label = document.createElement('canvas'); label.width=512; label.height=64;
    const ctx=label.getContext('2d');
    if (!ctx) continue;
    ctx.fillStyle='rgba(9,17,27,.8)'; ctx.fillRect(0,0,512,64);
    ctx.fillStyle='#e8f2ed'; ctx.font='600 30px system-ui, sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(v.label,256,32);
    const texture=new THREE.CanvasTexture(label); textures.add(texture);
    const m=new THREE.SpriteMaterial({map:texture,depthTest:false}); materials.set(`label-${v.id}`,m);
    const sprite=new THREE.Sprite(m); sprite.position.set(v.center[0],v.center[1]+12,v.center[2]); sprite.scale.set(19,2.4,1); scene.add(sprite);regionLabels.push({id:v.id,sprite});
  }
  const capacity=12000;
  const dustGeometry=geo(new THREE.IcosahedronGeometry(.16,1));
  const dustMaterial=new THREE.MeshLambertMaterial({color:0x9fdcdb,flatShading:true}); materials.set('dust',dustMaterial);
  const dustCapacity=Math.floor(capacity*.75),motesCapacity=capacity-dustCapacity;
  const dust=new THREE.InstancedMesh(dustGeometry,dustMaterial,dustCapacity);
  dust.instanceMatrix.setUsage(THREE.DynamicDrawUsage); dust.frustumCulled=false; scene.add(dust);
  const motesMaterial=new THREE.MeshBasicMaterial({color:0xffdc9d});materials.set('motes',motesMaterial);
  const motes=new THREE.InstancedMesh(gem,motesMaterial,motesCapacity);
  motes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);motes.frustumCulled=false;scene.add(motes);
  const phases=new Float32Array(capacity*4);
  let seed=0xb03d1234;
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  for(let i=0;i<capacity;i++){phases[i*4]=rand()*Math.PI*2;phases[i*4+1]=2+rand()*24;phases[i*4+2]=rand()*13;phases[i*4+3]=.5+rand();}
  const tint=new THREE.Color();
  const dustColors=[0xc5ece2,0x7ca8d4,0xd8b7e7,0x8ebfb4];
  for(let i=0;i<dustCapacity;i++)dust.setColorAt(i,tint.setHex(dustColors[i%4]));
  for(let i=0;i<motesCapacity;i++)motes.setColorAt(i,tint.setHex(i%3===0?0xb5f8dc:0xffdc9d));
  dust.instanceColor.needsUpdate=true;motes.instanceColor.needsUpdate=true;
  const transform=new THREE.Object3D();
  // Camera-space diagnostic beacon: acknowledgement of a submitted lab input.
  // It is not a controller, player, GPU presentation timestamp, or game ability.
  const responseRig=new THREE.Group();responseRig.position.set(0,-2.65,-9);camera.add(responseRig);
  const responseInk=new THREE.MeshBasicMaterial({color:0x9be9d7,depthTest:false,depthWrite:false,fog:false});materials.set('responseInk',responseInk);
  const responseMuted=new THREE.MeshBasicMaterial({color:0x50687d,depthTest:false,depthWrite:false,fog:false});materials.set('responseMuted',responseMuted);
  const responsePanel=new THREE.MeshBasicMaterial({color:0x071421,depthTest:false,depthWrite:false,fog:false});materials.set('responsePanel',responsePanel);
  function overlay(g,m,x,y,sx,sy,sz=1){const mesh=new THREE.Mesh(g,m);mesh.position.set(x,y,0);mesh.scale.set(sx,sy,sz);mesh.renderOrder=100;responseRig.add(mesh);return mesh;}
  overlay(cube,responsePanel,0,.15,3.6,1.32,.02).renderOrder=95;
  overlay(cube,responseMuted,0,-.15,2.5,.025,.02).renderOrder=96;
  for(const x of [-1.2,-.6,0,.6,1.2])overlay(cube,responseMuted,x,-.15,.025,.13,.02).renderOrder=96;
  const responseBadge=overlay(gem,responseInk,0,-.15,.15,.24,.12);
  const responsePulse=overlay(ring,responseInk,0,-.15,.35,.35,.35);responsePulse.renderOrder=101;
  const responseCanvas=document.createElement('canvas');responseCanvas.width=768;responseCanvas.height=112;
  const responseContext=responseCanvas.getContext('2d');
  const responseTexture=new THREE.CanvasTexture(responseCanvas);responseTexture.colorSpace=THREE.SRGBColorSpace;textures.add(responseTexture);
  const responseLabelMaterial=new THREE.SpriteMaterial({map:responseTexture,depthTest:false,depthWrite:false,fog:false});materials.set('responseLabel',responseLabelMaterial);
  const responseLabel=new THREE.Sprite(responseLabelMaterial);responseLabel.position.set(0,.55,.02);responseLabel.scale.set(3.3,.48,1);responseLabel.renderOrder=101;responseRig.add(responseLabel);
  let response={sequence:-1,value:0,changedAt:0},responsiveSequence=-1;
  function drawResponseLabel(){
    if(!responseContext)return;
    responseContext.clearRect(0,0,768,112);responseContext.textAlign='center';responseContext.textBaseline='middle';
    responseContext.fillStyle='#b7c8d5';responseContext.font='600 25px system-ui, sans-serif';responseContext.fillText('LAB INPUT RESPONSE',384,24);
    responseContext.fillStyle=response.sequence%2===0?'#ffd18f':'#a5f2e5';responseContext.font='700 32px ui-monospace, monospace';
    responseContext.fillText(response.sequence<=0?'AWAITING PULSE':`SUBMIT ${response.sequence}  ${response.value>=0?'+':''}${response.value.toFixed(2)}`,384,74);
    responseTexture.needsUpdate=true;
  }
  drawResponseLabel();
  let width=800,height=600,dpr=1,scale=1,detail=1,pixelRatio=1,bufferWidth=800,bufferHeight=600;
  let maxDpr=1.5,pixelBudget=1800000;
  const drawingSize=new THREE.Vector2();
  let selected=data.views[0], lastCount=0, disposed=false,lastView='';
  let activeProfile=VISUAL_PROFILES.town;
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
    render({time=0,alpha=0,stress=0,view='town',response:incomingResponse}={}){
      if(disposed||lost)return;
      selected=data.views.find(v=>v.id===view)??data.views[0];
      const t=Math.max(0,time)+clamp(alpha,0,1)/60, intensity=clamp(stress,0,1);
      if(lastView!==selected.id){
        lastView=selected.id;activeProfile=VISUAL_PROFILES[selected.id];
        scene.background=skyMaps.get(selected.id)??new THREE.Color(activeProfile.fog);
        scene.fog.color.setHex(activeProfile.fog);scene.fog.near=activeProfile.near;scene.fog.far=activeProfile.far;
        moon.color.setHex(activeProfile.cool);warm.color.setHex(activeProfile.accent);hemisphere.color.setHex(activeProfile.cool);
        focal.color.setHex(activeProfile.accent);focal.position.set(selected.center[0]-5,selected.center[1]+12,selected.center[2]+5);
        for(const label of regionLabels)label.sprite.visible=selected.id==='overview'||label.id===selected.id;
      }
      const angle=t*.055+.72;
      camera.position.set(selected.center[0]+Math.cos(angle)*selected.radius,selected.center[1]+selected.elevation,selected.center[2]+Math.sin(angle)*selected.radius);
      camera.lookAt(...selected.center);
      responseRig.scale.setScalar(Math.min(1,Math.max(.5,camera.aspect)));
      const nextResponse=responseState(response,incomingResponse,t);
      if(nextResponse!==response){response=nextResponse;responseInk.color.setHex(response.sequence%2===0?0xffcf8b:0x9cebd9);drawResponseLabel();}
      responseBadge.position.x=response.value*1.2;responseBadge.rotation.z=-response.value*.3;
      const pulseAge=Math.max(0,t-response.changedAt),pulseScale=.2+Math.min(1,pulseAge/.6)*.35;
      responsePulse.position.x=responseBadge.position.x;responsePulse.scale.setScalar(pulseScale);responsePulse.visible=response.sequence>0&&pulseAge<.6;
      for(let i=0;i<collectibles.length;i++){const o=collectibles[i];o.mesh.position.y=o.base+Math.sin(t*2+i)*.16;o.mesh.rotation.y=t;}
      lastCount=Math.min(capacity,Math.floor((240+intensity*(capacity-240))*detail));
      dust.count=Math.floor(lastCount*.75);motes.count=lastCount-dust.count;
      for(let i=0;i<lastCount;i++){
        const p=i*4,a=phases[p]+t*.13*phases[p+3],r=phases[p+1];
        transform.position.set(selected.center[0]+Math.cos(a)*(r+6),selected.center[1]+phases[p+2]+Math.sin(t*.6+phases[p])*1.3,selected.center[2]+Math.sin(a)*(r+6));
        transform.rotation.set(a,t*.3,phases[p]);
        if(i<dust.count){transform.scale.set(phases[p+3]*.7,phases[p+3]*1.8,phases[p+3]*.55);transform.updateMatrix();dust.setMatrixAt(i,transform.matrix);}
        else{transform.scale.setScalar(.065+phases[p+3]*.045);transform.updateMatrix();motes.setMatrixAt(i-dust.count,transform.matrix);}
      }
      dust.instanceMatrix.needsUpdate=true;motes.instanceMatrix.needsUpdate=true;
      renderer.info.reset();renderer.render(scene,camera);
      responsiveSequence=response.sequence;
    },
    stats(){return {
      backend,threeRevision:THREE.REVISION,lost,
      drawCalls:renderer.info.render.drawCalls,triangles:renderer.info.render.triangles,
      geometries:renderer.info.memory.geometries,reportedGpuBytes:renderer.info.memory.total,
      decorativeInstances:lastCount,decorativeCapacity:dustCapacity+motesCapacity,decorativeShards:dust.count,decorativeMotes:motes.count,sourceSurfaces:data.surfaces.length,
      scale,detail,dpr,maxDpr,pixelBudget,pixelRatio,width,height,bufferWidth,bufferHeight,
      gpuMs:null,gpuTiming:'Unavailable: CPU submission and callback spacing are not GPU duration.',
      view:selected.label,lightingProfile:activeProfile.title,landmarkMarkers:data.landmarks.length,
      responsiveSequence,responseValue:response.value,responseStage:'Submitted with scene render; display presentation unmeasured',
    };},
    async dispose(){if(disposed)return;disposed=true;for(const g of geometries)g.dispose();for(const m of materials.values())m.dispose();for(const t of textures)t.dispose();await renderer.dispose();},
  };
}
