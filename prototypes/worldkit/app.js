/* Worldkit is an isolated authoring tool. Nothing here calls a game loader. */
(() => {
  'use strict';
  const C = globalThis.WorldkitCore;
  const A = globalThis.WorldkitAuthoring;
  const VERSION = '0.2.0';
  const samples = globalThis.WorldkitSamples || [];
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clone = value => JSON.parse(JSON.stringify(value));
  const list = text => text.split(',').map(s => s.trim()).filter(Boolean);
  const uniq = arr => [...new Set(arr)];
  const DRAFT_KEY = 'bon3d.worldkit.candidate.v1';
  const initialSample = Math.max(0,samples.findIndex(s=>s.file==='opening-act.json'));
  let model = clone(samples[initialSample]?.layout || C.newLayout());
  let selected = null, tool = 'select', routeFrom = null, dirty = false;
  let past = [], future = [], drag = null, report;
  let currentLabel = 'Opened '+model.name;
  let pinned = {model:clone(model),label:currentLabel};
  let customPrefabs = [], comparison = null;
  const PREFAB_KEY = 'bon3d.worldkit.prefabs.v1';
  let view = {x:0, y:0, zoom:5, plane:'xz'};
  const map = $('map');
  function status(message, error = false) { $('status').textContent = message; $('status').className = error ? 'error' : ''; }
  function snapshot() { return {model:clone(model),selected:clone(selected),label:currentLabel}; }
  function remember(before) { past.push(before); if (past.length > 80) past.shift(); future = []; dirty = true; }
  function change(fn, message) {
    const before = snapshot();
    try { fn(); C.parse(JSON.stringify(model)); }
    catch (error) { model = before.model; selected = before.selected; render(); status(error.message, true); return false; }
    if (JSON.stringify(before.model) !== JSON.stringify(model)) { remember(before); currentLabel=message||'Document edit'; }
    render(); if (message) status(message); return true;
  }
  function history(direction) {
    const source = direction === 'undo' ? past : future;
    const dest = direction === 'undo' ? future : past;
    if (!source.length) return;
    dest.push(snapshot()); const previous = source.pop(); model = previous.model; selected = previous.selected;
    currentLabel=previous.label;
    dirty = true; routeFrom = null; render(); status(direction === 'undo' ? 'Undid last edit.' : 'Redid last edit.');
  }
  function replace(next, message) {
    if (dirty && !globalThis.confirm('Replace the current draft? Export or save it first if you need to keep a copy. Undo can recover this replacement during this session.')) return false;
    remember(snapshot()); model = clone(next); selected = null; routeFrom = null; dirty = false;
    currentLabel=message;
    setTool('select'); fit(); render(); status(message); return true;
  }
  function idFor(prefix, items) { let i=1; while (items.some(n => n.id === prefix + i)) i++; return prefix + i; }
  function selectedObject() { return selected ? model[selected.type === 'node' ? 'nodes' : 'routes'][selected.index] : null; }
  function options(items, value, caption = '') {
    const entries = items.map(n => ({id:n.id, label:n.label || n.id}));
    if (value && !entries.some(n => n.id === value)) entries.unshift({id:value,label:'MISSING: ' + value});
    return (caption ? '<option value="">' + esc(caption) + '</option>' : '') + entries.map(n => '<option value="' + esc(n.id) + '"' + (n.id === value ? ' selected' : '') + '>' + esc(n.label) + ' [' + esc(n.id) + ']</option>').join('');
  }
  function select(type, index, center = false) {
    selected = {type,index};
    if (center) { const obj = selectedObject(); focusPoints(type==='node'?[obj]:locationPoints(obj)); }
    renderOutline(); renderInspector(); draw();
  }
  function setTool(next) {
    tool = next; routeFrom = null;
    for (const name of ['select','node','route']) $('tool-' + name).setAttribute('aria-pressed', String(tool === name));
    draw();
  }
  function plane(p) { return {x:p.x,y:view.plane === 'xz' ? p.z : -p.y}; }
  function dimensions() { const r=map.getBoundingClientRect(); return {w:Math.max(1,r.width),h:Math.max(1,r.height)}; }
  function screen(p) { const {w,h}=dimensions(); const q=plane(p); return {x:(q.x-view.x)*view.zoom+w/2,y:(q.y-view.y)*view.zoom+h/2}; }
  function unproject(x,y) { const {w,h}=dimensions(); return {x:(x-w/2)/view.zoom+view.x,y:(y-h/2)/view.zoom+view.y}; }
  function mouse(event) { const r=map.getBoundingClientRect(); return {x:event.clientX-r.left,y:event.clientY-r.top}; }
  function grid() { const n=Number($('snap').value); return Number.isFinite(n) && n>=0.1 && n<=100 ? n : 1; }
  const rounded = v => Math.round(v*1000)/1000;
  function snapped(n) { return rounded(Math.round(n/grid())*grid()); }
  function assignPlane(obj,p) { obj.x=snapped(p.x); if(view.plane==='xz') obj.z=snapped(p.y); else obj.y=snapped(-p.y); }
  function fit() {
    const points=[...model.nodes,...model.routes.flatMap(r=>r.via)].map(plane);
    const {w,h}=dimensions();
    if(!points.length){view.x=0;view.y=0;view.zoom=5;draw();return;}
    const xs=points.map(p=>p.x), ys=points.map(p=>p.y);
    const minX=Math.min(...xs),maxX=Math.max(...xs),minY=Math.min(...ys),maxY=Math.max(...ys);
    view.x=(minX+maxX)/2;view.y=(minY+maxY)/2;
    view.zoom=Math.max(0.05,Math.min(30,(w-160)/Math.max(20,maxX-minX),(h-130)/Math.max(20,maxY-minY)));
    draw();
  }
  function routePoints(route) {
    const a=model.nodes.find(n=>n.id===route.from),b=model.nodes.find(n=>n.id===route.to);
    return a&&b ? [a,...route.via,b] : [];
  }
  function locationPoints(route) {
    return [model.nodes.find(n=>n.id===route.from),...route.via,model.nodes.find(n=>n.id===route.to)].filter(Boolean);
  }
  function focusPoints(points) {
    if(!points.length)return;
    const p=points.map(plane),xs=p.map(v=>v.x),ys=p.map(v=>v.y),{w,h}=dimensions();
    view.x=(Math.min(...xs)+Math.max(...xs))/2;view.y=(Math.min(...ys)+Math.max(...ys))/2;
    view.zoom=Math.max(.05,Math.min(12,(w-140)/Math.max(30,Math.max(...xs)-Math.min(...xs)),(h-120)/Math.max(30,Math.max(...ys)-Math.min(...ys))));
  }
  function issueLocation(issue) {
    let entityType=issue.entityType,entityId=issue.entityId;
    if(entityType==='layout'){
      const route=model.routes.find(r=>r.requires.includes(entityId));
      if(route){entityType='route';entityId=route.id;}
    }
    const index=(entityType==='node'?model.nodes:entityType==='route'?model.routes:[]).findIndex(o=>o.id===entityId);
    const obj=index>=0?(entityType==='node'?model.nodes:model.routes)[index]:null;
    const points=!obj?[]:entityType==='node'?[obj]:locationPoints(obj);
    const anchor=points.length?points.reduce((sum,p)=>({x:sum.x+p.x/points.length,y:sum.y+p.y/points.length,z:sum.z+p.z/points.length}),{x:0,y:0,z:0}):null;
    return {entityType,entityId,index,points,anchor,text:anchor?'X '+rounded(anchor.x)+' / Y '+rounded(anchor.y)+' / Z '+rounded(anchor.z):'No spatial reference'};
  }
  function matchesIssue(issue) {
    const mode=$('issue-filter').value;
    return mode==='all'||mode==='errors'&&issue.severity==='error'||mode==='checkpoints'&&issue.code==='UNREACHABLE_CHECKPOINT'||mode==='gates'&&(issue.entityType==='route'||issue.code.startsWith('CAPABILITY_'));
  }
  function locateIssue(index) {
    const issue=report.issues[index];if(!issue)return;
    const location=issueLocation(issue);
    if(location.index>=0)select(location.entityType,location.index);
    focusPoints(location.points);draw();
    if(!location.points.length)$('layout-start').focus();
    status('I'+String(index+1).padStart(2,'0')+' | '+location.text+' | '+issue.message,issue.severity==='error');
  }
  function routeLength(route) { const p=routePoints(route); return p.slice(1).reduce((sum,b,i)=>sum+Math.hypot(b.x-p[i].x,b.y-p[i].y,b.z-p[i].z),0); }
  function draw() {
    if (!C) return;
    const {w,h}=dimensions(); map.setAttribute('viewBox',`0 0 ${w} ${h}`);
    const reachable=new Set(report?.reachable || []), blocked=new Set(report?.blocked || []);
    const spacing=Math.pow(10,Math.ceil(Math.log10(45/view.zoom)));
    const left=view.x-w/2/view.zoom,top=view.y-h/2/view.zoom;
    let svg='<defs><marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="context-stroke"/></marker></defs>';
    for(let x=Math.ceil(left/spacing)*spacing;x<left+w/view.zoom;x+=spacing){const sx=(x-view.x)*view.zoom+w/2;svg+=`<path d="M${sx} 0V${h}" stroke="#263e49" stroke-width="${Math.abs(x)<.001?1.5:.6}"/><text x="${sx+4}" y="${h-36}" class="grid-label">${rounded(x)}</text>`;}
    for(let y=Math.ceil(top/spacing)*spacing;y<top+h/view.zoom;y+=spacing){const sy=(y-view.y)*view.zoom+h/2;svg+=`<path d="M0 ${sy}H${w}" stroke="#263e49" stroke-width="${Math.abs(y)<.001?1.5:.6}"/><text x="4" y="${sy-4}" class="grid-label">${rounded(view.plane==='xz'?y:-y)}</text>`;}
    model.routes.forEach((route,index)=>{
      const pts=routePoints(route).map(screen);if(pts.length<2)return;
      const active=selected?.type==='route'&&selected.index===index;
      const error=report?.issues.some(i=>i.entityType==='route'&&i.entityId===route.id&&i.severity==='error');
      const color=active?'#9bc7ff':error?'#ff9294':blocked.has(route.id)?'#bc7b70':route.requires.length?'#f7c577':'#73999e';
      const path=pts.map((p,i)=>`${i?'L':'M'}${p.x} ${p.y}`).join(' ');
      svg+=`<path d="${path}" fill="none" stroke="${color}" stroke-width="${active?4:2.5}" ${route.requires.length?'stroke-dasharray="7 5"':''} marker-end="url(#arrow)" ${route.bidirectional?'marker-start="url(#arrow)"':''}/><path d="${path}" data-route="${index}" class="hit-route"/>`;
      if(active||route.requires.length&&($('labels').value==='all'||$('labels').value==='smart'&&view.zoom>=3)){const p=pts[Math.floor((pts.length-1)/2)],q=pts[Math.ceil((pts.length-1)/2)];svg+=`<text x="${(p.x+q.x)/2+7}" y="${(p.y+q.y)/2-8}" class="route-tag">${esc(active?route.id:route.requires.join(' + '))}</text>`;}
    });
    model.nodes.forEach((node,index)=>{
      const p=screen(node),active=selected?.type==='node'&&selected.index===index,isStart=node.id===model.start;
      const color=active?'#9bc7ff':reachable.has(node.id)?'#7de0b6':'#ff9294';
      const shape=node.kind==='checkpoint'?`<rect x="-9" y="-9" width="18" height="18" rx="4" class="node-shape" fill="#172c32" stroke="${color}"/>`:node.kind==='landmark'?`<path d="M0 -11L11 0L0 11L-11 0Z" class="node-shape" fill="#172c32" stroke="${color}"/>`:`<circle r="7" class="node-shape" fill="#172c32" stroke="${color}"/>`;
      const showLabel=active||isStart||$('labels').value==='all'||$('labels').value==='smart'&&(view.zoom>=3||node.kind==='landmark');
      svg+=`<g transform="translate(${p.x},${p.y})" data-node="${index}" class="map-node"><title>${esc(node.label+' ['+node.id+']')}</title><circle r="18" fill="transparent"/>${isStart?'<circle r="15" fill="none" stroke="#7de0b6" stroke-dasharray="3 3"/>':''}${shape}${routeFrom===index?'<circle r="20" fill="none" stroke="#9bc7ff"/>':''}${showLabel?`<text x="15" y="-5" class="map-label">${esc(node.label)}${isStart?' [START]':''}</text><text x="15" y="10" class="map-id">${esc(node.id)}${node.grants.length?' | +'+esc(node.grants.join(', ')):''}</text>`:''}</g>`;
    });
    if(selected?.type==='route'){const route=selectedObject();route?.via.forEach((p,i)=>{const q=screen(p);svg+=`<rect x="${q.x-6}" y="${q.y-6}" width="12" height="12" fill="#9bc7ff" stroke="#101b22" data-bend="${i}" class="bend"/>`;});}
    if($('show-pins').checked&&report){
      const groups=new Map();
      report.issues.forEach((issue,index)=>{if(!matchesIssue(issue))return;const loc=issueLocation(issue);if(!loc.anchor)return;const key=loc.entityType+':'+loc.entityId;const group=groups.get(key);if(group)group.indices.push(index);else groups.set(key,{loc,indices:[index]});});
      for(const {loc,indices} of groups.values()){const p=screen(loc.anchor),id='I'+String(indices[0]+1).padStart(2,'0'),text=id+(indices.length>1?' +'+(indices.length-1):'');svg+=`<g transform="translate(${p.x},${p.y-26})" data-issue-pin="${indices[0]}" class="issue-pin"><title>${esc(indices.map(i=>'I'+String(i+1).padStart(2,'0')+': '+report.issues[i].message).join('\n'))}</title><path d="M0 17V26" stroke="#ff9294"/><rect x="-24" y="-7" rx="4" width="${indices.length>1?64:48}" height="23" fill="#5b303b" stroke="#ff9294"/><text x="-18" y="9" fill="#fff" font-size="11">${esc(text)}</text></g>`;}
    }
    map.innerHTML=svg;
    $('map-hint').textContent=tool==='node'?'Click empty map to place a checkpoint. Or use Add at view center in the inspector.':tool==='route'?(routeFrom===null?'Choose a source node, then a destination. Or use the route form.':'Source: '+model.nodes[routeFrom]?.label+'. Choose destination; Escape cancels.'):'Drag nodes or bend handles. Drag empty space to pan. Wheel to zoom. '+(view.plane==='xz'?'X right / Z down':'X right / Y up')+'.';
  }
  function renderOutline() {
    const q=$('search').value.toLowerCase(), reach=new Set(report.reachable);
    const buttons=[];
    for(const [type,items] of [['node',model.nodes],['route',model.routes]]) items.forEach((o,index)=>{
      if(![o.id,o.label,o.from,o.to].join(' ').toLowerCase().includes(q))return;
      buttons.push(`<button data-type="${type}" data-index="${index}" class="${selected?.type===type&&selected.index===index?'active':''}" aria-pressed="${selected?.type===type&&selected.index===index}"><span class="dot ${type==='route'?'route':reach.has(o.id)?'':'bad'}"></span><span>${esc(o.label||o.id)}<br><span class="hint">${esc(type==='node'?o.kind:o.from+' to '+o.to)}</span></span></button>`);
    });
    $('outline').innerHTML=buttons.join('')||'<p class="empty">No matching objects.</p>';
    $('object-count').textContent=model.nodes.length+' / '+model.routes.length;
  }
  function renderIssues() {
    const errors=report.issues.filter(i=>i.severity==='error').length,warnings=report.issues.length-errors;
    $('validation-badge').textContent=!report.complete?'INCONCLUSIVE':errors?errors+' ERRORS':warnings?warnings+' WARNINGS':'GRAPH CLEAR';
    $('validation-badge').style.color=errors?'var(--red)':warnings?'var(--amber)':'var(--mint)';
    $('validation-summary').textContent=`${report.reachable.length} / ${model.nodes.length} nodes reached. ${errors} errors, ${warnings} warnings. `+(report.complete?'Grants are evaluated along possible walks.':'Analysis incomplete: all other nodes are UNKNOWN, not proven unreachable.');
    document.querySelector('.swatch.unreachable').parentElement.lastChild.textContent=report.complete?'Unreachable':'Unknown';
    const rows=report.issues.map((issue,index)=>({issue,index})).filter(({issue})=>matchesIssue(issue));
    $('issues').innerHTML=rows.length?rows.map(({issue,index})=>`<button class="issue ${esc(issue.severity)}" data-issue="${index}"><span class="severity">I${String(index+1).padStart(2,'0')}<br>${esc(issue.severity.toUpperCase())}</span><span><strong>${esc(issue.code)}${issue.entityId?' / '+esc(issue.entityId):''}</strong>${esc(issue.message)}<small class="issue-location">${esc(issueLocation(issue).text)} | Click to frame</small></span></button>`).join(''):'<p class="hint">'+(report.issues.length?'No findings match this filter.':'No graph errors found. Select a checkpoint to inspect its route witness. Physical playability remains unverified.')+'</p>';
  }
  function field(id,label,value,type='text') { return `<label>${label}<input id="${id}" type="${type}" value="${esc(value)}" ${type==='number'?'step="0.1"':''}></label>`; }
  function renderInspector() {
    const box=$('inspector'),obj=selectedObject();
    $('capture-route').disabled=selected?.type!=='route';
    if(!obj){
      selected=null;
      box.innerHTML='<h3>Build a route</h3><p class="empty">Select any checkpoint, waypoint or route to edit. A dashed route requires permanent capabilities. Red nodes cannot be reached from the start.</p><button id="add-center" class="primary full">Add checkpoint at view center</button><hr><h2>CONNECT NODES</h2><label>From<select id="create-from">'+options(model.nodes,model.start)+'</select></label><label>To<select id="create-to">'+options(model.nodes,model.nodes[1]?.id||model.start)+'</select></label><button id="create-route" class="full">Create route</button><hr><p class="notes">Every layout is candidate data. Use the validation panel to inspect incomplete gates and isolated checkpoints before export.</p>';
      $('add-center').onclick=()=>addNode({x:view.x,y:view.y});
      $('create-route').onclick=()=>addRoute($('create-from').value,$('create-to').value);
      return;
    }
    const type=selected.type;
    let html=`<h3>${esc(type==='node'?obj.label:obj.id)}</h3><p class="meta">${esc(type==='node'?obj.kind:obj.kind+' route')} / ${esc(obj.id)}</p>${field('edit-id','ID (references update when renamed)',obj.id)}`;
    if(type==='node') {
      const reached=report.reachable.includes(obj.id);
      html+=`<p class="state ${reached?'':'bad'}">${reached?'Reachable in declared graph':report.complete?'Not reachable from the start':'Reachability unknown: analysis incomplete'}</p>${field('edit-label','Label',obj.label)}<label>Kind<select id="edit-kind">${['checkpoint','waypoint','landmark'].map(k=>`<option ${obj.kind===k?'selected':''}>${k}</option>`).join('')}</select></label><div class="row">${field('edit-x','X',obj.x,'number')}${field('edit-y','Y (height)',obj.y,'number')}${field('edit-z','Z',obj.z,'number')}</div>${field('edit-grants','Grants (comma separated)',obj.grants.join(', '))}<button id="apply-object" class="primary full">Apply node</button><button id="set-start" class="full">Use as start</button><button id="connect-node" class="full">Connect from this node</button><button id="duplicate-node" class="full">Duplicate node</button>`;
      const witness=report.paths?.[obj.id];
      html+='<hr><h2>ROUTE WITNESS</h2><p class="meta">'+esc(witness?JSON.stringify(witness):reached?'Start node or witness unavailable.':report.complete?'No valid walk found with these gates.':'Search incomplete. No reachability conclusion.')+'</p>';
      html+='<button id="remove-object" class="danger full">Remove node and connected routes</button>';
    }else{
      html+=`<label>From<select id="edit-from">${options(model.nodes,obj.from)}</select></label><label>To<select id="edit-to">${options(model.nodes,obj.to)}</select></label><label>Travel kind<select id="edit-kind">${['walk','roll','jump','glide','rail','door'].map(k=>`<option ${obj.kind===k?'selected':''}>${k}</option>`).join('')}</select></label><label class="check"><input id="edit-bidi" type="checkbox" ${obj.bidirectional?'checked':''}>Bidirectional</label>${field('edit-requires','Gate requires ALL (comma separated)',obj.requires.join(', '))}<label>Bends: one X, Y, Z per line<textarea id="edit-via" rows="4" spellcheck="false">${esc(obj.via.map(p=>[p.x,p.y,p.z].join(', ')).join('\n'))}</textarea></label><p class="hint">${routeLength(obj).toFixed(1)} units along declared path. Distance is descriptive, not a movement limit.</p><button id="apply-object" class="primary full">Apply route</button><button id="add-bend" class="full">Add midpoint bend</button><button id="reverse-route" class="full">Reverse route</button><button id="remove-object" class="danger full">Remove route</button>`;
    }
    box.innerHTML=html;
    $('apply-object').onclick=applyObject;
    $('remove-object').onclick=()=>{
      if(!globalThis.confirm(type==='node'?'Remove this node and its connected routes? Undo restores them.':'Remove this route? Undo restores it.'))return;
      change(()=>{if(type==='node'){model.nodes.splice(selected.index,1);model.routes=model.routes.filter(r=>r.from!==obj.id&&r.to!==obj.id);}else model.routes.splice(selected.index,1);selected=null;},'Removed '+type+'. Undo is available.');
    };
    if(type==='node'){
      $('set-start').onclick=()=>change(()=>{model.start=obj.id;},'Start set to '+obj.label+'.');
      $('connect-node').onclick=()=>{setTool('route');routeFrom=selected.index;draw();status('Select a destination node.');};
      $('duplicate-node').onclick=()=>change(()=>{const n={...clone(obj),id:idFor('node_',model.nodes),label:obj.label+' copy',x:rounded(obj.x+grid()*3),z:rounded(obj.z+grid()*3)};model.nodes.push(n);selected={type:'node',index:model.nodes.length-1};},'Duplicated node. It needs a route connection.');
    }else{
      $('add-bend').onclick=()=>change(()=>{const p=routePoints(obj);if(p.length<2)throw new Error('Repair route endpoints before adding a bend.');const a=p[p.length-2],b=p[p.length-1];obj.via.push({x:rounded((a.x+b.x)/2),y:rounded((a.y+b.y)/2),z:rounded((a.z+b.z)/2)});},'Added a bend. Drag its square handle or edit coordinates.');
      $('reverse-route').onclick=()=>change(()=>{[obj.from,obj.to]=[obj.to,obj.from];obj.via.reverse();},'Reversed route endpoints and bends.');
    }
  }
  function applyObject() {
    const obj=selectedObject(),type=selected.type;
    const id=$('edit-id').value.trim();
    const items=type==='node'?model.nodes:model.routes;
    if(!id){status('Enter an ID.',true);return;}
    if(id!==obj.id&&items.some(n=>n.id===id)){status('That ID is already in use.',true);return;}
    let patch;
    if(type==='node'){
      const values=['x','y','z'].map(k=>$('edit-'+k).value.trim());
      if(values.some(s=>!s||!Number.isFinite(Number(s)))){status('Coordinates must be finite numbers.',true);return;}
      patch={id,label:$('edit-label').value,kind:$('edit-kind').value,x:Number(values[0]),y:Number(values[1]),z:Number(values[2]),grants:uniq(list($('edit-grants').value))};
    }else{
      let via=[];
      try {via=$('edit-via').value.split('\n').map(s=>s.trim()).filter(Boolean).map((line,i)=>{const parts=line.split(',').map(s=>s.trim());if(parts.length!==3||parts.some(p=>!p||!Number.isFinite(Number(p))))throw new Error('Bend line '+(i+1)+' needs three finite numbers: X, Y, Z.');const [x,y,z]=parts.map(Number);return {x,y,z};});}
      catch(error){status(error.message,true);return;}
      patch={id,from:$('edit-from').value,to:$('edit-to').value,kind:$('edit-kind').value,bidirectional:$('edit-bidi').checked,requires:uniq(list($('edit-requires').value)),via};
    }
    const ambiguousRename=type==='node'&&id!==obj.id&&model.nodes.filter(n=>n.id===obj.id).length>1;
    change(()=>{
      if(type==='node'&&id!==obj.id&&!ambiguousRename){const old=obj.id;model.routes.forEach(r=>{if(r.from===old)r.from=id;if(r.to===old)r.to=id;});if(model.start===old)model.start=id;}
      Object.assign(obj,patch);
    },ambiguousRename?'Renamed duplicate ID. Existing references stay with the other node; connect this node explicitly.':'Applied '+type+' changes; validation updated.');
  }
  function addNode(p) {
    change(()=>{const n={id:idFor('cp_',model.nodes),label:'New checkpoint',kind:'checkpoint',x:0,y:0,z:0,grants:[]};assignPlane(n,p);model.nodes.push(n);selected={type:'node',index:model.nodes.length-1};if(model.nodes.length===1)model.start=n.id;},'Added checkpoint. Connect a route to make it reachable.');
    setTool('select');
  }
  function addRoute(from,to) {
    if(!from||!to){status('Choose two existing nodes.',true);return;}
    if(from===to){status('Choose a different destination node.',true);return;}
    change(()=>{model.routes.push({id:idFor('route_',model.routes),from,to,bidirectional:true,kind:'walk',requires:[],via:[]});selected={type:'route',index:model.routes.length-1};},'Connected nodes. Edit direction and gate requirements in the inspector.');
    setTool('select');
  }
  function library() { return [...A.templates(),...customPrefabs]; }
  function activePrefab() { return library().find(p=>p.id===$('prefab-select').value); }
  function renderPrefabs() {
    const id=$('prefab-select').value,anchor=$('prefab-anchor').value;
    $('prefab-select').innerHTML=library().map(p=>`<option value="${esc(p.id)}" ${p.id===id?'selected':''}>${esc(p.name)}${customPrefabs.some(c=>c.id===p.id)?' [custom]':''}</option>`).join('');
    $('prefab-anchor').innerHTML='<option value="">No automatic connection</option>'+options(model.nodes,anchor);
    $('prefab-note').textContent=activePrefab()?.description||'';
  }
  function addPrefab(prefab) {
    if(library().some(p=>p.id===prefab.id))throw new Error('Prefab ID already exists. Use a different ID when capturing, or rename the local prefab JSON ID before opening.');
    customPrefabs.push(clone(prefab));renderPrefabs();$('prefab-select').value=prefab.id;$('prefab-note').textContent=prefab.description;
  }
  function historyBase() {
    const value=$('history-source').value;
    return value.startsWith('past:')?past[Number(value.slice(5))]||pinned:pinned;
  }
  function renderHistory() {
    const choice=$('history-source').value;
    $('history-source').innerHTML=`<option value="pinned">Pinned: ${esc(pinned.label)}</option>`+past.map((state,index)=>`<option value="past:${index}" ${choice==='past:'+index?'selected':''}>${index+1}. ${esc(state.label)}</option>`).reverse().join('');
    const base=historyBase();
    try{
      const diff=A.compare(base.model,model),beforeValidation=C.validate(base.model);
      comparison={format:'bon3d-worldkit-comparison',version:1,toolVersion:VERSION,baselineLabel:base.label,currentLabel,before:JSON.parse(C.canonical(base.model)),after:JSON.parse(C.canonical(model)),comparison:diff,validation:{before:beforeValidation,after:report}};
      const summary=diff.summary;
      $('history-summary').textContent=`${summary.added} added, ${summary.removed} removed, ${summary.changed} changed. Reachable nodes: ${beforeValidation.reachable.length} to ${report.reachable.length}. Findings: ${beforeValidation.issues.length} to ${report.issues.length}. ${past.length} undo states retained.`;
      const value=v=>v===null?'(absent)':JSON.stringify(v);
      $('history-changes').innerHTML=diff.changes.map(change=>`<article class="history-change"><div><strong>${esc(change.kind.toUpperCase())} ${esc(change.entityType)} / ${esc(change.entityId)}</strong>${['node','route'].includes(change.entityType)&&change.kind!=='removed'?`<button data-history-type="${esc(change.entityType)}" data-history-id="${esc(change.entityId)}">Locate</button>`:''}</div><table><thead><tr><th>Field</th><th>Before</th><th>Current</th></tr></thead><tbody>${change.fields.map(f=>`<tr><th>${esc(f.field)}</th><td>${esc(value(f.before))}</td><td>${esc(value(f.after))}</td></tr>`).join('')}</tbody></table></article>`).join('')||'<p class="empty">No document differences. Selection, camera, exports and library edits do not change candidate history.</p>';
      $('export-comparison').disabled=false;
    }catch(error){comparison=null;$('history-summary').textContent=error.message;$('history-changes').innerHTML='<p class="empty">Repair ambiguous IDs before comparing. Candidate export and undo remain available.</p>';$('export-comparison').disabled=true;}
  }
  function render() {
    report=C.validate(model);
    $('layout-name').value=model.name;$('layout-id').value=model.id;$('layout-notes').value=model.notes;
    $('layout-start').innerHTML=options(model.nodes,model.start,'Choose start');
    $('cap-catalog').value=model.capabilities.map(c=>c.id+' = '+c.label).join('\n');
    $('initial-caps').value=model.initialCapabilities.join(', ');
    $('undo').disabled=!past.length;$('redo').disabled=!future.length;
    $('build-label').textContent='Worldkit '+VERSION+' | offline'+(dirty?' | modified':'');
    renderPrefabs();renderOutline();renderIssues();renderInspector();draw();
    if($('history-dialog').open)renderHistory();
  }
  function download(name,text) {
    const blob=new Blob([text],{type:'application/json;charset=utf-8'}),url=URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  }
  const fileStem=()=>model.id.replace(/[^a-zA-Z0-9_-]/g,'_')||'layout';
  function exportLayout() {
    try {download(fileStem()+'.candidate.json',C.canonical(model));status('Candidate download requested'+(report.issues.length?' with '+report.issues.length+' validation findings. Export a report before review.':'. Graph clear; physical play remains unverified.'));}
    catch(error){status('Export failed: '+error.message,true);}
  }
  $('sample-select').innerHTML=samples.map((s,i)=>`<option value="${i}">${esc(s.layout.name)}</option>`).join('');
  $('sample-select').value=String(initialSample);
  function sampleNote(){const s=samples[Number($('sample-select').value)];$('sample-note').textContent=s?s.layout.notes:'';}
  $('sample-select').onchange=sampleNote;sampleNote();
  $('load-sample').onclick=()=>{const s=samples[Number($('sample-select').value)];if(s)replace(C.parse(JSON.stringify(s.layout)),'Opened embedded local sample: '+s.file);};
  $('new-layout').onclick=()=>replace(C.newLayout(),'Created a new candidate layout.');
  $('open-file').onclick=()=>{ $('file-input').value='';$('file-input').click(); };
  $('file-input').onchange=async()=>{
    const file=$('file-input').files[0];if(!file)return;
    if(file.size>2_000_000){status('File exceeds the 2 MB candidate import limit.',true);return;}
    try{const next=C.parse(await file.text());replace(next,'Opened local candidate: '+file.name);}
    catch(error){status('Could not open file: '+error.message+' Current layout preserved.',true);}
  };
  $('export-layout').onclick=exportLayout;
  $('export-report').onclick=()=>{download(fileStem()+'.validation.json',JSON.stringify({tool:'Bon3D/R Worldkit',version:VERSION,layoutId:model.id,scope:'Candidate graph only; no physical simulation or game loader validation.',candidate:JSON.parse(C.canonical(model)),validation:report},null,2)+'\n');status('Validation report download requested, including its exact candidate.');};
  $('save-draft').onclick=()=>{try{localStorage.setItem(DRAFT_KEY,C.canonical(model));dirty=false;render();status('Saved one draft in this browser profile. Export JSON for a portable copy.');}catch(error){status('Local draft storage unavailable. Use Export candidate to keep a copy.',true);}};
  $('restore-draft').onclick=()=>{try{const s=localStorage.getItem(DRAFT_KEY);if(!s){status('No saved Worldkit draft in this browser profile.');return;}replace(C.parse(s),'Restored local draft.');}catch(error){status('Could not restore draft: '+error.message,true);}};
  $('undo').onclick=()=>history('undo');$('redo').onclick=()=>history('redo');
  $('prefab-select').onchange=()=>{$('prefab-note').textContent=activePrefab()?.description||'';};
  $('prefab-position').onclick=()=>{const obj=selectedObject(),node=selected?.type==='node'?obj:null;$('prefab-x').value=rounded(node?node.x:view.x);$('prefab-y').value=rounded(node?node.y:view.plane==='xy'?-view.y:0);$('prefab-z').value=rounded(node?node.z:view.plane==='xz'?view.y:0);if(node)$('prefab-anchor').value=node.id;status('Set placement origin. Change the offset to avoid overlapping the selected anchor.');};
  $('insert-prefab').onclick=()=>{
    const template=activePrefab();if(!template)return;
    const values=['x','y','z'].map(k=>$('prefab-'+k).value.trim());
    if(values.some(v=>!v||!Number.isFinite(Number(v)))){status('Prefab origin requires three finite coordinates.',true);return;}
    const prefix=$('prefab-prefix').value.trim();
    const result=change(()=>{const placed=A.instantiate(model,template,{prefix,x:Number(values[0]),y:Number(values[1]),z:Number(values[2]),rotation:Number($('prefab-rotation').value),attachTo:$('prefab-anchor').value});model=placed.model;selected={type:'node',index:model.nodes.findIndex(n=>n.id===placed.entryId)};focusPoints(model.nodes.filter(n=>placed.nodeIds.includes(n.id)));},'Inserted '+template.name+' as '+prefix+'.');
    if(result){let i=1;while(model.nodes.some(n=>n.id.startsWith('segment'+i+'_')))i++;$('prefab-prefix').value='segment'+i;draw();}
  };
  $('capture-route').onclick=()=>{try{if(selected?.type!=='route')throw new Error('Select a route first.');const prefab=A.captureRoute(model,selectedObject().id,{id:$('capture-id').value.trim(),name:$('capture-name').value.trim()});addPrefab(prefab);status('Captured route as a reusable prefab. Export it or Save library to retain it.');}catch(error){status(error.message,true);}};
  $('export-prefab').onclick=()=>{try{const prefab=activePrefab();if(!prefab)throw new Error('Select a prefab.');download(prefab.id+'.prefab.json',A.canonicalPrefab(prefab));status('Prefab download requested. Reopen it with Open prefab.');}catch(error){status(error.message,true);}};
  $('open-prefab').onclick=()=>{$('prefab-file-input').value='';$('prefab-file-input').click();};
  $('prefab-file-input').onchange=async()=>{const file=$('prefab-file-input').files[0];if(!file)return;try{if(file.size>2_000_000)throw new Error('Prefab exceeds the 2 MB import limit.');addPrefab(A.parsePrefab(await file.text()));status('Opened reusable prefab: '+file.name);}catch(error){status('Prefab import failed: '+error.message,true);}};
  $('save-prefabs').onclick=()=>{try{localStorage.setItem(PREFAB_KEY,JSON.stringify(customPrefabs.map(p=>JSON.parse(A.canonicalPrefab(p)))));status('Saved custom prefab library in this browser profile. Export prefab files for portable copies.');}catch(error){status('Prefab storage unavailable. Export individual prefab files instead.',true);}};
  $('restore-prefabs').onclick=()=>{try{const text=localStorage.getItem(PREFAB_KEY);if(!text){status('No saved prefab library.');return;}if(text.length>4_000_000)throw new Error('Saved library is too large.');const data=JSON.parse(text);if(!Array.isArray(data)||data.length>64)throw new Error('Saved library must contain at most 64 prefabs.');const incoming=data.map(p=>A.parsePrefab(JSON.stringify(p))),merged=[...customPrefabs];for(const item of incoming){const existing=[...A.templates(),...merged].find(p=>p.id===item.id);if(existing){if(A.canonicalPrefab(existing)!==A.canonicalPrefab(item))throw new Error('Conflicting prefab ID: '+item.id);}else merged.push(item);}customPrefabs=merged;renderPrefabs();status('Restored saved prefabs; current session prefabs retained.');}catch(error){status('Library restore failed: '+error.message,true);}};
  $('history-button').onclick=()=>{renderHistory();$('history-dialog').showModal();};
  $('history-source').onchange=renderHistory;
  $('pin-history').onclick=()=>{pinned={model:clone(model),label:$('history-name').value.trim()||'Review baseline'};$('history-source').value='pinned';renderHistory();status('Pinned current applied document for comparison.');};
  $('close-history').onclick=()=>$('history-dialog').close();
  $('export-comparison').onclick=()=>{renderHistory();if(comparison){download(fileStem()+'.comparison.json',JSON.stringify(comparison,null,2)+'\n');status('Comparison download requested with both candidates and validation results.');}};
  $('history-changes').onclick=event=>{const b=event.target.closest('[data-history-type]');if(!b)return;const type=b.dataset.historyType,id=b.dataset.historyId,index=(type==='node'?model.nodes:model.routes).findIndex(o=>o.id===id);if(index>=0){$('history-dialog').close();select(type,index,true);}};
  for(const key of ['name','id','notes']) $('layout-'+key).onchange=()=>change(()=>{model[key]=$('layout-'+key).value;},'Updated layout '+key+'.');
  $('layout-start').onchange=()=>change(()=>{model.start=$('layout-start').value;},'Updated start; validation recalculated.');
  $('apply-caps').onclick=()=>{
    const rows=$('cap-catalog').value.split('\n').map(s=>s.trim()).filter(Boolean),caps=[];
    for(const row of rows){const pos=row.indexOf('=');const id=(pos<0?row:row.slice(0,pos)).trim(),label=(pos<0?row:row.slice(pos+1)).trim();if(!id||!label){status('Use one capability per line: id = label.',true);return;}caps.push({id,label});}
    const initial=uniq(list($('initial-caps').value));
    change(()=>{model.capabilities=caps;model.initialCapabilities=initial;},'Applied capability catalog. Existing grants and gates are checked for missing IDs.');
  };
  $('search').oninput=renderOutline;
  $('outline').onclick=event=>{const b=event.target.closest('[data-type]');if(b)select(b.dataset.type,Number(b.dataset.index),true);};
  $('issues').onclick=event=>{const b=event.target.closest('[data-issue]');if(b)locateIssue(Number(b.dataset.issue));};
  $('issue-filter').onchange=()=>{renderIssues();draw();};$('labels').onchange=draw;$('show-pins').onchange=draw;
  for(const name of ['select','node','route'])$('tool-'+name).onclick=()=>{setTool(name);if(name!=='select'){selected=null;renderInspector();}};
  $('projection').onchange=()=>{view.plane=$('projection').value;fit();};
  $('fit').onclick=fit;$('zoom-in').onclick=()=>{view.zoom=Math.min(80,view.zoom*1.3);draw();};$('zoom-out').onclick=()=>{view.zoom=Math.max(.05,view.zoom/1.3);draw();};
  $('help-button').onclick=()=>$('help').showModal();$('close-help').onclick=()=>$('help').close();
  map.addEventListener('pointerdown',event=>{
    if(event.button!==0||drag)return;
    const issuePin=event.target.closest('[data-issue-pin]');if(issuePin){locateIssue(Number(issuePin.dataset.issuePin));return;}
    const nodeTarget=event.target.closest('[data-node]'),routeTarget=event.target.closest('[data-route]'),bendTarget=event.target.closest('[data-bend]');
    const p=mouse(event),world=unproject(p.x,p.y);map.focus();
    if(tool==='route'&&nodeTarget){const i=Number(nodeTarget.dataset.node);if(routeFrom===null){routeFrom=i;draw();}else addRoute(model.nodes[routeFrom].id,model.nodes[i].id);return;}
    if(tool==='node'&&!nodeTarget&&!routeTarget&&!bendTarget){addNode(world);return;}
    if(nodeTarget){select('node',Number(nodeTarget.dataset.node));drag={kind:'node',index:selected.index,before:snapshot(),start:p,origin:plane(selectedObject()),pointer:event.pointerId};}
    else if(bendTarget&&selected?.type==='route'){drag={kind:'bend',index:Number(bendTarget.dataset.bend),before:snapshot(),start:p,origin:plane(selectedObject().via[Number(bendTarget.dataset.bend)]),pointer:event.pointerId};}
    else if(routeTarget){select('route',Number(routeTarget.dataset.route));return;}
    else {drag={kind:'pan',start:p,origin:{x:view.x,y:view.y},pointer:event.pointerId};}
    map.setPointerCapture(event.pointerId);event.preventDefault();
  });
  map.addEventListener('pointermove',event=>{
    if(!drag||drag.pointer!==event.pointerId)return;
    const p=mouse(event),dx=(p.x-drag.start.x)/view.zoom,dy=(p.y-drag.start.y)/view.zoom;
    if(drag.kind==='pan'){view.x=drag.origin.x-dx;view.y=drag.origin.y-dy;}
    else{const obj=drag.kind==='node'?model.nodes[drag.index]:selectedObject().via[drag.index];assignPlane(obj,{x:drag.origin.x+dx,y:drag.origin.y+dy});}
    draw();
  });
  function endDrag(event,cancel=false){
    if(!drag||drag.pointer!==event.pointerId)return;
    const state=drag;drag=null;
    if(map.hasPointerCapture(event.pointerId))map.releasePointerCapture(event.pointerId);
    if(state.kind!=='pan'){
      if(cancel){model=state.before.model;selected=state.before.selected;}
      else if(JSON.stringify(state.before.model)!==JSON.stringify(model)){
        try{C.parse(JSON.stringify(model));remember(state.before);currentLabel='Moved '+(state.kind==='node'?'node':'route bend');status(currentLabel+'.');}
        catch(error){model=state.before.model;selected=state.before.selected;status('Move rejected: '+error.message,true);}
      }
      render();
    }
  }
  map.addEventListener('pointerup',e=>endDrag(e));map.addEventListener('pointercancel',e=>endDrag(e,true));
  map.addEventListener('wheel',event=>{event.preventDefault();const p=mouse(event),before=unproject(p.x,p.y);view.zoom=Math.max(.05,Math.min(80,view.zoom*Math.exp(-event.deltaY*.001)));const after=unproject(p.x,p.y);view.x+=before.x-after.x;view.y+=before.y-after.y;draw();},{passive:false});
  document.addEventListener('keydown',event=>{
    const editing=/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'');
    if($('help').open||$('history-dialog').open)return;
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='s'){event.preventDefault();exportLayout();return;}
    if(editing)return;
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='z'){event.preventDefault();history(event.shiftKey?'redo':'undo');return;}
    if(event.key==='Escape'){setTool('select');return;}
    if(event.key.toLowerCase()==='f'&&!event.ctrlKey&&!event.metaKey){fit();return;}
    if(document.activeElement===map&&selected?.type==='node'&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)){
      event.preventDefault();const step=grid()*(event.shiftKey?10:1);change(()=>{const n=selectedObject();if(event.key==='ArrowLeft')n.x=rounded(n.x-step);if(event.key==='ArrowRight')n.x=rounded(n.x+step);if(event.key==='ArrowUp'){if(view.plane==='xz')n.z=rounded(n.z-step);else n.y=rounded(n.y+step);}if(event.key==='ArrowDown'){if(view.plane==='xz')n.z=rounded(n.z+step);else n.y=rounded(n.y-step);}},'Moved node by keyboard.');
    }
  });
  globalThis.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
  new ResizeObserver(()=>draw()).observe(map);
  render();fit();status('Offline editor ready. Open a sample, edit routes, then export candidate JSON.');
})();
