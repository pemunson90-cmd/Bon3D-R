import type { Line } from './defs';

export type DeadEndResidentAnchor =
  | 'yardEastApron' | 'cartwrightYard' | 'pumpYard' | 'drainCourt' | 'lowerWeir'
  | 'sortingSiding' | 'northBackstreet' | 'eastRailTerrace' | 'eastMarket'
  | 'residentialFoot' | 'residentialRidge' | 'residentialCourt' | 'ridgeCrown'
  | 'terraceTurning' | 'eastOverlook' | 'westWash' | 'westSlope'
  | 'exchangeHall' | 'rinseKitchen' | 'bookingHall' | 'rainCourt';

export type Placement = readonly [anchor: DeadEndResidentAnchor, x: number, z: number];

export type DiscoveryId = 'washwater' | 'returned-freight' | 'roof-beams' | 'away-end';
type Requirement = 'rail' | 'wing';
type Condition = Requirement | 'grade-clocked' | 'roof-tickets' | 'freight' | 'francis' | 'pub-shift' | 'attic-count' | DiscoveryId;
type Response = readonly [condition: Condition, text: string];

export const DEAD_END_DISCOVERY_OUTCOMES = {
  washwater: { flag: 'dead_end_residents_washwater_traced', title: 'Traced the two drains' },
  'returned-freight': { flag: 'dead_end_residents_freight_traced', title: 'Traced the returned freight' },
  'roof-beams': { flag: 'dead_end_residents_roof_beams_read', title: 'Read the rooftop sightline' },
  'away-end': { flag: 'dead_end_residents_away_end_found', title: 'Found the old away end' },
} as const satisfies Record<DiscoveryId, { flag: string; title: string }>;

interface Resident {
  readonly id: string;
  readonly name: string;
  readonly kind: 'ghoul' | 'ghost' | 'zombie' | 'pumpkin' | 'vampire';
  readonly at: Placement;
  readonly first: readonly string[];
  readonly again: string;
  readonly responses?: readonly Response[];
  readonly folded?: string;
}

