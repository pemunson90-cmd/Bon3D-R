// Original score-lab compositions. Degrees are zero-based and may cross octaves.
// Four-bar phrases use beats 0 through 16. No runtime score or samples are imported.
const phrase = (rows) => rows.map(([beat, duration, degree, velocity = 0.72]) => ({ beat, duration, degree, velocity }));
const motif = (id, name, tagline, signature, notes, answer, story) => ({
  id, name, tagline, signature, notes: phrase(notes), answer: phrase(answer), story,
});

export const MOTIFS = {
  doorstep: motif('doorstep', 'A Loose Joint', 'A lopsided greeting that always finds home.', '1 - 4 - 3 - low 7 - 1; short, short, long, hitch',
    [[0,.5,0],[.75,.5,3],[1.5,1,2],[3,.5,-1],[4,1.5,0],[6,.5,4],[7,.5,3],[8,.5,0],[8.75,.5,3],[9.5,1,2],[11,.5,1],[12,1,0],[13.5,.5,-1],[14,1.5,0]],
    [[2.5,.5,4],[3.25,.5,2],[5.5,.5,1],[6.25,1,0],[10.5,.5,4],[11.25,.5,5],[14,.5,2],[15, .75,0]],
    'An original home motif for Dead End. Its returning low pickup suggests a body finding its balance, without assigning a new story event.'),
  streetlight: motif('streetlight', 'Night Bus, No Fare', 'Offbeat brass shapes above a walking shadow.', '5 - flat 7 - 6 - 2 - 3; two displaced pairs',
    [[.5,.5,4],[1.25,.5,6],[2,.75,5],[3.25,.5,1],[4,1,2],[5.5,.5,4],[6.5,1,3],[8.5,.5,4],[9.25,.5,6],[10,.75,5],[11.25,.5,7],[12,1.5,6],[14,.5,2],[15,.75,0]],
    [[0,1,-3],[2.75,.5,0],[4.75,.5,1],[7,.5,2],[8,1,1],[10.75,.5,2],[12.75,.5,1],[14.75,.75,0]],
    'A proposed Necropolis city identity: crooked rhythm, clear return. The tune is not a claim about a particular district or predecessor scene.'),
  rootwork: motif('rootwork', 'Roots Remember Rain', 'An upward question answered below the canopy.', '1 - 2 - 6 - 5 - 3; climbing stem, falling leaf',
    [[0,.75,0],[1,.5,1],[2,1.5,5],[4,.75,4],[5,.5,2],[6,1.5,1],[8,.75,0],[9,.5,1],[10,1.5,5],[12,1,4],[13.5,.5,2],[14,1.5,0]],
    [[1.75,.5,-3],[3.5,.5,-1],[5.75,.5,0],[7.5,.5,2],[9.75,.5,1],[11.5,.5,2],[13, .75,1],[15,.75,0]],
    'Mourning Wood gets a breathing, asymmetrical line. Hollow-log travel and canopy glides change its pacing, not its identity.'),
  midway: motif('midway', 'One More Unsafe Turn', 'A tilted little fanfare with a missing landing.', '3 - 1 - sharp 4 - 5 - 2; bright leap, wrong-footed reply',
    [[0,.5,2],[.5,.5,0],[1.5,.5,3],[2,1,4],[3.5,.5,1],[4,.5,2],[5,.5,0],[6,1.5,-1],[8,.5,2],[8.5,.5,0],[9.5,.5,3],[10,1,4],[11.5,.5,6],[12,.5,5],[13,.5,3],[14,1.5,2]],
    [[2.75,.5,7],[4.75,.5,4],[5.5,.5,3],[7,.5,2],[10.75,.5,7],[12.75,.5,6],[13.5,.5,4],[15,.5,0]],
    'A Scareground proposal with a raised fourth and a slipping accent. It suggests precarious fairground machinery without borrowing a circus tune.'),
  undertow: motif('undertow', 'Sun on Layaway', 'A warm syncopated melody under a grey sky.', '6 - 5 - 2 - 3 - 1; long exhale, late arrival',
    [[.5,1,5],[2,.5,4],[3,.75,1],[4.5,.75,2],[6,1.5,0],[8.5,1,5],[10,.5,4],[11,.75,6],[12.5,.75,5],[14,.5,2],[15,.75,0]],
    [[0,.5,-3],[1.5,.5,0],[3.75,.25,1],[5.5,.5,-1],[7.5,.5,0],[8,.5,0],[9.5,.5,2],[11.75,.25,3],[13.5,.5,1],[15,.75,0]],
    'Dead Sea Resort receives an original, unhurried offshore tune. Its offbeat replies suggest water and boardwalk movement, not a borrowed regional style.'),
  frostline: motif('frostline', 'Footprints Above the Clouds', 'Two bright points, then a long downward trail.', '1 - high 1 - 6 - 4 - 2; wide summit, narrow descent',
    [[0,.75,0],[1.5,1,7],[3,.5,5],[4,.75,3],[5.5,1.5,1],[8,.75,0],[9.5,1,7],[11,.5,6],[12,.75,4],[13.5,.5,2],[14.5,1,0]],
    [[.75,.5,4],[2.75,.5,2],[4.75,.5,0],[6.75,.75,-1],[8.75,.5,4],[10.75,.5,3],[12.75,.5,1],[15.5,.5,0]],
    'Bone Chilling Heights is framed by an octave ascent and a deliberately slow descent. This is a traversal sketch, not an avalanche scene written into canon.'),
  sandscript: motif('sandscript', 'Permit to Disturb', 'A tight turn that keeps asking for one more stamp.', '2 - 1 - 3 - 2 - raised 7; coil, stop, inspect',
    [[0,.5,1],[.75,.5,0],[1.5,.75,2],[2.75,.5,1],[3.5,.5,-1],[4,1,0],[5.5,.5,4],[6.5,1,2],[8,.5,1],[8.75,.5,0],[9.5,.75,2],[10.75,.5,1],[11.5,.5,3],[12,1,2],[13.5,.5,-1],[14.5,1,0]],
    [[1,.5,-3],[3,.5,-1],[5,.5,0],[7,.5,-1],[9,.5,0],[11,.5,1],[13,.5,-1],[15,.5,0]],
    'A De Nile composition built around close turns and bureaucratic pauses. The harmonic-minor color is a compositional choice, not an assertion about real-world musical traditions.'),
  assembly: motif('assembly', 'Some Assembly Remembers', 'Three linked strikes and one springing release.', '1 - 1 - 5 - flat 3 - 4; latch, latch, lift',
    [[0,.25,0],[.5,.25,0],[1.25,.5,4],[2,.5,2],[3, .75,3],[4,.25,0],[4.5,.25,0],[5.25,.5,4],[6,1.5,1],[8,.25,0],[8.5,.25,0],[9.25,.5,4],[10,.5,2],[11,.75,5],[12,.5,4],[13,.5,2],[14,1.5,0]],
    [[.75,.25,-3],[2.75,.25,0],[3.75,.25,1],[4.75,.25,-3],[6.75,.5,0],[8.75,.25,0],[10.75,.25,1],[11.75,.25,2],[12.75,.5,1],[15,.5,0]],
    'Industrial Reanimation gets linked cells and a bass pedal. The repeated opening note remains recognizable when the encounter treatment doubles its urgency.'),
  kitchen: motif('kitchen', 'Service with a Grimace', 'A bouncing call answered by a falling flourish.', '5 - 3 - 4 - 2 - 6; spoon taps and a raised eyebrow',
    [[0,.5,4],[.75,.5,2],[1.5,.5,3],[2.5,.5,1],[3.25,.5,5],[4,.75,4],[5.25,.5,2],[6.5,1,0],[8,.5,4],[8.75,.5,2],[9.5,.5,3],[10.5,.5,1],[11.25,.5,6],[12,.75,5],[13.25,.5,2],[14.5,1,0]],
    [[1,.25,7],[2,.25,5],[3,.25,4],[5,.25,3],[6,.25,2],[7,.75,1],[9,.25,7],[10,.25,6],[11,.25,4],[13,.25,3],[14,.25,1],[15,.75,0]],
    'Bone Appetit has a compact service-rush hook with deliberately staggered replies. The playful names are score-lab working titles.'),
  orbit: motif('orbit', 'Return Address: Elsewhere', 'A distant rising fourth leaves room for silence.', '1 - 4 - 5 - high 2 - high 1; drift, reach, return',
    [[0,1.5,0],[2.5,1,3],[4,1.5,4],[6,1.5,8],[8,1.5,7],[10.5,1,5],[12,1.5,3],[14.5,1.25,0]],
    [[1.75,.75,-3],[3.75,.75,0],[5.75,.75,2],[7.75,.75,4],[9.75,.75,2],[11.75,.75,0],[13.75,.75,-1]],
    'The Great Beyond uses long distances between notes and a bright raised fourth. It proposes celestial space without fixing a destination plot.'),
  oldFlame: motif('oldFlame', 'You Still Know the Steps', 'The same invitation, first impatient and then tender.', '3 - 5 - 1 - 2 - 3 - 1; reach, turn, recognize',
    [[0,.75,2],[1.25,.5,4],[2,1,0],[3.5,.5,1],[4,1.5,2],[6,1.5,0],[8,.75,2],[9.25,.5,4],[10,1,0],[11.5,.5,5],[12,1.5,4],[14,.5,4],[15,.75,0]],
    [[.75,.5,-1],[2.75,.5,0],[5,.5,1],[7,.5,0],[8.75,.5,1],[10.75,.5,2],[13,.5,1],[15,.75,0]],
    'An original candidate for Lilith and the hero, grounded only in their established relationship. Its clipped encounter answer and lengthened reunion duet suggest recognition without adding intimate backstory.'),
};

