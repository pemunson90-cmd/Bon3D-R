// Minimal local display support for the camera experiment. No production renderer imports.
const SKY = [0.055, 0.09, 0.13];
const UP = { x: 0, y: 1, z: 0 };
const minus = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a, b) => ({ x: a.y * b.z - a.z * b.y, y: a.z * b.x - a.x * b.z, z: a.x * b.y - a.y * b.x });
const unit = a => { const d = Math.hypot(a.x, a.y, a.z) || 1; return { x: a.x / d, y: a.y / d, z: a.z / d }; };

export function viewBasis(camera) {
  let forward = unit(minus(camera.target, camera.position));
  if (Math.abs(forward.y) > 0.9999) forward = unit({ x: forward.x, y: forward.y, z: 0.015 });
  const right = unit(cross(forward, UP));
  return { forward, right, up: cross(right, forward) };
}

export function projectPoint(camera, point, width, height, fov = 62) {
  const basis = viewBasis(camera), delta = minus(point, camera.position);
  const depth = dot(delta, basis.forward), scale = height / (2 * Math.tan(fov * Math.PI / 360));
  if (depth <= 0.08) return null;
  const x = width / 2 + dot(delta, basis.right) * scale / depth;
  const y = height / 2 - dot(delta, basis.up) * scale / depth;
  return { x, y, depth, visible: x >= 0 && x <= width && y >= 0 && y <= height };
}

export function cameraMatrix(camera, aspect, fov = 62) {
  const b = viewBasis(camera), p = camera.position, z = { x: -b.forward.x, y: -b.forward.y, z: -b.forward.z };
  const v = [b.right.x, b.up.x, z.x, 0, b.right.y, b.up.y, z.y, 0,
    b.right.z, b.up.z, z.z, 0, -dot(b.right, p), -dot(b.up, p), -dot(z, p), 1];
  const f = 1 / Math.tan(fov * Math.PI / 360), near = 0.08, far = 160;
  const projection = [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1,
    0, 0, 2 * far * near / (near - far), 0];
  const result = new Float32Array(16);
  for (let col = 0; col < 4; col++) for (let row = 0; row < 4; row++) {
    for (let k = 0; k < 4; k++) result[col * 4 + row] += projection[k * 4 + row] * v[col * 4 + k];
  }
  return result;
}

