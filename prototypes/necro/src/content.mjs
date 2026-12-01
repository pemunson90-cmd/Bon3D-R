// Reversible Necropolis writing. No predecessor history or hero speech is established.
const f = state => state?.flags ?? {};

const districts = {
  arrival: { title: 'Last Stop Central', detail: 'Last train. First impression. The city keeps its own hours.' },
  plaza: { title: 'Civic Afterlife', detail: 'A clock, a queue and an unreasonable number of open businesses.' },
  roofs: { title: 'The Borrowed Skyline', detail: 'The streets have names. The rooftops have tenants.' },
  canal: { title: 'Undertow Walk', detail: 'The city has another front door below street level.' },
  undertaking: { title: 'Undertaking District', detail: 'Workshops, night shifts and practical people with impractical bodies.' },
  financial: { title: 'Financial Crypt', detail: 'The bridge is open. Nobody has forgiven the interest.' },
  office: { title: 'Dead Letter Office', detail: 'Every letter deserves a forwarding address. Even yours.' },
  red_fright: { title: 'Red Fright District', detail: 'A distant bass line. A neighborhood for another night.' },
  quay: { title: "Widow's Quay", detail: 'Above the waterline, somebody has put the kettle on.' },
  quay_roofs: { title: 'The Lantern Terraces', detail: 'A clinic light at the top of a long shift.' },
  quay_canal: { title: 'The Low Water Road', detail: 'The city has left a way beneath its hurry.' },
};

