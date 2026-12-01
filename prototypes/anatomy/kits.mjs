// Independent capability catalog. Kit ownership is separate from attached leg form.
export const KITS = [
  { id: 'torso', name: 'Torso only', description: 'Compact momentum, bounce, brake and charged roll.', legs: false, arms: false, wing: false, heart: false },
  { id: 'legs', name: 'Legs', description: 'Higher jumps, timed jump chains and voluntary collapse.', legs: true, arms: false, wing: false, heart: false },
  { id: 'arms', name: 'Arms + legs', description: 'Grab, swing, climb, carry and throw.', legs: true, arms: true, wing: false, heart: false },
  { id: 'wing', name: 'Wing + legs', description: 'Extra jump, upright glide and wind riding.', legs: true, arms: false, wing: true, heart: false },
  { id: 'heart', name: 'Heart + legs', description: 'Attract marked loose objects into machinery.', legs: true, arms: false, wing: false, heart: true },
  { id: 'armwing', name: 'Arms + Wing', description: 'Convert a swing release into a controlled glide.', legs: true, arms: true, wing: true, heart: false },
  { id: 'heartarms', name: 'Heart + arms', description: 'Grow new holds, then climb the route you made.', legs: true, arms: true, wing: false, heart: true },
  { id: 'all', name: 'Whole lab kit', description: 'All experimental anatomy, still no skull.', legs: true, arms: true, wing: true, heart: true },
];