function vertex(out, p, normal, color) { out.push(p.x, p.y, p.z, normal.x, normal.y, normal.z, ...color); }
function quad(out, a, b, c, d, normal, color) {
  for (const p of [a, b, c, a, c, d]) vertex(out, p, normal, color);
}
function box(out, min, max, color) {
  const p = (x, y, z) => ({ x, y, z });
  const a = min, b = max;
  quad(out, p(a.x, a.y, a.z), p(a.x, a.y, b.z), p(a.x, b.y, b.z), p(a.x, b.y, a.z), { x: -1, y: 0, z: 0 }, color);
  quad(out, p(b.x, a.y, b.z), p(b.x, a.y, a.z), p(b.x, b.y, a.z), p(b.x, b.y, b.z), { x: 1, y: 0, z: 0 }, color);
  quad(out, p(a.x, b.y, b.z), p(b.x, b.y, b.z), p(b.x, b.y, a.z), p(a.x, b.y, a.z), UP, color);
  quad(out, p(a.x, a.y, a.z), p(b.x, a.y, a.z), p(b.x, a.y, b.z), p(a.x, a.y, b.z), { x: 0, y: -1, z: 0 }, color);
  quad(out, p(b.x, a.y, a.z), p(a.x, a.y, a.z), p(a.x, b.y, a.z), p(b.x, b.y, a.z), { x: 0, y: 0, z: -1 }, color);
  quad(out, p(a.x, a.y, b.z), p(b.x, a.y, b.z), p(b.x, b.y, b.z), p(a.x, b.y, b.z), { x: 0, y: 0, z: 1 }, color);
}
function surface(out, x, y, z, halfX, halfZ, color) {
  quad(out, { x: x - halfX, y, z: z - halfZ }, { x: x - halfX, y, z: z + halfZ },
    { x: x + halfX, y, z: z + halfZ }, { x: x + halfX, y, z: z - halfZ }, UP, color);
}
function ring(out, center, radius, width, color, vertical = false) {
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * Math.PI * 2, b = (i + 1) / 28 * Math.PI * 2;
    const p = (angle, r) => vertical ? { x: center.x + Math.cos(angle) * r, y: center.y + Math.sin(angle) * r, z: center.z }
      : { x: center.x + Math.cos(angle) * r, y: center.y, z: center.z + Math.sin(angle) * r };
    quad(out, p(a, radius), p(b, radius), p(b, radius - width), p(a, radius - width), vertical ? { x: 0, y: 0, z: -1 } : UP, color);
  }
}
function rod(out, a, b, radius, color) {
  const axis = unit(minus(b, a));
  const first = unit(cross(axis, Math.abs(axis.y) < 0.9 ? UP : { x: 1, y: 0, z: 0 }));
  const second = cross(axis, first);
  const sides = 6;
  const point = (base, angle) => ({ x: base.x + radius * (first.x * Math.cos(angle) + second.x * Math.sin(angle)),
    y: base.y + radius * (first.y * Math.cos(angle) + second.y * Math.sin(angle)),
    z: base.z + radius * (first.z * Math.cos(angle) + second.z * Math.sin(angle)) });
  for (let i = 0; i < sides; i++) {
    const lo = i / sides * Math.PI * 2, hi = (i + 1) / sides * Math.PI * 2, mid = (lo + hi) / 2;
    const n = { x: first.x * Math.cos(mid) + second.x * Math.sin(mid), y: first.y * Math.cos(mid) + second.y * Math.sin(mid), z: first.z * Math.cos(mid) + second.z * Math.sin(mid) };
    quad(out, point(a, lo), point(a, hi), point(b, hi), point(b, lo), n, color);
  }
}

function worldMesh(world) {
  const data = [];
  for (const b of world.boxes) {
    const color = b.color || [0.23, 0.32, 0.35];
    box(data, b.min, b.max, color);
    if (/floor|platform|bridge|step|ground|landing/.test(b.kind || '')) {
      const w = b.max.x - b.min.x, d = b.max.z - b.min.z;
      const y = b.max.y + 0.005, grid = color.map(c => Math.min(1, c * 1.18 + 0.035));
      for (let x = Math.ceil(b.min.x); x < b.max.x; x += 2) surface(data, x, y, (b.min.z + b.max.z) / 2, 0.012, d / 2, grid);
      for (let z = Math.ceil(b.min.z); z < b.max.z; z += 2) surface(data, (b.min.x + b.max.x) / 2, y, z, w / 2, 0.012, grid);
    }
  }
  return new Float32Array(data);
}