const dialogue = {
  clerk: state => {
    const flags = f(state);
    if (flags.permit) return [
      'Mabel, night clerk: Both addresses found. Both seals intact. You are already overqualified.',
      'The bridge clearance was in the rooftop envelope; the canal one held the signal order. Together they reopen the Financial Crypt crossing and its Franken Line stop.',
      'I have stamped your transit pass. Walk across the canal or board at either open stop. Tell Nell in Undertaking: her sister has been waiting all night.',
    ];
    if (flags.roofMail && flags.canalMail) return [
      'Mabel: There they are. Bridge clearance and signal order. A city stopped by two damp envelopes.',
      'Bring them to the counter and I can put the crossing back on the map.',
    ];
    if (flags.roofMail) return [
      'Mabel: The rooftop envelope is dry. That already makes it senior management.',
      'One remains below street level, along the canal walk. Take the downward ramp east of the square, head north beside the water, then fold down for the low passage.',
    ];
    if (flags.canalMail) return [
      'Mabel: The canal envelope still has its seal. The smell will leave in a generation or two.',
      'The other is on the post-office roof route. Take the broad ramp west of the square, climb north, then follow the upper walkways to the envelope.',
    ];
    return [
      'Mabel: You do not need a mouth to make yourself useful. Two letters escaped the sorting chute. One took the roofs; the other took the canal walk.',
      'Bring both here. The bridge clearance and railway signal order are inside, so the Financial Crypt stays shut until I can stamp them.',
      'The roof ramp is west of the square; the canal ramp is east. Both lead north. No fee, no timer. I am a public servant, not a bloody obstacle course.',
    ];
  },
  dispatcher: state => f(state).quayRestored ? [
    "Agnes, dispatcher: Widow's Quay is back on the board. People live down there; it ought not to feel like the edge of the map.",
    f(state).permit ? 'All four local stops are open. A postal stamp, a repaired valve and considerably less walking home.' : 'Central, Undertaking and the Quay are running. Financial Crypt still needs those missing postal orders.',
  ] : f(state).permit ? [
    'Agnes, dispatcher: Financial Crypt is back on the board. Three stops, one pass. A rare example of paperwork making a journey shorter.',
    'Select a destination at the stop marker. The car will carry you there, and you can ride back whenever you like.',
  ] : [
    'Agnes, dispatcher: Central to Undertaking is running. Financial Crypt is waiting for a signature. The train is dead; the delay is administrative.',
    'The Dead Letter Office handles the missing orders. Look for the envelope sign by the square. You can ride the open line before taking the job.',
  ],
  tenant: state => f(state).quayRestored ? [
    'Vera, ghost tenant: The towpath shortcut is open? I can get my shopping home without carrying it over the roof.',
    'I shall inform the estate agent that access has improved. On second thought, absolutely not.',
  ] : f(state).lift ? [
    'Vera, ghost tenant: You opened the roof shortcut. Lovely. I can float through a ceiling, but my shopping cannot.',
    'The estate agent calls this a rising neighborhood. He has raised the rent twice since breakfast.',
  ] : [
    'Vera, ghost tenant: They rented me the roof as an open-plan apartment. Very open. The rain has a key.',
    'There is a shortcut mechanism up here. Pull the lever when you reach it and the next visit will be less of a climb.',
  ],
  porter: state => f(state).quayRestored ? [
    "Nell, porter: A stop at Widow's Quay again. Hester will get to sit down before she gets home. That counts for more than the timetable says.",
    f(state).quayDirect ? 'She said someone brought the night parcel right to her terrace. Said you let her finish a sentence. That mattered.' : 'Rusk had a proper delivery again. He has polished that old landing bell as if the mayor were coming.',
    f(state).permit ? 'And my sister still has her crossing. You are making an indecent habit of being useful.' : 'My sister is still waiting on the Financial Crypt crossing. Mabel can help, if you have found her two letters.',
  ] : f(state).permit ? [
    'Nell, porter: The crossing is open? Good. My sister can finish her shift without walking half the city.',
    'Everyone talks about the skyline. It is the little routes that make a place livable. Thank you.',
  ] : [
    'Nell, porter: Bridge is shut while the office finds the orders. My sister works across the canal. Her feet have started charging overtime.',
    'The lower walk still reaches Undertaking. Mind the low arch. Skeletons have an advantage there.',
    'I booked monthly leave and they asked whether I could move the full moon to Thursday. Municipal employment. You have to laugh.',
  ],
  banker: state => f(state).permit ? [
    'Count Ledger: Ah, the volunteer. I would offer you a line of credit, but you appear to have quite enough outstanding bones.',
    'Thank you for reopening our station. The tellers were getting hungry on the walk home. It was becoming a personnel matter.',
  ] : [
    'Count Ledger: Banking hours are sunset to sunrise. Interest does not sleep. Management barely does.',
  ],
  city_map: [
    'CITY WAYFINDING',
    'The Dead Letter Office opens onto the square. West: ramp up to the roof walk. East: ramp down to the canal. Both routes lead north to envelope markers.',
    'The Franken Line runs between Central and Undertaking now. The Financial Crypt crossing and stop open when the letters are returned.',
  ],
  financial_gate: state => f(state).permit ? [
    'CROSSING OPEN',
    'Bridge clearance received. Financial Crypt foot traffic and Franken Line service have resumed.',
  ] : [
    'CROSSING AWAITS CLEARANCE',
    'Missing: one bridge order, one signal order. Contact the Dead Letter Office. Please do not push past the barrier; it has union representation.',
  ],
  roof_sign: [
    'POSTAL ROOF WALK',
    'Climb the west ramp, then follow the roof walk north and east. The broad path is reliable; jumping and holding Bone Wing offers alternate crossings.',
    'The roof lever opens a permanent return shortcut. Loose correspondence goes back to the Dead Letter Office.',
  ],
  canal_sign: [
    'CANAL ACCESS',
    'Descend the east ramp and follow the canal north. Fold into torso form for the low arch. Falling into water returns you to a safe landing without losing letters.',
    'Prefer to keep your legs? A second ramp enters from the north end, beyond the low arch.',
  ],
  club_sign: [
    'RED FRIGHT DISTRICT',
    'Lilith is on the bill. The street is still being dressed for the evening.',
    'The doors stay shut tonight. For an open crossing, try the Dead Letter Office.',
  ],
  gallery_note: [
    'NIGHT POST: A SMALL EXHIBITION',
    'A hand-drawn stamp shows a light in an upstairs window. Caption: SOMEONE IS STILL EXPECTING YOU.',
    'Below it, a handwritten note: Please leave undeliverable birthday cards with Mabel. She reads the names aloud at the end of her shift.',
  ],
  roof_mail: [
    'BRIDGE CLEARANCE',
    'Addressed to the Financial Crypt crossing. Forward to the Dead Letter Office, preferably without further flight.',
  ],
  canal_mail: [
    'RAILWAY SIGNAL ORDER',
    'Waterproof ink. Optimistic envelope. Forward to the Dead Letter Office.',
  ],
  roof_lever: [
    'ROOF SHORTCUT OPEN',
    'A route down, and a much shorter way back up. The city remembers this repair.',
  ],
  souvenir: [
    'NIGHT-SHIFT COMMUTER TOKEN',
    'A tiny brass train, polished by years of pockets. A souvenir of finding your own way around.',
  ],
  quay_keeper: state => {
    const flags = f(state);
    if (flags.quayRestored) return [
      'Ada, quay keeper: The towpath link is open and the station lamp is on. I can hear people taking the short way home.',
      'Mrs Bell got her hot supper. I sat down and ate mine with her. First time this week I remembered while it was still hot.',
      'Keep the route. A favor is worth more when nobody has to ask for it twice.',
    ];
    if (flags.quayDirect || flags.quayRelay) return [
      flags.quayDirect ? 'Ada: Hester has the parcel. Thank you for climbing up to her.' : 'Ada: Rusk has forwarded the parcel through the landing service. He sounded pleased to be needed.',
      'The delivery clearance lets you operate the lower canal valve. Turn it to open the towpath shortcut and restore the Quay stop.',
      'I owe Mrs Bell a supper that has not been warmed up three times. You have given me a chance.',
    ];
    return [
      'Ada, quay keeper: Night parcel for Hester at the terrace clinic. A replacement seal and a tin of tea. One keeps the water in; the other keeps her going.',
      'I promised my upstairs neighbor a hot supper. Carry this directly to Hester by the high walk, or leave it with Rusk at the lower ferry landing. He still runs the parcel relay.',
      'Either delivery clears the lower canal valve for you. Open it afterward and the towpath shortcut and Quay station are ours again. No rush on your account. Mine has dumplings in it.',
    ];
  },
  quay_nurse: state => {
    const flags = f(state);
    if (flags.quayRestored) return [
      'Hester, night nurse: Hear that? Water moving. It will save us carrying it upstairs a bucket at a time.',
      flags.quayDirect ? 'And thank you for bringing the parcel yourself. I had almost forgotten what a conversation without a call bell sounded like.' : 'Rusk sent the parcel up from the landing. He tucked in a clean cloth. Said it was regulation. It was one of his good ones.',
      'When the last patient settles, I can take the train home. I am going to sit all the way there. Very professionally.',
    ];
    if (flags.quayDirect) return [
      'Hester, night nurse: The new seal. And tea. Give me a moment to be embarrassingly grateful for the second one.',
      'This shift started yesterday. Nobody here is dying, which sounds reassuring until you realize it means the call bells never stop.',
      'Your delivery is recorded. Follow the terrace south and descend the long ramp. At the far south end, the canal ramp leads down; turn north along the lower walk to the valve.',
      'Turn that valve to open the towpath shortcut and our Franken Line stop. Then I may get home while the tea is still warm.',
    ];
    if (flags.quayRelay) return [
      'Hester: Rusk sent your parcel through the landing relay. The seal fits, and he has wrapped the tea as if it were a holy relic.',
      'You already have clearance for the lower canal valve. Turn it when you get down there; that opens the towpath link and the Quay stop.',
    ];
    if (flags.quayJob && !flags.quayParcel) return [
      'Hester: I have not received the night parcel yet. Check with Ada at the bridge arrival; she will make sure it is in your care before you set off.',
    ];
    return [
      'Hester, night nurse: I have been on my feet so long I can tell which stair is loose by the ache in my left knee.',
      'Ada has the night parcel for this clinic. Bring it up the terrace walk, or use Rusk at the ferry landing if the lower route suits you.',
      'I am tired. I still want to do this properly. Those can both be true.',
    ];
  },
  quay_ferryman: state => {
    const flags = f(state);
    if (flags.quayRestored) return [
      'Rusk, ferryman: Shortcut open. Train calling. It looks like the whole world has found another way around my boat.',
      flags.quayRelay ? 'But today a parcel needed my landing, and I got it where it belonged. I shall put that in the logbook.' : 'You carried the parcel up yourself. Fair enough. If Hester needs anything on her next shift, the landing relay will be here.',
      'A useful place does not have to be the only way through.',
    ];
    if (flags.quayRelay) return [
      'Rusk, ferryman: Night parcel accepted. Up to Hester through the landing service. You have a receipt, and I have something to put in the logbook.',
      'I used to carry the whole night shift across this water. Freight is quieter company, but it still needs to get home.',
      'Your delivery clearance works at the lower canal valve, south along this walk. Turn it to open the towpath shortcut and put the Quay station back in service.',
    ];
    if (flags.quayDirect) return [
      'Rusk: You took the high walk and handed it over yourself. Good. She does not get many visitors who are not asking for something.',
      'The lower canal valve is yours to use now. No need to bring the parcel back through me.',
    ];
    if (flags.quayJob && !flags.quayParcel) return [
      'Rusk: No night parcel aboard, and I have not forwarded it. Ask Ada at the bridge arrival to hand it over before you take a route.',
    ];
    return [
      'Rusk, ferryman: Boat is retired. Landing service is not. Parcels still go to the terrace clinic through here.',
      'Ada keeps the night parcel. If you would rather take the low route, bring it to me and I will forward it. Same clinic, different journey.',
      'Please do not leave it on the bench. It has been so long since anybody rang that I would like to be here for it.',
    ];
  },
  quay_resident: state => {
    const flags = f(state);
    if (flags.quayRestored) return [
      'Iona, lantern mender: The short path is open. There goes my excuse for arriving late with the shopping.',
      flags.quayDirect ? 'I saw you on the high walk. Hester looked less alone after you left.' : 'Rusk rang the landing bell twice after your delivery. Once for business. Once because he could.',
      'A city is not only the grand bits. It is who can get to whose door after a long day.',
    ];
    if (flags.quayDirect || flags.quayRelay) return [
      'Iona: Parcel delivered? Then the lower canal valve should accept your clearance. Restore the pressure and our shortcut and station can open.',
      'Go on. I have a shopping bag with a grudge against those stairs.',
    ];
    return [
      'Iona, lantern mender: The high walk reaches Hester. The low walk reaches Rusk. Ada trusts either route with the clinic parcel.',
      'The high way has the view. The low way has someone who could use a bit of company. Your feet, your decision.',
      'I have lived in three flats here. Same street, different rent. The ghosts call that reincarnation.',
    ];
  },
  quay_valve: state => f(state).quayRestored ? [
    'TOWPATH LINK REOPENED',
    "The gate opens onto a shortcut between the canal walk and neighborhood streets. Widow's Quay is back on the Franken Line board. Both changes remain on your city pass.",
  ] : [
    'LOWER CANAL VALVE',
    'Delivery clearance required. Take Ada\'s night parcel directly to Hester on the terrace, or relay it through Rusk at the ferry landing.',
  ],
  quay_token: [
    'FERRY SHIFT TOKEN',
    'A pierced copper coin on a blue cord. One side reads OUT; the other reads HOME. The second side is worn almost smooth.',
  ],
  quay_map: [
    "WIDOW'S QUAY / RESIDENTIAL CANALWARD",
    'Ada keeps the night parcel here by the bridge arrival. West, climb the ramp south to Hester on the Lantern Terraces. East, descend to Rusk at the lower ferry landing. Choose either delivery route.',
    'After delivery, follow the lower canal south to the valve. Its repair opens the towpath shortcut and local Franken Line stop. Iona lives at the southern end of the neighborhood.',
  ],
  quay_roof_sign: [
    'LANTERN TERRACES',
    'Climb this west ramp south, then follow the upper walk east to Hester. The clinic parcel can be handed directly to her.',
    'The higher ledge beyond the clinic holds an old ferry token. It is optional; the delivery needs no gap jump.',
  ],
  quay_canal_sign: [
    'THE LOW WATER ROAD',
    'Follow the lower walk south to Rusk at the ferry landing. He can relay Ada\'s parcel to the terrace clinic. The valve is farther south after the landing.',
    'The dry service culvert runs beneath the old railway back to Undertow Walk. It is a walking route, not a swimming route.',
  ],
  quay_shortcut_sign: state => f(state).quayRestored ? [
    'TOWPATH LINK OPEN',
    'The direct link between canal walk and neighborhood streets is open. Residents and visitors may use the shortcut in either direction.',
  ] : [
    'TOWPATH LINK CLOSED',
    'Complete either delivery of Ada\'s clinic parcel, then operate the lower canal valve. The upper street and lower ferry routes remain open.',
  ],
  quay_station_sign: state => f(state).quayRestored ? [
    "FRANKEN LINE / WIDOW'S QUAY",
    'Local service restored. Use the station marker to choose an open destination. Your other district permits still apply.',
  ] : [
    "FRANKEN LINE / WIDOW'S QUAY",
    'This stop is closed while the canal pressure system is out of service. Deliver Ada\'s parcel by either route, then turn the lower valve to restore service.',
  ],
};

