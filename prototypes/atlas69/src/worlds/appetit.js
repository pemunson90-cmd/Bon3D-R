// A reversible atlas #8 vignette, not a campaign reward or canon geography.
// The two elevated ingredients sit above a normal 1.68m jump. Dough gives a
// torso bounce to the 2.6m toast; active steam gives a 16m/s lift to the 4m pan.
// A continuous lower counter catches misses so experimentation costs position.
export default {
  id: 'appetit', number: 8, title: 'Bone Appétit',
  subtitle: 'The Stock Exchange',
  description: 'A municipal kitchen where soup is public infrastructure and your ribs are an unsolicited ingredient.',
  rule: 'Roll onto dough to bounce. Light the burner to ride steam. Butter keeps your momentum.',
  goal: 'Collect Butter, Crumb and Stock; bring the three ingredients to the plating desk.',
  abilityName: 'Burner',
  abilityHint: 'Q toggles heat. A lit steam vent launches you; C makes dough spring under your torso.',
  mechanic: 'heat',
  palette: { sky: '#48243a', fog: '#7e4654', ground: '#d5a876', accent: '#ffd66d', secondary: '#8ce0b4', danger: '#ed765d' },
  spawn: { x: 0, y: 0, z: 13 },
  bounds: { minX: -22, maxX: 22, minZ: -18, maxZ: 21 }, voidY: -10,
  surfaces: [
    { id: 'kitchen-counter', x: 0, y: 0, z: 5, w: 28, d: 25, h: 2.1, kind: 'stone', color: '#d5a876' },
    { id: 'mise-en-place', x: 0, y: 0.04, z: 12.5, w: 7, d: 6, h: 0.12, kind: 'stone', checkpoint: true, color: '#ead5a3' },
    // The butter lane is wide enough to steer out of; its island token teaches
    // braking before either precision launch. It does not trap the player.
    { id: 'butter-lane', x: 0, y: 0.12, z: 4, w: 6.8, d: 9.5, h: 0.15, kind: 'butter', color: '#f6cf68' },
    { id: 'proofing-dough', x: -9, y: 0.12, z: 2.8, w: 4.5, d: 3.8, h: 0.4, kind: 'dough', bounce: 12, color: '#e6bc85' },
    { id: 'toast-shelf', x: -9, y: 2.6, z: -3, w: 6, d: 5.4, h: 0.7, kind: 'stone', color: '#ad7449' },
    { id: 'stock-steamer', x: 9, y: 0.12, z: 0.5, w: 4, d: 4.5, h: 0.3, kind: 'steam', bounce: 16, color: '#8ce0b4' },
    { id: 'stock-pan', x: 9, y: 4, z: -5.2, w: 6, d: 5.2, h: 0.6, kind: 'metal', color: '#8b7f91' },
    // Optional seasoning is reachable from the steam lift, but never gates lunch.
    { id: 'pepper-mill-cap', x: 0.5, y: 5, z: -4.6, w: 4, d: 4, h: 0.7, kind: 'stone', color: '#b98565' },
    // A wide physical return loop drops from both shelves to the safe counter.
    { id: 'west-drip-tray', x: -12.5, y: 0.6, z: 9, w: 3, d: 5, h: 0.5, kind: 'stone', color: '#8c7280' },
    { id: 'east-drip-tray', x: 12.5, y: 1.8, z: -0.2, w: 3, d: 5, h: 0.5, kind: 'stone', color: '#8c7280' },
  ],
  pickups: [
    { id: 'butter', x: 0, y: 1.02, z: 2, label: 'Butter: stop before you skid' },
    { id: 'crumb', x: -9, y: 3.5, z: -3.4, label: 'Crumb: proof of bounce' },
    { id: 'stock', x: 9, y: 4.9, z: -5.6, label: 'Stock: steam-raised' },
    { id: 'pepper', x: 0.5, y: 5.9, z: -4.6, label: 'Optional: a pinch of ambition', optional: true },
  ],
  interactables: [
    { id: 'appetit-return', x: -3.5, y: 0, z: 14, kind: 'return', label: 'Return to atlas', hint: 'The kitchen door stays open.', lines: ['You leave with all your original ingredients attached.'] },
    { id: 'chef-rue', x: 3.8, y: 0, z: 12.5, kind: 'npc', label: 'Chef Rue', hint: 'Ask about the recipe.',
      lines: ['Chef Rue: Butter from the slippery board, crumb from the toast, stock from the high pan. Then back to my desk.', 'Chef Rue: Collapse onto the dough. Light the burner before entering the mint-green vent. Aim while you rise.', 'Chef Rue: This is vegetable stock. Stop looking so professionally available.'],
      doneLines: ['Chef Rue: Three ingredients, no missing ribs. You are overqualified for catering.', 'Chef Rue: The council can eat tonight. Tomorrow they can debate whether soup is a road.'] },
    { id: 'plating-desk', x: 0, y: 0, z: 15.2, kind: 'goal', label: 'Plate the civic supper', hint: 'Deliver Butter, Crumb and Stock here.',
      lines: ['Chef Rue: A balanced meal. Nobody can accuse us of having a skeleton staff.'],
      doneLines: ['Service complete. Replay the launches, find the pepper, or return through the kitchen door.'] },
  ],
  props: [
    // Checkered service edges, copper cookware and deliberately oversized tools.
    { type: 'box', x: 0, y: -1.2, z: 5, w: 29, h: 0.55, d: 26, color: '#7b4550' },
    { type: 'cylinder', x: -17, y: 1.1, z: -6, r: 3, h: 5, color: '#a75f4d' },
    { type: 'torus', x: -17, y: 3.8, z: -6, r: 3, w: 0.26, color: '#e8a56a' },
    { type: 'cylinder', x: 17, y: 0.5, z: -9, r: 2.4, h: 4, color: '#8b7f91' },
    { type: 'sphere', x: 17, y: 2.2, z: -9, r: 2.2, color: '#b7d89a' },
    { type: 'box', x: -17, y: 1.6, z: 11, w: 1.2, h: 7, d: 1.2, color: '#b99062', ry: 0.2 },
    { type: 'sphere', x: -17, y: 5, z: 11, r: 1.8, color: '#e0b579' },
    { type: 'cylinder', x: 17, y: 3, z: 9, r: 0.7, h: 8, color: '#7ea797' },
    { type: 'torus', x: 17, y: 7, z: 9, r: 1.9, w: 0.13, color: '#bad5bd' },
    { type: 'cylinder', x: 0.5, y: 2.3, z: -4.6, r: 1.4, h: 4.6, color: '#76503d' },
    { type: 'sphere', x: -7.5, y: 0.55, z: 16.5, r: 0.8, color: '#be6957' },
    { type: 'sphere', x: -9.2, y: 0.6, z: 16.2, r: 0.7, color: '#b7c16c' },
    { type: 'cone', x: 4.6, y: 1.4, z: 15.8, r: 0.65, h: 1.7, color: '#f2e9cf' },
    { type: 'cylinder', x: 4.6, y: 0.55, z: 15.8, r: 0.5, h: 0.9, color: '#8cb099' },
    { type: 'box', x: 0, y: 0.16, z: -7.15, w: 26, h: 0.32, d: 0.4, color: '#60434b' },
  ],
  labels: [
    { x: 0, y: 3.4, z: 15.5, text: 'THE STOCK EXCHANGE' },
    { x: -9, y: 1.8, z: 6.7, text: 'C: TORSO + DOUGH = BOUNCE' },
    { x: 9, y: 1.7, z: 3.4, text: 'Q: HEAT THE STEAM VENT' },
    { x: 0, y: 2.1, z: 6.6, text: 'BUTTER: BRAKE EARLY' },
    { x: 0.5, y: 7.3, z: -4.6, text: 'OPTIONAL PEPPER' },
  ],
  route: [
    'From the service counter, move north across the yellow butter board and collect Butter. Its low grip preserves momentum, so release or steer early.',
    'Move west onto the tan dough at (-9, 2.8). Collapse to torso with C. The dough launches the torso; steer north onto the raised toast and collect Crumb.',
    'Drop to the wide lower counter and approach the mint steam pad at (9, 0.5). Toggle Q to light the burner.',
    'Enter the active steam pad and steer north during the launch. Land on the purple stock pan, 4m above the counter, and collect Stock.',
    'Optional: launch again and steer northwest to the pepper mill cap. Pepper is a bonus and never required for supper.',
    'Drop back to the counter, return south to the plating desk, and interact. The kitchen door beside the start always returns to the comparison picker.',
  ],
};