export const DEAD_END_RESIDENTS: readonly Resident[] = [
  {
    id: 'dead_end_resident_fitter', name: 'Returns fitter', kind: 'ghoul', at: ['exchangeHall', -25, -13.4],
    first: ['Put the loose pieces on the counter. Lefts in the front drawer. Anything that still taps goes in the back so I can hear the customers.'],
    again: 'That low hatch goes behind the drawers. You can use the other opening if you want to keep your feet.',
    responses: [['francis', 'Two working legs! Walk to the line on the floor. Now come back. Much better than the pair we had in the window.']],
  },
  {
    id: 'dead_end_resident_rinser', name: 'Cask rinser', kind: 'zombie', at: ['rinseKitchen', 8.7, -10.3],
    first: ['I tap the hoops before I wash them. If something answers, it goes back to Barb unopened.'],
    again: 'Roll the empty casks by the back door. The ramp takes them up out of the wet.',
    responses: [['pub-shift', 'Barb says you carried a full round without losing the mugs. There is a towel on the dry side for you.']],
  },
  {
    id: 'dead_end_resident_booking_clerk', name: 'Booking clerk', kind: 'pumpkin', at: ['bookingHall', 18.4, -10.7],
    first: ['For the actual train take the road back to the siding. I keep the tickets people ask us to look for after they get home.'],
    again: 'Mislaid luggage is across the court. If the case answers to a name, have a word with the owner first.',
    responses: [['roof-tickets', 'I got your ticket wallet. Still dry. Our customers will be astonished.'], ['returned-freight', 'There are my three stamps. Give me a moment to turn them the right way up. We can send the bins home today.']],
  },
  {
    id: 'dead_end_resident_rent_book', name: 'Keeper of the rent book', kind: 'vampire', at: ['rainCourt', -1.2, -24.6],
    first: ['Front door for visits. Side door for washing. Roof if you live here and somebody has taken the stairs in to dry.'],
    again: 'You can walk both roofs in your slippers. Wipe them before you come down.',
    responses: [['roof-beams', 'So the washhouse really does line up with the kiln. I owe the roof repairer one hot dinner.']],
  },
  {
    id: 'dead_end_resident_cushion_mender', name: 'Cushion mender', kind: 'ghoul',
    at: ['yardEastApron', -2.8, 3.9],
    first: [
      "If that's your fight up there, you can have the cushion I saved. Sit on it. I don't want it signed.",
      "The visiting seats used to come out by the west slope. Follow the old wash carts downhill and look for a seat that's had its number put right.",
    ],
    again: 'I mend both sides of a seat. People switch sides when they start losing.',
    responses: [
      ['away-end', "So that's where the visiting side went. Next time I'll mend their seats before the match."],
      ['francis', "I heard Francis put the engine back together. Ask if he wants his cushion back. I took the springs out when he wouldn't sit down."],
    ],
  },
  {
    id: 'dead_end_resident_wheelwright', name: 'Wheelwright', kind: 'zombie',
    at: ['cartwrightYard', -4.5, -3.5],
    first: [
      'The handcarts are mine. The railway is Francis’s. Mine came back empty when it was running, which is all I ever asked of a train.',
      'If you go down to the pump yard, the broad cart road takes you there. The drain court has its own narrower way out toward the weir.',
    ],
    again: 'I keep the spare wheels outside. They roll away less often than the customers do.',
    responses: [
      ['freight', "The Works sent my burnt wheel back with a letter of apology. They'd polished the good half."],
      ['rail', "The engine's back, good. I'll go find the handcarts everyone borrowed while it was quiet."],
    ],
  },
  {
    id: 'dead_end_resident_pump_keeper', name: 'Pump keeper', kind: 'zombie',
    at: ['pumpYard', -4, 4.2],
    first: [
      'Two pipes leave this yard. Everyone upstream says they own the nice one. Nobody downstream can tell them apart.',
      'The pump has the first fitting. The return is on the low side of the drain court, and both mouths come out by the weir. The cart road stays dry.',
    ],
    again: 'On a quiet day I can hear somebody else working. On a wet day everybody can hear me.',
    responses: [['washwater', "Both mouths are ours, then. I'll tell the people from upstairs. No need to make them come down and look at it."]],
    folded: "You fit under a cart axle like that. Don't bother trying it under mine while I'm at the wheel.",
  },
  {
    id: 'dead_end_resident_siding_checker', name: 'Siding checker', kind: 'pumpkin',
    at: ['sortingSiding', -4.1, -4.3],
    first: [
      'My stamp says RECEIVED. Never stamp the lid. Someone might be using it.',
      'There are three inspection stamps between this siding, the backstreet returns and the east rail terrace. They face the service walks, where you can get at them without climbing onto the rails.',
    ],
    again: 'I was asked for my initials. They fit in a box, so I gave them the box as well.',
    responses: [
      ['returned-freight', "The empty bins came home under their own number. I'll put them where people can find them again."],
      ['rail', "Francis has opened the line. Listen for the first unloaded axle. You can hear a lid rattle from here."],
    ],
  },
  {
    id: 'dead_end_resident_key_cutter', name: 'Key cutter', kind: 'vampire',
    at: ['eastMarket', -4.2, 4.6],
    first: [
      'I copy the key you bring, including mistakes. If yours works when you pull it halfway out, the copy will too.',
      'The ridge houses borrow ladders from each other. The middle court keeps one for anyone coming down from the roof side.',
    ],
    again: 'Customers keep their oldest key because they might remember the door. I keep the door number if they remember that much.',
    responses: [
      ['attic-count', "You helped the Lodger count inventory. If they find a key marked SPARE, tell them I need the other one to cut it."],
      ['pub-shift', 'The pub wrote down everything it owns and my front door key was on the list. I wondered who had it.'],
    ],
  },
  {
    id: 'dead_end_resident_line_keeper', name: 'Line keeper', kind: 'ghost',
    at: ['residentialFoot', -4.6, 3.6],
    first: [
      "We hang the wet wash high so it doesn't drip in anyone's tea. To get it that high, somebody has to mind both ends.",
      'The bottom survey bracket is in the ridge court. The old sights pick out the kiln turn and the far overlook. Keep your feet on the landings when you look.',
    ],
    again: 'I take in shirts when the rain starts. I leave the ghosts out. They think it feels like a wash.',
    responses: [
      ['roof-beams', "Good. Now I know which way it fell, I can tell the woman below us that we've found most of her dress."],
      ['wing', 'Try the sight on the ridge first. The overlook has a return path. People with wings still have to bring the washing home on foot sometimes.'],
    ],
  },
  {
    id: 'dead_end_resident_tally_keeper', name: 'Run tally keeper', kind: 'ghost',
    at: ['residentialCourt', 5.5, -4.3],
    first: [
      'People in the low streets think the same whistle means a train has arrived or the bread is done. From up here you hear them both.',
      'The crown is a better place to look east. The near street cuts off the view as soon as you go down to the kiln.',
    ],
    again: "I count the whistles at supper. Sometimes the answer is that somebody hasn't started supper.",
    responses: [['grade-clocked', 'I took that time from the bell, not the shout that came after it. The weir heard you arrive.'], ['roof-beams', "The old sights lined up from both ends? Good. That's the first instrument round here that can still agree with itself."]],
  },
  {
    id: 'dead_end_resident_seat_stacker', name: 'Seat stacker', kind: 'pumpkin',
    at: ['westWash', 3.8, -4.8],
    first: [
      'The stands ran out of room for the visiting side, so we put their last seats down here. They could hear the result before they saw it.',
      "The number's on one seat by the wash. The other end of the row is uphill, where the visitors came in.",
    ],
    again: 'I tell people the ground slopes. They sit down anyway. A sloping seat suits some people.',
    responses: [
      ['away-end', 'Put both places together and you can see who actually had to walk home. Leave the seat where it is. Someone still uses it.'],
      ['francis', 'The carts have started up again. I can hear the axle from the good seat. The ones up top cost money and all you hear is shouting.'],
    ],
  },
];

