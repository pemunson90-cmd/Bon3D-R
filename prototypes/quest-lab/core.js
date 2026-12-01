/* Candidate fixture only. No campaign identifiers or persistence imports. */
globalThis.QuestLab = (() => {
  'use strict';
  const BUILD = 'quest-lab 0.3.0';
  const MAX_ACTIONS = 2000;
  const BADGE_FAVORS = 3;
  const LEGACY_BUILDS = ['quest-lab 0.1.0', 'quest-lab 0.2.0'];
  const LEGACY_PLACES = ['yard', 'cache', 'mechanism', 'ridge', 'landing'];
  const LEGACY_WORK = ['gear', 'fit', 'prime', 'align', 'parcel', 'deliver', 'visit'];
  const LEGACY_QUESTS = ['gate', 'signal', 'parcel'];
  const PLACES = {
    yard: 'Workshop', cache: 'Parts rack', mechanism: 'Gate works',
    ridge: 'Signal platform', landing: 'Far landing', channel: 'Lower passage',
  };
  const QUESTS = [
    { id: 'gate', name: 'A working crossing', flag: 'quest_lab_gate_done',
      description: 'Find the gear, then fit it at Gate works.',
      reward: 'Workshop / landing crossing opens. The caretaker moves to the landing.',
      steps: [['gear_found', 'Recover the gear at Parts rack'], ['quest_lab_gate_done', 'Fit the gear at Gate works']] },
    { id: 'signal', name: 'Bring the signal back', flag: 'quest_lab_signal_done',
      description: 'Prime the supply at Gate works, then align the signal above.',
      reward: 'Signal lights up. Platform / workshop lift opens.',
      steps: [['power_primed', 'Prime the supply at Gate works'], ['quest_lab_signal_done', 'Align the signal at Signal platform']] },
    { id: 'parcel', name: 'Finish the delivery', flag: 'quest_lab_parcel_done',
      description: 'Recover the parcel at Signal platform and bring it to the caretaker.',
      reward: 'The caretaker starts service. Landing / parts-rack shuttle opens.',
      steps: [['parcel_found', 'Collect the parcel at Signal platform'], ['quest_lab_parcel_done', 'Deliver to the caretaker, wherever they are']] },
    { id: 'pump', name: 'Drain the lower passage', flag: 'quest_lab_pump_done',
      description: 'Fit the only regulator to the landing pump, or clear the spillway by hand from the rope descent.',
      reward: 'Lower passage dries out. The landing stairs and Gate works / landing culvert open.',
      steps: [['quest_lab_pump_done', 'Drain the lower passage']] },
    { id: 'bench', name: 'Get the workbench running', flag: 'quest_lab_bench_done',
      description: 'Fit the only regulator at the workshop, or recover hand tools from the drained lower passage.',
      reward: 'The workbench can fabricate a replacement axle.',
      steps: [['quest_lab_bench_done', 'Repair the workshop bench']] },
    { id: 'crew', name: 'Get the cargo crew moving', flag: 'quest_lab_crew_done',
      description: 'Use the repaired bench to fabricate an axle. Bring it to the runner after the lower passage drains.',
      reward: 'The runner returns to Parts rack. Parts rack / signal platform cargo hoist opens.',
      steps: [['axle_made', 'Fabricate the axle at the repaired workbench'],
        ['quest_lab_pump_done', 'Drain the lower passage'],
        ['quest_lab_crew_done', 'Deliver the axle to the runner']] },
  ];
  const [, , , pump, bench, crew] = QUESTS;
  const EDGES = [['yard','cache'], ['yard','mechanism'], ['cache','mechanism'], ['mechanism','ridge'], ['ridge','landing']];
  const LINKS = [
    { ends: ['yard','landing'], flag: QUESTS[0].flag, label: 'Cross the repaired gate' },
    { ends: ['ridge','yard'], flag: QUESTS[1].flag, label: 'Ride the signal lift' },
    { ends: ['landing','cache'], flag: QUESTS[2].flag, label: 'Ride the parcel shuttle' },
    { ends: ['mechanism','landing'], flag: pump.flag, label: 'Cross the dry culvert', locked: 'Drain the lower passage to open the culvert.' },
    { ends: ['landing','channel'], flag: pump.flag, label: 'Take the dry passage stairs', locked: 'The landing stairs are flooded. Drain the passage or rig the rope at Signal platform.' },
    { ends: ['ridge','channel'], flag: 'rope_rigged', label: 'Climb the rigged rope', locked: 'Collect rope at Parts rack and rig it at Signal platform.' },
    { ends: ['cache','ridge'], flag: crew.flag, label: 'Ride the cargo hoist', locked: 'Give the runner the replacement axle to reopen the hoist.' },
  ];
  const WORK = {
    gear: { label: 'Recover gear', place: 'cache' },
    fit: { label: 'Fit gear', place: 'mechanism' },
    prime: { label: 'Prime supply', place: 'mechanism' },
    align: { label: 'Align signal', place: 'ridge' },
    parcel: { label: 'Collect parcel', place: 'ridge' },
    deliver: { label: 'Deliver parcel', place: 'npc' },
    visit: { label: 'Check caretaker', place: 'npc' },
    regulator: { label: 'Recover regulator', place: 'cache' },
    pump_power: { label: 'Install regulator in pump', place: 'landing' },
    bench_power: { label: 'Install regulator in bench', place: 'yard' },
    rope: { label: 'Collect rope', place: 'cache' },
    rig: { label: 'Rig rope descent', place: 'ridge' },
    spillway: { label: 'Clear spillway by hand', place: 'channel' },
    tools: { label: 'Recover hand tools', place: 'channel' },
    bench_hand: { label: 'Repair bench by hand', place: 'yard' },
    axle: { label: 'Fabricate replacement axle', place: 'yard' },
    crew_deliver: { label: 'Deliver axle to runner', place: 'channel' },
  };
  function fresh() {
    const requests = Object.fromEntries(QUESTS.map(q => [q.id, 'available']));
    return { at: 'yard', flags: new Set(), requests, moves:0, uses:0 };
  }
  function count(s) { return QUESTS.filter(q => s.flags.has(q.flag)).length; }
  function npc(s) {
    return { at:s.flags.has(QUESTS[0].flag) ? 'landing' : 'yard',
      service:s.flags.has(QUESTS[2].flag),
      status:s.flags.has(QUESTS[2].flag) ? 'Service running' : s.flags.has(QUESTS[0].flag) ? 'Inspecting the open crossing' : 'Waiting at the workshop' };
  }
  function runner(s) {
    if (s.flags.has(crew.flag)) return { at:'cache', status:'Operating the cargo hoist' };
    return { at:'channel', status:s.flags.has(pump.flag) ? 'Waiting for a replacement axle' : 'Waiting above the flooded passage' };
  }
  function status(s, q) { return s.flags.has(q.flag) ? 'complete' : s.requests[q.id]; }
  function snapshot(s) {
    return { checkpointId:s.at, flags:[...s.flags].sort(), requests:{...s.requests}, moves:s.moves, shortcutUses:s.uses };
  }
  function validAction(a) {
    if (!a || typeof a !== 'object' || Array.isArray(a)) return false;
    const keys = Object.keys(a).sort().join(',');
    if (a.type === 'move') return keys === 'to,type' && typeof a.to === 'string' && Object.hasOwn(PLACES,a.to);
    if (a.type === 'work') return keys === 'id,type' && typeof a.id === 'string' && Object.hasOwn(WORK,a.id);
    if (a.type === 'accept' || a.type === 'skip') return keys === 'id,type' && QUESTS.some(q => q.id === a.id);
    return a.type === 'return' && keys === 'type';
  }
  function travel(s) {
    return Object.entries(PLACES).filter(([id]) => id !== s.at).map(([id,name]) => {
      const normal = EDGES.some(e => e.includes(s.at) && e.includes(id));
      const link = LINKS.find(e => e.ends.includes(s.at) && e.ends.includes(id));
      const open = link && s.flags.has(link.flag);
      return { id, name, allowed:normal || !!open, shortcut:!!open,
        detail:open ? link.label : normal ? 'Walk the outside route' : link ? link.locked || 'Favor required for this shortcut' : 'No direct connection. Follow the outside route.' };
    });
  }
  function progress(s, q) {
    const h = flag => s.flags.has(flag);
    if (q.id === 'pump' && !h('regulator_pump') && (h('regulator_bench') || h('rope_found'))) {
      return [
        [h('rope_found'), 'Collect rope at Parts rack'],
        [h('rope_rigged'), 'Rig the rope descent at Signal platform'],
        [h(pump.flag), 'Clear the spillway by hand'],
      ];
    }
    if (q.id === 'bench' && h(pump.flag) && !h('regulator_bench')) {
      return [
        [h(pump.flag), 'Drain the lower passage'],
        [h('tools_found'), 'Recover the exposed hand tools'],
        [h(bench.flag), 'Repair the bench by hand at Workshop'],
      ];
    }
    return q.steps.map(([flag,label]) => [h(flag),label]);
  }
  function questHint(s, q) {
    const h = flag => s.flags.has(flag);
    if (h(q.flag)) {
      if (q.id === 'pump') return h('regulator_pump') ? 'The powered pump keeps the passage dry.' : 'The cleared spillway keeps the passage dry.';
      if (q.id === 'bench') return h('regulator_bench') ? 'The powered bench is ready to fabricate.' : 'The hand-repaired bench is ready to fabricate.';
      return q.reward;
    }
    switch (q.id) {
      case 'parcel':
        if (h('parcel_found')) return `Bring the parcel to the caretaker at ${PLACES[npc(s).at]}.`;
        break;
      case 'pump':
        if (s.at === 'channel') return 'Clear the spillway by hand here.';
        if (!h('regulator_found') && !h('rope_found')) return 'Recover the regulator or collect rope at Parts rack.';
        if (h('regulator_found') && !h('regulator_bench')) return 'Install the regulator at Far landing, or reach the spillway by rope and clear it by hand.';
        if (!h('rope_found')) return 'Collect rope at Parts rack to reach the flooded passage.';
        if (!h('rope_rigged')) return 'Rig the rope at Signal platform.';
        return 'Descend the rope from Signal platform and clear the spillway by hand.';
      case 'bench':
        if (h('tools_found')) return 'Bring the hand tools to Workshop and repair the bench.';
        if (h(pump.flag)) return 'Recover the hand tools in the dry Lower passage, then bring them to Workshop.';
        if (!h('regulator_found')) return 'Recover the regulator at Parts rack, or drain the Lower passage to reach the hand tools.';
        return 'Install the regulator at Workshop, or drain the Lower passage to reach the hand tools.';
      case 'crew':
        if (!h(bench.flag)) return 'Repair the workshop bench so you can fabricate the axle.';
        if (!h('axle_made')) return 'Fabricate the replacement axle at Workshop.';
        if (!h(pump.flag)) return 'Drain the lower passage so the runner can take the axle.';
        return 'Deliver the axle to the runner in the dry Lower passage.';
    }
    return `${progress(s, q).find(([done]) => !done)[1]}.`;
  }
  function workBlock(s, id) {
    const h = flag => s.flags.has(flag);
    switch (id) {
      case 'pump_power':
        if (h(pump.flag)) break;
        if (h('regulator_bench')) return 'The regulator is installed in the bench. Collect rope, rig it at Signal platform, then clear the spillway from Lower passage.';
        if (!h('regulator_found')) return 'Recover the only regulator at Parts rack first.';
        break;
      case 'bench_power':
        if (h(bench.flag)) break;
        if (h('regulator_pump')) return 'The regulator is installed in the pump. Recover hand tools from Lower passage and repair the bench by hand.';
        if (!h('regulator_found')) return 'Recover the only regulator at Parts rack first.';
        break;
      case 'rig':
        if (!h('rope_found')) return 'Collect rope at Parts rack first.';
        break;
      case 'tools':
        if (!h(pump.flag)) return 'The hand tools are under floodwater. Drain the passage first.';
        break;
      case 'bench_hand':
        if (!h(bench.flag) && !h('tools_found')) return h('regulator_pump')
          ? 'Recover the hand tools from the dry Lower passage first.'
          : 'The hand tools are in Lower passage. You can install the regulator at the bench instead.';
        break;
      case 'axle':
        if (!h(bench.flag)) return 'Repair the workbench before fabricating the replacement axle.';
        break;
      case 'crew_deliver':
        if (h(crew.flag)) break;
        if (!h(pump.flag)) return 'The passage is still flooded. Drain it so the runner can install the axle.';
        if (!h('axle_made')) return 'Fabricate the replacement axle at the repaired Workshop bench first.';
        break;
    }
    return '';
  }
  function workHint(s, id) {
    const h = flag => s.flags.has(flag);
    const blocked = workBlock(s, id);
    if (blocked) return blocked;
    switch (id) {
      case 'gear': return h('gear_found') ? 'Gear already recovered.' : 'Recover the gear for the crossing gate.';
      case 'fit': return h('gear_found') ? questHint(s, QUESTS[0]) : 'Recover the gear at Parts rack first.';
      case 'prime': return h('power_primed') ? 'Supply already primed.' : 'Send power to the signal above.';
      case 'align': return h('power_primed') ? questHint(s, QUESTS[1]) : 'Prime the supply at Gate works first.';
      case 'parcel': return h('parcel_found') ? 'Parcel already collected.' : 'Pick up the parcel for the caretaker.';
      case 'deliver': return h('parcel_found') ? questHint(s, QUESTS[2]) : 'Collect the parcel at Signal platform first.';
      case 'visit': return npc(s).status;
      case 'regulator':
        if (h('regulator_pump')) return 'The regulator is already installed in the pump.';
        if (h('regulator_bench')) return 'The regulator is already installed in the bench.';
        return h('regulator_found') ? 'You are carrying the only regulator.' : 'Take the only regulator. You can install it in the pump or the bench.';
      case 'pump_power': return h(pump.flag) ? questHint(s, pump) : 'Installs the only regulator for this run. The bench remains repairable with the hand tools.';
      case 'bench_power': return h(bench.flag) ? questHint(s, bench) : 'Installs the only regulator for this run. The passage can still be drained via the rope and spillway.';
      case 'rope': return h('rope_found') ? 'Rope already collected.' : 'Take this to Signal platform to reach the Lower passage.';
      case 'rig': return h('rope_rigged') ? 'The rope is secure. Lower passage is reachable.' : 'Open a rope descent between here and Lower passage.';
      case 'spillway': return h(pump.flag) ? questHint(s, pump) : 'Clear the spillway to drain the passage without power.';
      case 'tools': return h('tools_found') ? 'Hand tools already recovered.' : 'Recover the exposed tools for a manual bench repair.';
      case 'bench_hand': return questHint(s, bench);
      case 'axle': return h('axle_made') ? 'Replacement axle already fabricated.' : 'Make the axle the runner needs to reopen the cargo hoist.';
      case 'crew_deliver': return h(crew.flag) ? 'The runner moved to Parts rack. The cargo hoist is running.' : 'Hand over the axle to move the runner to Parts rack and open the cargo hoist.';
      default: return '';
    }
  }
  function consequences(s) {
    const h = flag => s.flags.has(flag);
    const pumped = h(pump.flag), repaired = h(bench.flag), delivered = h(crew.flag);
    const pumpPower = h('regulator_pump'), benchPower = h('regulator_bench'), allocated = pumpPower || benchPower;
    const allocation = pumpPower ? 'Installed in pump' : benchPower ? 'Installed in bench' : h('regulator_found') ? 'Carried' : 'At Parts rack';
    const recovery = pumped && !repaired ? questHint(s, bench) : repaired && !pumped ? questHint(s, pump) : pumped && repaired ? questHint(s, crew) : 'Collect the regulator or rope at Parts rack. Compare both installations and their manual routes.';
    const person = runner(s);
    return [
      { label:'Shared regulator', value:allocation, detail:allocated ? 'This installation stays in place for the run.' : 'One installation. The other machine has a manual route.', tone:allocated ? 'reward' : 'info' },
      { label:'Lower passage', value:pumped ? pumpPower ? 'Drained by pump' : 'Drained by hand' : 'Flooded',
        detail:pumped ? 'The landing stairs and culvert are open.' : h('rope_rigged') ? 'The rope descent reaches the flooded spillway.' : 'The water blocks the landing stairs and culvert.', tone:pumped ? 'reward' : 'blocked' },
      { label:'Workbench', value:repaired ? benchPower ? 'Powered' : 'Hand-repaired' : 'Out of service',
        detail:repaired ? 'The workshop can fabricate a replacement axle.' : 'The axle requires a working bench.', tone:repaired ? 'reward' : 'blocked' },
      { label:'Runner', value:PLACES[person.at], detail:person.status, tone:delivered ? 'reward' : 'info' },
      { label:'Recovery', value:delivered ? 'Cargo hoist open' : repaired && pumped ? 'Ready for crew work' : pumped || repaired ? 'Manual route available' : 'Choose an installation or a manual route',
        detail:recovery, tone:delivered ? 'reward' : 'info' },
    ];
  }
  function step(previous, action) {
    const s = { ...previous, flags:new Set(previous.flags), requests:{...previous.requests} };
    const result = (ok,title,message,tone='info') => ({ state:s, ok, title, message, tone });
    const deny = (message) => result(false,'Not yet',message,'blocked');
    if (!validAction(action)) return deny('This is not a recognized lab action.');
    if (action.type === 'move') {
      const route = travel(s).find(x => x.id === action.to);
      if (!route) return deny('You are already here.');
      if (!route.allowed) return deny(route.detail);
      s.at = action.to; s.moves++; if (route.shortcut) s.uses++;
      return result(true,PLACES[s.at],route.shortcut ? `${route.detail}. Unlocked route used.` : 'Outside route taken. Favors are optional.');
    }
    if (action.type === 'return') {
      if (count(s) < BADGE_FAVORS) return deny('Complete any three local favors for the guest badge.');
      if (s.at === 'yard') return deny('You are already at the workshop.');
      s.at = 'yard'; s.moves++; s.uses++;
      return result(true,'Guest badge used','Returned to the workshop. All completed favors remain complete.','reward');
    }
    if (action.type === 'accept' || action.type === 'skip') {
      const q = QUESTS.find(x => x.id === action.id);
      if (s.flags.has(q.flag)) return result(true,'Already done',`${q.name} is complete. The world already counted your work; no second reward.`);
      const next = action.type === 'accept' ? 'active' : 'skipped';
      s.requests[q.id] = next;
      return result(true,next === 'active' ? 'Favor tracked' : 'Favor set aside', next === 'active' ? q.description : 'The outside route remains open. Your actions can still finish this favor later.');
    }
    const work = WORK[action.id];
    const here = work.place === 'npc' ? npc(s).at : work.place;
    if (action.id === 'crew_deliver' && s.flags.has(crew.flag) && s.at !== here) return deny(workHint(s, action.id));
    if (s.at !== here) return deny(`Go to ${PLACES[here]} to ${work.label.toLowerCase()}.`);
    const finish = (id,title,message) => {
      const q = QUESTS.find(q => q.id === id);
      if (s.flags.has(q.flag)) return result(true,'Already complete','The mechanism still works. No duplicate favor or reward.');
      s.flags.add(q.flag);
      const badge = count(s) === BADGE_FAVORS ? ' Three favors complete: guest badge return is now available.' : '';
      return result(true,title,message + badge,'reward');
    };
    const blocked = workBlock(s, action.id);
    if (blocked) return deny(blocked);
    switch(action.id) {
      case 'gear':
        if (s.flags.has('gear_found')) return result(true,'Rack already searched','One gear recovered. It cannot be collected twice.');
        s.flags.add('gear_found');
        return result(true,'Gear recovered','Carry it to Gate works. Finding it before accepting the favor still counts.');
      case 'fit':
        if (!s.flags.has('gear_found')) return deny('The mechanism needs a gear. Recover one at Parts rack first.');
        return finish('gate','Crossing open','The gear is fitted. Workshop / landing is now a direct route. The caretaker has moved to the landing.');
      case 'prime':
        if (s.flags.has('power_primed')) return result(true,'Supply already primed','The next step is to align the signal at Signal platform.');
        s.flags.add('power_primed');
        return result(true,'Supply primed','The signal can now be aligned at Signal platform. The gate does not need to be repaired.');
      case 'align':
        if (!s.flags.has('power_primed')) return deny('No power. Prime the supply at Gate works, then return here.');
        return finish('signal','Signal lit','The beacon shines. Signal platform / workshop lift is now usable.');
      case 'parcel':
        if (s.flags.has('parcel_found')) return result(true,'Parcel already collected','One parcel only. Check the caretaker marker for the delivery location.');
        s.flags.add('parcel_found');
        return result(true,'Parcel collected',`Deliver to the caretaker at ${PLACES[npc(s).at]}.`);
      case 'deliver':
        if (!s.flags.has('parcel_found')) return deny('Collect the parcel at Signal platform before delivering.');
        return finish('parcel','Service running','The caretaker unpacks the parcel. Landing / parts-rack shuttle is now usable.');
      case 'visit':
        return result(true,npc(s).status,`${count(s)} / ${QUESTS.length} favors complete. ${npc(s).service ? 'Parcel shuttle service is available.' : 'Parcel service is waiting for the delivery.'} Completed world actions count even if you never tracked a request.`);
      case 'regulator':
        if (s.flags.has('regulator_found')) return result(true,'Regulator already recovered',workHint(s, action.id));
        s.flags.add('regulator_found');
        return result(true,'Regulator recovered','Install it in the pump at Far landing or the bench at Workshop. That choice determines which manual repair is needed.');
      case 'pump_power':
        if (!s.flags.has(pump.flag)) s.flags.add('regulator_pump');
        return finish('pump','Pump running','The passage is dry. The stairs and culvert are open. Recover hand tools from the passage to repair the bench.');
      case 'bench_power':
        if (!s.flags.has(bench.flag)) s.flags.add('regulator_bench');
        return finish('bench','Bench powered','The workbench can fabricate the axle. Rig the rope from Signal platform and clear the spillway by hand to drain the passage.');
      case 'rope':
        if (s.flags.has('rope_found')) return result(true,'Rope already collected',workHint(s, action.id));
        s.flags.add('rope_found');
        return result(true,'Rope collected','Rig the rope at Signal platform to descend to the flooded spillway.');
      case 'rig':
        if (s.flags.has('rope_rigged')) return result(true,'Rope already rigged',workHint(s, action.id));
        s.flags.add('rope_rigged');
        return result(true,'Rope descent open','You can climb between Signal platform and Lower passage even while it is flooded.','reward');
      case 'spillway':
        return finish('pump','Spillway clear','The passage drained by hand. The landing stairs and culvert are open.');
      case 'tools':
        if (s.flags.has('tools_found')) return result(true,'Hand tools already recovered',workHint(s, action.id));
        s.flags.add('tools_found');
        return result(true,'Hand tools recovered','Carry them to Workshop to repair the workbench by hand.');
      case 'bench_hand':
        return finish('bench','Bench repaired by hand','The workbench can fabricate the replacement axle.');
      case 'axle':
        if (s.flags.has('axle_made')) return result(true,'Axle already fabricated',workHint(s, action.id));
        s.flags.add('axle_made');
        return result(true,'Replacement axle fabricated',questHint(s, crew));
      case 'crew_deliver':
        return finish('crew','Cargo hoist running','The runner installed the axle and moved to Parts rack. The hoist connects Parts rack and Signal platform.');
    }
  }
  function replay(actions, limit) {
    if (!Array.isArray(actions) || actions.length > MAX_ACTIONS || !actions.every(validAction)) throw new Error('Invalid or oversized action tape.');
    if (limit === undefined) limit = actions.length;
    if (!Number.isInteger(limit) || limit < 0 || limit > actions.length) throw new Error('Invalid replay position.');
    let state = fresh(); const events = [];
    for (const [i,a] of actions.slice(0,limit).entries()) {
      const r = step(state,a); state = r.state;
      events.push({ n:i+1, action:{...a}, ok:r.ok, title:r.title, message:r.message, tone:r.tone, state:snapshot(state) });
    }
    return {state,events};
  }
  function pack(actions) {
    const {state} = replay(actions);
    return {prototype:'bon3dr.quest-lab',schemaVersion:1,build:BUILD,actions:actions.map(a=>({...a})),state:snapshot(state)};
  }
  function validLegacyAction(action) {
    if (!validAction(action)) return false;
    if (action.type === 'move') return LEGACY_PLACES.includes(action.to);
    if (action.type === 'work') return LEGACY_WORK.includes(action.id);
    if (action.type === 'accept' || action.type === 'skip') return LEGACY_QUESTS.includes(action.id);
    return true;
  }
  function matchesSnapshot(saved, expected) {
    if (!saved || Object.keys(saved).sort().join(',') !== 'checkpointId,flags,moves,requests,shortcutUses') return false;
    if (!saved.requests || Object.keys(saved.requests).length !== Object.keys(expected.requests).length) return false;
    return saved.checkpointId === expected.checkpointId
      && saved.moves === expected.moves && saved.shortcutUses === expected.shortcutUses
      && Array.isArray(saved.flags) && saved.flags.length === expected.flags.length
      && saved.flags.every((flag,i) => flag === expected.flags[i])
      && Object.entries(expected.requests).every(([id,value]) => Object.hasOwn(saved.requests,id) && saved.requests[id] === value);
  }
  function unpack(raw) {
    if (typeof raw !== 'string' || raw.length > 500000) throw new Error('Use a lab JSON file under 500 KB.');
    let d; try { d = JSON.parse(raw); } catch { throw new Error('This file is not valid JSON.'); }
    const legacy = d && LEGACY_BUILDS.includes(d.build);
    if (!d || Object.keys(d).sort().join(',') !== 'actions,build,prototype,schemaVersion,state'
      || d.prototype !== 'bon3dr.quest-lab' || d.schemaVersion !== 1 || (!legacy && d.build !== BUILD)) {
      throw new Error('This is not a supported quest-lab tape. Campaign saves are not imported.');
    }
    if (legacy && (!Array.isArray(d.actions) || d.actions.length > MAX_ACTIONS || !d.actions.every(validLegacyAction))) {
      throw new Error('This tape contains actions unavailable in its original build.');
    }
    const r = replay(d.actions);
    const expected = snapshot(r.state);
    if (legacy) expected.requests = Object.fromEntries(LEGACY_QUESTS.map(id => [id, expected.requests[id]]));
    if (!matchesSnapshot(d.state, expected)) throw new Error('Tape and saved state disagree. Current play was preserved.');
    return { actions:d.actions.map(a=>({...a})),...r };
  }
  const m = to => ({type:'move',to}); const w = id => ({type:'work',id});
  const a = id => ({type:'accept',id}); const skip = id => ({type:'skip',id});
  const SCENARIOS = [
    {id:'ordered',name:'01 / Follow the requests',kind:'Ordered',description:'Track the original three favors. Repair, signal, deliver, then use your guest badge.',
      actions:[a('gate'),a('signal'),a('parcel'),m('cache'),w('gear'),m('mechanism'),w('fit'),w('prime'),m('ridge'),w('align'),w('parcel'),m('landing'),w('deliver'),{type:'return'}]},
    {id:'world-first',name:'02 / Work before words',kind:'Skipped request',description:'Repair without accepting. Meet the relocated caretaker, then track the already finished favor.',
      actions:[m('cache'),w('gear'),m('mechanism'),w('fit'),m('yard'),m('landing'),w('visit'),a('gate'),w('visit')]},
    {id:'skip-return',name:'03 / Leave it for later',kind:'Skipped favor + recovery',description:'Skip the gate. Take the outside route, try the unpowered signal, deliver first, and return to repair.',
      actions:[skip('gate'),m('mechanism'),m('ridge'),w('align'),w('parcel'),m('mechanism'),m('yard'),w('deliver'),m('cache'),w('gear'),m('mechanism'),w('fit'),w('prime'),m('ridge'),w('align'),{type:'return'}]},
    {id:'pump-first',name:'04 / Power the pump first',kind:'Ordered + manual repair',description:'Use the regulator to drain the passage, recover hand tools, then repair the bench and get the hoist running.',
      actions:[a('pump'),a('bench'),a('crew'),m('cache'),w('regulator'),m('mechanism'),m('ridge'),m('landing'),w('pump_power'),
        m('channel'),w('tools'),m('landing'),m('mechanism'),m('yard'),w('bench_hand'),w('axle'),
        m('mechanism'),m('landing'),m('channel'),w('crew_deliver'),m('landing'),m('mechanism'),m('cache'),m('ridge'),{type:'return'}]},
    {id:'bench-first-recovery',name:'05 / Power the bench first',kind:'Blocked pump + rope recovery',description:'Commit the regulator at the bench, run into the blocked pump, and take the rope route to clear the spillway by hand.',
      actions:[a('bench'),a('pump'),a('crew'),m('cache'),w('regulator'),m('yard'),w('bench_power'),w('axle'),
        m('mechanism'),m('ridge'),m('landing'),w('pump_power'),m('ridge'),m('mechanism'),m('cache'),w('rope'),
        m('mechanism'),m('ridge'),w('rig'),m('channel'),w('spillway'),w('crew_deliver'),m('landing'),m('mechanism'),
        m('cache'),m('ridge'),{type:'return'}]},
    {id:'world-first-expanded',name:'06 / Fix things by hand',kind:'World-first + early delivery attempt',description:'Leave the regulator on its rack, attempt delivery while the passage is flooded, then repair both machines by hand.',
      actions:[skip('bench'),skip('crew'),m('cache'),w('rope'),m('mechanism'),m('ridge'),w('rig'),m('channel'),w('crew_deliver'),
        w('spillway'),w('tools'),m('landing'),m('mechanism'),m('yard'),w('bench_hand'),w('axle'),
        m('mechanism'),m('landing'),m('channel'),w('crew_deliver'),m('landing'),m('mechanism'),m('cache'),m('ridge'),{type:'return'}]},
  ];
  return {BUILD,MAX_ACTIONS,BADGE_FAVORS,PLACES,QUESTS,EDGES,LINKS,WORK,SCENARIOS,fresh,count,npc,runner,status,
    snapshot,travel,progress,questHint,workHint,consequences,step,replay,pack,unpack,validAction};
})();
