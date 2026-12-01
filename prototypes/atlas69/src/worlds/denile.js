// Provisional atlas 6 vignette. Authored for the isolated atlas comparison only.
// Course dimensions deliberately favour readable running lines over precision jumps.
// The 10m sand crossing exceeds a normal standing jump; a moving torso stays afloat.
// Safe islands are 0.6m above their approach, so a deliberate jump marks the change.
export default {
  id: 'denile',
  number: 6,
  title: 'De Nile',
  subtitle: 'The Department of Last Respects',
  description: 'A buried records office keeps moving its own tomb. Skim the quicksand, recover three stamps, and file your very late arrival.',
  rule: 'Collapse to torso and keep rolling across sand. Standing still sinks. Safe stone clears the sink meter.',
  goal: 'Find the silt, burial and archive stamps; file them at the raised tomb.',
  abilityName: 'Sand kick',
  abilityHint: 'Q gives a short torso burst. Use C to collapse before the sand; keep moving until stone.',
  mechanic: 'sand',
  palette: {
    sky: '#cda177', fog: '#d7b080', ground: '#b89459',
    accent: '#39d9c7', secondary: '#e9c06c', danger: '#df7550',
  },
  spawn: { x: 0, y: 0, z: 15 },
  bounds: { minX: -18, maxX: 28, minZ: -25, maxZ: 23 },
  voidY: -10,
  surfaces: [
    // The basin is real sinking sand, not a decorative solid-looking fake floor.
    { id: 'buried-basin', x: 4, y: -2, z: -1, w: 44, d: 44, h: 3, kind: 'sand', color: '#ab824b' },
    { id: 'customs-quay', x: 0, y: 0, z: 14, w: 10, d: 10, h: 2, kind: 'stone', checkpoint: true, color: '#dfbf85' },
    { id: 'silt-crossing', x: 0, y: 0, z: 4, w: 8, d: 10, h: 2, kind: 'sand', color: '#cb9d52' },
    { id: 'shifting-plaza', x: 0, y: 0.6, z: -4, w: 10, d: 6, h: 2.6, kind: 'stone', checkpoint: true, color: '#d7b67b' },
    { id: 'east-sand', x: 11, y: 0.6, z: -4, w: 12, d: 5, h: 2.6, kind: 'sand', color: '#c89a51' },
    { id: 'embalming-dock', x: 20, y: 1.2, z: -4, w: 6, d: 7, h: 3.2, kind: 'stone', checkpoint: true, color: '#d7b67b' },
    // The relocation lever exposes a real staircase and a dry return causeway.
    { id: 'tomb-step-one', x: 0, y: 1.2, z: -9, w: 5, d: 4, h: 3.2, kind: 'stone', requires: 'tomb-aligned', color: '#e0c68b' },
    { id: 'tomb-step-two', x: 0, y: 2.2, z: -12.5, w: 5, d: 3, h: 4.2, kind: 'stone', requires: 'tomb-aligned', color: '#d8b675' },
    { id: 'raised-archive', x: 0, y: 3.2, z: -17, w: 10, d: 6, h: 5.2, kind: 'stone', color: '#e3c68e' },
    { id: 'dry-return', x: -3.2, y: 0.15, z: 4, w: 2, d: 10, h: 2.15, kind: 'stone', requires: 'tomb-aligned', color: '#49a69b' },
    { id: 'counterfeit-pedestal', x: -8, y: 1.5, z: -4, w: 4, d: 4, h: 3.5, kind: 'stone', color: '#b99b72' },
  ],
  pickups: [
    { id: 'silt-stamp', x: 0, y: 0.9, z: 3, label: 'Silt stamp' },
    { id: 'burial-stamp', x: 20, y: 2.1, z: -4, label: 'Burial stamp' },
    { id: 'archive-stamp', x: 0, y: 4.1, z: -16, label: 'Archive stamp', requires: 'tomb-aligned' },
    { id: 'counterfeit-stamp', x: -8, y: 2.4, z: -4, label: 'Optional: stamp of authenticity', optional: true },
  ],
  interactables: [
    { id: 'quay-return', x: 0, y: 0, z: 17.6, kind: 'return', label: 'Return to atlas', hint: 'Leave this vignette at any time.', lines: ['The departure form is mercifully blank.'] },
    {
      id: 'clerk-unravel', x: 3.2, y: 0, z: 13.2, kind: 'npc', label: 'Clerk Unravel', hint: 'Ask how not to become part of the dig.',
      lines: ['The sand bills by the second. Roll through and it cannot count your legs.', 'Three stamps. Silt ahead, burial to the east, archive in the tomb. The plaza lever relocates the stairs.'],
      doneLines: ['Approved. Cause of delay: still moving. We do not get that one often.'],
    },
    {
      id: 'relocation-desk', x: 2.5, y: 0.6, z: -5.6, kind: 'switch', flag: 'tomb-aligned', label: 'Relocate the tomb',
      hint: 'Raise the north staircase and a dry path back to the quay.',
      lines: ['The tomb has been moved to accommodate the queue. Again.', 'North stairs and the turquoise return strip are now raised.'],
    },
    {
      id: 'embalmer', x: 21.6, y: 1.2, z: -5.5, kind: 'npc', label: 'Wrap technician', hint: 'The east office has opinions.',
      lines: ['You have brought your own bones. That is our premium package.', 'The sand kick is useful going back. Aim west, collapse, then keep rolling to the plaza.'],
      doneLines: ['All stamped? Good. I can finally stop pretending this is a reception desk.'],
    },
    {
      id: 'file-arrival', x: 0, y: 3.2, z: -18.4, kind: 'goal', label: 'File your arrival', hint: 'Submit all three stamps.', requires: ['tomb-aligned'],
      lines: ['Arrival registered. Estimated waiting time: one afterlife.', 'The clerk stamps the page, then very carefully stamps the stamp.'],
      doneLines: ['Your application remains accepted, even if you leave.'],
    },
    { id: 'archive-return', x: 3.2, y: 3.2, z: -17, kind: 'return', label: 'Archive departure window', hint: 'Return to the comparison picker.', lines: ['No additional stamps required.'] },
  ],
  props: [
    // Pyramid and obelisks sit behind the walkable course, leaving the camera open.
    { type: 'cone', x: -9.5, y: 5, z: -20.5, r: 7, h: 13, color: '#a87942', ry: 0.78 },
    { type: 'cone', x: 13, y: 3, z: -20.5, r: 5.5, h: 9, color: '#b38b51', ry: 0.78 },
    { type: 'box', x: -5.9, y: 2.2, z: 13, w: 1.5, h: 6, d: 1.5, color: '#99713e' },
    { type: 'cone', x: -5.9, y: 5.7, z: 13, r: 1.1, h: 1, color: '#42bcb2' },
    { type: 'box', x: 5.9, y: 2.2, z: 13, w: 1.5, h: 6, d: 1.5, color: '#99713e' },
    { type: 'cone', x: 5.9, y: 5.7, z: 13, r: 1.1, h: 1, color: '#42bcb2' },
    { type: 'box', x: -5.8, y: 4.7, z: -18, w: 1.2, h: 5, d: 1.2, color: '#866740' },
    { type: 'box', x: 5.8, y: 4.7, z: -18, w: 1.2, h: 5, d: 1.2, color: '#866740' },
    { type: 'sphere', x: -5.8, y: 7.3, z: -18, r: 0.7, color: '#45c7bc' },
    { type: 'sphere', x: 5.8, y: 7.3, z: -18, r: 0.7, color: '#45c7bc' },
    { type: 'cylinder', x: 25, y: 0.3, z: -7, r: 1.1, h: 3.8, color: '#b85e3a' },
    { type: 'cylinder', x: 25, y: -0.1, z: -3, r: 1.3, h: 3, color: '#c88344' },
    { type: 'torus', x: -13, y: -0.9, z: 4, r: 2, color: '#e1c085', ry: 0.6 },
    { type: 'box', x: 13, y: -0.8, z: 13, w: 4, h: 1.8, d: 2, color: '#967649', ry: 0.35 },
  ],
  labels: [
    { x: 0, y: 3.5, z: 9, text: 'ROLL TO SKIM THE SAND' },
    { x: 0, y: 3.5, z: -4, text: 'RELOCATION DESK' },
    { x: 13, y: 3.9, z: -4, text: 'BURIAL STAMP  >' },
    { x: 0, y: 7.4, z: -18.4, text: 'DEPARTMENT OF LAST RESPECTS' },
    { x: -8, y: 4.3, z: -4, text: 'OPTIONAL: GENUINE FAKE' },
  ],
  route: [
    'From the quay at (0,15), collapse and roll north across the 10m silt crossing. Collect the silt stamp at (0,3). Jump the 0.6m lip onto the plaza at (0,-4).',
    'Use the relocation desk at (2.5,-5.6). It raises the north tomb stairs and the turquoise dry return strip through the first crossing.',
    'Roll east from the plaza across the second sand bed. Jump onto the dock at (20,-4) for the burial stamp. Return west across the same sand, with a torso sand kick if desired.',
    'Stand and jump the north steps at z=-9 and z=-12.5 to the raised archive. Collect the third stamp at (0,-16), then interact with the filing desk at (0,-18.4).',
    'Optional: from the plaza jump the 1m west gap and 0.9m rise to the counterfeit pedestal. Return to the atlas from either departure window, or take the dry path back to the quay.',
  ],
};
