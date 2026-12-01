import {stations, station, lines, line, edges, missions} from './atlas.mjs';

export function createState() {
  return {at:'dead', phase:'station', aboard:null, selected:null, known:[], visited:['dead'], inspected:[], opened:[], ridden:[], target:'wood', itinerary:[], recovery:null, mission:0, completed:[], trips:0, transfers:0, lastLine:null, log:['Welcome to Dead End. Read the station board to discover your first service.'], history:[]};
}
export function departures(s, at=s.at, all=false) {
  return edges.filter(e => (e.a===at || e.b===at) && (all || s.known.includes(e.line)) && (!line(e.line).shortcut || s.opened.includes(e.line))).map(e => {
    const l=line(e.line), to=e.a===at?e.b:e.a, direction=l.stops.indexOf(to)>l.stops.indexOf(at)?1:-1;
    return {...e, from:at, to, terminal:direction===1?l.stops.at(-1):l.stops[0], direction};
  });
}
export function pathTo(s, target=s.target, from=s.at, all=false) {
  if (!station(target) || !station(from)) return null;
  const queue=[{at:from, path:[], cost:0}], costs=new Map([[from,0]]);
  while(queue.length) {
    queue.sort((a,b)=>a.cost-b.cost);
    const p=queue.shift();
    if(p.at===target) return p.path;
    if(p.cost>costs.get(p.at)) continue;
    for(const d of departures(s,p.at,all)) {
      const cost=p.cost+d.cost;
      if(cost<(costs.get(d.to)??Infinity)) {costs.set(d.to,cost);queue.push({at:d.to,path:[...p.path,d],cost});}
    }
  }
  return null;
}
export function plan(s) {s.itinerary=pathTo(s) ?? [];}
function say(s,text) {s.log.unshift(text);s.log=s.log.slice(0,40);}
function complete(s) {
  const m=missions[s.mission];
  if(m && s.at===m.to && (!m.require||s.visited.includes(m.require)) && (!m.via||s.ridden.includes(m.via))) {
    s.completed.push(m.id);s.mission++;say(s,`Dispatch complete: ${m.title}.`);
    if(missions[s.mission]) s.target=missions[s.mission].to;
    else say(s,'Atlas loop complete. All services remain open for your own journeys.');
  }
}
export function nextInstruction(s) {
  if(s.phase==='riding') return `Next stop ${station(s.aboard.to).name}. Arrive, then alight or continue.`;
  if(s.phase==='arrived') return `Doors open at ${station(s.at).name}. Alight to inspect, transfer or open a shortcut.`;
  if(s.at===s.target) return `You are at ${station(s.target).name}. Choose another destination or follow the dispatch.`;
  const p=pathTo(s);
  if(!p) return 'No known route yet. Read this station board, then explore the named services to discover a connection.';
  const d=p[0];
  return `Take ${d.line} toward ${station(d.terminal).name}. Next stop: ${station(d.to).name}. ${p.length===1?'Alight there.':`Then ${p[1].line===d.line?'stay on '+d.line:'change to '+p[1].line} at ${station(d.to).name}.`}`;
}
export function act(s, action) {
  const before=s.phase;
  const reject=text=>({ok:false,message:text});
  if(action.type==='target') {
    if(!station(action.id)) return reject('Unknown destination.');
    if(s.phase!=='station') return reject('Alight before changing the destination.');
    s.target=action.id;s.recovery=null;plan(s);say(s,`Destination pinned: ${station(s.target).name}.`);
  } else if(action.type==='inspect') {
    if(s.phase!=='station') return reject('Alight to read the local board.');
    if(!s.inspected.includes(s.at)) s.inspected.push(s.at);
    const found=lines.filter(l=>l.stops.includes(s.at)&&!s.known.includes(l.id));
    s.known.push(...found.map(l=>l.id));plan(s);
    say(s,found.length?`Board read. Discovered ${found.map(l=>l.id+' '+l.name).join(', ')}. Destination signs are now on your map.`:'Board checked. Your route card is up to date.');
  } else if(action.type==='open') {
    const l=line(action.id);
    if(s.phase!=='station'||!l?.shortcut||!l.stops.includes(s.at)||!l.stops.every(id=>s.visited.includes(id))||!s.inspected.includes(s.at)||s.opened.includes(l.id)) return reject('Read the local board and visit both ends before opening this branch.');
    s.opened.push(l.id);if(!s.known.includes(l.id))s.known.push(l.id);plan(s);say(s,`${l.name} open in both directions. A new route home.`);
  } else if(action.type==='select') {
    if(s.phase!=='station') return reject('Alight before choosing a platform.');
    const d=departures(s).find(d=>d.id===action.id);
    if(!d) return reject('That departure is not available here.');
    s.selected=d.id;say(s,`Platform selected: ${d.line} toward ${station(d.terminal).name}; next ${station(d.to).name}.`);
  } else if(action.type==='board') {
    if(s.phase!=='station') return reject('Already aboard.');
    const d=departures(s).find(d=>d.id===s.selected);
    if(!d) return reject('Choose a departure sign first.');
    const p=pathTo(s), wrong=p?.length && p[0].id!==d.id;
    s.recovery=wrong?{origin:s.at,goal:s.target,wrongStop:d.to}:null;
    if(wrong)say(s,`This service differs from your route card. Next safe stop: ${station(d.to).name}. Alight there to replan; no fare or stamp loss.`);
    if(s.lastLine&&s.lastLine!==d.line)s.transfers++;
    s.lastLine=d.line;s.aboard=d;s.phase='riding';s.selected=null;say(s,`Aboard ${d.line}. Next ${station(d.to).name}; service toward ${station(d.terminal).name}.`);
  } else if(action.type==='arrive') {
    if(s.phase!=='riding') return reject('No journey in progress.');
    s.at=s.aboard.to;s.phase='arrived';s.trips++;
    s.history.push({from:s.aboard.from,to:s.at,line:s.aboard.line});
    if(!s.ridden.includes(s.aboard.line))s.ridden.push(s.aboard.line);
    say(s,`Doors open: ${station(s.at).name}. ${s.at===s.target?'Your destination. Alight here.':'Check the next-stop sign before continuing.'}`);
  } else if(action.type==='continue') {
    if(s.phase!=='arrived') return reject('Wait for an arrival.');
    const d=departures(s).find(d=>d.line===s.aboard.line&&d.direction===s.aboard.direction);
    if(!d)return reject('Terminus. Alight to choose the return service.');
    const p=pathTo(s);
    if(s.at===s.target||p?.length&&p[0].id!==d.id) {
      s.recovery={origin:s.at,goal:s.target,wrongStop:d.to};
      say(s,`Continuing past your route-card stop. Alight at ${station(d.to).name} to recover.`);
    }
    s.aboard=d;s.phase='riding';say(s,`Staying on ${d.line}. Next ${station(d.to).name}.`);
  } else if(action.type==='alight') {
    if(s.phase!=='arrived')return reject('Alight only when the doors are open.');
    s.phase='station';s.aboard=null;
    if(!s.visited.includes(s.at))s.visited.push(s.at);
    if(s.recovery?.goal===s.at)s.recovery=null;
    complete(s);plan(s);say(s,`On the concourse at ${station(s.at).name}. ${s.recovery?'Recovery available: keep your destination and replan from this station.':'Read the board for connections.'}`);
  } else if(action.type==='recover') {
    if(s.phase!=='station'||!s.recovery)return reject('Alight at the next safe stop first.');
    s.target=s.recovery.goal;s.recovery=null;plan(s);say(s,`Route recovered from ${station(s.at).name}. ${nextInstruction(s)}`);
  } else return reject('Unknown action.');
  return {ok:true,message:s.log[0],before,after:s.phase};
}