const DORIAN = [0,2,3,5,7,9,10];
const AEOLIAN = [0,2,3,5,7,8,10];
const LYDIAN = [0,2,4,6,7,9,11];
const MIXOLYDIAN = [0,2,4,5,7,9,10];
const HARMONIC_MINOR = [0,2,3,5,7,8,11];
const region = (id, name, subtitle, color, root, mode, motifId, character, progression, lead, answer, rhythm) => ({
  id, name, subtitle, color, root, mode, motifId, character, progression,
  instruments: { lead, answer, pad: 'pad', bass: 'bass' }, rhythm,
});

export const REGIONS = [
  region('dead-end', 'Dead End', 'The doorstep', '#e9b769', 67, DORIAN, 'doorstep', 'Crooked reed, warm plucked reply, a little space to stumble.', [0,3,5,0], 'reed','pluck',[0,1.5,2.5,3.5]),
  region('necropolis', 'Necropolis', 'The city that never wakes', '#bca2f2', 62, DORIAN, 'streetlight', 'Offbeat reed calls over a walking bass, with a bell afterimage.', [0,3,1,4], 'reed','bell',[.5,1.5,2.5,3.25]),
  region('mourning-wood', 'Mourning Wood', 'Root and canopy', '#87c6a4', 64, DORIAN, 'rootwork', 'Round plucks and a soft reed echo breathe across uneven branches.', [0,5,3,0], 'pluck','reed',[0,1.5,3]),
  region('scareground', 'Scareground', 'One more unsafe turn', '#ed9fae', 60, LYDIAN, 'midway', 'Bright bells and a tilted reed answer balance over a restless bass.', [0,1,4,0], 'bell','reed',[0,.75,1.5,2.5,3.5]),
  region('dead-sea', 'Dead Sea Resort', 'Sun on layaway', '#84cdd9', 65, MIXOLYDIAN, 'undertow', 'Warm plucked syncopations and spacious bell replies suggest a slow tide.', [0,5,3,0], 'pluck','bell',[.5,1.75,2.5,3.5]),
  region('heights', 'Bone Chilling Heights', 'Footprints above the clouds', '#bacff1', 62, LYDIAN, 'frostline', 'A clear bell opens an octave, with a small plucked trail beneath.', [0,2,1,0], 'bell','pluck',[0,1.5,3.25]),
  region('de-nile', 'De Nile', 'Permit to disturb', '#dfba84', 64, HARMONIC_MINOR, 'sandscript', 'A dry pluck turns in close circles, answered by short reed stamps.', [0,3,4,0], 'pluck','reed',[0,.75,2,2.75]),
  region('industrial', 'The Industrial Reanimation', 'Some assembly remembers', '#c5ca83', 60, AEOLIAN, 'assembly', 'Interlocking reed cells, bell teeth and a firmly repeated bass.', [0,5,3,4], 'reed','bell',[0,.5,1.25,2,3,3.5]),
  region('bone-appetit', 'Bone Appetit', 'Service with a grimace', '#e9a77e', 65, MIXOLYDIAN, 'kitchen', 'Bouncing reed shapes trade quick answers with a tiny plucked flourish.', [0,3,1,0], 'reed','pluck',[0,.75,1.5,2.5,3.25]),
  region('great-beyond', 'The Great Beyond', 'Return address: elsewhere', '#a8aef2', 60, LYDIAN, 'orbit', 'Widely separated bells and open harmony leave room for a long horizon.', [0,1,5,0], 'bell','pluck',[0,2.5]),
];

