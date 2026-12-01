import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {stations, lines, missions} from './src/atlas.mjs';
import {act, createState, departures, nextInstruction, pathTo} from './src/network.mjs';

const results = [];
const evidence = {scope:'synthetic transit network verification', generatedBy:'verify-network.mjs', tests:[], itineraries:{}};
const passed = (name, fn) => {
  try {
    const details = fn();
    results.push({name, ok:true});
    evidence.tests.push({name, ok:true, ...(details === undefined ? {} : {details})});
  } catch (error) {
    results.push({name, ok:false, error:error.message});
    evidence.tests.push({name, ok:false, error:error.message});
  }
};
const doAct = (s, type, fields={}) => {
  const result = act(s, {type, ...fields});
  assert.equal(result.ok, true, `${type} rejected: ${result.message}`);
  return result;
};
const rejectUnchanged = (s, type, fields={}) => {
  const before = structuredClone(s);
  const result = act(s, {type, ...fields});
  assert.equal(result.ok, false, `${type} should be rejected`);
  assert.deepEqual(s, before, `${type} changed state despite rejection`);
  return result.message;
};
const visitByPath = (s, destination, {capture=true,stopAt=[]}={}) => {
  assert.equal(s.phase, 'station', 'travel must start at a station');
  const historyStart=s.history.length;
  let route = pathTo(s, destination);
  if(!route && !s.inspected.includes(s.at)) {
    inspect(s);
    route=pathTo(s,destination);
  }
  while(!route) {
    const discoveryPoint=stations
      .filter(st=>st.id!==s.at&&!s.inspected.includes(st.id)&&lines.some(l=>l.stops.includes(st.id)&&!s.known.includes(l.id)))
      .map(st=>({id:st.id,path:pathTo(s,st.id)}))
      .filter(x=>x.path)
      .sort((a,b)=>a.path.length-b.path.length)[0];
    assert.ok(discoveryPoint, `No known route from ${s.at} to ${destination}, and no reachable unread service board`);
    visitByPath(s,discoveryPoint.id,{capture:false});
    inspect(s);
    route=pathTo(s,destination);
  }
  const routeSummary = route.map(d => ({from:d.from,to:d.to,line:d.line}));
  let index = 0;
  while(index < route.length) {
    const leg = route[index];
    assert.equal(s.at, leg.from, `route drift before ${leg.line} ${leg.from}-${leg.to}`);
    if(s.phase==='station') {
      doAct(s, 'select', {id:leg.id});
      doAct(s, 'board');
    } else {
      assert.equal(s.phase,'riding','continued journey should remain aboard');
      assert.equal(s.aboard.line,leg.line);
      assert.equal(s.aboard.to,leg.to);
    }
    doAct(s, 'arrive');
    index++;
    const next = route[index];
    if(next && !stopAt.includes(s.at) && next.from === s.at && next.line === s.aboard.line && next.direction === s.aboard.direction) {
      doAct(s, 'continue');
    } else {
      doAct(s, 'alight');
      if(stopAt.includes(s.at) && !s.inspected.includes(s.at)) inspect(s);
    }
  }
  assert.equal(s.at, destination, `route ended at ${s.at}, expected ${destination}`);
  if(capture) evidence.itineraries[destination] = {planned:routeSummary,actualHistory:s.history.slice(historyStart)};
  return routeSummary;
};
const inspect = s => doAct(s, 'inspect');
const knownNames = ids => ids.map(id => stations.find(x => x.id===id)?.name ?? id);

passed('default start and route discovery', () => {
  const s = createState();
  assert.equal(s.at, 'dead');
  assert.equal(s.phase, 'station');
  assert.deepEqual(s.visited, ['dead']);
  assert.equal(pathTo(s, 'wood'), null, 'unread service should not create a route');
  assert.match(nextInstruction(s), /No known route yet/);
  const before = departures(s);
  assert.equal(before.length, 0);
  inspect(s);
  assert.deepEqual(s.known, ['H']);
  assert.deepEqual(departures(s).map(d=>d.line), ['H']);
  return {start:s.at, discovered:s.known, initialMessage:'No known route until the board is read'};
});

