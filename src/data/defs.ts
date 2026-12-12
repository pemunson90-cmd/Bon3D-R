// Data contracts and authored definitions (PDD §8.3): bones, Muscle Memory skills, lore, dialogue.
// Text tokens like {jump} are swapped for the active device's button label by the UI.

import { FRANKEN_LINE_KEEPSAKE_LORE } from '../sim/franken-line-keepsake';
import { FOREST_FIELD_LORE } from '../sim/forest-field-keepsake';
import { COAST_SHELF_KEEPSAKE_LORE } from '../sim/coast-shelf-keepsake';

export interface BoneDef {
  id: string; displayName: string; core: boolean; attachmentSlot: string;
  grantsCapabilityIds: string[]; restoresSkillIds: string[]; sourceEncounterId?: string;
}
export interface SkillDef {
  id: string; name: string; requiredCapabilityIds: string[]; forms: ('torso' | 'upright')[];
  actionId: string; tooltip: string; how: string; history: string;
}
export interface LoreDef { id: string; title: string; text: string }
export interface Line {
  who: string;
  text: string;
  /** Visible face in world space and the speaking actor's forward yaw in radians. */
  focus?: { readonly face: { readonly x: number; readonly y: number; readonly z: number }; readonly yaw: number };
}

export const BONES: Record<string, BoneDef> = {
  skull: { id: 'skull', displayName: 'Your Skull', core: true, attachmentSlot: 'head', grantsCapabilityIds: ['speech'], restoresSkillIds: [] },
  ribcage: { id: 'ribcage', displayName: 'Ribcage', core: true, attachmentSlot: 'core', grantsCapabilityIds: ['roll', 'bounce'], restoresSkillIds: [] },
  pelvis: { id: 'pelvis', displayName: 'Pelvis', core: true, attachmentSlot: 'core', grantsCapabilityIds: [], restoresSkillIds: [] },
  lumbar: { id: 'lumbar', displayName: 'Lumbar Support', core: true, attachmentSlot: 'spine', grantsCapabilityIds: ['charge'], restoresSkillIds: ['rev'] },
  sword: { id: 'sword', displayName: 'The Heirloom (hilt-first)', core: false, attachmentSlot: 'pelvis', grantsCapabilityIds: ['thrust'], restoresSkillIds: ['thrust'] },
  legs: { id: 'legs', displayName: 'Legs (both, mostly)', core: true, attachmentSlot: 'hips', grantsCapabilityIds: ['stand'], restoresSkillIds: ['stand', 'collapse'], sourceEncounterId: 'francis' },
  arms: { id: 'arms', displayName: 'Original Arms (still holding on)', core: true, attachmentSlot: 'shoulders', grantsCapabilityIds: ['ac_grip', 'ac_backhand'], restoresSkillIds: ['ac_grip', 'ac_backhand'] },
  wing: { id: 'wing', displayName: 'Bone Wing', core: false, attachmentSlot: 'back', grantsCapabilityIds: ['airjump', 'glide'], restoresSkillIds: ['wing'], sourceEncounterId: 'bat' },
  kissmark: { id: 'kissmark', displayName: 'Lilith\'s Kiss Mark', core: false, attachmentSlot: 'sternum', grantsCapabilityIds: ['heart'], restoresSkillIds: ['heart'], sourceEncounterId: 'lilith' },
};

