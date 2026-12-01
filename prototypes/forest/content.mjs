// Original local prototype writing. Names, history and mechanics are not canon.
export const TITLE = 'Mourning Wood';

export const CONTENT = Object.freeze({
  subtitle: 'A little death. A little growth.',
  intro: 'Follow the roots beneath the old tree. Give the wind something to lean on, grow a way up, and bring a seed back to the clearing.',
  provisional: 'Atlas #1 study. Characters, rewards and systems are provisional.',
  stages: {
    intro: { title: 'Below the branches', text: 'The low root trail leads to the windworks. Collapse to roll through the hollow log.' },
    weight: { title: 'A weighty contribution', text: 'Carry the seed-stone to the pressure plate. Leave it there to hold the windworks open.' },
    wind: { title: 'An ill wind, redirected', text: 'Turn the vane toward the waiting shoot. Watch the drifting leaves for the wind direction.' },
    growth: { title: 'Room to grow', text: 'With the plate held and wind directed, wake the shoot. Its new growth becomes a route into the canopy.' },
    canopy: { title: 'Above the roots', text: 'Climb the living route around the central tree. The crown holds a seed worth bringing home.' },
    return: { title: 'The long way home, shortened', text: 'Follow the opened return route back to the clearing. The forest keeps the path you grew.' },
    complete: { title: 'A complete little circle', text: 'Seed returned. Explore the root trail and canopy again, or start a fresh walk.' },
    grove: { title: 'A name in the rings', text: 'Follow the northeast trail to Bellweather Grove. Widow Wicker has an echo to recover and a place to remember.' },
  },
  journal: [
    { id: 'roots', title: 'The low road', text: 'Under the roots, a smaller shape fits where an upright body cannot. The descent is a route, not a loading screen.' },
    { id: 'weight', title: 'Something to lean on', text: 'A carried seed-stone can keep the plate pressed while you walk away. Your body can press it too, but then who tends the shoot?' },
    { id: 'wind', title: 'Follow the leaves', text: 'The vane changes where the draft goes. The drifting leaves show its direction; the mechanism reports whether it reaches the shoot.' },
    { id: 'growth', title: 'Death makes room', text: 'The seed-stone and wind wake new growth. Once grown, the route stays: this small forest asks for an experiment, not repeated chores.' },
    { id: 'canopy', title: 'A second forest overhead', text: 'The same central tree anchors two journeys. Below are roots and earth; above are exposed branches and a view back to the start.' },
    { id: 'return', title: 'Leave a way back', text: 'The crown reward opens a return route. A finished climb should change the walk home.' },
    { id: 'grove', title: 'A name in the rings', text: 'An upright jump on the springcap launches a glide through three ordered bell-rings. Land on the high listening nest and bring its echo to Widow Wicker. Your choice grows a shared bridge or a memorial updraft; revisit her to change it.' },
  ],
  npcs: {
    rootKeeper: {
      name: 'Mulch Bell',
      role: 'Root tender',
      lines: {
        greeting: 'Mind the roots. Those are our downstairs neighbours.',
        weight: 'That seed-stone has excellent management potential. Put it on the plate and let it sit there.',
        wind: 'The loggers left us a windworks. Apparently even a breeze needs a supervisor.',
        grown: 'New growth. That ought to spoil the quarterly stump forecast.',
        returned: 'You brought something back. The sawmill could stand to learn that trick.',
      },
    },
    crownKeeper: {
      name: 'Widow Wicker',
      role: 'Old-tree neighbour',
      lines: {
        greeting: 'They marked this tree for removal. I marked the surveyor for compost.',
        roots: 'Roots remember where the water went. Branches remember where the light was.',
        grown: 'A new branch. At my age, we celebrate anything that still grows.',
        reward: 'Take a seed to the clearing. One tree is a landmark. Two is the beginning of a disagreement.',
        returned: 'A path up, a path home. Now it feels like somewhere to live.',
      },
    },
  },
  routeLabels: { roots: 'Root trail', canopy: 'Canopy walk', clearing: 'Return clearing', windworks: 'Abandoned windworks', tree: 'The old tree', grove: 'Bellweather Grove' },
  credits: 'Original procedural geometry, writing and sound. Built locally for Bon3D/R. No imported art, recordings or fonts.',
});