export const STATES = [
  {id:'rest',name:'Rest / explore',description:'A complete melody, roomy replies and two bass steps per bar.',gesture:'Stop to look around',strategy:'Call and answer'},
  {id:'roll',name:'Torso roll',description:'The same hook rides a moving eighth-note bass and clipped replies.',gesture:'Roll downhill',strategy:'Propulsive ostinato'},
  {id:'glide',name:'Wing glide',description:'Double-length melodic phrases float above open fifths; percussion drops away.',gesture:'Hold a glide',strategy:'Augmentation and open voicing'},
  {id:'rail',name:'Franken Line',description:'Alternating rail accents and a cycling arpeggio carry the regional tune.',gesture:'Ride a route',strategy:'Motor rhythm'},
  {id:'alert',name:'Something stirs',description:'The first three notes become a question over a held dominant.',gesture:'Notice nearby danger',strategy:'Fragment and suspend'},
  {id:'encounter',name:'Short encounter',description:'A compressed melodic cell, repeated pedal and answering jabs make a bounded challenge.',gesture:'Enter a short encounter',strategy:'Diminution and pedal'},
  {id:'recovery',name:'Catch your breath',description:'A falling answer and two settling chords release the tension.',gesture:'Clear the immediate threat',strategy:'Cadence and subtract'},
  {id:'reunion',name:'Old friend',description:'The regional hook meets a new Lilith relationship melody in a gentle duet.',gesture:'Reconnect after sparring',strategy:'Countermelody and resolve'},
];

export function degreeToMidi(root, mode, degree, octave = 0) {
  const cycle = Math.floor(degree / mode.length);
  const index = ((degree % mode.length) + mode.length) % mode.length;
  return root + mode[index] + 12 * (cycle + octave);
}

export const getRegion = (id) => REGIONS.find((r) => r.id === id) || REGIONS[0];
export const getState = (id) => STATES.find((s) => s.id === id) || STATES[0];