export const SKILLS: Record<string, SkillDef> = {
  ac_backhand: {
    id: 'ac_backhand', name: 'Backhand', requiredCapabilityIds: ['ac_backhand', 'thrust'], forms: ['upright'], actionId: 'attack',
    tooltip: 'Follow a Poke with a sweep from either hand. The sword still cuts brambles.',
    how: 'Stand, Poke with {attack}, then flick sideways and press {attack} again to sweep that side. Repeat straight for Poke. Classic follow-up in Options makes the second tap a Backhand.',
    history: 'Your wrist remembers the return trip.',
  },
  ac_grip: {
    id: 'ac_grip', name: 'Get a Grip', requiredCapabilityIds: ['ac_grip'], forms: ['upright'], actionId: 'interact',
    tooltip: 'Take both handholds and move heavy timber along its runners. Finished pulls stay pinned.',
    how: 'Standing: press {interact} beside a haul handle, then move along its runners. {interact}, {jump}, or {form} lets go.',
    history: 'Your hands remember: when somebody says hold this, establish when they want it back.',
  },
  rev: {
    id: 'rev', name: 'Rev Roll', requiredCapabilityIds: ['charge'], forms: ['torso'], actionId: 'charge',
    tooltip: 'Wind up on the spot, then launch. Smashes rubble and rings bells.',
    how: 'As a torso: hold {charge} to rev, release to launch.',
    history: 'Your spine remembers: you cleared the whole first game doing this at walls.',
  },
  thrust: {
    id: 'thrust', name: 'Pelvic Thrust', requiredCapabilityIds: ['thrust'], forms: ['torso', 'upright'], actionId: 'attack',
    tooltip: 'Lunge sword-first. Cuts brambles, pops crates, pokes anything that deserves it.',
    how: 'Press {attack} in either shape. Tap just before the next Poke is ready to follow up. No hands required.',
    history: 'Your pelvis remembers: "lead with the hips" was the entire combat tutorial of the second game.',
  },
  stand: {
    id: 'stand', name: 'Stand-Up Routine', requiredCapabilityIds: ['stand'], forms: ['upright'], actionId: 'form',
    tooltip: 'Stand tall: higher jumps, levers, and dignity. Too tall for low pipes.',
    how: 'Press {form} to stand up or fall to pieces. Keep steering forward to carry a roll into a jump or glide.',
    history: 'Your knees remember: walking. You were fine at it. Not gifted. Fine.',
  },
  collapse: {
    id: 'collapse', name: 'Fall to Pieces', requiredCapabilityIds: ['stand'], forms: ['torso'], actionId: 'form',
    tooltip: 'Drop the legs and roll: faster, lower, and able to Rev. Your bones wait for you.',
    how: 'Press {form} to collapse. Try it mid-jump and keep moving forward to land in a faster roll.',
    history: 'Your everything remembers: falling apart on purpose is a technique. On accident it is a Tuesday.',
  },
  wing: {
    id: 'wing', name: 'Wing It', requiredCapabilityIds: ['airjump'], forms: ['torso', 'upright'], actionId: 'jump',
    tooltip: 'A second jump in mid-air. Standing tall, hold to glide and ride updrafts.',
    how: 'Press {jump} again in the air. Stand and hold {jump} to glide. Just above the floor, release {jump}, let go of movement and press {attack} to land heels first.',
    history: 'Your shoulder blades remember: the high road over the Belfry, and Nose Fur Alpha 2 shouting "flap, idiot, flap".',
  },
  heart: {
    id: 'heart', name: 'Heart On', requiredCapabilityIds: ['heart'], forms: ['torso', 'upright'], actionId: 'ability',
    tooltip: 'A pulse of pure attraction. Pulls loose things toward you, trips heart locks, staggers pests.',
    how: 'Press {ability} in sight of a pest to draw it close and stun it. In torso form, Rev through the stunned pest to bowl it along the ground into another one.',
    history: 'Your sternum remembers: nothing. This one is new. She says that is the point.',
  },
};

export const LORE: Record<string, LoreDef> = {
  [FRANKEN_LINE_KEEPSAKE_LORE.id]: FRANKEN_LINE_KEEPSAKE_LORE,
  [FOREST_FIELD_LORE.id]: FOREST_FIELD_LORE,
  [COAST_SHELF_KEEPSAKE_LORE.id]: COAST_SHELF_KEEPSAKE_LORE,
  lore_lunchbox: {
    id: 'lore_lunchbox', title: 'Damaged Lunchbox',
    text: 'A dented tin lunchbox with a peeling picture of a mine cart full of meatballs. Scratched inside the lid: "PROPERTY OF F. — if found, return to the other one\'s owner." There were two of these once. Something in your ribs is sure of it.',
  },
  lore_guide: {
    id: 'lore_guide', title: 'Strategy Guide, p. 212',
    text: 'A torn page: "BONED II — OFFICIAL-ISH STRATEGY GUIDE. FINAL BOSS: This fight cannot be lost. Simply use everything you have learned." Someone has written "lol" in the margin. The handwriting is very large.',
  },
};

