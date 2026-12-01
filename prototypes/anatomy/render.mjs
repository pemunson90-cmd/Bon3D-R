// Anatomy lab renderer. All geometry and textures are generated locally.
import * as THREE from './vendor/three.module.js';

const PAL = { bone: 0xf0e6c7, marrow: 0xc5a88e, ink: 0x142635, cyan: 0x8ae6df, coral: 0xff876f, heart: 0xff719d, gold: 0xffce78 };
const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const isActive = (lab, item) => !item.requires || lab.latched.has(item.requires);
const vec = (p) => new THREE.Vector3(p.x, p.y, p.z);

function rampGeometry(p) {
  const x = p.w / 2, z = p.d / 2, sy = (p.slopeX || 0) * x;
  const vertices = new Float32Array([
    -x, -p.h, -z, x, -p.h, -z, x, -p.h, z, -x, -p.h, z,
    -x, -sy, -z, x, sy, -z, x, sy, z, -x, -sy, z,
  ]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  g.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 5, 1, 0, 4, 5,
    1, 6, 2, 1, 5, 6, 2, 7, 3, 2, 6, 7, 3, 4, 0, 3, 7, 4]);
  g.computeVertexNormals();
  return g;
}

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, 1.65));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x132b39);
  scene.fog = new THREE.Fog(0x132b39, 40, 165);
  const camera = new THREE.PerspectiveCamera(56, 1, 0.08, 270);
  scene.add(new THREE.HemisphereLight(0xd9f3f0, 0x5a4051, 2.5));
  const sun = new THREE.DirectionalLight(0xffddae, 3.2);
  sun.position.set(-18, 32, 14); scene.add(sun);
  const rim = new THREE.DirectionalLight(0x60becb, 1.3);
  rim.position.set(15, 12, -18); scene.add(rim);

  const world = new THREE.Group(); scene.add(world);
  const dynamic = new THREE.Group(); scene.add(dynamic);
  const materials = new Map();
  function material(color, options = {}) {
    const key = `${color}:${JSON.stringify(options)}`;
    if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0.02, ...options }));
    return materials.get(key);
  }
  function mesh(g, color, parent = world, options) {
    const m = new THREE.Mesh(g, material(color, options)); parent.add(m); return m;
  }
  function box(w, h, d, color, parent, x = 0, y = 0, z = 0, options) {
    const m = mesh(new THREE.BoxGeometry(w, h, d), color, parent, options); m.position.set(x, y, z); return m;
  }
  function ball(r, color, parent, x = 0, y = 0, z = 0, options) {
    const m = mesh(new THREE.IcosahedronGeometry(r, 1), color, parent, options); m.position.set(x, y, z); return m;
  }
  function tube(points, radius, color, parent, options) {
    return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(v => new THREE.Vector3(...v))), 14, radius, 5, false), color, parent, options);
  }
  function rod(a, b, radius, color, parent) {
    const delta = vec(b).sub(vec(a));
    const m = mesh(new THREE.CylinderGeometry(radius, radius * 1.1, Math.max(0.001, delta.length()), 6), color, parent);
    m.position.copy(vec(a).add(vec(b)).multiplyScalar(0.5));
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    return m;
  }
  function ring(r, color, parent, tubeRadius = 0.05, options) {
    return mesh(new THREE.TorusGeometry(r, tubeRadius, 6, 32), color, parent, options);
  }
  function label(text, color = '#f0e6c7', size = 0.65) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 80;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#10212bdd'; ctx.beginPath(); ctx.roundRect(2, 3, 508, 74, 12); ctx.fill();
    ctx.fillStyle = color; ctx.font = '600 26px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(text).slice(0, 38), 256, 41, 480);
    const texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
    const sprite = new THREE.Sprite(m); sprite.scale.set(size * 6.4, size, 1);
    sprite.userData.label = true; return sprite;
  }

  // The hero deliberately has no skull. Arms and legs are visible only when available.
  const hero = new THREE.Group(); dynamic.add(hero);
  const body = new THREE.Group(); hero.add(body);
  const ribs = new THREE.Group(); body.add(ribs);
  rod({x:0,y:-0.2,z:-0.09},{x:0,y:0.72,z:-0.09},0.075,PAL.marrow,ribs);
  for (let i = 0; i < 4; i++) {
    const w = 0.34 - i * 0.025, y = 0.13 + i * 0.145;
    tube([[-w,y,-0.04],[-w*1.05,y,0.13],[-0.16,y-0.06,0.27],[0,y-0.07,0.29],[0.16,y-0.06,0.27],[w*1.05,y,0.13],[w,y,-0.04]],0.042,PAL.bone,ribs);
  }
  rod({x:-0.34,y:0.66,z:-0.02},{x:0.34,y:0.66,z:-0.02},0.055,PAL.bone,ribs);
  const pelvis = ring(0.24,PAL.bone,ribs,0.085); pelvis.scale.y = 0.6; pelvis.position.set(0,-0.1,0);
  const heart = ball(0.105,PAL.heart,ribs,0,0.4,0.3,{emissive:PAL.heart,emissiveIntensity:0.25}); heart.scale.set(1,0.85,0.5);
  const sternum = rod({x:0,y:0.06,z:0.3},{x:0,y:0.65,z:0.23},0.035,PAL.bone,ribs);
  const legs = new THREE.Group(); hero.add(legs);
  const legParts = [];
  for (const side of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.x = side * 0.19; legs.add(leg);
    const upper = new THREE.Group(); leg.add(upper);
    rod({x:0,y:0,z:0},{x:0,y:-0.4,z:0.02},0.065,PAL.bone,upper);
    ball(0.08,PAL.marrow,upper,0,-0.4,0.02);
    const lower = new THREE.Group(); lower.position.set(0,-0.4,0.02); upper.add(lower);
    rod({x:0,y:0,z:0},{x:0,y:-0.36,z:0.02},0.05,PAL.bone,lower);
    box(0.17,0.09,0.29,PAL.bone,lower,0,-0.36,0.1);
    legParts.push({upper,lower,side});
  }
  const armParts = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(side * 0.39,0.63,0); ribs.add(arm);
    rod({x:0,y:0,z:0},{x:side*0.04,y:-0.31,z:0.02},0.055,PAL.bone,arm);
    ball(0.065,PAL.marrow,arm,side*0.04,-0.31,0.02);
    const fore = new THREE.Group(); fore.position.set(side*0.04,-0.31,0.02); arm.add(fore);
    rod({x:0,y:0,z:0},{x:0,y:-0.29,z:0.04},0.044,PAL.bone,fore);
    box(0.13,0.16,0.075,PAL.bone,fore,0,-0.3,0.06);
    armParts.push({arm,fore,side});
  }
  const bundledLegs = new THREE.Group(); ribs.add(bundledLegs); bundledLegs.position.set(0,0.3,-0.24);
  rod({x:-0.26,y:-0.28,z:0},{x:0.26,y:0.28,z:0},0.06,PAL.bone,bundledLegs);
  rod({x:0.26,y:-0.28,z:0},{x:-0.26,y:0.28,z:0},0.06,PAL.bone,bundledLegs);
  const wings = new THREE.Group(); ribs.add(wings); wings.position.set(0,0.43,-0.16);
  const wingParts = [];
  for (const side of [-1, 1]) {
    const wing = new THREE.Group(); wings.add(wing);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,side*1.55,0.22,-0.24,side*1.12,-0.5,-0.12,side*0.72,-0.32,0.02,side*0.28,-0.45,0.04],3));
    g.setIndex([0,1,2,0,2,3,0,3,4]); g.computeVertexNormals();
    mesh(g,0x6ebbbd,wing,{side:THREE.DoubleSide,transparent:true,opacity:0.8});
    rod({x:0,y:0,z:0},{x:side*1.55,y:0.22,z:-0.24},0.045,PAL.bone,wing);
    rod({x:side*0.3,y:0.04,z:-0.04},{x:side*1.12,y:-0.5,z:-0.12},0.03,PAL.bone,wing);
    rod({x:side*0.23,y:0.03,z:-0.02},{x:side*0.72,y:-0.32,z:0.02},0.027,PAL.bone,wing);
    wingParts.push({wing,side});
  }
  const shadow = mesh(new THREE.CircleGeometry(0.58,24),0x07121b,dynamic,{transparent:true,opacity:0.35,depthWrite:false}); shadow.rotation.x = -Math.PI/2;
  const pulse = ring(1,PAL.heart,dynamic,0.035,{transparent:true,opacity:0.6,emissive:PAL.heart,emissiveIntensity:0.3}); pulse.rotation.x=-Math.PI/2;
  const targetRing = ring(0.58,PAL.gold,dynamic,0.055,{emissive:PAL.gold,emissiveIntensity:0.6});
  const ropeGeometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]);
  const rope = new THREE.Line(ropeGeometry,new THREE.LineBasicMaterial({color:PAL.bone})); dynamic.add(rope);
  const tetherGeometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]);
  const tether = new THREE.Line(tetherGeometry,new THREE.LineDashedMaterial({color:PAL.heart,dashSize:0.22,gapSize:0.14})); dynamic.add(tether);
  const trailGeometry = new THREE.BufferGeometry();
  trailGeometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(130*3),3));
  trailGeometry.setDrawRange(0,0);
  const trail = new THREE.Line(trailGeometry,new THREE.LineBasicMaterial({color:PAL.cyan,transparent:true,opacity:0.33})); dynamic.add(trail);
  const ghost = new THREE.Line(new THREE.BufferGeometry(),new THREE.LineDashedMaterial({color:0xdda9ed,transparent:true,opacity:0.55,dashSize:0.3,gapSize:0.24})); dynamic.add(ghost);
  let ghostSource=null;

  let course = null, yaw = Math.PI/2, pitch = 0.53, view = 'follow', fresh = true;
  let platformEntries = [], anchorEntries = [], gateEntries = [], windEntries = [], objectEntries = new Map(), ringEntries = [], socketEntries = [], goalEntry;
  let occluders = [];
  const aim = new THREE.Vector3(), follow = new THREE.Vector3(), raycaster = new THREE.Raycaster();
  const desired = new THREE.Vector3(), camDelta = new THREE.Vector3();
  const up = new THREE.Vector3(0,1,0);

  function disposeTree(group) {
    group.traverse(n => {
      n.geometry?.dispose();
      if (n.userData.label) { n.material.map?.dispose(); n.material.dispose(); }
      else if(n.isLineSegments || n.isLine) n.material?.dispose();
    });
    group.clear();
  }
  function decorate(next) {
    const region=next.region||'', b=next.bounds, center=(b.minX+b.maxX)/2;
    const palette=region.includes('Wood')?[0x183d3c,0x325958]:region.includes('Sea')?[0x254653,0x508386]:region.includes('Heights')?[0x253f55,0x5f8199]:region.includes('Necropolis')?[0x292638,0x53435f]:[0x132b39,0x2a4854];
    scene.background.setHex(palette[0]); scene.fog.color.setHex(palette[0]);
    // Atlas silhouettes remain outside the traversable islands. They are scenery, not hidden routes.
    if(region.includes('Wood')) {
      for(let i=0;i<7;i++) {
        const x=b.minX+3+i*8,z=(i%2?b.minZ-9:b.maxZ+10),h=11+(i%3)*4;
        const trunk=mesh(new THREE.CylinderGeometry(0.6,1.5,h,6),0x3d5148,world); trunk.position.set(x,h/2-8,z); trunk.rotation.z=(i%2?1:-1)*0.09;
        for(let j=0;j<3;j++){const canopy=ball(4-j*0.6,j%2?0x436f5b:0x345c50,world,x+(j-1)*2,h-8+j*1.5,z);canopy.scale.y=0.75;}
        const cap=mesh(new THREE.ConeGeometry(2.1,0.9,7),0xbb786c,world);cap.position.set(x+4,-1,z-2);
        box(0.45,3,0.45,0xd0c4a3,world,x+4,-2.8,z-2);
      }
    } else if(region.includes('Necropolis')) {
      for(let i=0;i<10;i++) {
        const x=b.minX+i*6,z=i%2?b.minZ-13:b.maxZ+13,h=8+(i*7%11);
        box(4.6,h,5,0x3d394b,world,x,h/2-7,z);
        const roof=mesh(new THREE.ConeGeometry(4,3.5,4),0x655065,world);roof.position.set(x,h-5.3,z);roof.rotation.y=Math.PI/4;
        for(let j=0;j<3;j++) box(0.55,1.1,0.04,j%2?0xae8870:0xd0a272,world,x-1+j,h-10,z+(i%2?2.52:-2.52),{emissive:0xb7906d,emissiveIntensity:0.15});
      }
    } else if(region.includes('Industrial')) {
      for(let i=0;i<6;i++) {
        const x=b.minX+i*10,z=b.maxZ+12,h=9+(i%3)*3;
        const stack=mesh(new THREE.CylinderGeometry(1.1,1.8,h,8),0x3c535d,world);stack.position.set(x,h/2-7,z);
        const collar=ring(1.25,0x8c7862,world,0.23);collar.rotation.x=-Math.PI/2;collar.position.set(x,h-7,z);
        for(let j=0;j<3;j++) {const puff=ball(1.2+j*0.5,0x47606a,world,x+j*0.8,h-4+j*2,z);puff.scale.y=0.6;}
      }
    } else if(region.includes('Heights')) {
      for(let i=0;i<8;i++) {
        const x=b.minX+i*9,z=i%2?b.minZ-16:b.maxZ+14,h=14+(i%4)*3;
        const mountain=mesh(new THREE.ConeGeometry(6,h,5),0x506e83,world);mountain.position.set(x,h/2-12,z);
        const snow=mesh(new THREE.ConeGeometry(2.1,h*0.35,5),0x9dbac8,world);snow.position.set(x,h-12-h*0.35/2+0.04,z);
      }
    } else if(region.includes('Nile')) {
      for(let i=0;i<4;i++) {
        const pyramid=mesh(new THREE.ConeGeometry(9+i,12+i*2,4),0x8d7663,world);pyramid.rotation.y=Math.PI/4;pyramid.position.set(center-18+i*14,-2,b.minZ-19-(i%2)*6);
      }
    } else if(region.includes('Sea')) {
      const mastX=center-8,mastZ=b.minZ-13;
      rod({x:mastX,y:-8,z:mastZ},{x:mastX,y:9,z:mastZ},0.2,0x6b7b79,world);
      const sail=new THREE.BufferGeometry();sail.setAttribute('position',new THREE.Float32BufferAttribute([mastX,8,mastZ,mastX,0,mastZ,mastX+6,0,mastZ],3));sail.computeVertexNormals();mesh(sail,0x8db4af,world,{side:THREE.DoubleSide});
      for(let i=0;i<6;i++){const rock=ball(3.6,0x527c7d,world,b.minX+i*9,-6,b.maxZ+12);rock.scale.set(1,1.7,0.8);}
    } else if(region.includes('Scareground')) {
      const centerWheel={x:center,y:7,z:b.minZ-17};
      const wheel=ring(7,0x9b6a80,world,0.18);wheel.position.copy(vec(centerWheel));
      for(let i=0;i<10;i++) {
        const a=i*Math.PI/5,end={x:center+Math.cos(a)*7,y:7+Math.sin(a)*7,z:centerWheel.z};
        rod(centerWheel,end,0.055,0x8f7485,world);box(1.4,1.2,1.4,i%2?0xc39173:0x9381ac,world,end.x,end.y-0.7,end.z);
      }
      rod({x:center-4,y:-8,z:centerWheel.z},{x:center,y:7,z:centerWheel.z},0.3,0x675976,world);
      rod({x:center+4,y:-8,z:centerWheel.z},{x:center,y:7,z:centerWheel.z},0.3,0x675976,world);
    } else if(region.includes('Appetit')) {
      for(let i=0;i<5;i++) {
        const x=b.minX+i*12,z=b.maxZ+13;
        box(0.3,12,0.3,0x8d9e9e,world,x,-0.5,z);
        for(let j=-1;j<=1;j++) box(0.2,3.4,0.2,0xaebcb4,world,x+j*0.65,6,z);
        box(1.5,0.25,0.3,0xaebcb4,world,x,4.5,z);
      }
    } else if(region.includes('Beyond')) {
      for(let i=0;i<18;i++) {
        const a=i*2.399,star=ball(0.12+(i%3)*0.09,0xd4cee6,world,center+Math.cos(a)*30,9+(i*11%20),Math.sin(a)*35,{emissive:0xd4cee6,emissiveIntensity:0.8});
        if(i%5===0){const orbit=ring(2.5,0x6f7893,world,0.03);orbit.position.copy(star.position);orbit.rotation.set(0.4,0.6,i);}
      }
    }
  }
  function load(next) {
    disposeTree(world); course = next; fresh = true; yaw = Math.PI/2; pitch = 0.53; view = 'follow'; ghostSource=null; ghost.visible=false;
    platformEntries = []; anchorEntries = []; gateEntries = []; windEntries = []; objectEntries = new Map(); ringEntries = []; socketEntries = []; occluders=[];
    const accent = next.color || PAL.cyan;
    for (const p of next.platforms) {
      const g = new THREE.Group(); world.add(g);
      const m = mesh(rampGeometry(p),p.color||0x536b70,g); m.position.set(p.x,p.y,p.z); occluders.push(m);
      const edge = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry,25),new THREE.LineBasicMaterial({color:0x88a09d,transparent:true,opacity:0.5})); edge.position.copy(m.position); g.add(edge);
      let preview=null;
      if(p.requires) { preview=label('HEART GROWTH / PREVIEW','#b4e5d2',0.44);preview.position.set(p.x,p.y+1.25,p.z);g.add(preview); }
      // Centre marks sit on the exact same sloping surface as the collision top.
      if (p.w > 2 && p.d > 2 && !p.low) {
        for (let x=-p.w/2+1; x<p.w/2; x+=3) {
          const stripe=box(0.65,0.025,0.08,0x95aaa2,g,p.x+x,p.y+(p.slopeX||0)*x+0.025,p.z);
          stripe.rotation.z=Math.atan(p.slopeX||0);
        }
      }
      platformEntries.push({data:p,group:g,mesh:m,edge,preview});
    }
    // Groundless backdrop: it does not look like a walkable collision floor.
    const b=next.bounds, cx=(b.minX+b.maxX)/2, cz=(b.minZ+b.maxZ)/2;
    for (let i=0;i<18;i++) {
      const theta=i*2.399963, radius=28+(i%5)*8;
      const rock=mesh(new THREE.ConeGeometry(2+(i%3),9+(i%4)*3,5),0x203e4b,world);
      rock.position.set(cx+Math.cos(theta)*radius,-11-(i%5)*3,cz+Math.sin(theta)*radius); rock.rotation.z=Math.PI;
    }
    decorate(next);
    const start=ring(0.8,accent,world,0.05); start.rotation.x=-Math.PI/2; start.position.set(next.spawn.x,next.spawn.y+0.04,next.spawn.z);
    const startTag=label('START  /  '+next.name,'#a6e9df',0.55); startTag.position.set(next.spawn.x,next.spawn.y+2.9,next.spawn.z); world.add(startTag);
    for (const a of next.anchors||[]) {
      const g=new THREE.Group(); g.position.set(a.x,a.y,a.z); world.add(g);
      const m=ring(a.kind==='climb'?0.39:0.48,a.kind==='climb'?PAL.coral:PAL.gold,g,0.08,{emissive:a.kind==='climb'?PAL.coral:PAL.gold,emissiveIntensity:0.18}); m.rotation.y=Math.PI/2;
      ball(0.11,PAL.bone,g,0,0,0);
      const tag=label(a.kind==='climb'?'GRIP  /  CLIMB':'GRAB  /  SWING',a.kind==='climb'?'#ffb59d':'#ffda92',0.42); tag.position.y=0.9; g.add(tag);
      const mast=rod({x:0,y:0.25,z:0},{x:0,y:2.6,z:0},0.07,0x547276,g);
      box(0.9,0.1,0.1,0x547276,g,0,2.6,0);
      anchorEntries.push({data:a,group:g,ring:m});
    }
    for (const w of next.winds||[]) {
      const g=new THREE.Group(); g.position.set(w.x,w.y,w.z); world.add(g);
      const lines=[];
      for(let i=0;i<18;i++) {
        const line=mesh(new THREE.CylinderGeometry(0.025,0.025,0.8,4),PAL.cyan,g,{transparent:true,opacity:0.5,emissive:PAL.cyan,emissiveIntensity:0.5});
        line.userData.seed=i; lines.push(line);
      }
      const base=ring(Math.min(w.w,w.d)*0.44,PAL.cyan,g,0.035,{transparent:true,opacity:0.6}); base.rotation.x=-Math.PI/2; base.position.y=-w.h/2+0.06;
      const tag=label('WIND  /  HOLD JUMP','#a6e9df',0.45); tag.position.set(0,w.h/2+0.55,0); g.add(tag);
      windEntries.push({data:w,group:g,lines});
    }
    for (const o of next.objects||[]) {
      const g=new THREE.Group(); world.add(g);
      if(o.kind==='seed') {
        const seed=ball(0.28,o.color||PAL.gold,g,0,0.25,0); seed.scale.set(0.75,1.05,0.75);
        tube([[0,0.45,0],[0.04,0.66,0],[0.18,0.7,0]],0.025,0x9ed0a7,g);
        const leaf=ball(0.13,0x9ed0a7,g,0.2,0.68,0); leaf.scale.set(1.4,0.4,0.6);
      } else {
        box(0.5,0.5,0.5,o.color||PAL.coral,g,0,0.25,0);
        for(const x of [-0.19,0.19]) box(0.065,0.53,0.53,PAL.marrow,g,x,0.25,0);
        box(0.54,0.07,0.54,PAL.bone,g,0,0.25,0);
      }
      const halo=ring(0.43,PAL.heart,g,0.024); halo.rotation.x=-Math.PI/2; halo.position.y=0.03;
      objectEntries.set(o.id,{data:o,group:g,halo});
    }
    for(const s of next.sockets||[]) {
      const g=new THREE.Group(); g.position.set(s.x,s.y+0.025,s.z); world.add(g);
      const r=ring(s.r,PAL.heart,g,0.075,{emissive:PAL.heart,emissiveIntensity:0.25}); r.rotation.x=-Math.PI/2;
      const inset=mesh(new THREE.CircleGeometry(s.r*0.82,24),PAL.heart,g,{transparent:true,opacity:0.18,depthWrite:false}); inset.rotation.x=-Math.PI/2; inset.position.y=0.005;
      const tag=label(s.label||'OBJECT SOCKET','#ffb7cd',0.45); tag.position.y=1.8; g.add(tag);
      socketEntries.push({data:s,group:g,ring:r,inset,tag});
    }
    for(const gate of next.gates||[]) {
      const g=new THREE.Group(); world.add(g); g.position.set(gate.x,gate.y-gate.h/2,gate.z);
      const m=box(gate.w,gate.h,gate.d,0xb0576b,g,0,0,0,{transparent:true,opacity:0.78}); occluders.push(m);
      const edge=new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry),new THREE.LineBasicMaterial({color:PAL.heart})); g.add(edge);
      const tag=label('SOCKET LOCK','#ffb7cd',0.45); tag.position.y=gate.h/2+0.55; g.add(tag);
      gateEntries.push({data:gate,group:g});
    }
    for(const r of next.rings||[]) {
      const g=new THREE.Group(); g.position.set(r.x,r.y,r.z); world.add(g);
      const m=ring(Math.min(r.r,1.1),PAL.gold,g,0.065,{emissive:PAL.gold,emissiveIntensity:0.3}); m.rotation.y=Math.PI/2;
      const core=ball(0.13,PAL.gold,g,0,0,0,{emissive:PAL.gold,emissiveIntensity:0.6});
      const tag=label(r.label||'MEMORY', '#ffda92',0.36); tag.position.y=Math.min(r.r,1.1)+0.5; g.add(tag);
      ringEntries.push({data:r,group:g,ring:m,core});
    }
    const g=new THREE.Group(); g.position.copy(vec(next.goal)); world.add(g);
    const disc=ring(next.goal.r||1.3,PAL.cyan,g,0.1,{emissive:PAL.cyan,emissiveIntensity:0.5}); disc.rotation.x=-Math.PI/2; disc.position.y=0.08;
    const beacon=mesh(new THREE.CylinderGeometry(0.06,0.12,3.5,8),PAL.cyan,g,{transparent:true,opacity:0.65,emissive:PAL.cyan,emissiveIntensity:1}); beacon.position.y=1.8;
    const tag=label(next.goal.label||'FINISH','#a6e9df',0.6); tag.position.y=4.1; g.add(tag);
    const blockedTag=label('FINISH / STEPS STILL OPEN','#f0bdad',0.55); blockedTag.position.y=4.1; g.add(blockedTag);
    const doneTag=label('EXPERIMENT COMPLETE','#ffda92',0.55); doneTag.position.y=4.1; g.add(doneTag);
    goalEntry={group:g,disc,beacon,tag,blockedTag,doneTag};
    resize();
  }

  function resize() {
    const w=Math.max(1,canvas.clientWidth||canvas.width),h=Math.max(1,canvas.clientHeight||canvas.height);
    renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix();
  }
  function draw(lab,dt) {
    if(!course||course!==lab.course) load(lab.course);
    const p=lab.p, t=lab.time||0, upright=p.form==='upright', speed=Math.hypot(p.vx,p.vz), moving=speed>0.1;
    hero.position.set(p.x,p.y,p.z); hero.rotation.y=p.yaw||0;
    body.position.y=upright?0.96:0.36;
    body.rotation.x=upright?clamp(-speed*0.012,-0.16,0):(p.roll||0);
    body.scale.setScalar(upright?1:0.7);
    body.scale.y*=(1-(p.landSquash||0)*0.12);
    ribs.position.y=upright?0:-0.22;
    ribs.rotation.z=upright?Math.sin(t*6)*0.015:0;
    legs.visible=upright&&!!lab.kit.legs; legs.position.y=0.82;
    bundledLegs.visible=!upright&&!!lab.kit.legs;
    for(const part of legParts) {
      part.upper.rotation.x=p.gliding?0.25:p.grounded?Math.sin(t*speed*1.8+part.side)*Math.min(0.65,speed*0.09):-0.3*part.side;
      part.lower.rotation.x=p.grounded?Math.max(0,Math.sin(t*speed*1.8+part.side))*0.7:0.45;
    }
    for(const a of armParts) {
      a.arm.visible=!!lab.kit.arms;
      a.arm.rotation.z=p.grab?-a.side*0.45:a.side*0.1;
      a.arm.rotation.x=p.grab?-0.15:p.carrying?-1.6:p.gliding?-0.45:(upright&&moving?Math.sin(t*speed*1.8-a.side)*0.45:0.08);
      a.fore.rotation.x=p.carrying?-0.5:p.grab?0.1:-0.24;
    }
    wings.visible=!!lab.kit.wing;
    for(const w of wingParts) {
      w.wing.rotation.y=w.side*(p.gliding?0.1+Math.sin(t*5)*0.035:1.05);
      w.wing.rotation.z=w.side*(p.gliding?Math.sin(t*3.8)*0.035:0.08);
      w.wing.scale.setScalar(p.gliding?1:0.7);
    }
    heart.visible=!!lab.kit.heart;
    heart.scale.setScalar(1+Math.sin(t*7)*0.08+(lab.heartPulse||0)*0.25);
    // A shadow on the actual highest surface under the player's feet, never on empty air.
    let floor=-Infinity;
    for(const e of platformEntries) {
      const on=isActive(lab,e.data); e.mesh.visible=on; const a=e.data;
      for(const child of e.group.children) if(child!==e.edge&&child!==e.preview)child.visible=on;
      e.edge.material.color.setHex(on?0x88a09d:0xb4e5d2);e.edge.material.opacity=on?0.5:0.24;
      if(e.preview)e.preview.visible=!on;
      if(on&&Math.abs(p.x-a.x)<=a.w/2&&Math.abs(p.z-a.z)<=a.d/2) {
        const y=a.y+(a.slopeX||0)*(p.x-a.x); if(y<=p.y+0.12) floor=Math.max(floor,y);
      }
    }
    shadow.visible=Number.isFinite(floor); shadow.position.set(p.x,floor+0.035,p.z);
    shadow.scale.setScalar(clamp(1-(p.y-floor)*0.025,0.4,1));
    for(const e of anchorEntries) { e.group.visible=isActive(lab,e.data); e.ring.rotation.z=t*0.25; }
    for(const e of gateEntries) e.group.visible=!lab.latched.has(e.data.requires);
    for(const e of objectEntries.values()) {
      const o=lab.objects.find(item=>item.id===e.data.id); if(!o) continue;
      e.group.position.set(o.x,o.y,o.z); e.halo.rotation.z=t;
      e.group.rotation.y=lab.p.carrying===o.id?p.yaw:0;
    }
    for(const e of ringEntries) {
      e.group.visible=!lab.collected.has(e.data.id); e.ring.rotation.y=Math.PI/2+Math.sin(t*1.4)*0.18; e.core.rotation.y=t*1.5;
    }
    for(const e of socketEntries) {
      const on=lab.latched.has(e.data.id); e.ring.material=material(on?PAL.cyan:PAL.heart,{emissive:on?PAL.cyan:PAL.heart,emissiveIntensity:0.25});
      e.tag.visible=!on; e.inset.visible=!on;
    }
    for(const e of windEntries) {
      e.group.visible=isActive(lab,e.data); const w=e.data;
      const direction=new THREE.Vector3(w.vx||0,w.vy||1,w.vz||0).normalize();
      for(let i=0;i<e.lines.length;i++) {
        const m=e.lines[i], wrap=v=>((v%1)+1)%1-0.5;
        m.position.set(wrap(i*0.37+t*direction.x*0.5)*w.w,wrap(i*0.618+t*direction.y*0.33)*w.h,wrap(i*0.71+t*direction.z*0.5)*w.d);
        m.quaternion.setFromUnitVectors(up,direction);
      }
    }
    goalEntry.beacon.scale.y=0.8+Math.sin(t*2)*0.12;
    goalEntry.disc.rotation.z=t*0.18;
    const ready=(course.rings||[]).every(r=>lab.collected.has(r.id))&&(course.requirements||[]).every(id=>lab.events.has(id));
    const goalColor=lab.finished?PAL.gold:ready?PAL.cyan:0xbe8374;
    goalEntry.disc.material=material(goalColor,{emissive:goalColor,emissiveIntensity:0.5});
    goalEntry.beacon.material=material(goalColor,{transparent:true,opacity:ready?0.65:0.38,emissive:goalColor,emissiveIntensity:1});
    goalEntry.tag.visible=ready&&!lab.finished;goalEntry.blockedTag.visible=!ready;goalEntry.doneTag.visible=lab.finished;
    const attached=p.grab&&(course.anchors||[]).find(a=>a.id===p.grab.id);
    rope.visible=!!attached;
    if(attached) {
      const attr=rope.geometry.attributes.position;
      attr.setXYZ(0,p.x,p.y+1,p.z); attr.setXYZ(1,attached.x,attached.y,attached.z); attr.needsUpdate=true; rope.geometry.computeBoundingSphere();
    }
    const target=lab.target;
    targetRing.visible=!!target;
    if(target) { targetRing.position.set(target.x,target.y+0.25,target.z); targetRing.quaternion.copy(camera.quaternion); targetRing.scale.setScalar(1+Math.sin(t*6)*0.08); }
    const heartAmt=lab.heartPulse||0;
    pulse.visible=heartAmt>0.01;
    pulse.position.set(p.x,p.y+0.25,p.z); pulse.scale.setScalar(0.7+(1-clamp(heartAmt,0,1))*3.5);
    const pulled=lab.heartTarget?lab.objects.find(o=>o.id===lab.heartTarget):null;
    tether.visible=heartAmt>0.05&&!!pulled;
    if(tether.visible) {
      const attr=tether.geometry.attributes.position;
      attr.setXYZ(0,p.x,p.y+(upright?1.3:0.6),p.z); attr.setXYZ(1,pulled.x,pulled.y+0.25,pulled.z); attr.needsUpdate=true; tether.computeLineDistances(); tether.geometry.computeBoundingSphere();
    }
    if(lab.trail?.length>1) {
      const points=lab.trail.slice(-130), attr=trail.geometry.attributes.position;
      points.forEach((pt,i)=>attr.setXYZ(i,pt.x,pt.y+0.08,pt.z));
      attr.needsUpdate=true; trail.geometry.setDrawRange(0,points.length); trail.geometry.computeBoundingSphere(); trail.visible=true;
    } else trail.visible=false;
    if(lab.comparisonGhost!==ghostSource) {
      ghostSource=lab.comparisonGhost;
      const points=(ghostSource||[]).filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z));
      const stride=Math.max(1,Math.ceil(points.length/900));
      const positions=points.filter((_,i)=>i%stride===0).map(p=>new THREE.Vector3(p.x,p.y+0.14,p.z));
      ghost.geometry.dispose(); ghost.geometry=new THREE.BufferGeometry().setFromPoints(positions);
      ghost.visible=positions.length>1; if(ghost.visible)ghost.computeLineDistances();
    }

    const easing=1-Math.exp(-Math.min(dt,0.1)*9);
    aim.set(p.x,p.y+(upright?1:0.7),p.z);
    if(fresh) follow.copy(aim); else follow.lerp(aim,easing);
    if(view==='overview') {
      const b=course.bounds, span=Math.max(b.maxX-b.minX,(b.maxZ-b.minZ)/Math.max(0.65,camera.aspect));
      const center=new THREE.Vector3((b.minX+b.maxX)/2,1,(b.minZ+b.maxZ)/2);
      const dist=Math.max(30,span*0.8);
      desired.copy(center).add(new THREE.Vector3(-dist*0.28,dist*0.8,dist*0.52));
      camera.position.lerp(desired,fresh?1:easing); camera.lookAt(center);
    } else {
      const distance=(p.grab?11:p.gliding?10.8:9.1)*(camera.aspect<1?1.2:1);
      desired.set(follow.x-Math.sin(yaw)*Math.cos(pitch)*distance,follow.y+Math.sin(pitch)*distance,follow.z-Math.cos(yaw)*Math.cos(pitch)*distance);
      camDelta.copy(desired).sub(follow); const len=camDelta.length();
      raycaster.set(follow,camDelta.normalize()); raycaster.far=len;
      const hits=raycaster.intersectObjects(occluders.filter(m=>m.visible&&m.parent.visible),false);
      if(hits.length&&hits[0].distance<len) desired.copy(follow).addScaledVector(camDelta,Math.max(1.9,hits[0].distance-0.35));
      camera.position.lerp(desired,fresh?1:easing); camera.lookAt(follow);
    }
    fresh=false;
    renderer.render(scene,camera);
  }
  const api={
    load,draw,resize,
    rotate(dx,dy) { yaw-=dx; pitch=clamp(pitch+dy,0.14,1.15); },
    setView(mode) { view=mode==='overview'?'overview':'follow'; fresh=true; },
    recenter() { yaw=Math.PI/2; pitch=0.53; view='follow'; fresh=true; },
    getYaw() { return view==='overview'?Math.atan2(0.28,-0.52):yaw; },
    getView() { return view; },
    dispose() { disposeTree(world); disposeTree(dynamic); materials.forEach(m=>m.dispose()); renderer.dispose(); },
    scene,camera,renderer,
  };
  resize(); return api;
}
