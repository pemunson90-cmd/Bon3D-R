/* Candidate fixture only. No campaign identifiers or persistence imports. */
globalThis.QuestLab = (() => {
  'use strict';
  const BUILD = 'quest-lab 0.2.0';
  const MAX_ACTIONS = 2000;
  const PLACES = {
    yard: 'Workshop', cache: 'Parts rack', mechanism: 'Gate works',
    ridge: 'Signal platform', landing: 'Far landing',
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
  ];
  const EDGES = [['yard','cache'], ['yard','mechanism'], ['cache','mechanism'], ['mechanism','ridge'], ['ridge','landing']];
  const LINKS = [
    { ends: ['yard','landing'], flag: QUESTS[0].flag, label: 'Cross the repaired gate' },
    { ends: ['ridge','yard'], flag: QUESTS[1].flag, label: 'Ride the signal lift' },
    { ends: ['landing','cache'], flag: QUESTS[2].flag, label: 'Ride the parcel shuttle' },
  ];
  const WORK = {
    gear: { label: 'Recover gear', place: 'cache' },
    fit: { label: 'Fit gear', place: 'mechanism' },
    prime: { label: 'Prime supply', place: 'mechanism' },
    align: { label: 'Align signal', place: 'ridge' },
    parcel: { label: 'Collect parcel', place: 'ridge' },
    deliver: { label: 'Deliver parcel', place: 'npc' },
    visit: { label: 'Check caretaker', place: 'npc' },
  };
  function fresh() {
    return { at: 'yard', flags: new Set(), requests: { gate:'available', signal:'available', parcel:'available' }, moves:0, uses:0 };
  }
  function count(s) { return QUESTS.filter(q => s.flags.has(q.flag)).length; }
  function npc(s) {
    return { at:s.flags.has(QUESTS[0].flag) ? 'landing' : 'yard',
      service:s.flags.has(QUESTS[2].flag),
      status:s.flags.has(QUESTS[2].flag) ? 'Service running' : s.flags.has(QUESTS[0].flag) ? 'Inspecting the open crossing' : 'Waiting at the workshop' };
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
        detail:open ? link.label : normal ? 'Walk the outside route' : link ? 'Favor required for this shortcut' : 'No direct connection. Follow the outside route.' };
    });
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
      return result(true,PLACES[s.at],route.shortcut ? `${route.detail}. You saved the outside walk.` : 'Outside route taken. Favors are optional.');
    }
    if (action.type === 'return') {
      if (count(s) < 3) return deny('Complete any three local favors for the guest badge.');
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
    if (s.at !== here) return deny(`Go to ${PLACES[here]} to ${work.label.toLowerCase()}.`);
    const finish = (id,title,message) => {
      const q = QUESTS.find(q => q.id === id);
      if (s.flags.has(q.flag)) return result(true,'Already complete','The mechanism still works. No duplicate favor or reward.');
      s.flags.add(q.flag);
      const badge = count(s) === 3 ? ' Three favors complete: guest badge return is now available.' : '';
      return result(true,title,message + badge,'reward');
    };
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
        return result(true,npc(s).status,`${count(s)} / 3 favors complete. ${npc(s).service ? 'Parcel shuttle service is available.' : 'Parcel service is waiting for the delivery.'} Completed world actions count even if you never tracked a request.`);
    }
  }
  function replay(actions, limit=actions.length) {
    if (!Array.isArray(actions) || actions.length > MAX_ACTIONS || !actions.every(validAction)) throw new Error('Invalid or oversized action tape.');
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
  function unpack(raw) {
    if (typeof raw !== 'string' || raw.length > 500000) throw new Error('Use a lab JSON file under 500 KB.');
    let d; try { d = JSON.parse(raw); } catch { throw new Error('This file is not valid JSON.'); }
    if (!d || d.prototype !== 'bon3dr.quest-lab' || d.schemaVersion !== 1) throw new Error('This is not a supported quest-lab tape. Campaign saves are not imported.');
    const r = replay(d.actions);
    if (JSON.stringify(snapshot(r.state)) !== JSON.stringify(d.state)) throw new Error('Tape and saved state disagree. Current play was preserved.');
    return { actions:d.actions.map(a=>({...a})),...r };
  }
  const m = to => ({type:'move',to}); const w = id => ({type:'work',id});
  const a = id => ({type:'accept',id}); const skip = id => ({type:'skip',id});
  const SCENARIOS = [
    {id:'ordered',name:'01 / Follow the requests',kind:'Ordered',description:'Track all favors. Repair, signal, deliver, then use your guest badge.',
      actions:[a('gate'),a('signal'),a('parcel'),m('cache'),w('gear'),m('mechanism'),w('fit'),w('prime'),m('ridge'),w('align'),w('parcel'),m('landing'),w('deliver'),{type:'return'}]},
    {id:'world-first',name:'02 / Work before words',kind:'Skipped request',description:'Repair without accepting. Meet the relocated caretaker, then track the already finished favor.',
      actions:[m('cache'),w('gear'),m('mechanism'),w('fit'),m('yard'),m('landing'),w('visit'),a('gate'),w('visit')]},
    {id:'skip-return',name:'03 / Leave it for later',kind:'Skipped favor + recovery',description:'Skip the gate. Take the outside route, try the unpowered signal, deliver first, and return to repair.',
      actions:[skip('gate'),m('mechanism'),m('ridge'),w('align'),w('parcel'),m('mechanism'),m('yard'),w('deliver'),m('cache'),w('gear'),m('mechanism'),w('fit'),w('prime'),m('ridge'),w('align'),{type:'return'}]},
  ];
  return {BUILD,MAX_ACTIONS,PLACES,QUESTS,EDGES,LINKS,WORK,SCENARIOS,fresh,count,npc,status,snapshot,travel,step,replay,pack,unpack,validAction};
})();
