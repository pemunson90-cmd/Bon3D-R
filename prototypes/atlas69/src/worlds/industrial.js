// Provisional atlas 7 vignette. Not a campaign unlock or permanent bone decision.
// Belts push sideways, so the clamp changes actual traversal rather than a label.
// Metal pad IDs double as charged flags after one grounded second of clamping.
// All raised route increments are <=1m, below the standing jump apex of 1.68m.
export default {
  id: 'industrial',
  number: 7,
  title: 'The Industrial Reanimation',
  subtitle: 'Some Assembly Reanimated',
  description: 'A skeleton factory has outsourced its spine. Clamp to the induction pads, carry two charges to assembly, and retrieve the missing backbone.',
  rule: 'Conveyors carry you sideways. Toggle the magnetic clamp to resist them; stop on each metal pad for one second to charge it.',
  goal: 'Charge both induction pads, collect their relays, assemble the stairs, and collect the factory backbone.',
  abilityName: 'Magnetic clamp',
  abilityHint: 'Q toggles the clamp. It cancels belt drift. Stand still on a metal induction pad for one second while clamped.',
  mechanic: 'magnet',
  palette: {
    sky: '#24313b', fog: '#37444b', ground: '#59676b',
    accent: '#6be3ce', secondary: '#efac4d', danger: '#f07455',
  },
  spawn: { x: 0, y: 0, z: 15 },
  bounds: { minX: -12, maxX: 25, minZ: -22, maxZ: 22 },
  voidY: -9,
  surfaces: [
    { id: 'clock-in-floor', x: 0, y: 0, z: 14, w: 12, d: 8, h: 1.5, kind: 'stone', checkpoint: true, color: '#667777' },
    { id: 'crossfeed-belt', x: 0, y: 0, z: 4.5, w: 7, d: 11, h: 1.5, kind: 'belt', vx: 3.2, vz: 0, color: '#516269' },
    { id: 'coil-west', x: 0, y: 0.4, z: -3, w: 7, d: 4, h: 1.9, kind: 'metal', checkpoint: true, color: '#9d8050' },
    { id: 'return-feed-belt', x: 8, y: 0.4, z: -3, w: 9, d: 5, h: 1.9, kind: 'belt', vx: 0, vz: 2.9, color: '#53656c' },
    { id: 'coil-east', x: 15, y: 1, z: -3, w: 5, d: 6, h: 2.5, kind: 'metal', checkpoint: true, color: '#9d8050' },
    { id: 'assembled-step-one', x: 15, y: 1.5, z: -7, w: 4, d: 3, h: 3, kind: 'metal', requires: 'assembly-raised', color: '#8a9e9d' },
    { id: 'assembled-step-two', x: 15, y: 2.5, z: -10, w: 4, d: 3, h: 4, kind: 'metal', requires: 'assembly-raised', color: '#8a9e9d' },
    { id: 'quality-balcony', x: 15, y: 3.5, z: -14, w: 8, d: 5, h: 5, kind: 'metal', color: '#6a8082' },
    // A switch-built maintenance loop supplies an easier return, with drops <=1.5m.
    { id: 'return-drop', x: 9.5, y: 2, z: -14, w: 3, d: 4, h: 3.5, kind: 'metal', requires: 'assembly-raised', color: '#b39256' },
    { id: 'return-run', x: 2, y: 0.5, z: -14, w: 12, d: 4, h: 2, kind: 'metal', requires: 'assembly-raised', color: '#b39256' },
    { id: 'return-corner', x: -6, y: 0, z: -12, w: 4, d: 8, h: 1.5, kind: 'metal', requires: 'assembly-raised', color: '#b39256' },
    { id: 'return-service-walk', x: -6, y: 0, z: 2, w: 4, d: 20, h: 1.5, kind: 'metal', requires: 'assembly-raised', color: '#b39256' },
    { id: 'union-plinth', x: 4.6, y: 1.1, z: 14, w: 2.5, d: 3, h: 2.6, kind: 'metal', color: '#859b92' },
  ],
  pickups: [
    { id: 'west-relay', x: 0, y: 1.3, z: -3, label: 'West induction relay', requires: 'coil-west' },
    { id: 'east-relay', x: 15, y: 1.9, z: -3, label: 'East induction relay', requires: 'coil-east' },
    { id: 'factory-spine', x: 15, y: 4.4, z: -13.3, label: 'Factory backbone', requires: 'assembly-raised' },
    { id: 'union-card', x: 4.6, y: 2, z: 14, label: 'Optional: lifetime union card', optional: true },
  ],
  interactables: [
    { id: 'clock-out', x: -2.8, y: 0, z: 16, kind: 'return', label: 'Clock out to atlas', hint: 'Leave the shift at any time.', lines: ['Breaks are mandatory when nobody has a pulse.'] },
    {
      id: 'foreman-farad', x: -3.4, y: 0, z: 12.6, kind: 'npc', label: 'Foreman Farad', hint: 'Learn the clamp and assembly route.',
      lines: ['The belt has no opinion about where you wanted to go. Your clamp does.', 'Q clamps. Stop on each copper pad until its relay lights, then use the east assembly console.'],
      doneLines: ['A spine! Management has been asking for one since the merger.'],
    },
    {
      id: 'assembly-console', x: 16.6, y: 1, z: -4.5, kind: 'switch', flag: 'assembly-raised', label: 'Assemble modular stairs', requires: ['west-relay', 'east-relay'],
      hint: 'Two charged relays power the north stair and orange maintenance loop.',
      lines: ['The modules click together. The manual calls that a personality.', 'North stairs raised. Orange maintenance path connected.'],
    },
    {
      id: 'quality-inspector', x: 15, y: 3.5, z: -15.7, kind: 'goal', label: 'Return the factory backbone', requires: ['assembly-raised'], hint: 'Present both relays and the assembled backbone.',
      lines: ['Quality control: rigid enough to stand up to management.', 'The factory skeletons finally have something to get behind.'],
      doneLines: ['Shift complete. The orange maintenance loop returns to clock-in.'],
    },
    { id: 'dispatch-return', x: 17.6, y: 3.5, z: -14.5, kind: 'return', label: 'Dispatch to atlas', hint: 'Return directly to the comparison picker.', lines: ['Handle with reasonable expectations.'] },
  ],
  props: [
    // Tall vats and gantries frame the playable line without spanning the camera.
    { type: 'cylinder', x: -10, y: 2.7, z: 3, r: 2.2, h: 8, color: '#354a4e' },
    { type: 'torus', x: -10, y: 5.5, z: 3, r: 2.3, color: '#65c4ad' },
    { type: 'cylinder', x: 22, y: 3.2, z: -3, r: 2.4, h: 9, color: '#354a4e' },
    { type: 'sphere', x: 22, y: 6.9, z: -3, r: 1.7, color: '#6d9c83' },
    { type: 'box', x: 7.5, y: 4.4, z: 7, w: 2.7, h: 11, d: 2.7, color: '#37434b' },
    { type: 'cylinder', x: 7.5, y: 10.5, z: 7, r: 1.8, h: 1.2, color: '#d59d55' },
    { type: 'box', x: -2.3, y: 1.1, z: -6.8, w: 2.4, h: 4.6, d: 2.4, color: '#49595c' },
    { type: 'torus', x: -2.3, y: 3.6, z: -6.8, r: 1.3, color: '#e9b665' },
    { type: 'box', x: 20.2, y: 5.3, z: -16, w: 1.1, h: 7, d: 1.1, color: '#d09b51' },
    { type: 'box', x: 10, y: 5.3, z: -18, w: 1.1, h: 7, d: 1.1, color: '#d09b51' },
    { type: 'box', x: 15, y: 8.5, z: -18, w: 11, h: 0.9, d: 1.1, color: '#d09b51' },
    { type: 'sphere', x: 15, y: 8.5, z: -18, r: 0.7, color: '#69dbc7' },
    { type: 'box', x: -10, y: 0.5, z: 15, w: 3, h: 4, d: 3, color: '#49595c', ry: 0.3 },
  ],
  labels: [
    { x: 0, y: 3.4, z: 9, text: 'Q: CLAMP AGAINST BELT DRIFT' },
    { x: 0, y: 3.8, z: -3, text: 'WEST COIL: CLAMP + STOP 1s' },
    { x: 15, y: 4.6, z: -3, text: 'EAST COIL: CLAMP + STOP 1s' },
    { x: 15, y: 7, z: -15.7, text: 'QUALITY CONTROL' },
    { x: 4.6, y: 4, z: 14, text: 'OPTIONAL: UNION CARD' },
  ],
  route: [
    'Toggle the magnetic clamp at clock-in. Move north from (0,15) along the sideways conveyor and jump onto the west copper pad at (0,-3).',
    'Stop for one second while clamped on coil-west. Collect its relay. Move east along the second conveyor, then jump onto coil-east at (15,-3).',
    'Stop for one second while clamped on coil-east to collect the second relay. Interact with the assembly console at (16.6,-4.5).',
    'Stand and jump the newly assembled north steps at z=-7 and z=-10. Collect the backbone on the quality balcony, then present it at (15,-15.7).',
    'Return directly via dispatch, or drop west onto the orange maintenance loop and follow it south to clock-in. Optional: jump onto the union plinth beside the starting floor.',
  ],
};
