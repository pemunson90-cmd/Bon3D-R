import * as THREE from '../vendor/three.webgpu.js';
import { createMotif } from './motifs.js';

// Atlas experiments own this renderer. Geometry comes directly from the collision
// surfaces; decoration never creates an invisible ledge or a compulsory obstacle.
const clamp = THREE.MathUtils.clamp;
const TAU = Math.PI * 2;

function textTexture(text, accent, small = false) {
  const canvas = document.createElement('canvas');
  canvas.width = small ? 512 : 768;
  canvas.height = 112;
  const c = canvas.getContext('2d');
  c.fillStyle = '#111c24';
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = accent;
  c.fillRect(0, 0, 9, canvas.height);
  c.strokeStyle = '#ffffff35';
  c.lineWidth = 3;
  c.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);
  c.fillStyle = '#f8f3df';
  c.font = `600 ${small ? 35 : 38}px system-ui, sans-serif`;
  c.textBaseline = 'middle';
  c.textAlign = 'center';
  c.fillText(text, canvas.width / 2, 57, canvas.width - 38);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function surfaceTexture(kind, colors) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = colors.ground;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#ffffff25';
  ctx.lineWidth = 3;
  if (kind === 'sand') {
    for (let i = 0; i < 8; i++) {
      ctx.beginPath();
      for (let x = 0; x <= 128; x += 4) {
        const y = i * 18 + Math.sin(x / 22 + i) * 4;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else if (kind === 'belt') {
    ctx.fillStyle = '#0b1c26';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#ffffff2a';
    for (let i = 0; i < 128; i += 32) ctx.fillRect(0, i, 128, 5);
    // Direction arrows are world-space meshes oriented from vx/vz below.
    // Leaving this texture directionless avoids contradictory rotated arrows.
  } else if (kind === 'metal') {
    ctx.fillStyle = '#223746';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = colors.accent;
    ctx.lineWidth = 5;
    ctx.strokeRect(16, 16, 96, 96);
    ctx.beginPath(); ctx.arc(64, 64, 28, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#e5f5ef';
    for (const [x, y] of [[10, 10], [118, 10], [10, 118], [118, 118]]) {
      ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill();
    }
  } else if (kind === 'butter') {
    ctx.fillStyle = '#f3cb61';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#fff4bb';
    for (let i = -3; i < 7; i++) {
      ctx.beginPath(); ctx.moveTo(i * 30, 0); ctx.lineTo(i * 30 + 64, 128); ctx.stroke();
    }
  } else if (kind === 'dough') {
    ctx.fillStyle = '#e8ba87';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#fff4ce';
    for (let i = 0; i < 17; i++) {
      const x = (i * 47 + 13) % 128, y = (i * 73 + 28) % 128;
      ctx.beginPath(); ctx.arc(x, y, 3 + i % 4, 0, TAU); ctx.fill();
    }
  } else if (kind === 'steam') {
    ctx.fillStyle = '#453f4c';
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = '#e7a754';
    for (let x = 12; x < 128; x += 22) for (let y = 12; y < 128; y += 22) {
      ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill();
    }
  } else if (kind === 'cloud') {
    ctx.fillStyle = '#9eaad2';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#f7ecff77';
    for (let r = 15; r <= 65; r += 15) {
      ctx.beginPath(); ctx.arc(64, 64, r, 0, TAU); ctx.stroke();
    }
  } else {
    ctx.strokeStyle = '#00000027';
    ctx.strokeRect(1, 1, 126, 126);
    ctx.beginPath(); ctx.moveTo(0, 64); ctx.lineTo(128, 64); ctx.moveTo(64, 0); ctx.lineTo(64, 64); ctx.stroke();
    ctx.fillStyle = '#ffffff10';
    ctx.fillRect(5, 5, 55, 55);
  }
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.NearestFilter;
  return texture;
}

function disposeTree(group) {
  const geometries = new Set(), materials = new Set(), textures = new Set();
  group.traverse(o => {
    if (o.geometry) geometries.add(o.geometry);
    if (o.material) for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      materials.add(m);
      for (const v of Object.values(m)) if (v?.isTexture) textures.add(v);
    }
  });
  for (const g of geometries) g.dispose();
  for (const m of materials) m.dispose();
  for (const t of textures) t.dispose();
  group.clear();
}

export async function createView(canvas) {
  const forceWebGL = new URLSearchParams(location.search).get('gl') === '1';
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  // Revision 187 Renderer.init catches WebGPU init failure, creates the
  // configured WebGL backend, and awaits its init before resolving. An error
  // here therefore means both available paths failed (or forced WebGL failed).
  await renderer.init();
  const backend = renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL2 fallback';
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(56, 1, 0.1, 220);
  const ambient = new THREE.HemisphereLight('#e8f3ff', '#495059', 2.1);
  const key = new THREE.DirectionalLight('#fff5d9', 2.4);
  key.position.set(-20, 35, 12);
  scene.add(ambient, key);
  const content = new THREE.Group();
  scene.add(content);
  let current, hero, shadow, body, legs, aura, rollAngle = 0;
  let surfaces = [], pickups = [], interactables = [], billboards = [], animated = [], occluders = [];
  let yaw = 0, pitch = 0.79, distance = 13, fresh = true, lastDeaths = -1;
  const target = new THREE.Vector3(), desired = new THREE.Vector3(), ray = new THREE.Raycaster();
  const direction = new THREE.Vector3(), camTarget = new THREE.Vector3();

  function mesh(geometry, color, parent = content, basic = false) {
    const material = basic ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshLambertMaterial({ color, flatShading: true });
    const obj = new THREE.Mesh(geometry, material);
    parent.add(obj);
    return obj;
  }
  function box(x, y, z, w, h, d, color, parent = content) {
    const m = mesh(new THREE.BoxGeometry(w, h, d), color, parent);
    m.position.set(x, y, z);
    return m;
  }
  function sphere(x, y, z, r, color, parent = content, sx = 1, sy = 1, sz = 1) {
    const m = mesh(new THREE.SphereGeometry(r, 10, 6), color, parent);
    m.position.set(x, y, z); m.scale.set(sx, sy, sz);
    return m;
  }
  function cylinder(x, y, z, radius, height, color, parent = content, top = radius) {
    const m = mesh(new THREE.CylinderGeometry(top, radius, height, 10), color, parent);
    m.position.set(x, y, z);
    return m;
  }
  function torus(x, y, z, radius, tube, color, parent = content, arc = TAU) {
    const m = mesh(new THREE.TorusGeometry(radius, tube, 5, 24, arc), color, parent);
    m.position.set(x, y, z);
    return m;
  }
  function label(text, x, y, z, width = 4.8, small = false) {
    const texture = textTexture(text, current.palette.accent, small);
    const material = new THREE.SpriteMaterial({ map: texture, transparent: false, depthTest: true, sizeAttenuation: true });
    const sprite = new THREE.Sprite(material);
    sprite.position.set(x, y, z);
    sprite.scale.set(width, width * 112 / (small ? 512 : 768), 1);
    content.add(sprite);
    return sprite;
  }
  function drawHero() {
    hero = new THREE.Group();
    content.add(hero);
    body = new THREE.Group();
    hero.add(body);
    const ivory = '#f4e8c3', shade = '#c6b897', dark = '#635e53';
    cylinder(0, 0.42, 0, 0.09, 0.8, ivory, body);
    for (let i = 0; i < 4; i++) {
      const r = torus(0, 0.35 + i * 0.15, -0.02, 0.33 - i * 0.025, 0.045, ivory, body, Math.PI * 1.82);
      r.rotation.x = Math.PI / 2; r.rotation.z = -0.15;
      r.scale.y = 0.76;
    }
    cylinder(0, 0.86, 0, 0.11, 0.16, shade, body);
    sphere(-0.2, 0.03, 0, 0.18, ivory, body, 1, 0.7, 1);
    sphere(0.2, 0.03, 0, 0.18, ivory, body, 1, 0.7, 1);
    box(0, 0.02, 0, 0.36, 0.12, 0.2, shade, body);
    // The strapped pelvis blade points forward. It is a silhouette detail only.
    const sword = cylinder(0, 0.06, 0.35, 0.045, 0.58, '#bbcbd2', body, 0.015);
    sword.rotation.x = Math.PI / 2;
    box(0, 0.06, 0.17, 0.27, 0.05, 0.05, dark, body);
    // Put the rotation pivot inside the cage, so a rolling torso does not orbit
    // around its pelvis and repeatedly clip an entire ribcage through the floor.
    body.children.forEach(part => { part.position.y -= 0.42; });
    legs = [];
    for (const x of [-0.19, 0.19]) {
      const leg = new THREE.Group(); leg.position.x = x; hero.add(leg);
      cylinder(0, -0.21, 0, 0.075, 0.4, ivory, leg);
      sphere(0, -0.43, 0.015, 0.1, shade, leg);
      cylinder(0, -0.65, 0, 0.06, 0.39, ivory, leg);
      box(0, -0.87, 0.09, 0.16, 0.12, 0.31, ivory, leg);
      legs.push(leg);
    }
    aura = torus(0, 0, 0, 0.67, 0.035, current.palette.accent, hero);
    aura.rotation.x = -Math.PI / 2;
    aura.material.dispose();
    aura.material = new THREE.MeshBasicMaterial({ color: current.palette.accent, transparent: true, opacity: 0.7 });
    aura.visible = false;
    shadow = mesh(new THREE.CircleGeometry(0.61, 24), '#0c1020', content, true);
    shadow.rotation.x = -Math.PI / 2;
    shadow.material.transparent = true; shadow.material.opacity = 0.27;
    shadow.material.depthWrite = false;
  }

  function drawSurface(s) {
    const group = new THREE.Group();
    content.add(group);
    const kind = s.kind || 'stone';
    const color = s.color || ({ sand: '#c79e58', belt: '#2c3947', metal: '#426474', butter: '#ecbd4b', dough: '#dca878', steam: '#454552', cloud: '#8998c5' }[kind]) || current.palette.ground;
    const h = s.h ?? 1;
    const slab = box(s.x, s.y - h / 2, s.z, s.w, h, s.d, color, group);
    occluders.push(slab);
    // A thin texture plane sits above the same top face, with no coplanar flicker.
    const texture = surfaceTexture(kind, { ...current.palette, ground: color });
    texture.repeat.set(Math.max(1, s.w / 3), Math.max(1, s.d / 3));
    if (kind === 'belt' && (s.vx || s.vz)) {
      texture.center.set(0.5, 0.5);
      texture.rotation = Math.atan2(-(s.vx || 0), -(s.vz || 0));
    }
    const top = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.d), new THREE.MeshLambertMaterial({ map: texture, color: '#ffffff' }));
    top.rotation.x = -Math.PI / 2; top.position.set(s.x, s.y + 0.012, s.z);
    group.add(top);
    if (kind === 'belt' && (s.vx || s.vz)) {
      const arrow = new THREE.Group();
      arrow.position.set(s.x, s.y + 0.035, s.z);
      arrow.rotation.y = Math.atan2(s.vx || 0, s.vz || 0);
      const tail = box(0, 0, 0, 0.16, 0.02, 1.4, current.palette.accent, arrow);
      const head = mesh(new THREE.ConeGeometry(0.3, 0.55, 3), current.palette.accent, arrow, true);
      head.position.z = 0.9; head.rotation.x = Math.PI / 2; head.scale.z = 0.08;
      group.add(arrow);
      animated.push({ type: 'belt', texture, s });
    }
    if (kind === 'steam') {
      const steam = new THREE.Group(); group.add(steam);
      const puffs = [];
      for (let i = 0; i < 5; i++) {
        const p = sphere(s.x, s.y + 0.6, s.z, 0.3, '#fff1d3', steam);
        p.material.transparent = true; p.material.opacity = 0.3; p.material.depthWrite = false;
        puffs.push(p);
      }
      animated.push({ type: 'steam', puffs, s });
    }
    let chargeRing;
    if (kind === 'metal' && current.mechanic === 'magnet') {
      chargeRing = torus(s.x, s.y + 0.045, s.z, Math.min(s.w, s.d, 4) * 0.35, 0.065, current.palette.secondary, group);
      chargeRing.rotation.x = -Math.PI / 2;
    }
    if (s.checkpoint) {
      const checkpoint = torus(s.x, s.y + 0.04, s.z, Math.min(s.w, s.d, 3) * 0.32, 0.035, current.palette.accent, group);
      checkpoint.rotation.x = -Math.PI / 2;
      const needle = mesh(new THREE.ConeGeometry(0.12, 0.45, 4), current.palette.accent, group);
      needle.position.set(s.x, s.y + 0.08, s.z - Math.min(s.d / 2 - 0.2, 1.6));
      needle.rotation.z = Math.PI / 2;
    }
    surfaces.push({ s, group, slab, chargeRing });
  }

  function drawProp(p) {
    if (p.motif) {
      const motif = createMotif(p, current.palette);
      if (motif) {
        content.add(motif.group);
        for (const animation of motif.animations) animated.push({ type: 'motif', ...animation });
        // These authored motifs stand outside player routes but still provide
        // camera clearance. Their meshes are batched by material per joint.
        motif.group.traverse(obj => { if (obj.isMesh) occluders.push(obj); });
      }
      return;
    }
    let geometry;
    const w = p.w ?? (p.r !== undefined ? p.r * 2 : 1), h = p.h ?? 1, d = p.d ?? w, r = p.r ?? w / 2;
    if (p.type === 'cylinder') geometry = new THREE.CylinderGeometry(r, r, h, 10);
    else if (p.type === 'cone') geometry = new THREE.ConeGeometry(r, h, 4);
    else if (p.type === 'sphere') geometry = new THREE.SphereGeometry(r, 10, 6);
    else if (p.type === 'torus') geometry = new THREE.TorusGeometry(r, p.h ?? p.w ?? 0.1, 5, 24);
    else geometry = new THREE.BoxGeometry(w, h, d);
    const m = mesh(geometry, p.color || current.palette.secondary);
    m.position.set(p.x, p.y, p.z); m.rotation.y = p.ry || 0;
    if (p.type === 'torus') m.rotation.x = Math.PI / 2;
    if (p.type === 'sphere' && (p.w || p.h || p.d)) m.scale.set(w / (r * 2), h / (r * 2), d / (r * 2));
    if ((h > 2 || r > 1) && p.type !== 'torus') occluders.push(m);
  }

  function drawPickup(p) {
    const group = new THREE.Group(); group.position.set(p.x, p.y, p.z); content.add(group);
    const color = p.optional ? '#f6a6e2' : p.quest ? current.palette.secondary : current.palette.accent;
    let geometry = new THREE.OctahedronGeometry(0.34);
    if (p.quest) {
      geometry.dispose();
      geometry = current.mechanic === 'sand' ? new THREE.BoxGeometry(.43, .6, .16)
        : current.mechanic === 'magnet' ? new THREE.TorusGeometry(.28, .1, 5, 8)
          : current.mechanic === 'heat' ? new THREE.SphereGeometry(.32, 8, 6)
            : new THREE.DodecahedronGeometry(.33, 0);
    }
    const token = mesh(geometry, color, group);
    const hoop = p.quest
      ? mesh(new THREE.TorusGeometry(.55, .035, 4, 4), '#fff5d5', group)
      : torus(0, 0, 0, 0.52, 0.025, '#fff5d5', group);
    if (p.quest) hoop.rotation.z = Math.PI / 4;
    const stem = mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.55, 5), color, group, true);
    stem.position.y = -0.7;
    const marker = label(p.optional ? 'BONUS' : p.quest ? 'LEG 2: ' + p.label : p.label, p.x, p.y + 1.1, p.z, p.quest ? 4.3 : 3.5, true);
    pickups.push({ p, group, token, hoop, marker, locked: null });
  }

  function drawNpc(group) {
    const style = current.mechanic;
    const base = style === 'sand' ? '#dfc999' : style === 'heat' ? '#f3e5c7' : style === 'magnet' ? '#5b7c83' : '#b7a8dc';
    cylinder(0, 0.7, 0, 0.33, 1.2, base, group, 0.25);
    sphere(0, 1.43, 0, 0.31, base, group);
    for (const x of [-0.12, 0.12]) sphere(x, 1.46, 0.27, 0.055, '#19202c', group);
    if (style === 'heat') {
      cylinder(0, 1.83, 0, 0.39, 0.39, '#fff6e7', group);
      sphere(-0.18, 2.02, 0, 0.24, '#fff6e7', group);
      sphere(0.18, 2.02, 0, 0.24, '#fff6e7', group);
    } else if (style === 'sand') {
      for (let y = 0.3; y <= 1.6; y += 0.19) {
        const band = torus(0, y, 0, y > 1.25 ? 0.3 : 0.32, 0.028, '#b79d71', group);
        band.rotation.x = Math.PI / 2;
      }
    } else if (style === 'magnet') {
      cylinder(-0.37, 1.43, 0, 0.08, 0.19, '#c7d5c4', group).rotation.z = Math.PI / 2;
      cylinder(0.37, 1.43, 0, 0.08, 0.19, '#c7d5c4', group).rotation.z = Math.PI / 2;
      box(0, 0.75, 0.32, 0.24, 0.3, 0.05, current.palette.accent, group);
    } else {
      const halo = torus(0, 1.98, 0, 0.4, 0.04, current.palette.accent, group);
      halo.rotation.x = -Math.PI / 2;
    }
    box(0.28, 0.94, 0.29, 0.42, 0.5, 0.08, '#5c493e', group).rotation.z = -0.2;
  }

  function drawInteractable(item) {
    const group = new THREE.Group(); group.position.set(item.x, item.y, item.z); content.add(group);
    let indicator;
    if (item.kind === 'quest') {
      indicator = mesh(new THREE.TorusGeometry(1.12, .09, 5, 4), current.palette.secondary, group);
      indicator.position.y = 1.3; indicator.rotation.z = Math.PI / 4;
      const inner = mesh(new THREE.TorusGeometry(.73, .035, 4, 4), '#eee0ba', group);
      inner.position.y = 1.3; inner.rotation.z = Math.PI / 4;
      for (const x of [-1.15, 1.15]) {
        cylinder(x,.6,0,.12,1.2,current.palette.secondary,group);
        const pennant=box(x,1.65,0,.32,.65,.09,current.palette.accent,group);pennant.rotation.z=x<0?-.15:.15;
      }
      const floorRing=torus(0,.045,0,1.3,.045,current.palette.secondary,group);floorRing.rotation.x=-Math.PI/2;
    } else if (item.kind === 'return' || item.kind === 'goal') {
      const color = item.kind === 'return' ? '#b2dae6' : current.palette.accent;
      indicator = torus(0, 1.28, 0, 1.1, 0.09, color, group);
      cylinder(-1.12, 0.48, 0, 0.13, 0.95, color, group);
      cylinder(1.12, 0.48, 0, 0.13, 0.95, color, group);
      const floorRing = torus(0, 0.045, 0, 1.15, 0.04, color, group);
      floorRing.rotation.x = -Math.PI / 2;
    } else if (item.kind === 'switch') {
      cylinder(0, 0.34, 0, 0.38, 0.68, current.palette.secondary, group);
      indicator = sphere(0, 0.85, 0, 0.24, current.palette.accent, group);
      const handle = cylinder(0, 0.7, 0, 0.05, 0.45, '#e4e0cd', group);
      handle.rotation.z = -0.35;
      if (item.flag === current.leg2?.entryFlag) {
        const badge=mesh(new THREE.TorusGeometry(.46,.055,4,4),current.palette.secondary,group);
        badge.position.y=1.5;badge.rotation.z=Math.PI/4;
        for(const x of [-.12,.12])box(x,1.5,0,.055,.38,.05,'#eee0ba',group);
      }
    } else drawNpc(group);
    const marker = label(item.kind === 'return' ? 'RETURN TO ATLAS' : item.label, item.x, item.y + (item.kind === 'quest' ? 3 : 2.7), item.z, item.kind === 'return' ? 4 : 4.5, true);
    interactables.push({ item, group, indicator, marker, markerState: '' });
  }

  function drawBackdrop() {
    const { bounds: b, palette: p, mechanic } = current;
    const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
    if (mechanic === 'sand') {
      const width=b.maxX-b.minX, depth=b.maxZ-b.minZ;
      const ground = mesh(new THREE.PlaneGeometry(Math.max(350,width+200),Math.max(350,depth+200)), p.fog);
      ground.rotation.x = -Math.PI / 2; ground.position.set(cx, -4, cz);
      for (let i = 0; i < 13; i++) {
        const a = i / 13 * TAU;
        const dune = mesh(new THREE.ConeGeometry(13 + i % 4 * 4, 11 + i % 3 * 5, 4), i % 2 ? p.secondary : p.ground);
        dune.position.set(cx + Math.cos(a) * (width/2+42+(i%3)*9), -2, cz + Math.sin(a) * (depth/2+42+(i%3)*9));
        dune.rotation.y = a;
      }
    } else if (mechanic === 'magnet') {
      for (let i = 0; i < 10; i++) {
        const x = cx + (i - 4.5) * 9, z = b.minZ - 16 - (i % 3) * 5;
        const h = 17 + i % 3 * 6;
        box(x, h / 2 - 4, z, 7, h, 7, i % 2 ? '#27383f' : '#37424a');
        cylinder(x, h - 3, z, 1.25, 5 + i % 3, p.secondary);
        for (let y = 2; y < h - 2; y += 3) box(x, y, z + 3.55, 4.6, 0.75, 0.03, p.accent);
      }
      const floor = mesh(new THREE.PlaneGeometry(300, 300), '#1c2930');
      floor.rotation.x = -Math.PI / 2; floor.position.y = -11;
    } else if (mechanic === 'heat') {
      const width=Math.max(160,b.maxX-b.minX+70),depth=Math.max(140,b.maxZ-b.minZ+70);
      box(cx, -7, cz, width, 5, depth, '#7c4541');
      box(cx, -4.4, cz, width, 0.15, depth, '#d8b192');
      for (let i = 0; i < 7; i++) {
        const x = b.minX - 12 + i * 13, z = b.minZ - 17;
        const jar = cylinder(x, 3, z, 3.2, 14, i % 2 ? '#647663' : '#b78061');
        cylinder(x, 10.25, z, 3.4, 0.7, '#d3c6a0');
        box(x, 3, z + 3.22, 3.6, 4.5, 0.07, '#f2e2be');
      }
    } else {
      const positions = [], colors = [];
      for (let i = 0; i < 280; i++) {
        const az = i * 2.399963, y = -0.15 + (i / 280) * 1.15;
        const radius = 115;
        const f = Math.sqrt(Math.max(0, 1 - y * y));
        positions.push(cx + Math.cos(az) * f * radius, y * radius, cz + Math.sin(az) * f * radius);
        const v = i % 5 === 0 ? 0.75 : 1;
        colors.push(v, 0.8 + 0.2 * v, 1);
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      const stars = new THREE.Points(geometry, new THREE.PointsMaterial({ size: 0.35, vertexColors: true, sizeAttenuation: true }));
      content.add(stars);
      const orb = sphere(cx - 38, 22, cz - 60, 13, '#686090');
      const orbit = torus(cx - 38, 22, cz - 60, 20, 0.25, p.accent);
      orbit.rotation.set(1.05, 0.3, 0.1);
      animated.push({ type: 'orbit', obj: orbit });
    }
    // A north pointer makes fixed-axis movement legible while orbiting the camera.
    const s = current.spawn;
    label('N  /  W or UP', s.x, s.y + 0.8, s.z - 3.2, 3.2, true);
  }

  function load(world) {
    disposeTree(content);
    current = world;
    surfaces = []; pickups = []; interactables = []; billboards = []; animated = []; occluders = [];
    scene.background = new THREE.Color(world.palette.sky);
    scene.fog = new THREE.Fog(world.palette.fog, 35, world.mechanic === 'gravity' ? 180 : 120);
    ambient.color.set(world.mechanic === 'heat' ? '#fff5df' : '#e4eafc');
    ambient.groundColor.set(world.palette.ground);
    key.color.set(world.mechanic === 'gravity' ? '#e4ddff' : '#fff5df');
    drawBackdrop();
    for (const s of world.surfaces) drawSurface(s);
    for (const p of world.props || []) drawProp(p);
    for (const p of world.pickups) drawPickup(p);
    for (const item of world.interactables) drawInteractable(item);
    for (const l of world.labels || []) billboards.push(label(l.text, l.x, l.y, l.z));
    drawHero();
    yaw = 0; pitch = 0.79; distance = 13; fresh = true; rollAngle = 0; lastDeaths = -1;
    target.set(world.spawn.x, world.spawn.y + 1, world.spawn.z);
    resize();
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, rect.width), height = Math.max(1, rect.height);
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.65));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }

  function update(state, dt, input = {}) {
    if (!current) return;
    const p = state.player, t = state.time;
    const torso = p.form === 'torso', speed = Math.hypot(p.vx, p.vz);
    if (lastDeaths !== state.deaths) fresh = true;
    lastDeaths = state.deaths;
    hero.scale.setScalar(torso ? 0.68 : 0.78);
    hero.position.set(p.x, p.y + (torso ? 0.35 : 0.74) - Math.min(0.28, (state.sink || 0) * 0.28), p.z);
    // Actor faces the same yaw used by simulation. It has no skull or mouth.
    hero.rotation.y = p.yaw || 0;
    if (torso) {
      rollAngle += speed * dt / 0.45;
      body.position.y = 0; body.rotation.x = rollAngle;
      body.rotation.z = 0;
      legs.forEach(l => { l.visible = false; });
    } else {
      body.position.y = 0.42 + (p.grounded ? Math.sin(t * speed * 2.8) * 0.025 : 0);
      body.rotation.set(0, 0, Math.sin(t * 5) * 0.015);
      legs.forEach((l, i) => {
        l.visible = true;
        l.rotation.x = p.grounded ? Math.sin(t * 12 + i * Math.PI) * Math.min(0.7, speed * 0.11) : -0.15;
      });
    }
    aura.visible = !!state.ability;
    aura.rotation.z = t * 1.5;
    aura.scale.setScalar(1 + Math.sin(t * 6) * 0.08);
    let shadowY = current.voidY ?? -12;
    for (const { s } of surfaces) {
      if (s.requires && !state.flags.has(s.requires)) continue;
      if (p.x >= s.x - s.w / 2 && p.x <= s.x + s.w / 2 && p.z >= s.z - s.d / 2 && p.z <= s.z + s.d / 2 && s.y <= p.y + 0.1) shadowY = Math.max(shadowY, s.y);
    }
    shadow.visible = p.y - shadowY < 18;
    shadow.position.set(p.x, shadowY + 0.028, p.z);
    const altitude = Math.max(0, p.y - shadowY);
    shadow.scale.setScalar(1 + Math.min(1.4, altitude * 0.08));
    shadow.material.opacity = Math.max(0.07, 0.3 - altitude * 0.02);
    for (const { s, group, chargeRing } of surfaces) {
      group.visible = !s.requires || state.flags.has(s.requires);
      if (chargeRing) {
        const charged = state.flags.has(s.id);
        chargeRing.material.color.set(charged ? '#adffd5' : current.palette.secondary);
        chargeRing.scale.setScalar(!charged && state.groundId === s.id && state.ability ? 1 + Math.sin(t * 8) * 0.05 : 1);
      }
    }
    for (const pickup of pickups) {
      const { p: item, group, token, hoop, marker } = pickup;
      const visible = !state.collected.has(item.id);
      const locked = !!item.requires && !state.flags.has(item.requires);
      group.visible = visible; marker.visible = visible;
      if (locked !== pickup.locked) {
        pickup.locked = locked;
        token.material.color.set(locked ? '#84909c' : item.optional ? '#f6a6e2' : item.quest ? current.palette.secondary : current.palette.accent);
        hoop.material.color.set(locked ? '#637180' : '#fff5d5');
        const oldMap = marker.material.map;
        marker.material.map = textTexture(locked ? 'LOCKED: ' + item.label : item.optional ? 'BONUS' : item.quest ? 'LEG 2: ' + item.label : item.label, current.palette.accent, true);
        marker.material.needsUpdate = true; oldMap.dispose();
      }
      token.rotation.y = t * 1.5;
      hoop.rotation.y = -t * 0.8;
      token.position.y = Math.sin(t * 3 + item.x) * 0.09;
      marker.material.opacity = 1;
    }
    for (const interaction of interactables) {
      const { item, indicator, marker } = interaction;
      const prerequisites = !item.requires || item.requires.every(flag => state.flags.has(flag) || state.collected.has(flag));
      if (item.kind === 'goal' && indicator) {
        const ready = current.pickups.filter(token => !token.optional && !token.quest).every(token => state.collected.has(token.id)) && prerequisites;
        indicator.material.color.set(state.complete ? '#adffd5' : ready ? current.palette.accent : '#7e8c96');
        indicator.scale.setScalar(ready && !state.complete ? 1 + Math.sin(t * 3) * 0.025 : 1);
        indicator.rotation.z = t * 0.13;
      } else if (item.kind === 'quest' && indicator) {
        const complete = state.flags.has(item.flag);
        indicator.material.color.set(complete ? '#adffd5' : prerequisites ? current.palette.secondary : '#7e8c96');
        indicator.scale.setScalar(prerequisites && !complete ? 1 + Math.sin(t*3)*.025 : 1);
        const status = complete ? 'LEG 2 COMPLETE' : prerequisites ? 'READY: ' + item.label : item.label;
        if (interaction.markerState !== status) {
          const old = marker.material.map;
          marker.material.map = textTexture(status,current.palette.secondary,true);marker.material.needsUpdate=true;old.dispose();
          interaction.markerState=status;
        }
      } else if (item.kind === 'switch' && indicator) {
        indicator.material.color.set(state.flags.has(item.flag) ? '#adffd5' : prerequisites ? current.palette.accent : '#7e8c96');
        if (item.flag === current.leg2?.entryFlag) {
          const status=state.flags.has(item.flag)?'LEG 2 ACCEPTED':prerequisites?'ACCEPT: '+current.leg2.title:'FINISH LEG 1 TO ACCEPT';
          if(interaction.markerState!==status){
            const old=marker.material.map;marker.material.map=textTexture(status,current.palette.secondary,true);marker.material.needsUpdate=true;old.dispose();interaction.markerState=status;
          }
        }
      }
    }
    for (const a of animated) {
      if (a.type === 'belt') {
        a.texture.offset.y = -t * Math.hypot(a.s.vx || 0, a.s.vz || 0) / 4;
      } else if (a.type === 'steam') {
        a.puffs.forEach((puff, i) => {
          puff.visible = !!state.ability;
          const phase = (t * 0.65 + i / a.puffs.length) % 1;
          puff.position.set(a.s.x + Math.sin(i * 7 + t) * phase * 0.5, a.s.y + phase * 4.3, a.s.z + Math.cos(i * 4 + t) * phase * 0.5);
          puff.scale.setScalar(0.6 + phase * 1.9);
          puff.material.opacity = (1 - phase) * 0.38;
        });
      } else if (a.type === 'orbit') a.obj.rotation.z = t * 0.03;
      else if (a.type === 'motif') {
        const active=!a.activeFlag||state.flags.has(a.activeFlag);
        if(a.hideInactive)a.obj.visible=active;
        if(!active){a.startedAt=undefined;a.obj.rotation[a.axis]=a.base;}
        else {a.startedAt??=t;a.obj.rotation[a.axis]=a.base+(t-a.startedAt)*a.speed;}
      }
    }
    if (input.recenter) { yaw = 0; pitch = 0.79; distance = 13; fresh = true; }
    yaw += input.yaw || 0;
    pitch = clamp(pitch + (input.pitch || 0), 0.42, 1.25);
    distance = clamp(distance + (input.zoom || 0), 7, 25);
    const overview = !!input.overview;
    const follow = 1 - Math.exp(-dt * 8);
    camTarget.set(p.x + p.vx * 0.13, p.y + 0.8, p.z + p.vz * 0.13);
    if (fresh) target.copy(camTarget); else target.lerp(camTarget, follow);
    const camDistance = overview ? 34 : distance;
    const camPitch = overview ? 1.33 : pitch;
    desired.set(target.x + Math.sin(yaw) * Math.cos(camPitch) * camDistance, target.y + Math.sin(camPitch) * camDistance, target.z + Math.cos(yaw) * Math.cos(camPitch) * camDistance);
    if (!overview) {
      direction.subVectors(desired, target).normalize();
      ray.set(target, direction); ray.far = camDistance;
      const hit = ray.intersectObjects(occluders.filter(o => o.parent.visible), false)[0];
      if (hit && hit.distance > 0.8) desired.copy(target).addScaledVector(direction, Math.max(0.8, hit.distance - 0.35));
    }
    if (fresh) camera.position.copy(desired); else camera.position.lerp(desired, 1 - Math.exp(-dt * 11));
    camera.lookAt(target);
    fresh = false;
    renderer.render(scene, camera);
  }

  return {
    backend, load, update, resize,
    dispose() { disposeTree(content); renderer.dispose(); },
  };
}