function sideObjective(state) {
  const flags = f(state);
  if (flags.quayRestored) return flags.quayToken
    ? { title: 'The Quay is on the line', detail: 'Shortcut open, station restored, shift token found. Revisit Ada, Hester, Rusk and Iona to see what changed.', targetId: 'quay_keeper' }
    : { title: 'A shorter way home', detail: 'The towpath shortcut and Quay stop are open. An old ferry shift token remains as an optional neighborhood keepsake.', targetId: 'quay_token' };
  if (flags.quayDirect || flags.quayRelay) return {
    title: 'Open the lower canal valve',
    detail: flags.quayDirect ? 'From Hester, follow the terrace south down its long ramp. Use the far-south canal ramp, then turn north to the valve. Restore the towpath shortcut and Quay stop.' : 'Rusk relayed the parcel to Hester. Follow the lower canal walk south to the valve. Restore the towpath shortcut and Quay stop.',
    targetId: 'quay_valve',
  };
  if (flags.quayParcel) return {
    title: 'Night parcel: choose a route',
    detail: 'Climb the west ramp south to Hester on the high terrace, or take the lower canal south to Rusk at the ferry landing. Either delivery is enough.',
    targetId: 'quay_nurse',
    alternateTargetId: 'quay_ferryman',
  };
  if (flags.quayJob) return { title: 'Collect the night parcel', detail: 'Speak with Ada at the bridge arrival to take the parcel before choosing Hester\'s high walk or Rusk\'s lower relay.', targetId: 'quay_keeper' };
  return { title: "Beyond the rails: Widow's Quay", detail: 'Follow the southern route into the residential canalward. Find Ada, the quay keeper; a night-shift parcel needs a lift.', targetId: 'quay_keeper' };
}