function heroMesh(out, player, world, time) {
  const c = Math.cos(player.yaw), s = Math.sin(player.yaw);
  const local = (x, y, z) => ({ x: player.x + x * c + z * s, y: player.y + y, z: player.z - x * s + z * c });
  const bone = [0.88, 0.85, 0.69], bright = [1, 0.98, 0.85], joint = [0.36, 0.38, 0.35], scarf = [1, 0.48, 0.23];
  const speed = Math.hypot(player.vx || 0, player.vz || 0);
  const gait = player.grounded ? Math.sin(time * 11) * Math.min(0.25, speed * 0.055) : 0.12;
  // No skull: the lab uses a ribcage, spine and limbs as its orientation silhouette.
  rod(out, local(0, 0.77, 0), local(0, 1.43, 0), 0.07, bone);
  for (const h of [1.02, 1.18, 1.33]) {
    rod(out, local(-0.26, h, -0.03), local(0.26, h, -0.03), 0.048, bright);
    for (const side of [-1, 1]) rod(out, local(side * 0.26, h, -0.03), local(side * 0.20, h - 0.06, 0.16), 0.045, bone);
  }
  rod(out, local(-0.21, 0.77, 0), local(0.21, 0.77, 0), 0.12, bone);
  rod(out, local(-0.34, 1.42, 0), local(0.34, 1.42, 0), 0.07, bone);
  rod(out, local(-0.13, 1.48, 0.03), local(0.15, 1.48, 0.03), 0.09, scarf);
  for (const side of [-1, 1]) {
    const swing = gait * side;
    const hip = local(side * 0.16, 0.74, 0), knee = local(side * 0.17, 0.4, swing), foot = local(side * 0.19, 0.08, -swing);
    rod(out, hip, knee, 0.075, bone); rod(out, knee, foot, 0.055, bright);
    rod(out, foot, local(side * 0.19, 0.08, 0.18 - swing), 0.085, bone);
    const shoulder = local(side * 0.34, 1.4, 0), elbow = local(side * 0.41, 1.07, -swing), hand = local(side * 0.42, 0.88, 0.10 - swing);
    rod(out, shoulder, elbow, 0.06, bone); rod(out, elbow, hand, 0.05, bright);
    rod(out, knee, local(side * 0.17, 0.42, swing), 0.09, joint);
  }
  let ground = -Infinity;
  for (const b of world.boxes) if (player.x >= b.min.x && player.x <= b.max.x && player.z >= b.min.z && player.z <= b.max.z && b.max.y <= player.y + 0.08) ground = Math.max(ground, b.max.y);
  if (Number.isFinite(ground)) ring(out, { x: player.x, y: ground + 0.012, z: player.z }, 0.37, 0.10, [0.07, 0.11, 0.13]);
}

const VERTEX_SOURCE = `
attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec3 aColor;
uniform mat4 uViewProjection;
uniform vec3 uEye;
varying vec3 vColor;
varying float vDistance;
void main() {
  vec3 light = normalize(vec3(-0.45, 0.85, -0.35));
  float diffuse = max(0.0, dot(aNormal, light));
  float rim = max(0.0, dot(aNormal, normalize(vec3(0.6, 0.3, 0.5))));
  vColor = aColor * (0.46 + diffuse * 0.53 + rim * 0.15);
  vDistance = distance(aPosition, uEye);
  gl_Position = uViewProjection * vec4(aPosition, 1.0);
}`;
const FRAGMENT_SOURCE = `
precision mediump float;
varying vec3 vColor;
varying float vDistance;
uniform vec3 uSky;
void main() {
  float fog = smoothstep(22.0, 100.0, vDistance);
  gl_FragColor = vec4(mix(vColor, uSky, fog), 1.0);
}`;

