// The log, the live fitting and the title rehearsal all describe the same handling.
export const BODY_NOTES: Record<string,{name:string; feel:string; business:string}> = {
  ribcage: { name:'Bare ribs', feel:'Roll into a bend and let go. The ribs keep going until friction wins.',
    business:'He tries to stand. The floor has a better offer.' },
  pelvis: { name:'Pelvis', feel:'The hips steady the ribs at rest and tuck under them at speed.',
    business:'Currently doing the work of an entire skeleton.' },
  lumbar: { name:'Lumbar Support', feel:'Steer through a fast roll for a tighter bend. It works during a Rev launch too.',
    business:'The last vertebra goes in on the second try.' },
  spare_rib: { name:'Spare Spare Rib', feel:'Five ribs of health. Hold {charge} as a hard roll lands to cut the skid.',
    business:'Looks like somebody put a handle on him.' },
  sword: { name:'The Heirloom', feel:'Steer across a slope in a roll. The weight at the hip keeps you from drifting downhill as quickly.',
    business:'He checks how much room he needs to turn around.' },
  legs: { name:'Legs', feel:'Stand and hold {charge} on touchdown to stop short. Try it at the end of a glide.',
    business:'Left. Right. Neither has put in a full day in years.' },
  arms: { name:'Original Arms', feel:'Switch directions through a tight corner on foot. The outside arm pulls you into the next turn.',
    business:'First order of business, find out where the head went.' },
  wing: { name:'Bone Wing', feel:'Steer after a second jump or bank while gliding. The spread wing catches more air in a turn.',
    business:'One shoulder opens a little before the other.' },
  kissmark: { name:'Kiss Mark', feel:'Turn on the ground just after Heart On. For a split second the pull bends your path too.',
    business:'There is a second beat in there. He checks.' },
  skull: { name:'Your Skull', feel:'Reverse direction on the ground to stop and turn sooner. Watch who catches his eye at rest.',
    business:'He looks both ways. A little late in the adventure to start doing that.' },
};

// Stage order only. No save or campaign requirement is inferred from this sequence.
export const REHEARSAL = ['ribcage','lumbar','spare_rib','sword','legs','arms','wing','kissmark','skull'] as const;
export interface RehearsalCue {
  part: number;
  action: number;
  bit: number;
  view: number;
  take: number;
}