function objective(state) {
  const flags = f(state);
  if (flags.permit) {
    if (!(state?.completedRides > 0)) return { title: 'A city connected', detail: 'The Financial Crypt bridge and stop are open. Board the Franken Line at a station to try the restored route.' };
    if (!flags.lift) return { title: 'Make yourself at home', detail: 'The delivery is complete. Explore the Financial Crypt, or find the roof lever to open a permanent shortcut.' };
    if (!flags.souvenir) return { title: 'One more view', detail: 'Post delivered. Transit running. The upper route still has a night-shift keepsake to find.' };
    return { title: 'You know the way now', detail: 'Delivery complete, shortcut open, keepsake found. Ride the line, revisit the residents, or explore at your own pace.' };
  }
  if (flags.roofMail && flags.canalMail) return { title: 'Return to the Dead Letter Office', detail: 'Both letters are safe. Take them to Mabel at the interior service counter to reopen the bridge and the Financial Crypt stop.' };
  if (flags.roofMail) return { title: 'Find the canal letter', detail: 'Take the downward ramp east of the square and follow the canal north. Fold into torso form for the low passage.' };
  if (flags.canalMail) return { title: 'Find the rooftop letter', detail: 'Take the broad ramp west of the square. Climb north, then follow the upper walkways east to the envelope marker.' };
  if (flags.job) return { title: 'Two letters, two routes', detail: 'Find one envelope on the roof walk and one on the lower canal walk. Return both to Mabel inside the Dead Letter Office.' };
  return { title: 'Find the Dead Letter Office', detail: 'Enter the building with the envelope sign by the square. The night clerk has a small job with a useful reward.' };
}