export const TUTORIALS: Record<string, string> = {
  tut_roll: 'ROLL with {move}. Look around with {look}.',
  tut_bounce: 'BOUNCE with {jump}. Small gaps only: you are mostly ribs.',
  tut_rev: 'Hold {charge} to REV, release to launch. Rubble hates it.',
  tut_thrust: 'Press {attack} for a PELVIC THRUST. Brambles and biters both object.',
  tut_form: 'Press {form} to STAND UP or FALL TO PIECES. Tall jumps higher. Small fits through pipes.',
  tut_lever: 'Levers need someone tall. Stand up, then press {interact}.',
  tut_lowpipe: 'Too tall for the pipe. Press {form} to fall to pieces.',
  tut_step: 'Too short for the step. Press {form} to stand up, then jump.',
  tut_wing: 'In the air, press {jump} again. Stand and hold {jump} to glide. Release just above the floor and press {attack} with movement neutral for Heel Drop.',
  tut_updraft: 'Glide into the updraft to rise.',
  tut_heart: 'Press {ability} near a lock, loose part or pest. A drawn-in pest makes a fine bowling ball. Roll into it at speed.',
  ac_tut_grip: 'Your arms are attached while standing. Use {interact} beside the striped timber handle, then {move} along its runners. Press {interact} or {form} to let go.',
  tut_rail: 'On the Franken Line: pick each fork with {fork} before you reach it. {jump} hops the cart.',
  tut_lock: '{lockGesture} to keep the camera on a boss.',
  tut_block: 'Roll into a block to push it. Buttons do not care who is heavy.',
};

const you = (text: string): Line => ({ who: 'You', text });

