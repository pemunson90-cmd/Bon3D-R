// Bounded structural scene evidence. No browser, renderer, GPU or playable-route execution.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { root, vite, aliases } from './local-tools.mjs';

const results = [];
const sourceHashes = Object.fromEntries(['src/view.ts', 'src/lab.ts', 'src/contracts.ts'].map(path =>
  [path, createHash('sha256').update(readFileSync(join(root, path))).digest('hex')]));
const report = {
  kind: 'structural-scene-probe', createdAt: new Date().toISOString(), sourceHashes,
  setup: 'Real LabView and EncounterLab bundled in memory using installed local Vite and Three. Fake Canvas2D text surface and graphics stub only. Direct model state setup is explicitly structural evidence.',
  browserCreated: false, rendererCreated: false, gpuCreated: false,
  limits: ['No pixels rendered or observed.', 'No keyboard, touch, controller, audio or real-time feel acceptance.',
    'Direct state setup does not prove encounter completion or a playable route.', 'No browser-origin permission bypass.'],
  results,
};
function require(condition, message) { if (!condition) throw new Error(message); }
function close(a, b, epsilon = 0.0001) { return Math.abs(a - b) <= epsilon; }
function check(name, fn) {
  try { results.push({ name, pass: true, detail: fn() }); }
  catch (error) { results.push({ name, pass: false, error: String(error) }); }
}
const originalDocument = globalThis.document;
try {
  const { build } = await vite();
  const entry = '\0encounter-view-structural';
  const built = await build({ configFile: false, root, logLevel: 'error', resolve: { alias: aliases },
    plugins: [{ name: 'encounter-view-structural', resolveId(id) { if (id.replaceAll('\\', '/').endsWith('/encounter-view-structural') || id === 'encounter-view-structural') return entry; },
      load(id) { if (id === entry) return `export { LabView } from ${JSON.stringify(join(root, 'src/view.ts'))};
        export { EncounterLab } from ${JSON.stringify(join(root, 'src/lab.ts'))};
        export { Vector3 } from 'three/webgpu';`; } }],
    build: { write: false, minify: false, target: 'es2022',
      lib: { entry: 'encounter-view-structural', formats: ['es'] },
      rolldownOptions: { output: { codeSplitting: false } } } });
  const output = Array.isArray(built) ? built.flatMap(o => o.output) : built.output;
  const chunks = output.filter(o => o.type === 'chunk');
  require(chunks.length === 1, `Expected one in-memory bundle, received ${chunks.length}`);
  require(chunks[0].imports.length === 0, 'In-memory structural bundle must have no runtime imports');
  globalThis.document = {
    createElement(tag) {
      require(tag === 'canvas', `Unexpected DOM element: ${tag}`);
      return { width: 0, height: 0, getContext(kind) {
        require(kind === '2d', `Unexpected canvas context: ${kind}`);
        return { fillRect() {}, fillText() {} };
      } };
    },
  };
  const { LabView, EncounterLab, Vector3 } = await import('data:text/javascript;base64,' + Buffer.from(chunks[0].code).toString('base64'));
  const model = new EncounterLab();
  let renderCalls = 0;
  const gfx = { info: { backend: 'STRUCTURAL STUB (no GPU)' }, resize: () => ({ w: 1280, h: 720 }),
    renderer: { render() { renderCalls++; } } };
  const view = new LabView(gfx, model);
  const input = () => ({ mx: 0, mz: 0, jump: false, jumpHeld: false, attack: false, charge: false,
    interact: false, ability: false, form: false, railX: 0, menuY: 0, skip: false });
  const update = () => view.update(1 / 60, 0, 0, false, false);
  const tick = () => { model.step(1 / 60, input()); update(); };
  const bounds = mesh => {
    const attr = mesh.geometry.attributes.position;
    const min = { x: Infinity, y: Infinity, z: Infinity }, max = { x: -Infinity, y: -Infinity, z: -Infinity };
    for (let i = 0; i < attr.count; i++) {
      const v = new Vector3(attr.getX(i), attr.getY(i), attr.getZ(i)); mesh.localToWorld(v);
      for (const axis of ['x', 'y', 'z']) { min[axis] = Math.min(min[axis], v[axis]); max[axis] = Math.max(max[axis], v[axis]); }
    }
    return { min, max };
  };

  check('Scene constructs and collider transforms/dimensions match the model', () => {
    update();
    require(view.solids.length === model.colliders.length, 'Static mesh count differs from collider count');
    for (const collider of model.colliders) {
      const solid = view.solids.find(s => s.id === collider.id); require(solid, `Missing ${collider.id}`);
      const mesh = solid.mesh, params = mesh.geometry.parameters;
      for (const axis of ['x', 'y', 'z']) require(close(mesh.position[axis], collider.c[axis]), `Position ${collider.id}.${axis}`);
      require(mesh.rotation.order === 'YXZ' && close(mesh.rotation.x, collider.pitch) && close(mesh.rotation.y, collider.yaw), `Rotation ${collider.id}`);
      if (collider.kind === 'box') require(close(params.width, collider.h.x * 2) && close(params.height, collider.h.y * 2) && close(params.depth, collider.h.z * 2), `Box size ${collider.id}`);
      else require(close(params.radiusTop, collider.h.x) && close(params.height, collider.h.y * 2), `Cylinder size ${collider.id}`);
      require(mesh.visible === (collider.on && !collider.hidden), `Visibility ${collider.id}`);
    }
    return { colliderMeshes: view.solids.length, targetMeshes: view.targets.size, cameraAspect: view.camera.aspect };
  });

  check('Target status and guard animation follow guarded/open/latched states', () => {
    const target = model.targets[0]; model.player.teleport(0, 0.5, -1);
    target.available = false; target.complete = false; update();
    const object = view.targets.get(target.id);
    require(object.status[0].visible && !object.status[1].visible && !object.status[2].visible, 'Guarded label');
    require(close(object.shell.scale.x, 1), 'Closed guard scale');
    target.available = true; update();
    require(object.status[1].visible && !object.status[0].visible && !object.status[2].visible, 'Open label');
    require(close(object.shell.scale.x, 1.75), 'Open guard scale');
    target.available = false; target.complete = true; update();
    require(object.status[2].visible && !object.status[0].visible && !object.status[1].visible, 'Latched label');
    require(!object.shell.visible && close(object.core.scale.x, 0.55), 'Completed target geometry');
    target.complete = false;
    return { transitions: ['guarded', 'open', 'latched'], setup: 'Direct target flags; structural only' };
  });

  check('Clapper warning and impact footprints match real model hazards', () => {
    model.start(0); model.player.teleport(0, 0.55, 5); model.slamAt = { x: 0, y: 0, z: 5 };
    Object.assign(model.states[0], { phase: 'warning', phaseTime: 0.5, duration: 1.8 }); tick();
    let h = model.hazards[0], drawn = view.hazards.get(h.id);
    require(h.kind === 'box' && h.state === 'warning', 'Warning hazard unavailable');
    require(close(drawn.fill.scale.x, h.halfX * 2) && close(drawn.fill.scale.z, h.halfZ * 2), 'Warning footprint size');
    require(close(drawn.root.position.z + drawn.fill.scale.z / 2, 6), 'Warning spills onto safe apron');
    Object.assign(model.states[0], { phase: 'slam', phaseTime: 0.1, duration: 0.45 }); tick();
    h = model.hazards[0]; drawn = view.hazards.get(h.id);
    require(h.state === 'active' && close(drawn.fill.scale.y, h.height), 'Active hazard height');
    return { warningAndImpact: true, footprint: { halfX: h.halfX, halfZ: h.halfZ, maxZ: h.pos.z + h.halfZ }, height: h.height };
  });

  check('Low-throat camera obstruction fades structurally and bar geometry matches', () => {
    // Rear half of throat places the roof on the camera ray; its center can be seen under the front lip.
    model.start(1); model.player.teleport(32, 0.5, 1.5);
    Object.assign(model.states[1], { phase: 'bars', phaseTime: 2, duration: 7.2 }); tick();
    const h = model.hazards.find(h => h.id === 'bar-0'); require(h, 'Expected first active bar');
    const drawn = view.hazards.get(h.id);
    require(close(drawn.fill.scale.x, h.halfX * 2) && close(drawn.fill.scale.z, h.halfZ * 2) && close(drawn.fill.scale.y, h.height), 'Bar visual volume');
    const faded = view.solids.filter(s => s.material.opacity < 1).map(s => s.id);
    require(faded.some(id => id.includes('roof')), 'Low roof does not fade between camera and player');
    return { faded, barHeight: h.height, limitation: 'Ray intersection and material state only; no observed pixels' };
  });

  check('Warning and active rings show actual height and end at the safe-apron boundary', () => {
    model.start(2); model.player.teleport(60, 8, 3);
    Object.assign(model.states[2], { phase: 'warning', phaseTime: 0.4, duration: 2.2 }); tick();
    const warning = model.hazards[0], warningView = view.hazards.get(warning.id);
    require(warning.kind === 'ring' && warning.state === 'warning', 'Expected ring warning');
    require(close(warningView.fill.scale.y, warning.height), 'Warning fails to show future wave height');
    Object.assign(model.states[2], { phase: 'waves', phaseTime: (12.85 - 0.8) / 5.8, duration: 3.5 }); tick();
    const observations = [];
    for (const h of model.hazards) {
      const drawn = view.hazards.get(h.id), volume = bounds(drawn.fill);
      require(close(volume.max.y - volume.min.y, h.height), `Wave height ${h.id}`);
      require(volume.max.z <= 6.0001, `Wave fill crosses safe strip ${h.id}`);
      for (const rim of drawn.rims) require(bounds(rim).max.z <= 6.0001, `Wave rim crosses safe strip ${h.id}`);
      const outer = bounds(drawn.rims[0]);
      require(close(outer.max.x - h.pos.x, h.radius + h.thickness / 2), `Annulus outer radius ${h.id}`);
      observations.push({ id: h.id, radius: h.radius, thickness: h.thickness, height: volume.max.y - volume.min.y, maxZ: volume.max.z });
    }
    require(observations.length === 2, 'Two active wave meshes expected');
    return { warningHeight: warning.height, waves: observations };
  });

  check('Hazards retire without stale visibility and geometry cache stays bounded', () => {
    const before = view.hazards.size, targetCount = view.targets.size;
    for (let i = 0; i < 12; i++) {
      Object.assign(model.states[2], { phase: 'waves', phaseTime: 1, duration: 3.5 }); tick();
      model.hazards = []; update();
      require([...view.hazards.values()].every(h => !h.root.visible), 'Retired hazard remains visible');
    }
    require(view.hazards.size === before && view.targets.size === targetCount, 'Repeated transitions allocated new target/hazard identities');
    return { hazardCacheEntries: before, targetCacheEntries: targetCount, transitions: 12 };
  });

  check('Camera matrices and objective projection remain finite across practice/recovery/leave', () => {
    for (let i = 0; i < 3; i++) {
      model.start(i); update(); model.retry(); view.update(1 / 60, 0.1, 0.1, true, true);
      const projected = view.projectObjective();
      require(Number.isFinite(projected.x) && Number.isFinite(projected.y) && typeof projected.visible === 'boolean', 'Nonfinite objective projection');
      require(view.camera.matrixWorld.elements.every(Number.isFinite) && view.camera.projectionMatrix.elements.every(Number.isFinite), 'Nonfinite camera matrix');
    }
    model.leave(); update(); view.render();
    require(renderCalls === 1, 'Render delegation did not reach graphics stub once');
    return { practiceTransitions: 3, renderDelegationsToStub: renderCalls, actualRendererCalls: 0 };
  });
} catch (error) {
  results.push({ name: 'Probe construction', pass: false, error: String(error) });
} finally {
  if (originalDocument === undefined) delete globalThis.document;
  else globalThis.document = originalDocument;
  report.pass = results.length > 0 && results.every(result => result.pass);
  writeFileSync(join(root, 'evidence/view-results.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ pass: report.pass, checks: results.length, failures: results.filter(result => !result.pass) }, null, 2));
  if (!report.pass) process.exitCode = 1;
}