function journal(state) {
  const flags = f(state);
  const entries = [
    'Necropolis is the city hub. This visit explores two connected wards: the civic district route and residential Widow\'s Quay. More neighborhoods remain for later adventures.',
    'The Franken Line already connects Central and Undertaking. Station markers open a destination board.',
  ];
  if (flags.job || flags.roofMail || flags.canalMail) entries.push('Mabel needs the two missing letters: bridge clearance from the roof route and a signal order from the canal walk. Return both to her interior counter.');
  if (flags.roofMail) entries.push('Recovered: the rooftop bridge-clearance letter.');
  if (flags.canalMail) entries.push('Recovered: the canal railway-signal letter.');
  if (flags.permit) entries.push('Delivered: both orders. The Financial Crypt bridge and Franken Line stop are now open, and the residents respond to the change.');
  if (flags.lift) entries.push('Opened: the permanent rooftop shortcut. It remains available on future visits.');
  if (flags.souvenir) entries.push('Kept: a brass night-shift commuter token from the upper route.');
  if (flags.quayJob || flags.quayParcel || flags.quayDirect || flags.quayRelay) entries.push("Ada at Widow's Quay entrusted the clinic night parcel to you. The high walk reaches Hester directly; the lower landing offers Rusk's relay. This favor is separate from Mabel's letters.");
  if (flags.quayParcel) entries.push('Carrying: the night parcel, with a replacement seal and a tin of tea. Deliver it by either route.');
  if (flags.quayDirect) entries.push('Chosen route: you carried the parcel up to Hester and handed it over yourself. She appreciated a visitor who let her finish a sentence. Rusk recognizes that choice; no second delivery is required.');
  if (flags.quayRelay) entries.push('Chosen route: you brought the parcel to Rusk, who forwarded it through the ferry landing service. He has a useful delivery to record in his logbook. Hester recognizes that choice; no second delivery is required.');
  if ((flags.quayDirect || flags.quayRelay) && !flags.quayRestored) entries.push('Delivery clearance earned: operate the lower canal valve to open the towpath shortcut and reopen the Quay station.');
  if (flags.quayRestored) entries.push("Restored: the lower towpath shortcut and Widow's Quay Franken Line stop. Ada, Hester, Rusk and Iona have new responses. Agnes, Nell and Vera in the old districts have noticed too.");
  if (flags.quayToken) entries.push('Kept: a copper ferry shift token marked OUT and HOME.');
  if (state?.completedRides > 0) entries.push(`Franken Line journeys completed: ${state.completedRides}.`);
  return entries;
}

export const COPY = {
  title: 'NECROPOLIS',
  subtitle: 'The City That Never Wakes',
  intro: [
    'A night in the city. A couple of lost letters. A useful way through.',
    'Start at Central, find the Dead Letter Office, then choose the rooftops or canal walk. Return both envelopes to reopen the Financial Crypt crossing and stop.',
    'This standalone visit starts with legs and Bone Wing already recovered. Your head is still missing. Your opinions remain strongly implied.',
  ],
  districts,
  districtIntros: districts,
  dialogue,
  npcs: dialogue,
  objective,
  sideObjective,
  journal,
};
