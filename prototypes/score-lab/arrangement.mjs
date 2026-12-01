import { MOTIFS, getRegion, getState, degreeToMidi } from './motifs.mjs';

const positiveMod = (n, d) => ((n % d) + d) % d;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

export function arrangeBar({ regionId = 'dead-end', stateId = 'rest', bar = 0, transpose = 0, density = 1 } = {}) {
  const r = getRegion(regionId), state = getState(stateId).id;
  const motif = MOTIFS[r.motifId];
  const p = positiveMod(Number.isFinite(bar) ? Math.floor(bar) : 0, 4);
  const events = [];
  const safeTranspose = clamp(Number.isFinite(transpose) ? Math.round(transpose) : 0, -12, 12);
  const fullness = clamp(Number.isFinite(density) ? density : 1, 0, 1);
  const add = (beat, duration, degree, voice, layer, velocity = .6, octave = 0, motifId = undefined) => {
    events.push({beat,duration,midi:degreeToMidi(r.root + safeTranspose,r.mode,degree,octave),voice,layer,velocity,motifId});
  };
  const phrase = (notes, layer, voice, stretch = 1, velocity = 1, octave = 0, id = motif.id) => {
    const start = p * 4;
    for (const n of notes) {
      const beat = n.beat * stretch;
      if (beat >= start && beat < start + 4) {
        const length = n.duration * stretch * (layer === 'answer' && state === 'roll' ? .65 : 1);
        add(beat - start, Math.min(length, state === 'encounter' ? .42 : 4),n.degree,voice,layer,(n.velocity ?? .72) * velocity,octave + (n.octave ?? 0),id);
      }
    }
  };
  let chord = r.progression[p];
  if (state === 'alert' || state === 'encounter') chord = 4;
  if (state === 'recovery') chord = p % 2 === 0 ? 3 : 0;
  if (state === 'reunion') chord = [0,3,5,0][p];

  if (state === 'glide') phrase(motif.notes.filter(n => n.beat < 8),'lead',r.instruments.lead,2,.88);
  else if (state === 'alert') {
    for (const [i,n] of motif.notes.slice(0,3).entries()) add(.5 + i*.75,.45,n.degree,r.instruments.lead,'lead',.6,0,motif.id);
  } else if (state === 'encounter') {
    for (const n of motif.notes.filter(n => n.beat < 8)) add(n.beat*.5,Math.min(.4,n.duration*.5),n.degree,r.instruments.lead,'lead',n.velocity,0,motif.id);
  } else if (state === 'recovery') {
    if (p % 2 === 0) for (const [i,n] of motif.notes.slice(0,3).entries()) add(i,.8,n.degree,r.instruments.lead,'lead',.58,0,motif.id);
    else for (const [i,degree] of [2,1,0].entries()) add(i, i === 2 ? 1.7 : .8,degree,r.instruments.answer,'lead',.58,0,motif.id);
  } else phrase(motif.notes,'lead',r.instruments.lead);

  const relationship = state === 'reunion' || (r.id === 'necropolis' && state === 'encounter');
  if (fullness > .25 && !['glide','alert','recovery'].includes(state) && !relationship) phrase(motif.answer,'answer',r.instruments.answer,1,.7,state === 'rail' ? 1 : 0);
  if (fullness > .25 && relationship) phrase(MOTIFS.oldFlame.notes,'answer',state === 'encounter' ? 'pluck' : 'bell',1,.65,0,'oldFlame');

  const airy = state === 'glide';
  for (const degree of airy ? [chord,chord+4] : [chord,chord+2,chord+4]) {
    if (fullness > .12) add(0, state === 'encounter' ? 1.25 : 3.8,degree,'pad','harmony',.30,-1);
  }
  const bassSteps = ['roll','rail','encounter'].includes(state) ? [0,.5,1,1.5,2,2.5,3,3.5] : [0,2];
  for (const [i,beat] of bassSteps.entries()) {
    const deg = ['alert','encounter'].includes(state) ? chord : chord + [0,4,0,2][i%4];
    add(beat, bassSteps.length > 2 ? .36 : 1.65, deg,'bass','bass',.7,-2);
  }
  if (fullness > .55 && ['roll','rail'].includes(state)) {
    for (let i=0;i<8;i++) add(i*.5,.22,chord+[0,2,4,2][i%4],'pluck','harmony',.35,-1);
  }
  if (fullness > .35 && !['glide','recovery','reunion'].includes(state)) {
    const beats = state === 'rest' ? [0,2] : state === 'alert' ? [0,3] : [0,1,2,3];
    for (const beat of beats) add(beat,.12,0,'kick','pulse',state === 'rest' ? .4 : state === 'rail' && beat % 2 === 1 ? .48 : .65,-3);
    if (fullness > .6) {
      const ticks = state === 'rail' ? [0,.5,1,1.5,2,2.5,3,3.5] : r.rhythm;
      for (const [index,beat] of ticks.entries()) add(beat,.06,7,'tick','pulse',state === 'rail' ? index % 2 === 0 ? .52 : .25 : .42);
    }
  }
  return events.sort((a,b) => a.beat-b.beat || a.layer.localeCompare(b.layer) || a.midi-b.midi);
}