interface Observation {
  readonly id: string;
  readonly at: Placement;
  readonly fixture: 'fitting' | 'stamp' | 'sight' | 'seat';
  readonly label: string;
  readonly text: string;
  readonly need?: Requirement;
}

interface Discovery {
  readonly id: DiscoveryId;
  readonly observations: readonly Observation[];
  readonly finished: string;
}

export const DEAD_END_DISCOVERIES: readonly Discovery[] = [
  {
    id: 'washwater',
    observations: [
      { id: 'pump', at: ['pumpYard', 4.6, 3.4], fixture: 'fitting', label: 'Read the pump collar',
        text: 'HOUSE WATER is cast into the collar. A second pair of bolt holes holds a narrow pipe against the first.' },
      { id: 'return', at: ['drainCourt', -4.7, 4.2], fixture: 'fitting', label: 'Check the low return fitting',
        text: 'The narrow pipe has a fat sleeve stamped YARD WASH. A chalk arrow points along the court, toward the weir.' },
      { id: 'mouths', at: ['lowerWeir', 3.9, 3.5], fixture: 'fitting', label: 'Compare the two outlets',
        text: "Both outlets have the same copper repair. Somebody painted one to look like the other, then painted the other to look like the first." },
    ],
    finished: 'Both pipes start at the pump and reach the same weir. The two outlets are one job for the pump keeper.',
  },
  {
    id: 'returned-freight',
    observations: [
      { id: 'outbound', at: ['sortingSiding', 4.2, 3.3], fixture: 'stamp', label: 'Read the siding stamp',
        text: 'DEAD END TO WORKS, No. 4. The list says ten loaded bins. Under it, someone has scratched in the word LIDS.' },
      { id: 'recrossed', at: ['northBackstreet', 3.7, 3.1], fixture: 'stamp', label: 'Read the backstreet counterstamp',
        text: 'No. 4 RETURN, count ten. Wheels checked. Lid of bin two wired on. Under the ink there is a circular yellow stain.' },
      { id: 'empties', at: ['eastRailTerrace', -4.2, 4.1], fixture: 'stamp', label: 'Check the unload stamp',
        text: 'A fresh date on No. 4. TEN EMPTIES, INCLUDING LIDS. Somebody has taken the time to underline it twice.', need: 'rail' },
    ],
    finished: "Francis's reopened line brought the ten bins home under their own number. No. 4 can leave the returns list.",
  },
  {
    id: 'roof-beams',
    observations: [
      { id: 'ridge', at: ['residentialRidge', 4.8, 5.2], fixture: 'sight', label: 'Sight along the ridge bracket',
        text: 'The two notches put the kiln turning in the middle. The old clothesline ran higher than the chimney pots.' },
      { id: 'turn', at: ['terraceTurning', -3.7, 4.3], fixture: 'sight', label: 'Sight back from the turning',
        text: 'Bent pin. The line stretched one bay too far when it was wet, straight toward the far overlook.' },
      { id: 'overlook', at: ['eastOverlook', 4.3, 4.5], fixture: 'sight', label: 'Read the high landing sight',
        text: 'The last mark sits low. From here the old line would have slackened onto the lower eaves, well short of the street.', need: 'wing' },
    ],
    finished: 'The ridge, kiln turn and overlook show where the line gave way. The lower eaves took the whole wash.',
  },
  {
    id: 'away-end',
    observations: [
      { id: 'wash', at: ['westWash', -4.1, 4.2], fixture: 'seat', label: 'Check the seat by the wash',
        text: 'An old number six, corrected to twelve with a nail. The other seats stood uphill. You can see the backs of the arena walls from here.' },
      { id: 'slope', at: ['westSlope', 3.9, 4.7], fixture: 'seat', label: 'Check the high end of the row',
        text: 'AWAY END, RETURN BY WASH ROAD. Under the seat: two hands have signed the last match day without writing down the score.' },
    ],
    finished: 'The old visiting seats ran from the wash road to a high view of the arena. You can still follow their walk home.',
  },
];