export const DIALOGUE: Record<string, Line[]> = {
  tapster_shift: [
    { who: 'Tapster', text: 'Barb left me the stock list. Clock in by the bar.' },
    { who: 'Tapster', text: 'Fold up for the iron hatch, then check the stock marks in order. We have low expectations for temps.' },
  ],
  tapster_shift_done: [
    { who: 'Tapster', text: 'Counted and on the books. If anyone asks, the loading hatch always opened that smoothly.' },
  ],
  lodger_inventory: [
    { who: 'The Lodger', text: 'One room, says the landlord. He measured from outside.' },
    { who: 'The Lodger', text: 'Bring your legs. Start by the shelves, jump up, then cross the catwalk. Miss and the floor will take you back.' },
  ],
  lodger_inventory_done: [
    { who: 'The Lodger', text: 'The parcel chute is open. It drops you beside the house. Look at that. Same rent, two exits.' },
  ],
  custodian_first: [
    { who: 'The Custodian', text: 'Oh. You\'re up. Well. Most of you. Some of you.' },
    { who: 'The Custodian', text: 'Welcome back to The Big Finish. Final battle of your second adventure. You lost. I\'m told it was close. I\'m told a lot of things.' },
    { who: 'The Custodian', text: 'He took you apart like flat-pack furniture and lobbed the pieces over the horizon. Kept the instructions as well, the prick.' },
    you('*rattles indignantly*'),
    { who: 'The Custodian', text: 'No skull, no memories, no back-talk. Honestly? Best chat we\'ve had in two games.' },
    { who: 'The Custodian', text: 'Your gut still knows things, though. Have a roll about. There\'s a bit of you up on that rubble. I swept around it.' },
  ],
  custodian_bone: [
    { who: 'The Custodian', text: 'There\'s your backbone back. Try not to lose it in front of a villain again.' },
    { who: 'The Custodian', text: 'The dinner bell behind that rubble opens the east gate. Rev up and hit the lot. I\'ll bill someone.' },
  ],
  custodian_later: [
    { who: 'The Custodian', text: 'Two games of final-boss mess, and who mops it up? Not the hero. Never the hero.' },
    { who: 'The Custodian', text: 'That ledge up north? You used to flap up there to sulk. Come back when you\'ve got something to flap.' },
  ],
  custodian_done: [
    { who: 'The Custodian', text: 'Legs, a wing, and lipstick on your sternum. You HAVE been busy.' },
    { who: 'The Custodian', text: 'Go on, then. Go and get the rest of you. I\'ll keep the crater warm.' },
  ],
  mortimer: [
    { who: 'Mortimer', text: 'Well, dig me up and call me early! It\'s you! Plot six has been empty ever since you climbed out of it. Twice.' },
    { who: 'Mortimer', text: 'Francis is in his yard, sulking at a railway. Go gently. He cried at your funeral. Both of them.' },
    { who: 'Mortimer', text: 'And mind the ankle biters on the road. Dentures. No owner. Very bitter about it.' },
  ],
  mortimer_rail: [
    { who: 'Mortimer', text: 'Trains are running! I can finally visit my wife. She\'s in the Belfry. She\'s a bat now. We make it work.' },
  ],
  barb: [
    { who: 'Barb', text: 'We don\'t serve spirits in here. They never tip.' },
    { who: 'Barb', text: 'Cellar\'s members only. Two Funny Bones on the turnstile and the Spare Spare Rib is yours. It\'s been down there since your last tab.' },
  ],
  barb_open: [
    { who: 'Barb', text: 'Two Funny Bones. Well, I\'ll be embalmed. Cellar\'s open, love. Mind your head. Oh. Sorry.' },
  ],
  gourdon_closed: [
    { who: 'Gourdon', text: 'Dead End Station. No trains. The Franken Line is suspended until Francis feels "seen". His word.' },
    { who: 'Gourdon', text: 'He\'s in the yard to the south. If he chases you, that\'s affection. Probably.' },
  ],
  gourdon_open: [
    { who: 'Gourdon', text: 'All aboard the Franken Line! Next stop, Belfry Works. Left at the fork for speed. Right if you enjoy screaming.' },
  ],
  overdraft: [
    { who: 'Count Overdraft', text: 'Do you know what ONE ray-traced puddle costs? I had a castle. I had a moat!' },
    { who: 'Count Overdraft', text: 'Now I have a bench and a puddle with physically accurate reflections. I don\'t even HAVE a reflection.' },
    you('*peers into puddle, sees a very detailed ribcage*'),
    { who: 'Count Overdraft', text: 'Oh, wonderful. It works for HIM.' },
  ],
  francis_intro: [
    { who: 'Francis', text: 'HALT. Yard\'s closed. Line\'s closed. Everything\'s cl— oh. Oh no. It\'s you.' },
    { who: 'Francis', text: 'Look at the state of you. You\'re a ribcage with ambition.' },
    you('*tilts, uncomprehending*'),
    { who: 'Francis', text: 'You don\'t remember me? After everything we went through at the Meatball Mines? Christ. We had matching lunchboxes.' },
    { who: 'Francis', text: 'Right. You are concussed, skull-less, and rolling loose near live rail. For your own safety, I am going to catch you. Hold still.' },
    you('*does not hold still*'),
  ],
  francis_win: [
    { who: 'Francis', text: 'Enough! I yield. My knees have yielded. Everything has yielded.' },
    { who: 'Francis', text: 'You fight exactly like you. Same cheap shot off the wall. Your head forgot me, but your bones didn\'t. I\'ll take it.' },
    { who: 'Francis', text: 'Here. These turned up in my lost-and-found three weeks ago. I\'ve been using them as a coat rack. Sorry about the hat marks.' },
  ],
  francis_win2: [
    { who: 'Francis', text: 'And the Franken Line is yours again. I laid half that track because of you. Station\'s back in town, east side.' },
    { who: 'Francis', text: 'Nose Fur Alpha 2 up at the Belfry will want to see you. He\'s been minding your wing. Mind the fork past the first bend: left is quick, right is... scenic. I was going through something when I built it.' },
  ],
  francis_friend: [
    { who: 'Francis', text: 'I found my lunchbox, you know. The other one\'s out there somewhere. Probably dented. Like its owner.' },
    { who: 'Francis', text: 'Go on. Trains don\'t ride themselves. Well. Mine do. That\'s the whole point of trains.' },
  ],
  francis_friend2: [
    { who: 'Francis', text: 'When you\'ve got your head back, we are going to have a long talk about who paid for the Meatball Mines.' },
    { who: 'Francis', text: 'It was me. It\'s a short talk. But I want to have it.' },
  ],
  bat_intro: [
    { who: 'Nose Fur Alpha 2', text: 'PROXIMITY ALERT. Unidentified object on the Belfry. Running recognition. Running. Running.' },
    { who: 'Nose Fur Alpha 2', text: 'Match found: ninety-one percent "best friend". Nine percent "bowling accident".' },
    { who: 'Nose Fur Alpha 2', text: 'You have not greeted me. You always greet me. You say the thing about my name, and then you laugh for an unreasonable length of time.' },
    you('*blank rattle*'),
    { who: 'Nose Fur Alpha 2', text: 'Memory fault confirmed. Diagnosis by conversation: failed. Proceeding to diagnosis by violence.' },
    { who: 'Nose Fur Alpha 2', text: 'This is a systems test. Please do not take it personally. I will be.' },
  ],
  bat_win: [
    { who: 'Nose Fur Alpha 2', text: 'Test complete. Result: it is you. Nobody else headbutts my landing gear with that much confidence.' },
    { who: 'Nose Fur Alpha 2', text: 'You left this with me before the last fight. You said, "hold my wing, this will only take a minute."' },
    { who: 'Nose Fur Alpha 2', text: 'It did only take a minute. That was the problem.' },
  ],
  bat_win2: [
    { who: 'Nose Fur Alpha 2', text: 'A second jump in the air. Stand tall and hold to glide. You invented half this route. I maintained it. Unpaid. In your honour.' },
    { who: 'Nose Fur Alpha 2', text: 'Lilith is at The Old Flame, down the terraces. She has been informed that you are "alive-adjacent". She took it loudly.' },
  ],
  bat_friend: [
    { who: 'Nose Fur Alpha 2', text: 'Flight instructor log: student glides adequately. Student still does not laugh at my name. Logging this as "grief".' },
    { who: 'Nose Fur Alpha 2', text: 'Take the upper seats on the wash road back to The Big Finish. The last stone lip points at the north ledge. Hold Jump on the way down. You used to sulk there. I timed it.' },
  ],
  lilith_intro: [
    { who: 'Lilith', text: 'Well, well. Look what Nose Fur Alpha 2 dragged in. Half a boyfriend.' },
    { who: 'Lilith', text: 'Go on, then. Say it. Say my name.' },
    you('*hopeful, clueless rattle*'),
    { who: 'Lilith', text: '...Nothing. Two entire adventures, and you look at me like I\'m the tutorial.' },
    { who: 'Lilith', text: 'And I can\'t even kill you for it. You\'re already dead. Do you know how frustrating that is for a girl?' },
    { who: 'Lilith', text: 'Fine. If your head won\'t remember me, I\'ll beat it back into the rest of you. I\'ve been meaning to jump your bones for weeks anyway.' },
  ],
  lilith_win: [
    { who: 'Lilith', text: 'Stop. Stop! ...You feint left before you thrust. You ALWAYS feint left.' },
    { who: 'Lilith', text: 'You don\'t know my name. But you know my footwork. And you came all the way up here with no head, no hands, and something very stupid sticking out of your pelvis.' },
    { who: 'Lilith', text: 'Come here, you idiot. I\'m still pissed.' },
    you('*leans in, clatters softly*'),
    { who: 'Lilith', text: 'Hold still. This is going to leave a mark.' },
  ],
  lilith_win2: [
    { who: 'Lilith', text: 'There. Now things come when you call. It always worked on me.' },
    { who: 'Lilith', text: 'The gate behind me is the way out of this little corner of the world. Whoever took you apart went that way.' },
    { who: 'Lilith', text: 'Tug the heart locks and go and look. I\'ll be right here. ...Don\'t you dare forget me twice.' },
  ],
  lilith_friend: [
    { who: 'Lilith', text: 'Still here. Still pissed. Slightly less. Don\'t let it go to your head. You haven\'t got one.' },
    { who: 'Lilith', text: 'When you find your skull, I want to be the first thing it remembers. I\'ll know if I\'m not.' },
  ],
  lilith_friend2: [
    { who: 'Lilith', text: 'Francis and Nose Fur Alpha 2 send their love. They didn\'t say it like that. I\'m translating from Idiot.' },
    { who: 'Lilith', text: 'Go on, bonehead. The world\'s that way. I\'ll catch you up when it gets interesting.' },
  ],
  ending: [
    you('*looks out over a world that is very large and very much not built yet*'),
    { who: 'Lilith', text: '(calling from the gate) He went that way! Big cloak! Bad attitude! Has your skull!' },
    you('*determined rattle. The sword twitches meaningfully.*'),
  ],
};

export const BARKS: Record<string, string[]> = {
  francis_hit: [
    'Ow! That\'s the Meatball Mines manoeuvre! You DO remember!',
    'Stop being right about my blind spots!',
  ],
  bat_hit: [
    'Reflexes: nominal. Annoying: nominal.',
    'Warning: landing gear was not rated for you.',
    'Recognition rising. Ninety-six percent. Keep hitting me.',
  ],
  lilith_hit: [
    'Oh, good. You remember how to dodge. Now let\'s work on remembering your girlfriend.',
    'That\'s MY move! I taught you that move!',
    'Stop smiling. You haven\'t got lips, and I can still tell.',
  ],
};