export function transitionEvents({ fromRegionId, toRegionId, fromStateId, toStateId, transpose = 0 } = {}) {
  if (fromRegionId === toRegionId && fromStateId === toStateId) return [];
  const r = getRegion(toRegionId);
  const clearing = ['recovery','reunion','rest'].includes(toStateId);
  const degrees = clearing ? [4,3,1,0] : [0,1,4,6];
  const shift = clamp(Number.isFinite(transpose) ? Math.round(transpose) : 0,-12,12);
  const from = getRegion(fromRegionId);
  return degrees.map((degree,i) => ({beat:i*.75,duration:i===3?.7:.38,
    midi:i===0 && fromRegionId!==toRegionId ? degreeToMidi(from.root+shift,from.mode,0) : degreeToMidi(r.root+shift,r.mode,degree),
    velocity:.65,voice:clearing?'bell':'pluck',layer:'transition',motifId:'bridge'}));
}

export const CUE_SEQUENCE = [
  {bars:4,regionId:'dead-end',stateId:'rest',label:'A place to come back to',reason:'Hear the complete home phrase before its first transformation.'},
  {bars:4,regionId:'dead-end',stateId:'roll',label:'Down the familiar hill',reason:'The hook stays intact while bass and replies become movement.'},
  {bars:4,regionId:'necropolis',stateId:'rail',label:'A city through the window',reason:'A destination bridge introduces a new hook on the rail pulse.'},
  {bars:4,regionId:'mourning-wood',stateId:'glide',label:'Above the roots',reason:'Augmentation makes room for air and long traversal.'},
  {bars:4,regionId:'scareground',stateId:'roll',label:'Mind the missing landing',reason:'The raised fourth and displaced accents give the ride its own tune.'},
  {bars:4,regionId:'dead-sea',stateId:'rest',label:'A tide with nowhere urgent to be',reason:'Space and offbeat replies replace the motor rhythm.'},
  {bars:4,regionId:'heights',stateId:'glide',label:'Across the white gap',reason:'The octave summit stretches into a slower airborne phrase.'},
  {bars:4,regionId:'de-nile',stateId:'alert',label:'Please remain where you are',reason:'A three-note question and dominant pedal signal a nearby obstacle.'},
  {bars:4,regionId:'industrial',stateId:'encounter',label:'A brief mechanical disagreement',reason:'A compressed hook and repeated pedal score a short challenge.'},
  {bars:2,regionId:'industrial',stateId:'recovery',label:'All parts accounted for',reason:'A two-bar descent and cadence mark the threat ending.'},
  {bars:4,regionId:'bone-appetit',stateId:'roll',label:'Through the service hatch',reason:'The bouncing kitchen hook adds quick replies to movement.'},
  {bars:4,regionId:'great-beyond',stateId:'glide',label:'A very long way up',reason:'Open fifths and stretched bells clear space around the melody.'},
  {bars:4,regionId:'necropolis',stateId:'encounter',label:'You still know the steps',reason:'Lilith candidate countertheme enters with short, impatient notes.'},
  {bars:2,regionId:'necropolis',stateId:'recovery',label:'Let the last answer land',reason:'The pulse withdraws and a falling response closes the encounter.'},
  {bars:4,regionId:'necropolis',stateId:'reunion',label:'An old friend, a new arrangement',reason:'The same relationship melody returns as a longer bell duet.'},
];

export const CUE_TOTAL_BARS = CUE_SEQUENCE.reduce((sum,cue) => sum + cue.bars,0);
export function cueAtBar(bar, loop = true) {
  if (!Number.isFinite(bar) || bar < 0) return null;
  if (!loop && bar >= CUE_TOTAL_BARS) return null;
  let remaining = loop ? Math.floor(bar) % CUE_TOTAL_BARS : Math.floor(bar);
  let startBar = 0;
  for (const [index,cue] of CUE_SEQUENCE.entries()) {
    if (remaining < cue.bars) return {...cue,index,startBar,localBar:remaining};
    remaining -= cue.bars;
    startBar += cue.bars;
  }
  return null;
}