passed('platform signs match the selected route', () => {
  const s = createState();
  inspect(s);
  const d = departures(s)[0];
  assert.equal(d.from, 'dead');
  assert.equal(d.to, 'necro');
  assert.equal(d.terminal, 'wood');
  doAct(s, 'select', {id:d.id});
  assert.match(s.log[0], /H toward Mourning Wood; next Necropolis/);
  doAct(s, 'board');
  assert.equal(s.aboard.line, d.line);
  assert.equal(s.aboard.from, d.from);
  assert.equal(s.aboard.to, d.to);
  assert.equal(s.aboard.terminal, d.terminal);
  assert.match(nextInstruction(s), /Next stop Necropolis/);
  doAct(s, 'arrive');
  assert.equal(s.at, 'necro');
  assert.match(s.log[0], /Doors open: Necropolis/);
  doAct(s, 'alight');
  return {sign:{line:d.line,from:d.from,next:d.to,terminal:d.terminal}, observedArrival:s.at};
});

passed('transfer, same-line continuation, and invalid actions', () => {
  const s = createState();
  inspect(s);
  visitByPath(s, 'wood', {capture:false});
  assert.ok(!s.visited.includes('necro'), 'same-line continuation should pass Necropolis without a stop stamp');
  inspect(s);
  visitByPath(s, 'scare', {capture:false});
  assert.ok(s.transfers >= 1, 'changing from H to C should count a transfer');
  assert.ok(s.history.some(x=>x.line==='H'&&x.from==='necro'&&x.to==='wood'));
  assert.ok(s.history.some(x=>x.line==='C'&&x.from==='necro'&&x.to==='scare'));
  const errors=[];
  errors.push(rejectUnchanged(s, 'target', {id:'not-a-station'}));
  errors.push(rejectUnchanged(s, 'board'));
  errors.push(rejectUnchanged(s, 'select', {id:'missing'}));
  errors.push(rejectUnchanged(s, 'arrive'));
  errors.push(rejectUnchanged(s, 'recover'));
  assert.equal(s.at, 'scare');
  return {transfers:s.transfers, history:s.history, rejected:errors.length};
});

passed('wrong-service recovery retains destination and stamps', () => {
  const s = createState();
  inspect(s);
  visitByPath(s, 'necro', {capture:false});
  inspect(s);
  doAct(s, 'target', {id:'wood'});
  const wrong = departures(s).find(d=>d.line==='C'&&d.to==='scare');
  assert.ok(wrong, 'Coast service toward Scareground should be known at Necropolis');
  doAct(s, 'select', {id:wrong.id});
  doAct(s, 'board');
  assert.equal(s.recovery.goal, 'wood');
  doAct(s, 'arrive');
  doAct(s, 'alight');
  assert.ok(s.visited.includes('scare'), 'alighting should retain the station stamp');
  const targetBefore = s.target;
  const stampsBefore = [...s.visited];
  doAct(s, 'recover');
  assert.equal(s.target, targetBefore);
  assert.deepEqual(s.visited, stampsBefore);
  assert.ok(pathTo(s, 'wood'));
  evidence.itineraries.wrongServiceRecovery = [{from:'necro',to:'scare',line:'C'}];
  return {at:s.at,target:s.target,visited:knownNames(s.visited),recoveredPath:pathTo(s).map(d=>d.to)};
});