export const DEAD_END_RESIDENT_FINDS: readonly {
  readonly id: string;
  readonly at: Placement;
  readonly label: string;
}[] = [
  { id: 'dead_end_residents_wash_fragment', at: ['lowerWeir', -4.4, 4.5], label: 'Weir lip fragment' },
  { id: 'dead_end_residents_market_fragment', at: ['eastMarket', 5.4, -5.3], label: 'Market return fragment' },
  { id: 'dead_end_residents_crown_fragment', at: ['ridgeCrown', -4.1, 4.2], label: 'Ridge crown fragment' },
  { id: 'dead_end_residents_away_fragment', at: ['westSlope', -4.4, 4], label: 'Visiting seats fragment' },
];

export const DEAD_END_EXISTING_REVISITS: Readonly<Record<string, readonly [who: string, discovery: DiscoveryId, text: string]>> = {
  custodian: ['The Custodian', 'away-end', "There were people rooting for you in those seats. I counted them when nobody else wanted to."],
  mortimer: ['Mortimer', 'washwater', 'Two pipes, one drain? Now I know who to complain to. His father used to complain to me first.'],
  gourdon: ['Gourdon', 'returned-freight', "I'll put No. 4 back on the list. FRAGILE, if you like. The bins have been here longer than I have."],
  lodger: ['The Lodger', 'roof-beams', 'Would you look for a pillowcase with my name on it? I was beginning to think the roof had taken it in as a tenant.'],
};

export const residentLine = (who: string, text: string): Line => ({ who, text });
