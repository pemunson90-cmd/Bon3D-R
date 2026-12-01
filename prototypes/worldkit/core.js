/* Bon3D/R Worldkit candidate graph, independent of the game loader. */
(function (root) {
  'use strict';
  const VERSION = '0.1.0';
  const FORMAT = 'bon3d-worldkit-candidate';
  const LIMITS = Object.freeze({ bytes: 2_000_000, nodes: 400, routes: 1200, capabilities: 64, via: 300, states: 50000 });
  const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;
  const sorted = values => [...values].sort(compare);
  const unique = values => sorted(new Set(values));
  const nodeKinds = ['checkpoint', 'waypoint', 'landmark'];
  const routeKinds = ['walk', 'roll', 'jump', 'glide', 'rail', 'door'];
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function shape(model) {
    function fail(path, message) { throw new Error(`${path}: ${message}`); }
    function object(value, path, fields) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) fail(path, 'expected an object');
      for (const key of Object.keys(value)) if (!fields.includes(key)) fail(`${path}.${key}`, 'unsupported field; nothing was imported');
      for (const key of fields) if (!own(value, key)) fail(`${path}.${key}`, 'required field is missing');
    }
    function string(value, path, max = 160, empty = false) {
      if (typeof value !== 'string' || value.length > max || (!empty && !value.trim())) fail(path, `expected ${empty ? 'text' : 'nonempty text'} up to ${max} characters`);
    }
    function id(value, path) {
      if (typeof value !== 'string' || !/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(value)) fail(path, 'ID must start with a letter and contain at most 64 letters, digits, underscores or hyphens');
    }
    function array(value, path, max, item) {
      if (!Array.isArray(value) || value.length > max) fail(path, `expected an array with at most ${max} entries`);
      value.forEach((v, i) => item(v, `${path}[${i}]`));
    }
    function ids(value, path) { array(value, path, LIMITS.capabilities, id); }
    function coordinate(value, path) {
      if (typeof value !== 'number' || !Number.isFinite(value) || Math.abs(value) > 1000000) fail(path, 'expected a finite coordinate from -1000000 to 1000000');
    }
    object(model, 'layout', ['format', 'version', 'id', 'name', 'notes', 'start', 'initialCapabilities', 'capabilities', 'nodes', 'routes']);
    if (model.format !== FORMAT) fail('layout.format', `expected ${FORMAT}`);
    if (model.version !== 1) fail('layout.version', 'only version 1 is supported');
    id(model.id, 'layout.id'); string(model.name, 'layout.name'); string(model.notes, 'layout.notes', 10000, true);
    id(model.start, 'layout.start'); ids(model.initialCapabilities, 'layout.initialCapabilities');
    array(model.capabilities, 'layout.capabilities', LIMITS.capabilities, (c, p) => {
      object(c, p, ['id', 'label']); id(c.id, `${p}.id`); string(c.label, `${p}.label`);
    });
    array(model.nodes, 'layout.nodes', LIMITS.nodes, (n, p) => {
      object(n, p, ['id', 'label', 'x', 'y', 'z', 'kind', 'grants']); id(n.id, `${p}.id`); string(n.label, `${p}.label`);
      for (const axis of ['x', 'y', 'z']) coordinate(n[axis], `${p}.${axis}`);
      if (!nodeKinds.includes(n.kind)) fail(`${p}.kind`, `expected ${nodeKinds.join(', ')}`);
      ids(n.grants, `${p}.grants`);
    });
    array(model.routes, 'layout.routes', LIMITS.routes, (r, p) => {
      object(r, p, ['id', 'from', 'to', 'bidirectional', 'kind', 'requires', 'via']);
      for (const k of ['id', 'from', 'to']) id(r[k], `${p}.${k}`);
      if (typeof r.bidirectional !== 'boolean') fail(`${p}.bidirectional`, 'expected true or false');
      if (!routeKinds.includes(r.kind)) fail(`${p}.kind`, `expected ${routeKinds.join(', ')}`);
      ids(r.requires, `${p}.requires`);
      array(r.via, `${p}.via`, LIMITS.via, (point, q) => {
        object(point, q, ['x', 'y', 'z']); for (const axis of ['x', 'y', 'z']) coordinate(point[axis], `${q}.${axis}`);
      });
    });
    return model;
  }
  function parse(text) {
    if (typeof text !== 'string' || text.length > LIMITS.bytes) throw new Error('Layout file is not text or exceeds the 2 MB character limit.');
    let result;
    try { result = JSON.parse(text); } catch (error) { throw new Error(`Invalid JSON: ${error.message}`); }
    return shape(result);
  }
  function canonical(model) {
    shape(model);
    const entityOrder = (a, b) => compare(a.id, b.id) || compare(JSON.stringify(a), JSON.stringify(b));
    return JSON.stringify({
      format: FORMAT, version: 1, id: model.id, name: model.name, notes: model.notes, start: model.start,
      initialCapabilities: unique(model.initialCapabilities),
      capabilities: [...model.capabilities].sort((a, b) => compare(a.id, b.id) || compare(a.label, b.label)).map(c => ({ id: c.id, label: c.label })),
      nodes: model.nodes.map(n => ({
        id: n.id, label: n.label, x: n.x, y: n.y, z: n.z, kind: n.kind, grants: unique(n.grants)
      })).sort(entityOrder),
      routes: model.routes.map(r => ({
        id: r.id, from: r.from, to: r.to, bidirectional: r.bidirectional, kind: r.kind, requires: unique(r.requires),
        via: r.via.map(p => ({ x: p.x, y: p.y, z: p.z }))
      })).sort(entityOrder)
    }, null, 2) + '\n';
  }
  function validate(model, scenarioCapabilities) {
    const issues = [];
    const issue = (severity, code, message, entityType = 'layout', entityId = model?.id || 'layout') => issues.push({ severity, code, message, entityType, entityId });
    const empty = () => ({ issues, reachable: [], acquired: [], blocked: [], parents: Object.create(null), paths: Object.create(null), valid: false, complete: false, stateCount: 0 });
    try { shape(model); } catch (error) { issue('error', 'SHAPE_ERROR', error.message); return empty(); }
    const nodes = new Map(), capabilities = new Map(), routeIds = new Set();
    for (const c of model.capabilities) {
      if (capabilities.has(c.id)) issue('error', 'DUPLICATE_ID', `Capability ID ${c.id} is repeated.`, 'layout', c.id);
      else capabilities.set(c.id, 1n << BigInt(capabilities.size));
    }
    for (const n of model.nodes) {
      if (nodes.has(n.id)) issue('error', 'DUPLICATE_ID', `Node ID ${n.id} is repeated.`, 'node', n.id);
      else nodes.set(n.id, n);
    }
    const mask = values => values.reduce((m, id) => m | (capabilities.get(id) || 0n), 0n);
    const checkCaps = (values, type, id) => {
      for (const cap of unique(values)) if (!capabilities.has(cap)) issue('error', 'UNKNOWN_CAPABILITY', `Undeclared capability ${cap}. Declare it or remove the reference.`, type, id);
    };
    checkCaps(model.initialCapabilities, 'layout', model.id);
    for (const n of model.nodes) checkCaps(n.grants, 'node', n.id);
    const initial = scenarioCapabilities === undefined ? model.initialCapabilities : scenarioCapabilities;
    if (!Array.isArray(initial) || initial.some(c => typeof c !== 'string')) {
      issue('error', 'SHAPE_ERROR', 'Scenario capabilities must be an array of capability IDs.'); return empty();
    }
    if (scenarioCapabilities !== undefined) checkCaps(initial, 'layout', model.id);
    const adjacency = new Map([...nodes.keys()].map(id => [id, []]));
    const usableRoutes = [];
    for (const r of [...model.routes].sort((a, b) => compare(a.id, b.id))) {
      const duplicate = routeIds.has(r.id);
      if (duplicate) issue('error', 'DUPLICATE_ID', `Route ID ${r.id} is repeated.`, 'route', r.id);
      routeIds.add(r.id);
      checkCaps(r.requires, 'route', r.id);
      for (const endpoint of ['from', 'to']) if (!nodes.has(r[endpoint])) issue('error', 'UNKNOWN_ENDPOINT', `${endpoint} node ${r[endpoint]} does not exist.`, 'route', r.id);
      if (r.from === r.to) issue('warning', 'SELF_ROUTE', 'This route returns to its own node; add a different destination if intended.', 'route', r.id);
      if (duplicate || !nodes.has(r.from) || !nodes.has(r.to) || r.requires.some(c => !capabilities.has(c))) continue;
      const required = mask(r.requires);
      adjacency.get(r.from).push({ route: r, to: r.to, required });
      if (r.bidirectional && r.from !== r.to) adjacency.get(r.to).push({ route: r, to: r.from, required });
      usableRoutes.push(r);
    }
    if (!nodes.has(model.start)) { issue('error', 'MISSING_START', `Start node ${model.start} does not exist.`); return empty(); }
    // Each state describes one feasible walk. Superset capability states dominate subsets at the same node only.
    const states = [], masks = new Map([...nodes.keys()].map(id => [id, []]));
    const first = new Map(), traversed = new Set(), acquired = new Set(), parents = Object.create(null), paths = Object.create(null);
    let complete = true;
    function add(nodeId, inventory, parent, routeId) {
      const withGrants = inventory | mask(nodes.get(nodeId).grants);
      const existing = masks.get(nodeId);
      if (existing.some(m => (m & withGrants) === withGrants)) return;
      if (states.length >= LIMITS.states) { complete = false; return; }
      masks.set(nodeId, [...existing.filter(m => (m & withGrants) !== m), withGrants]);
      const index = states.length;
      states.push({ nodeId, inventory: withGrants, parent, routeId });
      if (!first.has(nodeId)) {
        first.set(nodeId, index);
        if (parent !== null) parents[nodeId] = { nodeId: states[parent].nodeId, routeId };
      }
      for (const [cap, bit] of capabilities) if (withGrants & bit) acquired.add(cap);
    }
    add(model.start, mask(initial), null, null);
    for (let cursor = 0; cursor < states.length && complete; cursor++) {
      const state = states[cursor];
      for (const edge of adjacency.get(state.nodeId)) if ((state.inventory & edge.required) === edge.required) {
        traversed.add(edge.route.id); add(edge.to, state.inventory, cursor, edge.route.id);
        if (!complete) break;
      }
    }
    for (const [id, index] of first) {
      const walk = [];
      for (let current = index; states[current].parent !== null; current = states[current].parent) walk.push(states[current].routeId);
      paths[id] = walk.reverse();
    }
    if (!complete) issue('error', 'ANALYSIS_LIMIT', `Search stopped at ${LIMITS.states} states. Reachability is inconclusive; simplify the graph or capability branches.`);
    if (complete) {
      for (const n of model.nodes) if (!first.has(n.id)) issue(n.kind === 'checkpoint' ? 'error' : 'warning', n.kind === 'checkpoint' ? 'UNREACHABLE_CHECKPOINT' : 'UNREACHABLE_NODE', `${n.label} has no feasible directed walk from ${model.start} with obtainable capabilities.`, 'node', n.id);
      for (const r of usableRoutes) if (r.requires.length && !traversed.has(r.id)) {
        issue('warning', 'BLOCKED_GATE', `Gate never opens on a feasible walk. Requires: ${unique(r.requires).join(', ')}.`, 'route', r.id);
        const locked = r.requires.filter(cap => !acquired.has(cap) && model.nodes.some(n => n.grants.includes(cap)));
        if (locked.length) issue('error', 'CAPABILITY_LOCK', `Required reward is unreachable: ${unique(locked).join(', ')}. Inspect a self-lock, circular dependency or disconnected provider.`, 'route', r.id);
      }
      for (const [cap] of capabilities) if (!initial.includes(cap) && !model.nodes.some(n => n.grants.includes(cap)) && model.routes.some(r => r.requires.includes(cap))) issue('error', 'CAPABILITY_UNOBTAINABLE', `Required capability ${cap} is neither initially available nor granted by any node.`, 'layout', cap);
    }
    const blocked = sorted(new Set(model.routes.filter(r => r.requires.length && !traversed.has(r.id)).map(r => r.id)));
    issues.sort((a, b) => compare(a.severity, b.severity) || compare(a.entityType, b.entityType) || compare(a.entityId, b.entityId) || compare(a.code, b.code) || compare(a.message, b.message));
    return { issues, reachable: sorted(first.keys()), acquired: sorted(acquired), blocked, parents, paths, valid: complete && !issues.some(i => i.severity === 'error'), complete, stateCount: states.length };
  }
  function newLayout() {
    return { format: FORMAT, version: 1, id: 'untitled', name: 'Untitled candidate', notes: 'Offline route graph candidate. Geometry and game integration are not validated.', start: 'start', initialCapabilities: [], capabilities: [], nodes: [{ id: 'start', label: 'Start checkpoint', x: 0, y: 0, z: 0, kind: 'checkpoint', grants: [] }], routes: [] };
  }
  const api = Object.freeze({ VERSION, FORMAT, LIMITS, nodeKinds, routeKinds, parse, validate, canonical, newLayout });
  root.WorldkitCore = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