passed('overshoot recovery retains target and accumulated stamps', () => {
  const s = createState();
  inspect(s);
  visitByPath(s, 'necro', {capture:false});
  inspect(s);
  doAct(s, 'target', {id:'scare'});
  const coast = departures(s).find(d=>d.line==='C'&&d.to==='scare');
  doAct(s, 'select', {id:coast.id});
  doAct(s, 'board');
  doAct(s, 'arrive');
  assert.equal(s.at, 'scare');
  doAct(s, 'continue');
  assert.equal(s.recovery.goal, 'scare');
  doAct(s, 'arrive');
  doAct(s, 'alight');
  assert.ok(s.visited.includes('sea'));
  const targetBefore = s.target;
  const stampsBefore = [...s.visited];
  doAct(s, 'recover');
  assert.equal(s.target, targetBefore);
  assert.deepEqual(s.visited, stampsBefore);
  assert.ok(pathTo(s, 'scare'));
  evidence.itineraries.overshootRecovery = [
    {from:'necro',to:'scare',line:'C'}, {from:'scare',to:'sea',line:'C'}
  ];
  return {at:s.at,target:s.target,visited:knownNames(s.visited),recoveredPath:pathTo(s).map(d=>d.to)};
});

passed('shortcut stays locked until both ends are visited and the local board is read', () => {
  const s = createState();
  assert.match(rejectUnchanged(s, 'open', {id:'K1'}), /visit both ends/);
  inspect(s);
  visitByPath(s, 'wood', {capture:false});
  assert.ok(s.visited.includes('wood'));
  assert.match(rejectUnchanged(s, 'open', {id:'K1'}), /visit both ends/);
  inspect(s);
  assert.match(rejectUnchanged(s, 'open', {id:'K1'}), /visit both ends/);
  visitByPath(s, 'scare', {capture:false});
  assert.ok(s.visited.includes('scare'));
  assert.match(rejectUnchanged(s, 'open', {id:'K1'}), /visit both ends/);
  inspect(s);
  doAct(s, 'open', {id:'K1'});
  assert.ok(s.opened.includes('K1'));
  return {openedAt:s.at, visited:['wood','scare'], inspectedAt:s.inspected.includes('scare')};
});

passed('complete the seven-dispatch loop with ordinary station actions', () => {
  const s = createState();
  inspect(s);
  const dispatchRoutes=[];
  while(s.mission < missions.length) {
    const mission=missions[s.mission];
    if(s.mission===2 && !s.opened.includes('K1')) {
      assert.ok(s.visited.includes('wood')&&s.visited.includes('scare'));
      if(!s.inspected.includes(s.at)) inspect(s);
      doAct(s, 'open', {id:'K1'});
    }
    if(s.at!==mission.to) {
      const stopAt=mission.id==='sky'?['heights']:mission.id==='kitchen'?['industry']:mission.id==='sand'?['sea']:[];
      dispatchRoutes.push({mission:mission.id,route:visitByPath(s, mission.to,{stopAt})});
    }
    else assert.equal(s.phase, 'station');
    if(mission.id==='canopy') assert.ok(s.ridden.includes('K1'), 'dispatch 03 requires a real K1 journey');
    if(mission.id==='sand') {
      assert.ok(s.visited.includes('sea'), 'coastal dispatch requires a Dead Sea Resort stamp');
    }
    if(s.mission < missions.length) {
      assert.equal(s.completed.at(-1), mission.id, `${mission.id} did not complete at ${mission.to}`);
    }
  }
  assert.deepEqual(s.completed, missions.map(m=>m.id));
  assert.equal(s.mission, 7);
  assert.equal(s.target, 'dead');
  assert.ok(s.visited.includes('dead'));
  assert.ok(s.visited.includes('sea'));
  assert.ok(s.ridden.includes('K1'));
  assert.ok(s.ridden.includes('A'));
  assert.ok(s.ridden.includes('F'));
  assert.ok(s.ridden.includes('C'));
  assert.ok(pathTo(s, 'dead'), 'home should remain reachable after dispatch completion');
  evidence.itineraries.dispatchLoop={missions:dispatchRoutes,actualHistory:[...s.history]};
  return {completed:s.completed,visited:knownNames(s.visited),servicesRidden:s.ridden,trips:s.trips,transfers:s.transfers};
});

