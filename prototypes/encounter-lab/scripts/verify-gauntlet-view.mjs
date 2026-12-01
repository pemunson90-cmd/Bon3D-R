// Structural scene evidence only. Direct setup is not a playable route or observed rendering.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { root, vite, aliases } from './local-tools.mjs';

const sourceHashes = Object.fromEntries(['src/view.ts', 'src/gauntlet-art.ts', 'src/lab.ts', 'src/gauntlet.ts', 'src/contracts.ts'].map(path =>
  [path, createHash('sha256').update(readFileSync(join(root, path))).digest('hex')]));
const results = [];
const report = { kind: 'gauntlet-structural-scene-probe', createdAt: new Date().toISOString(), sourceHashes,
  setup: 'Real LabView, GauntletArt and EncounterLab bundled in memory from installed local packages. Fake Canvas2D text/atlas and graphics stub. Direct setup of route/phase/checkpoint state is structural evidence only.',
  browserCreated: false, rendererCreated: false, gpuCreated: false,
  limits: ['No pixels rendered or observed.', 'No browser-origin access or permission bypass.',
    'No device input, GPU frame rate, audio listening or feel acceptance.', 'Does not prove route completion or obstacle difficulty.'], results };
const originalDocument = globalThis.document;
function require(condition, message) { if (!condition) throw new Error(message); }
function close(a, b, epsilon = 0.0001) { return Math.abs(a - b) <= epsilon; }
function check(name, fn) {
  try { results.push({ name, pass: true, detail: fn() }); }
  catch (error) { results.push({ name, pass: false, error: String(error) }); }
}
try {
  const { build } = await vite();
  const entry = '\0gauntlet-view-structural';
  const built = await build({ configFile: false, root, logLevel: 'error', resolve: { alias: aliases },
    plugins: [{ name: 'gauntlet-view-structural', resolveId(id) { if (id.replaceAll('\\', '/').endsWith('/gauntlet-view-structural') || id === 'gauntlet-view-structural') return entry; },
      load(id) { if (id === entry) return `export { LabView } from ${JSON.stringify(join(root, 'src/view.ts'))};
        export { EncounterLab } from ${JSON.stringify(join(root, 'src/lab.ts'))};
        export { surfaceBelow } from ${JSON.stringify(join(root, 'src/motor/colliders.ts'))};
        export { Vector3, Matrix4 } from 'three/webgpu';`; } }],
    build: { write: false, minify: false, target: 'es2022', lib: { entry: 'gauntlet-view-structural', formats: ['es'] },
      rolldownOptions: { output: { codeSplitting: false } } } });
  const output = Array.isArray(built) ? built.flatMap(item => item.output) : built.output;
  const chunks = output.filter(item => item.type === 'chunk');
  require(chunks.length === 1 && !chunks[0].imports.length, 'Probe must be one in-memory bundle without runtime imports');
  const canvases = [];
  globalThis.document = { createElement(tag) {
    require(tag === 'canvas', `Unexpected DOM element ${tag}`);
    const canvas = { width: 0, height: 0, getContext(kind) { require(kind === '2d', `Unexpected context ${kind}`); return { fillRect() {}, fillText() {} }; } };
    canvases.push(canvas); return canvas;
  } };
  const { LabView, EncounterLab, Vector3, Matrix4, surfaceBelow } = await import('data:text/javascript;base64,' + Buffer.from(chunks[0].code).toString('base64'));
  const model = new EncounterLab();
  const view = new LabView({ info: { backend: 'STRUCTURAL STUB (no GPU)' }, resize: () => ({ w: 1280, h: 720 }), renderer: { render() {} } }, model);
  const art = view.art;
  const empty = () => ({ mx: 0, mz: 0, jump: false, jumpHeld: false, attack: false, charge: false,
    interact: false, ability: false, form: false, railX: 0, menuY: 0, skip: false });
  const update = () => view.update(1 / 60, 0, 0, false, false);
  const tick = () => { model.step(1 / 60, empty()); update(); };
  const meshBounds = mesh => {
    const attr = mesh.geometry.attributes.position;
    const min = { x: Infinity, y: Infinity, z: Infinity }, max = { x: -Infinity, y: -Infinity, z: -Infinity };
    for (let i = 0; i < attr.count; i++) {
      const vertex = new Vector3(attr.getX(i), attr.getY(i), attr.getZ(i)); mesh.localToWorld(vertex);
      for (const axis of ['x', 'y', 'z']) { min[axis] = Math.min(min[axis], vertex[axis]); max[axis] = Math.max(max[axis], vertex[axis]); }
    }
    return { min, max };
  };
  const inventory = () => {
    let nodes = 0, meshes = 0, triangles = 0, instances = 0;
    const geometry = new Set(), materials = new Set(), textures = new Set();
    view.scene.traverse(object => {
      nodes++;
      if (object.isMesh) {
        meshes++; geometry.add(object.geometry.uuid);
        const count = object.isInstancedMesh ? object.count : 1;
        if (object.isInstancedMesh) instances += object.count;
        triangles += (object.geometry.index?.count ?? object.geometry.attributes.position?.count ?? 0) / 3 * count;
      }
      const mats = object.material ? Array.isArray(object.material) ? object.material : [object.material] : [];
      for (const mat of mats) { materials.add(mat.uuid); if (mat.map) textures.add(mat.map.uuid); }
    });
    return { nodes, meshes, triangles: Math.ceil(triangles), instancedPaintMarks: instances, geometries: geometry.size,
      materials: materials.size, mappedTextures: textures.size, generatedCanvases: canvases.length,
      generatedCanvasPixels: canvases.reduce((sum, canvas) => sum + canvas.width * canvas.height, 0) };
  };

  check('Original and branch collision geometry remains authoritative beneath decoration', () => {
    update();
    require(view.solids.length === model.colliders.length, 'Collider/solid count mismatch');
    for (const col of model.colliders) {
      const mesh = view.solids.find(solid => solid.id === col.id)?.mesh;
      require(mesh, `Missing collider mesh ${col.id}`);
      const g = mesh.geometry.parameters;
      require(close(g.width, col.h.x * 2) && close(g.height, col.h.y * 2) && close(g.depth, col.h.z * 2), `Size mismatch ${col.id}`);
      for (const axis of ['x', 'y', 'z']) require(close(mesh.position[axis], col.c[axis]), `Position mismatch ${col.id}.${axis}`);
    }
    const roof = model.colliders.find(col => col.id === 'maintenance-roof');
    require(close(roof.c.y - roof.h.y, 1.18), 'Low maintenance clearance changed');
    const high = model.tells.find(tell => tell.id === 'high-retry');
    require(close(art.highPad.position.x, high.pos.x) && close(art.highPad.position.z, high.pos.z), 'High art ignores model tell');
    return { colliderMeshes: view.solids.length, highPad: { x: art.highPad.position.x, y: art.highPad.position.y, z: art.highPad.position.z }, lowClearance: 1.18 };
  });

  check('Optional stencils are supported by real surfaces and distinguish both branches', () => {
    const observations = [];
    for (const route of model.routes) {
      const paint = art.routePaint.get(route.id); require(paint && paint.count > 0, `Missing route paint ${route.id}`);
      for (let i = 0; i < paint.count; i++) {
        const matrix = new Matrix4(); paint.getMatrixAt(i, matrix); const pos = new Vector3().setFromMatrixPosition(matrix);
        const ground = surfaceBelow(model.colliders, pos.x, pos.y + 0.1, pos.z, 0.2);
        require(ground !== null && close(pos.y - ground, 0.04), `Floating stencil ${route.id}:${i}`);
      }
      observations.push({ id: route.id, supportedStencils: paint.count, color: paint.material.color.getHex() });
    }
    require(observations[0].color !== observations[1].color, 'Route stencil colors are indistinguishable in state');
    return observations;
  });

  check('Central retry stays at service junction while active mark follows saved retry', () => {
    const service = model.tells.find(tell => tell.id === 'service-beacon').pos;
    require(close(art.retryPad.position.x, service.x) && close(art.retryPad.position.z, service.z), 'Service beacon drifted from its trigger');
    model.player.teleport(service.x, 0.55, service.z);
    model.retryPoint = { id: 'service', label: 'Structural service', pos: { x: service.x, y: 0.55, z: service.z }, activated: true }; update();
    require(art.retrySaved.visible && !art.retryWaiting.visible, 'Service saved status');
    const high = model.tells.find(tell => tell.id === 'high-retry').pos;
    model.routes.find(route => route.id === 'scaffold').complete = true;
    model.retryPoint = { id: 'high-perch', label: 'Structural high', pos: { x: high.x, y: 3.55, z: high.z }, activated: true };
    model.player.teleport(high.x, 3.55, high.z); update();
    require(close(art.retryPad.position.x, service.x) && close(art.retryPad.position.z, service.z), 'Central beacon moved to active retry');
    require(close(art.activeRetry.position.x, high.x) && close(art.activeRetry.position.z, high.z), 'Active retry mark not moved');
    require(art.highLabels[2].visible && !art.highLabels[0].visible, 'High retry unlock/saved label');
    return { service: { x: service.x, z: service.z }, activeHigh: { x: high.x, z: high.z }, setup: 'Direct checkpoint/route state' };
  });

  check('Route targets have separate vent/counterweight silhouettes and readable completion state', () => {
    const results = [];
    for (const id of ['vent-relay', 'counterweight']) {
      const target = model.targets.find(target => target.id === id); require(target?.encounter === -1, `Not an optional target ${id}`);
      model.player.teleport(target.pos.x, target.pos.y, target.pos.z + 2); target.available = true; target.complete = false; update();
      const object = view.targets.get(id); require(object.status[1].visible, `Missing Poke status ${id}`);
      target.complete = true; target.available = false; update();
      require(object.status[2].visible && !object.shell.visible, `Missing completion status ${id}`);
      results.push({ id, routeId: target.routeId, shape: object.core.geometry.type });
    }
    require(results[0].shape !== results[1].shape, 'Optional targets share the same anonymous shape');
    return results;
  });

  check('Branch pressure keeps its full z17 volume and steam stays inside that volume', () => {
    model.hazards = [{ id: 'maintenance-pressure', encounter: -1, kind: 'box', pos: { x: 17, y: 0, z: 17 }, halfX: 0.7, halfZ: 2,
      radius: 0, thickness: 0, height: 1.15, state: 'active', progress: 0.5 }]; update();
    const h = model.hazards[0], object = view.hazards.get(h.id), volume = meshBounds(object.fill);
    require(close(volume.min.z, 15) && close(volume.max.z, 19), 'Branch hazard was clipped to court safe line');
    require(close(volume.max.y - volume.min.y, h.height), 'Pressure volume height mismatch');
    const steam = art.steam.get(h.id); require(steam?.root.visible, 'Pressure steam absent');
    for (const particle of steam.particles) {
      const box = meshBounds(particle);
      require(box.min.x >= h.pos.x - h.halfX - 0.0001 && box.max.x <= h.pos.x + h.halfX + 0.0001, 'Steam exceeds pressure width');
      require(box.min.z >= h.pos.z - h.halfZ - 0.0001 && box.max.z <= h.pos.z + h.halfZ + 0.0001, 'Steam exceeds pressure depth');
      require(box.min.y >= -0.0001 && box.max.y <= h.height + 0.0001, 'Steam exceeds pressure height');
    }
    const gauge = art.gauges.find(gauge => gauge.id === h.id); require(gauge && close(gauge.shuttle.position.y, 0.65), 'Pressure piston does not show active state');
    return { pressureBounds: volume, steamParticles: steam.particles.length, gaugeState: 'active' };
  });

  check('Double waves retain height and safe boundary while exterior machinery follows phases', () => {
    model.start(2); model.player.teleport(60, 8, 3);
    Object.assign(model.states[2], { phase: 'waves', phaseTime: (12.85 - 0.8) / 5.8, duration: 3.5 }); tick();
    const observations = [];
    for (const h of model.hazards.filter(h => h.kind === 'ring')) {
      const object = view.hazards.get(h.id), volume = meshBounds(object.fill);
      require(close(volume.max.y - volume.min.y, h.height) && volume.max.z <= 6.0001, 'Double wave geometry mismatch');
      observations.push({ id: h.id, height: h.height, maxZ: volume.max.z });
    }
    require(observations.length === 2, 'Expected double wave');
    require(art.waveLamps.every(mat => mat.color.getHex() === 0xff5e6d), 'Wave source does not show active beat state');
    model.active = 0; model.player.teleport(0, 0.55, 0); Object.assign(model.states[0], { phase: 'slam', phaseTime: 0.225, duration: 0.45 }); update();
    require(Math.abs(art.clapper.rotation.z) > 0.8 && art.bellLamp.color.getHex() === 0xff5e6d, 'Clapper machinery is not synchronized to slam');
    return { waves: observations, clapperSwing: art.clapper.rotation.z };
  });

  check('Aim then simulation then update presents the fresh motor position without duplicate look input', () => {
    model.resetRun(); model.player.teleport(0, 0.55, 8); update();
    const initialYaw = view.yaw; view.aim(1 / 60, 0.08, 0, false, false);
    const aimedYaw = view.yaw; require(close(aimedYaw, initialYaw - 0.08), 'Aim did not consume look exactly once');
    model.step(1 / 60, { ...empty(), mx: 1 }); update();
    require(close(view.yaw, aimedYaw), 'Update consumed look a second time');
    for (const axis of ['x', 'y', 'z']) require(close(view.hero.position[axis], model.player.pos[axis]), `Hero stale on ${axis}`);
    require(view.camera.matrixWorld.elements.every(Number.isFinite), 'Nonfinite camera');
    const projected = view.projectObjective(); require(Number.isFinite(projected.x) && Number.isFinite(projected.y), 'Nonfinite objective projection');
    return { modelPosition: { ...model.player.pos }, shownPosition: { x: view.hero.position.x, y: view.hero.position.y, z: view.hero.position.z }, inputApplied: 1 };
  });

  check('Shared art resources and repeated transitions stay within a bounded scene budget', () => {
    const seed = [
      { id: 'bar-0', encounter: 1, kind: 'box', pos: { x: 32, y: 0, z: 2 }, halfX: 1.45, halfZ: 0.65, radius: 0, thickness: 0, height: 1.15, state: 'warning', progress: 0.5 },
      { id: 'bar-1', encounter: 1, kind: 'box', pos: { x: 32, y: 0, z: -4 }, halfX: 1.45, halfZ: 0.65, radius: 0, thickness: 0, height: 1.15, state: 'active', progress: 0.5 },
    ];
    model.hazards = seed; update(); const before = inventory();
    for (let i = 0; i < 24; i++) { model.hazards = i % 2 ? seed : []; update(); }
    const after = inventory();
    for (const key of ['nodes', 'meshes', 'geometries', 'materials', 'mappedTextures', 'generatedCanvases']) require(before[key] === after[key], `Resource growth ${key}`);
    require(after.nodes < 1000 && after.geometries < 160 && after.materials < 150 && after.triangles < 100000, `Scene exceeds chosen structural budget: ${JSON.stringify(after)}`);
    require(after.generatedCanvasPixels < 3000000, 'Label/atlas allocation exceeds 3 million source pixels');
    require(art.geometry.size < 20 && after.instancedPaintMarks > 20, 'Shared geometry/instanced route marks not in use');
    return { ...after, cachedArtGeometries: art.geometry.size, repeatedTransitions: 24, limitation: 'Allocation budget, not measured GPU frame rate' };
  });
} catch (error) { results.push({ name: 'Probe construction', pass: false, error: String(error) }); }
finally {
  if (originalDocument === undefined) delete globalThis.document; else globalThis.document = originalDocument;
  report.pass = results.length > 0 && results.every(result => result.pass);
  writeFileSync(join(root, 'evidence/gauntlet-view-results.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ pass: report.pass, checks: results.length, failures: results.filter(result => !result.pass) }, null, 2));
  if (!report.pass) process.exitCode = 1;
}