export function createRenderer(canvas) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'default' });
  if (!gl) throw new Error('This offline lab needs WebGL. Enable hardware acceleration or use another local browser when permitted.');
  const compile = (type, source) => {
    const shader = gl.createShader(type); gl.shaderSource(shader, source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(`Local shader compilation failed: ${gl.getShaderInfoLog(shader)}`);
    return shader;
  };
  const vertexShader = compile(gl.VERTEX_SHADER, VERTEX_SOURCE), fragmentShader = compile(gl.FRAGMENT_SHADER, FRAGMENT_SOURCE);
  const program = gl.createProgram(); gl.attachShader(program, vertexShader); gl.attachShader(program, fragmentShader); gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`Local renderer linking failed: ${gl.getProgramInfoLog(program)}`);
  gl.useProgram(program);
  const attributes = ['aPosition', 'aNormal', 'aColor'].map(name => gl.getAttribLocation(program, name));
  const vpLocation = gl.getUniformLocation(program, 'uViewProjection'), eyeLocation = gl.getUniformLocation(program, 'uEye'), skyLocation = gl.getUniformLocation(program, 'uSky');
  const staticBuffer = gl.createBuffer(), dynamicBuffer = gl.createBuffer();
  let currentBoxes = null, staticCount = 0;
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
  gl.uniform3fv(skyLocation, SKY);
  function bind(buffer) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    attributes.forEach((location, index) => { gl.enableVertexAttribArray(location); gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 36, index * 12); });
  }
  function render(world, player, cameras, opts = {}) {
    const ratio = Math.min(2, globalThis.devicePixelRatio || 1);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio)), height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
    if (world.boxes !== currentBoxes) {
      currentBoxes = world.boxes; const data = worldMesh(world); staticCount = data.length / 9;
      gl.bindBuffer(gl.ARRAY_BUFFER, staticBuffer); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    }
    const dynamic = [];
    heroMesh(dynamic, player, world, opts.time || 0);
    for (const beacon of world.beacons || []) {
      const done = opts.completed?.has(beacon.id);
      const color = done ? [0.39, 0.64, 0.53] : beacon.color || [1, 0.68, 0.29];
      const base = { x: beacon.x, y: (beacon.baseY ?? beacon.y-1.4) + 0.014, z: beacon.z };
      ring(dynamic, base, 0.62, done ? 0.10 : 0.07, color);
      if (!done) {
        ring(dynamic, { ...base, y: beacon.y }, 0.34, 0.06, color, true);
        rod(dynamic, { ...base, y: beacon.y - 0.32 }, { ...base, y: beacon.y + 0.32 }, 0.035, color);
      }
      if (opts.lockedId === beacon.id) ring(dynamic, { ...base, y: base.y + 0.011 }, 0.82, 0.07, [0.48, 0.93, 0.98]);
    }
    if (opts.showGuides) for (const [i,gate] of (world.gates || []).entries()) {
      const color = i < player.gate ? [0.29,0.58,0.48] : i === player.gate ? [1,0.71,0.32] : [0.51,0.78,0.70];
      ring(dynamic, {x:gate.x,y:gate.y+0.021,z:gate.z}, Math.min(.65,gate.r*.6), .055, color);
    }
    if (opts.showGuides) for (const pad of world.pads || []) {
      if (!Number.isFinite(pad.x) || !Number.isFinite(pad.z)) continue;
      ring(dynamic, { x: pad.x, y: (pad.y || 0) + 0.018, z: pad.z }, pad.radius || 0.7, 0.045, pad.color || [0.43, 0.71, 0.72]);
    }
    const dynamicData = new Float32Array(dynamic);
    gl.bindBuffer(gl.ARRAY_BUFFER, dynamicBuffer); gl.bufferData(gl.ARRAY_BUFFER, dynamicData, gl.DYNAMIC_DRAW);
    gl.enable(gl.SCISSOR_TEST);
    const count = Math.max(1, cameras.length);
    cameras.forEach((camera, index) => {
      const left = Math.floor(width * index / count), right = Math.floor(width * (index + 1) / count), viewportWidth = right - left;
      gl.viewport(left, 0, viewportWidth, height); gl.scissor(left, 0, viewportWidth, height);
      gl.clearColor(...SKY, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(vpLocation, false, cameraMatrix(camera, viewportWidth / height, opts.fov || 62));
      gl.uniform3f(eyeLocation, camera.position.x, camera.position.y, camera.position.z);
      bind(staticBuffer); gl.drawArrays(gl.TRIANGLES, 0, staticCount);
      bind(dynamicBuffer); gl.drawArrays(gl.TRIANGLES, 0, dynamicData.length / 9);
    });
    gl.disable(gl.SCISSOR_TEST);
  }
  return { render, destroy() { gl.deleteBuffer(staticBuffer); gl.deleteBuffer(dynamicBuffer); gl.deleteProgram(program); gl.deleteShader(vertexShader); gl.deleteShader(fragmentShader); } };
}
