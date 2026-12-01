// Original, reversible atlas #1 scene. No predecessor encounter or final lore is implied.
export const GROVE_TITLE = 'Bellweather Grove';
export const GROVE_KEEPER = 'Widow Wicker';

const instructions = 'Stand upright on the springcap and press Jump. Hold Jump to glide, steer through all three bell-rings in order, then land on the high listening nest. Bring the echo back here.';
const leave = { id: 'leave', label: 'Step back', hint: 'Leave the conversation. You can return whenever you like.' };
const page = (id, title, body, choices) => ({
  id, speaker: GROVE_KEEPER, eyebrow: 'BELLWEATHER GROVE / A NAME IN THE RINGS', title, body, choices,
});

export function getGroveDialogue(state) {
  const grove = state.grove ?? {};
  if (!state.flags?.groveAccepted) return page('grove-intro', 'A name, not a number.', [
    'That chalk line used to mark a footpath. Then the surveyors painted it around Rowan. One stroke, and a neighbour became Timber Seventeen.',
    'His last bell is caught above the springcaps. Bring the echo down for me? I remember his name. I would like the wood to remember it too.',
  ], [
    { id: 'accept', label: 'Square your shoulders', hint: 'Accept Wicker\'s request: follow three airborne bell-rings and land on the listening nest.' },
    { ...leave, label: 'Lower your shoulders and step back' },
  ]);

  if (!state.flags?.groveComplete) {
    const attempted = (grove.attempts ?? 0) > 0;
    return page(attempted ? 'grove-retry' : 'grove-accepted', attempted ? 'The bell can wait.' : 'A little lift.', [
      attempted ? 'No harm done. An echo is very good at repeating itself. Let the springcap give you height before you lean into the wind.' : 'The springcap has been saving its breath. A good upright jump will make it spend the lot. Try to land with more dignity than the surveyor.',
      instructions,
    ], [
      { id: 'retry', label: attempted ? 'Brace for another try' : 'Set your feet toward the springcap', hint: 'Ready the three-ring challenge. Jump from the springcap when you are prepared.' },
      leave,
    ]);
  }

  if (grove.reconsidering || !grove.choice || grove.choice === 'none') return page('grove-echo', 'There you are, Rowan.', [
    'There. That low note. He used to ring it when the little ones lost their way in the fog. The survey never wrote that down.',
    'We could grow his old branch into a path everyone can walk. Or keep a quiet place here, with a rising wind to visit the sky. Neither needs to be forever. Come back if the wood wants something different.',
  ], [
    { id: 'bridge', label: 'Trace a path toward the old tree', hint: 'Grow a shared walking bridge from this grove to the central canopy. Reversible on a later visit.' },
    { id: 'memorial', label: 'Stand quietly beside the survey mark', hint: 'Grow a memorial bloom and a tall updraft at the springcap for free flight. Reversible on a later visit.' },
    { ...leave, label: 'Let the echo settle for now', hint: 'Keep the recovered echo and decide on a later visit.' },
  ]);

  if (grove.choice === 'bridge') return page('grove-bridge', 'A neighbourly way home.', [
    'A bridge. Good. Rowan always did invite the whole grove over, whether I had swept or not.',
    'The new branch joins this clearing to the central canopy. Walk it whenever you like. If you want a quiet memorial and its rising wind instead, we can ask the roots again.',
  ], [
    { id: 'rechoose', label: 'Study the other possibility', hint: 'Reopen the bridge or memorial choice. Your recovered echo stays remembered.' },
    { ...leave, label: 'Turn toward the new branch' },
  ]);

  return page('grove-memorial', 'Room to be remembered.', [
    'A little quiet. Thank you. There are days when even the trees are too loud.',
    'The memorial feeds a tall updraft at the springcap. Hold Jump in the air to ride it and glide. If the grove needs a shared walking bridge instead, come back and we will change it together.',
  ], [
    { id: 'rechoose', label: 'Study the other possibility', hint: 'Reopen the bridge or memorial choice. Your recovered echo stays remembered.' },
    { ...leave, label: 'Watch the petals rise, then step away' },
  ]);
}

export const GROVE_NOTES = Object.freeze({
  title: 'A name in the rings',
  directions: instructions,
  intro: 'Follow the northeast trail to Bellweather Grove. Widow Wicker remembers a neighbour reduced to a survey number.',
  fail: 'The echo is still up there. Return to the springcap, take height first, then glide through the rings in order and land on the listening nest.',
  success: 'The echo is safe. Return to Widow Wicker to decide how the grove will remember Rowan.',
  bridge: 'A shared walking branch now connects the grove to the central canopy.',
  memorial: 'A memorial bloom now feeds a tall free-flight draft at the springcap.',
  provisional: 'Widow Wicker, Rowan, this scene and both rewards are provisional prototype content.',
});
