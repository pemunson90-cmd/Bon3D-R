/* Candidate-only reusable route segments and history comparison. No game integration. */
(function (root) {
  'use strict';
  const C = root.WorldkitCore;
  if (!C) throw new Error('WorldkitCore must load before WorldkitAuthoring.');
  const VERSION = '0.2.0';
  const FORMAT = 'bon3d-worldkit-prefab';
  const copy = value => JSON.parse(JSON.stringify(value));
  const order = (a, b) => a < b ? -1 : a > b ? 1 : 0;
  const isId = id => typeof id === 'string' && /^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(id);
  const point = (x, y, z) => ({ x, y, z });
  const node = (id, label, x, y, z, grants = [], kind = 'waypoint') => ({ id, label, x, y, z, kind, grants });
  const route = (id, from, to, kind = 'walk', requires = [], via = [], bidirectional = true) => ({ id, from, to, bidirectional, kind, requires, via });
  const builtins = [
    {
      format: FORMAT, version: 1, id: 'reward-detour', name: 'Reward detour and shortcut',
      description: 'A reachable reward detour opens a direct shortcut. Entry and exit remain part of a return loop. Gate grants are local to each instance.',
      entry: 'entry', exit: 'exit', capabilities: [{ id: 'pass', label: 'Detour shortcut pass' }],
      nodes: [node('entry', 'Detour entrance', 0, 0, 0, [], 'checkpoint'), node('reward', 'Detour reward', 12, 0, 14, ['pass'], 'landmark'), node('junction', 'Shortcut junction', 24, 0, 0), node('exit', 'Detour exit', 36, 0, 0, [], 'checkpoint')],
      routes: [route('outbound', 'entry', 'reward', 'roll', [], [point(4, 0, 12)]), route('return', 'reward', 'junction', 'walk', [], [point(24, 0, 12)]), route('shortcut', 'entry', 'junction', 'walk', ['pass']), route('finish', 'junction', 'exit')]
    },
    {
      format: FORMAT, version: 1, id: 'vertical-return', name: 'Vertical ascent and return',
      description: 'Two stepped ascent legs reach a summit reward and a gated glide descent, with an ungated ground loop. Heights express author intent, not jump feasibility.',
      entry: 'entry', exit: 'exit', capabilities: [{ id: 'descent', label: 'Summit descent permission' }],
      nodes: [node('entry', 'Ascent base', 0, 0, 0, [], 'checkpoint'), node('landing', 'Middle landing', 12, 4, -8), node('summit', 'Summit reward', 24, 8, -2, ['descent'], 'landmark'), node('exit', 'Return landing', 36, 0, 0, [], 'checkpoint')],
      routes: [route('lower', 'entry', 'landing', 'jump', [], [point(6, 2, -4)]), route('upper', 'landing', 'summit', 'jump', [], [point(18, 6, -8)]), route('descent', 'summit', 'exit', 'glide', ['descent'], [point(32, 4, -2)], false), route('ground_return', 'exit', 'entry', 'roll', [], [point(24, 0, 12), point(8, 0, 12)])]
    },
    {
      format: FORMAT, version: 1, id: 'interior-exits', name: 'Interior with two exits',
      description: 'A normal doorway reaches a room and shelf activity. Completing its node grants a hatch return; both exterior door positions connect outside.',
      entry: 'entry', exit: 'exit', capabilities: [{ id: 'hatch', label: 'Interior hatch permission' }],
      nodes: [node('entry', 'Front doorway', 0, 0, 0, [], 'checkpoint'), node('room', 'Interior safe room', 0, 0, 20, [], 'checkpoint'), node('activity', 'Shelf activity', 12, 4, 24, ['hatch'], 'landmark'), node('exit', 'Rear doorway', 24, 0, 0, [], 'checkpoint')],
      routes: [route('front_door', 'entry', 'room', 'door'), route('shelves', 'room', 'activity', 'jump', [], [point(6, 2, 26)]), route('hatch', 'activity', 'exit', 'door', ['hatch']), route('outside', 'exit', 'entry', 'roll', [], [point(12, 0, -6)])]
    }
  ];
  function uniqueIds(items, label) {
    const ids = new Set();
    for (const item of items) {
      if (ids.has(item.id)) throw new Error(`Duplicate ${label} ID ${item.id}. Repair duplicate IDs before this authoring operation.`);
      ids.add(item.id);
    }
    return ids;
  }
  function uniqueModel(model) {
    uniqueIds(model.nodes, 'node'); uniqueIds(model.routes, 'route'); uniqueIds(model.capabilities, 'capability');
  }
  function asCandidate(prefab) {
    return { format: C.FORMAT, version: 1, id: prefab.id, name: prefab.name, notes: prefab.description, start: prefab.entry, initialCapabilities: [], capabilities: prefab.capabilities, nodes: prefab.nodes, routes: prefab.routes };
  }
  function checkedPrefab(prefab) {
    const fields = ['format', 'version', 'id', 'name', 'description', 'entry', 'exit', 'capabilities', 'nodes', 'routes'];
    if (!prefab || typeof prefab !== 'object' || Array.isArray(prefab)) throw new Error('Prefab must be an object.');
    for (const field of fields) if (!Object.prototype.hasOwnProperty.call(prefab, field)) throw new Error(`Prefab ${field} is missing.`);
    for (const field of Object.keys(prefab)) if (!fields.includes(field)) throw new Error(`Unsupported prefab field ${field}.`);
    if (prefab.format !== FORMAT || prefab.version !== 1) throw new Error('Only bon3d-worldkit-prefab version 1 is supported.');
    if (!isId(prefab.exit)) throw new Error('Prefab exit must be a valid node ID.');
    const model = C.parse(JSON.stringify(asCandidate(prefab)));
    uniqueModel(model);
    const nodes = new Set(model.nodes.map(n => n.id)), capabilities = new Set(model.capabilities.map(c => c.id));
    if (!nodes.has(prefab.entry) || !nodes.has(prefab.exit)) throw new Error('Prefab entry and exit must refer to included nodes.');
    for (const n of model.nodes) for (const cap of n.grants) if (!capabilities.has(cap)) throw new Error(`Prefab node ${n.id} grants undeclared capability ${cap}.`);
    for (const r of model.routes) {
      if (!nodes.has(r.from) || !nodes.has(r.to)) throw new Error(`Prefab route ${r.id} refers to an omitted endpoint.`);
      for (const cap of r.requires) if (!capabilities.has(cap)) throw new Error(`Prefab route ${r.id} requires undeclared capability ${cap}.`);
    }
    return prefab;
  }
  function templates() { return copy(builtins); }
  function parsePrefab(text) {
    if (typeof text !== 'string' || text.length > C.LIMITS.bytes) throw new Error('Prefab import exceeds the 2 MB character limit or is not text.');
    let prefab;
    try { prefab = JSON.parse(text); } catch (error) { throw new Error(`Invalid prefab JSON: ${error.message}`); }
    return checkedPrefab(prefab);
  }
  function canonicalPrefab(prefab) {
    checkedPrefab(prefab);
    const model = JSON.parse(C.canonical(asCandidate(prefab)));
    return JSON.stringify({ format: FORMAT, version: 1, id: model.id, name: model.name, description: model.notes, entry: model.start, exit: prefab.exit, capabilities: model.capabilities, nodes: model.nodes, routes: model.routes }, null, 2) + '\n';
  }
  function instantiate(model, templateOrId, options = {}) {
    // Candidate validation must happen before cloning: JSON alone would conceal nonfinite values.
    C.canonical(model); uniqueModel(model);
    const template = typeof templateOrId === 'string' ? builtins.find(p => p.id === templateOrId) : templateOrId;
    if (!template) throw new Error('Unknown route template.');
    checkedPrefab(template);
    if (!options || typeof options !== 'object' || Array.isArray(options)) throw new Error('Placement options must be an object.');
    for (const key of Object.keys(options)) if (!['prefix', 'x', 'y', 'z', 'rotation', 'attachTo'].includes(key)) throw new Error(`Unsupported placement option ${key}.`);
    const { prefix, x = 0, y = 0, z = 0, rotation = 0, attachTo = '' } = options;
    if (!isId(prefix)) throw new Error('Instance prefix must be a valid ID beginning with a letter.');
    for (const [axis, value] of Object.entries({ x, y, z })) if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`Placement ${axis} must be finite.`);
    if (![0, 90, 180, 270].includes(rotation)) throw new Error('Rotation must be 0, 90, 180 or 270 degrees.');
    if (typeof attachTo !== 'string' || (attachTo && !model.nodes.some(n => n.id === attachTo))) throw new Error('Attachment node does not exist.');
    const origin = template.nodes.find(n => n.id === template.entry);
    const remap = id => prefix + '_' + id;
    const transformed = p => {
      const dx = p.x - origin.x, dz = p.z - origin.z;
      const [rx, rz] = rotation === 0 ? [dx, dz] : rotation === 90 ? [-dz, dx] : rotation === 180 ? [-dx, -dz] : [dz, -dx];
      return { x: x + rx, y: y + p.y - origin.y, z: z + rz };
    };
    const nodes = template.nodes.map(n => ({ ...copy(n), id: remap(n.id), ...transformed(n), grants: n.grants.map(remap) }));
    const routes = template.routes.map(r => ({ ...copy(r), id: remap(r.id), from: remap(r.from), to: remap(r.to), requires: r.requires.map(remap), via: r.via.map(transformed) }));
    const capabilities = template.capabilities.map(c => ({ id: remap(c.id), label: c.label }));
    if (attachTo) routes.unshift(route(prefix + '_anchor', attachTo, remap(template.entry)));
    for (const [added, existing, kind] of [[nodes, model.nodes, 'node'], [routes, model.routes, 'route'], [capabilities, model.capabilities, 'capability']]) {
      const used = new Set(existing.map(item => item.id));
      for (const item of added) { if (used.has(item.id)) throw new Error(`Instance ${kind} ID ${item.id} already exists. Choose another prefix.`); used.add(item.id); }
    }
    const output = copy(model);
    output.nodes.push(...nodes); output.routes.push(...routes); output.capabilities.push(...capabilities);
    C.canonical(output);
    return { model: output, nodeIds: nodes.map(n => n.id), routeIds: routes.map(r => r.id), entryId: remap(template.entry), exitId: remap(template.exit) };
  }
  function captureRoute(model, routeId, { id, name } = {}) {
    C.canonical(model); uniqueModel(model);
    const r = model.routes.find(item => item.id === routeId);
    if (!r) throw new Error('Select an existing route before capturing a prefab.');
    const a = model.nodes.find(n => n.id === r.from), b = model.nodes.find(n => n.id === r.to);
    if (!a || !b) throw new Error('Repair missing route endpoints before capturing a prefab.');
    const relative = p => ({ x: p.x - a.x, y: p.y - a.y, z: p.z - a.z });
    const sourceNodes = a.id === b.id ? [a] : [a, b];
    const needed = new Set([...r.requires, ...sourceNodes.flatMap(n => n.grants)]);
    const capabilities = [];
    for (const cap of [...needed].sort(order)) {
      const definition = model.capabilities.find(item => item.id === cap);
      if (!definition) throw new Error(`Repair undeclared capability ${cap} before capturing a prefab.`);
      capabilities.push(copy(definition));
    }
    const prefab = { format: FORMAT, version: 1, id, name, description: 'Captured route and both endpoints. Original grants and requirements are preserved; external rewards are not fabricated. Candidate only.', entry: a.id, exit: b.id, capabilities, nodes: sourceNodes.map(n => ({ ...copy(n), ...relative(n) })), routes: [{ ...copy(r), via: r.via.map(relative) }] };
    checkedPrefab(prefab);
    return JSON.parse(canonicalPrefab(prefab));
  }
  function compare(before, after) {
    C.canonical(before); C.canonical(after); uniqueModel(before); uniqueModel(after);
    const a = JSON.parse(C.canonical(before)), b = JSON.parse(C.canonical(after));
    const changes = [];
    function fields(left, right) {
      const result = [];
      for (const field of [...new Set([...Object.keys(left || {}), ...Object.keys(right || {})])].sort(order)) {
        const oldValue = left && Object.prototype.hasOwnProperty.call(left, field) ? left[field] : null;
        const newValue = right && Object.prototype.hasOwnProperty.call(right, field) ? right[field] : null;
        if (JSON.stringify(oldValue) !== JSON.stringify(newValue)) result.push({ field, before: copy(oldValue), after: copy(newValue) });
      }
      return result;
    }
    const layoutFields = ['id', 'name', 'notes', 'start', 'initialCapabilities'];
    const metadata = value => Object.fromEntries(layoutFields.map(key => [key, value[key]]));
    const metaChanges = fields(metadata(a), metadata(b));
    if (metaChanges.length) changes.push({ entityType: 'layout', entityId: b.id, kind: 'changed', fields: metaChanges });
    for (const [key, entityType] of [['capabilities', 'capability'], ['nodes', 'node'], ['routes', 'route']]) {
      const oldItems = new Map(a[key].map(item => [item.id, item])), newItems = new Map(b[key].map(item => [item.id, item]));
      for (const entityId of [...new Set([...oldItems.keys(), ...newItems.keys()])].sort(order)) {
        const left = oldItems.get(entityId), right = newItems.get(entityId);
        const changedFields = fields(left, right);
        if (changedFields.length) changes.push({ entityType, entityId, kind: !left ? 'added' : !right ? 'removed' : 'changed', fields: changedFields });
      }
    }
    const summary = { added: 0, removed: 0, changed: 0 };
    for (const change of changes) summary[change.kind]++;
    return { summary, changes };
  }
  root.WorldkitAuthoring = Object.freeze({ VERSION, FORMAT, templates, instantiate, captureRoute, parsePrefab, canonicalPrefab, compare });
})(globalThis);