passed('all atlas destinations are reachable and each shortcut reduces legs in both directions', () => {
  const s = createState();
  inspect(s);
  for(const destination of ['wood','scare','beyond','appetit','nile','sea','dead']) {
    if(s.at!==destination) visitByPath(s,destination,{capture:false});
    if(!s.inspected.includes(s.at)) inspect(s);
  }
  // Reach industry and heights through their regular services, then survey their boards.
  for(const destination of ['industry','heights','appetit','nile']) {
    if(s.at!==destination) visitByPath(s,destination,{capture:false});
    if(!s.inspected.includes(s.at)) inspect(s);
  }
  assert.equal(stations.length,10,'the nine atlas destinations plus Dead End should be represented');
  const targets=stations.map(x=>x.id);
  for(const target of targets) assert.ok(pathTo(s,target), `No route to ${target} after ordinary discovery`);
  const branchCases=[
    {id:'K1',ends:['wood','scare']},
    {id:'K2',ends:['nile','appetit']},
    {id:'K3',ends:['industry','heights']}
  ];
  const shortcutEvidence=[];
  for(const branch of branchCases) {
    for(const endpoint of branch.ends) {
      if(s.at!==endpoint) visitByPath(s,endpoint,{capture:false});
      if(!s.inspected.includes(endpoint)) inspect(s);
    }
    const [a,b]=branch.ends;
    const without=structuredClone(s);
    without.opened=without.opened.filter(id=>id!==branch.id);
    without.known=without.known.filter(id=>id!==branch.id);
    const beforeAB=pathTo(without,b,a);
    const beforeBA=pathTo(without,a,b);
    assert.ok(beforeAB&&beforeBA, `${branch.id} should have a main-line route in both directions`);
    assert.ok(s.visited.includes(a)&&s.visited.includes(b));
    if(!s.inspected.includes(s.at)) inspect(s);
    doAct(s,'open',{id:branch.id});
    const afterAB=pathTo(s,b,a);
    const afterBA=pathTo(s,a,b);
    assert.ok(afterAB&&afterBA, `${branch.id} should open in both directions`);
    assert.ok(afterAB.length<beforeAB.length,`${branch.id} should reduce forward station legs`);
    assert.ok(afterBA.length<beforeBA.length,`${branch.id} should reduce reverse station legs`);
    assert.equal(afterAB.length,1,`${branch.id} forward shortcut should use one station leg`);
    assert.equal(afterBA.length,1,`${branch.id} reverse shortcut should use one station leg`);
    assert.ok(afterAB.every(d=>d.line===branch.id));
    assert.ok(afterBA.every(d=>d.line===branch.id));
    shortcutEvidence.push({line:branch.id,from:knownNames([a])[0],to:knownNames([b])[0],beforeForward:beforeAB.length,afterForward:afterAB.length,beforeReverse:beforeBA.length,afterReverse:afterBA.length});
    evidence.itineraries[`${branch.id}_forward`]=afterAB.map(d=>({from:d.from,to:d.to,line:d.line}));
    evidence.itineraries[`${branch.id}_reverse`]=afterBA.map(d=>({from:d.from,to:d.to,line:d.line}));
  }
  return {reachable:knownNames(targets),shortcuts:shortcutEvidence};
});

evidence.summary={passed:results.filter(x=>x.ok).length,failed:results.filter(x=>!x.ok).length,results};
await writeFile(new URL('./evidence/network-results.json', import.meta.url), `${JSON.stringify(evidence,null,2)}\n`);
for(const result of results) console.log(`${result.ok?'PASS':'FAIL'} ${result.name}${result.error?`: ${result.error}`:''}`);
console.log(`Network verification: ${evidence.summary.passed} passed, ${evidence.summary.failed} failed.`);
if(evidence.summary.failed) process.exitCode=1;
