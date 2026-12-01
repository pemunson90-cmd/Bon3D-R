(() => {
  'use strict';
  const Q = globalThis.QuestLab;
  const $ = id => document.getElementById(id);
  const KEY = 'bon3dr.prototype.quest-lab.v1';
  const BACKUP = KEY + '.bak';
  let live = [], viewed = null, cursor = 0, replayName = '', timer = null, archived = null;
  let saveLabel = 'Memory only', storageAvailable = true, soundEnabled = false, audio = null;
  let corruptSequence = 0;
  const coords = {yard:[125,280],cache:[130,95],mechanism:[365,255],ridge:[500,90],landing:[680,265],channel:[550,410]};
  const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const button = (label,data,detail='',disabled=false) => `<button ${data} ${disabled?'disabled':''}>${esc(label)}${detail?`<small>${esc(detail)}</small>`:''}</button>`;
  const current = () => Q.replay(viewed || live,viewed ? cursor : live.length);
  const say = (title,message,tone='info') => {
    $('feedback-title').textContent = title; $('feedback-body').textContent = message;
    $('feedback-title').parentElement.dataset.tone = tone;
  };
  function cue(tone) {
    if (!soundEnabled || !audio || audio.state !== 'running') return;
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(tone === 'reward' ? 660 : tone === 'blocked' ? 150 : 380,audio.currentTime);
    gain.gain.setValueAtTime(0.055,audio.currentTime); gain.gain.exponentialRampToValueAtTime(0.001,audio.currentTime+0.18);
    osc.connect(gain).connect(audio.destination); osc.start(); osc.stop(audio.currentTime+0.19);
  }
  function preserveRaw(raw) {
    if (!raw) return;
    try { localStorage.setItem(KEY+'.corrupt.'+Date.now()+'.'+(++corruptSequence),raw); }
    catch { storageAvailable=false;saveLabel='Export to keep'; }
  }
  function readSaved() {
    try {
      const raw = localStorage.getItem(KEY), backup = localStorage.getItem(BACKUP);
      if (raw) {
        try { return {actions:Q.unpack(raw).actions,message:'Restored the saved lab run.'}; }
        catch { preserveRaw(raw); }
      }
      if (backup) {
        try { return {actions:Q.unpack(backup).actions,message:'Recovered the previous valid lab backup. Damaged data was kept.'}; }
        catch { preserveRaw(backup); }
      }
      if (raw || backup) return {actions:null,message:'Saved lab data could not be read. Damaged data was kept. Import a JSON export or begin a fresh run.'};
      return {actions:null,message:'Ready. This lab never reads campaign save slots.'};
    } catch {
      storageAvailable = false; saveLabel = 'Export to keep';
      return {actions:null,message:'Browser storage is unavailable. Play and replay work in memory; export JSON to keep your run.'};
    }
  }
  function save() {
    if (!storageAvailable) return;
    try {
      const previous = localStorage.getItem(KEY);
      if (previous) {
        let valid = false; try { Q.unpack(previous); valid = true; } catch { preserveRaw(previous); }
        if (!storageAvailable) throw new Error('Damaged slot could not be preserved.');
        if (valid) localStorage.setItem(BACKUP,previous);
      }
      localStorage.setItem(KEY,JSON.stringify(Q.pack(live)));
      saveLabel = 'Saved locally';
    } catch { storageAvailable = false; saveLabel = 'Export to keep'; $('session-note').textContent = 'Autosave unavailable. Your current run remains in memory. Export JSON before closing.'; }
  }
  function scene(s) {
    const npc = Q.npc(s), runner=Q.runner(s), p = coords[s.at], n = coords[npc.at], r=coords[runner.at];
    let out = '<title id="scene-title">Quest fixture space</title><desc id="scene-desc">'+esc(`You are at ${Q.PLACES[s.at]}. Caretaker: ${npc.status}, at ${Q.PLACES[npc.at]}. Runner: ${runner.status}, at ${Q.PLACES[runner.at]}. ${Q.count(s)} favors complete.`)+'</desc>';
    out += '<defs><pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#ffffff" stroke-opacity=".035"/></pattern></defs><rect width="800" height="500" rx="20" fill="#141c29"/><rect width="800" height="500" fill="url(#grid)"/>';
    for (const [a,b] of Q.EDGES) {
      const [x,y] = coords[a], [xx,yy] = coords[b];
      out += `<path d="M${x} ${y}L${xx} ${yy}" stroke="#536071" stroke-width="10" fill="none"/><path d="M${x} ${y}L${xx} ${yy}" stroke="#9ba3b0" stroke-opacity=".4" stroke-dasharray="3 12" stroke-width="2"/>`;
    }
    Q.LINKS.forEach((link,i) => {
      const [x,y] = coords[link.ends[0]], [xx,yy] = coords[link.ends[1]], open = s.flags.has(link.flag);
      const bends=[[400,350],[290,85],[445,185],[540,310],[670,390],[770,125],[300,35]], bend=bends[i]||[(x+xx)/2,(y+yy)/2];
      const curve = `Q${bend[0]} ${bend[1]} ${xx} ${yy}`;
      out += `<path d="M${x} ${y}${curve}" fill="none" stroke="${open?['#e8b96c','#76d9c0','#a9a1fa','#79bbf1','#79bbf1','#e7c89a','#f6a5bc'][i]:'#394357'}" stroke-width="${open?7:3}" ${open?'':'stroke-dasharray="7 9"'}/>`;
    });
    for (const [id,[x,y]] of Object.entries(coords)) {
      const selected = s.at===id;
      out += `<g transform="translate(${x} ${y})"><rect x="-48" y="-28" width="96" height="56" rx="13" fill="${selected?'#344458':'#273143'}" stroke="${selected?'#f4e9d4':'#596377'}" stroke-width="2"/><text y="48" text-anchor="middle" fill="#f0e5d0" font-size="15" font-family="system-ui">${esc(Q.PLACES[id])}</text>`;
      if (id === 'mechanism') out += `<path d="M-20 20V-20H20V20" fill="none" stroke="#e8b96c" stroke-width="5"/><path d="${s.flags.has(Q.QUESTS[0].flag)?'M-18 -17L-38 -34':'M-18 -17L18 17 M-18 17L18 -17'}" fill="none" stroke="#e8b96c" stroke-width="5"/>`;
      if (id === 'ridge') out += `<path d="M0 20V-16" stroke="#9eabbc" stroke-width="5"/><circle cy="-16" r="11" fill="${s.flags.has(Q.QUESTS[1].flag)?'#8cf0d0':'#596377'}"/>${s.flags.has(Q.QUESTS[1].flag)?'<path d="M-17 -18L-33 -24 M17 -18L33 -24 M0 -33V-45" stroke="#8cf0d0" stroke-width="3"/>':''}`;
      if (id === 'cache') out += `<path d="M-25 19V-17H25V19M-25 3H25" fill="none" stroke="#a9a1fa" stroke-width="4"/>${s.flags.has('gear_found')?'':'<circle cx="0" cy="-6" r="7" fill="none" stroke="#e8b96c" stroke-width="4"/>'}`;
      if (id === 'yard') out += '<path d="M-26 14V-9L0 -24L26 -9V14Z" fill="none" stroke="#bac7d9" stroke-width="3"/>';
      if (id === 'landing') out += '<path d="M-26 7H26M-18 7V20M18 7V20" stroke="#bac7d9" stroke-width="4"/>';
      if (id === 'channel') out += s.flags.has('quest_lab_pump_done') ? '<path d="M-28 12H28M-20 -6H20" stroke="#a5d4af" stroke-width="4"/><text y="-10" text-anchor="middle" fill="#a5d4af" font-family="system-ui" font-size="11">DRAINED</text>' : '<path d="M-30 0Q-20 -10 -10 0T10 0T30 0M-30 14Q-20 4 -10 14T10 14T30 14" fill="none" stroke="#79bbf1" stroke-width="4"/>';
      if (id === 'yard' && s.flags.has('quest_lab_bench_done')) out += '<rect x="23" y="3" width="19" height="10" fill="#e7c89a"/><path d="M26 13V20M39 13V20" stroke="#e7c89a" stroke-width="3"/>';
      out += '</g>';
    }
    out += `<g transform="translate(${n[0]+36} ${n[1]-32})"><circle r="16" fill="#76d9c0" stroke="#142b2c" stroke-width="3"/><path d="M-6 4Q0 -6 6 4" fill="none" stroke="#142b2c" stroke-width="3"/><text y="-23" text-anchor="middle" fill="#76d9c0" font-family="system-ui" font-size="12">CARETAKER</text>${npc.service?'<rect x="-11" y="19" width="22" height="12" rx="3" fill="#a9a1fa"/>':''}</g>`;
    out += `<g transform="translate(${r[0]+36} ${r[1]-32})"><rect x="-14" y="-14" width="28" height="28" rx="8" fill="#e7c89a" stroke="#312416" stroke-width="3"/><path d="M-7 -2H7M0 -8V5" stroke="#312416" stroke-width="3"/><text y="-23" text-anchor="middle" fill="#e7c89a" font-family="system-ui" font-size="12">RUNNER</text></g>`;
    out += `<g transform="translate(${p[0]-34} ${p[1]-34})"><circle r="16" fill="#fff5e2" stroke="#18202b" stroke-width="3"/><circle cx="-5" cy="-2" r="3" fill="#18202b"/><circle cx="5" cy="-2" r="3" fill="#18202b"/><path d="M-5 7H5" stroke="#18202b" stroke-width="3"/><text y="-23" text-anchor="middle" fill="#fff5e2" font-family="system-ui" font-size="12">YOU</text></g>`;
    out += '<text x="24" y="480" fill="#9ba8b9" font-family="system-ui" font-size="12">OUTSIDE ROUTE: solid grey / UNLOCKED LINKS: colored</text>';
    $('world').innerHTML = out;
  }
  function render() {
    const focusKey = document.activeElement?.dataset?.key;
    const {state:s,events} = current(), npc = Q.npc(s), isReplay = !!viewed;
    $('build-label').textContent = Q.BUILD;
    $('location').textContent = Q.PLACES[s.at]; $('favor-count').textContent = `${Q.count(s)} / ${Q.QUESTS.length}`;
    $('route-count').textContent = `${Q.SCENARIOS.length} PATHS`;
    $('travel-count').textContent = `${s.moves} moves / ${s.uses} unlocked links`;
    $('save-status').textContent = isReplay ? 'Replay preview' : saveLabel;
    $('mode-label').textContent = isReplay ? replayName : 'YOUR RUN';
    scene(s);
    const runner=Q.runner(s);
    $('scene-caption').textContent = `Caretaker: ${npc.status} at ${Q.PLACES[npc.at]}. Runner: ${runner.status} at ${Q.PLACES[runner.at]}.`;
    $('consequences').innerHTML=Q.consequences(s).map(c=>`<article class="consequence ${esc(c.tone||'info')}"><span>${esc(c.label)}</span><strong>${esc(c.value)}</strong><p>${esc(c.detail)}</p></article>`).join('');
    const items = [];
    if (s.flags.has('gear_found') && !s.flags.has(Q.QUESTS[0].flag)) items.push('Carrying gear');
    if (s.flags.has('parcel_found') && !s.flags.has(Q.QUESTS[2].flag)) items.push('Carrying parcel');
    if (s.flags.has('power_primed')) items.push('Supply primed');
    if (s.flags.has('regulator_found') && !s.flags.has('regulator_pump') && !s.flags.has('regulator_bench')) items.push('One regulator: choose pump or bench');
    if (s.flags.has('rope_found') && !s.flags.has('rope_rigged')) items.push('Carrying rope');
    if (s.flags.has('tools_found')) items.push('Hand tools');
    if (s.flags.has('axle_made') && !s.flags.has('quest_lab_crew_done')) items.push('Carrying runner axle');
    if (Q.count(s) >= 3) items.push('Guest badge');
    $('inventory').innerHTML = (items.length ? items : ['Pockets empty']).map(x=>`<span class="pill">${esc(x)}</span>`).join('');
    $('travel').innerHTML = Q.travel(s).map(r=>button(r.name,`data-move="${r.id}" data-key="move-${r.id}" class="${r.shortcut?'primary':'secondary'}"`,r.detail,isReplay)).join('');
    $('actions').innerHTML = Object.entries(Q.WORK).filter(([,w])=>(w.place==='npc'?npc.at:w.place)===s.at).map(([id,w])=>button(id==='crew_deliver'&&s.flags.has('quest_lab_crew_done')?'Check cargo delivery':w.label,`data-work="${id}" data-key="work-${id}"`, Q.workHint(s,id),isReplay)).join('');
    $('quest-list').innerHTML = Q.QUESTS.map(q=>{
      const st = Q.status(s,q), complete = st==='complete';
      return `<article class="quest-card ${st}"><div class="quest-top"><h3>${q.name}</h3><span class="quest-status">${st}</span></div><ul class="quest-progress">${Q.progress(s,q).map(([done,label])=>`<li class="${done?'done':''}">${done?'&#10003;':'&#9675;'} ${esc(label)}</li>`).join('')}</ul><p>${esc(q.reward)}</p><p class="next-step">${esc(Q.questHint(s,q))}</p><div class="quest-actions">${button(complete?'Check completion':st==='skipped'?'Track again':'Track favor',`data-accept="${q.id}" data-key="accept-${q.id}"`,'',isReplay)}${complete?'':button('Skip for now',`data-skip="${q.id}" data-key="skip-${q.id}"`,'',isReplay || st==='skipped')}</div></article>`;
    }).join('');
    $('badge').disabled = isReplay || Q.count(s)<3 || s.at==='yard';
    $('badge-hint').textContent = Q.count(s)<3 ? 'Any three favors unlock return to the workshop from any stop.' : s.at==='yard' ? 'Guest badge earned. You are already home.' : 'Guest badge ready. Return without losing progress.';
    $('replay-position').max = viewed?.length || 0; $('replay-position').value = isReplay?cursor:0; $('replay-position').disabled = !isReplay;
    $('replay-label').textContent = isReplay?`${cursor} / ${viewed.length}`:'Live';
    $('replay-back').disabled = !isReplay || cursor===0;
    $('replay-next').disabled = !isReplay || cursor===viewed.length;
    $('replay-play').disabled = !isReplay || viewed.length===0;
    $('replay-resume').disabled = !isReplay; $('replay-fork').disabled = !isReplay;
    $('replay-play').textContent = timer?'Pause replay':'Play replay';
    $('replay-note').textContent = isReplay ? 'Preview only. Live state and autosave stay untouched until you take control.' : 'Your action history is recorded as you play, including blocked attempts.';
    $('log-count').textContent = `${events.length} ACTIONS`;
    $('log').innerHTML = events.length ? events.slice(-10).reverse().map(e=>`<li class="${e.ok?'':'blocked'}"><span class="tag">${e.n.toString().padStart(2,'0')} / ${e.ok?'APPLIED':'BLOCKED'}</span><strong>${esc(e.title)}</strong><p>${esc(e.message)}</p></li>`).join('') : '<li class="muted">No actions yet. Every move and attempted action will appear here.</li>';
    $('undo-run').disabled = !archived;
    if (focusKey) document.querySelector(`[data-key="${focusKey}"]`)?.focus({preventScroll:true});
  }
  function act(action) {
    if (viewed) return;
    if (live.length >= Q.MAX_ACTIONS) { say('Run is full','Export this run, then start a fresh one. Nothing was discarded.','blocked'); return; }
    const result = Q.step(Q.replay(live).state,action);
    live.push({...action}); save(); render(); say(result.title,result.message,result.tone); cue(result.tone);
  }
  function stop() { if (timer) clearInterval(timer); timer = null; }
  function showStep() {
    render(); const events = current().events, e = events.at(-1);
    if (e) { say(`Replay ${cursor}: ${e.title}`,e.message,e.tone); cue(e.tone); }
    else say('Replay start','A fresh world. Advance to see each action and its visible consequence.');
  }
  function startReplay(actions,name) {
    stop(); viewed=actions.map(a=>({...a})); cursor=0; replayName=name; showStep();
  }
  function switchLive(actions,message) {
    stop(); archived=live.map(a=>({...a})); live=actions.map(a=>({...a})); viewed=null; save(); render(); say('Your run',message);
  }
  function download(actions) {
    const blob = new Blob([JSON.stringify(Q.pack(actions),null,2)],{type:'application/json'});
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href=url; link.download=`quest-lab-${new Date().toISOString().replace(/[:.]/g,'-')}.json`;
    document.body.append(link); link.click(); link.remove(); setTimeout(()=>URL.revokeObjectURL(url),5000);
    $('session-note').textContent='JSON export requested. It contains this run and its replay tape.';
  }
  $('routes').innerHTML=Q.SCENARIOS.map(r=>`<button class="route-card" data-route="${r.id}"><span class="tag">${r.kind}</span><strong>${r.name}</strong><small>${r.description}</small></button>`).join('');
  document.addEventListener('click',event=>{
    const b=event.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.move) act({type:'move',to:b.dataset.move});
    if (b.dataset.work) act({type:'work',id:b.dataset.work});
    if (b.dataset.accept) act({type:'accept',id:b.dataset.accept});
    if (b.dataset.skip) act({type:'skip',id:b.dataset.skip});
    if (b.dataset.route) { const r=Q.SCENARIOS.find(r=>r.id===b.dataset.route); startReplay(r.actions,r.name); }
  });
  $('badge').onclick=()=>act({type:'return'});
  $('replay-own').onclick=()=>startReplay(live,'YOUR RUN / REPLAY');
  $('replay-back').onclick=()=>{stop();cursor=Math.max(0,cursor-1);showStep();};
  $('replay-next').onclick=()=>{stop();cursor=Math.min(viewed.length,cursor+1);showStep();};
  $('replay-position').oninput=()=>{stop();cursor=Number($('replay-position').value);showStep();};
  $('replay-resume').onclick=()=>{stop();viewed=null;render();say('Your run restored','Replay did not change your actions or saved progress.');};
  $('replay-fork').onclick=()=>switchLive(viewed.slice(0,cursor),'You now control this point in the route. Undo restores your previous run.');
  $('replay-play').onclick=()=>{
    if (timer) { stop(); render(); return; }
    if (cursor===viewed.length) cursor=0;
    timer=setInterval(()=>{cursor++;if(cursor>=viewed.length)stop();showStep();},1400);showStep();
  };
  $('export').onclick=()=>download(live);
  $('export-replay').onclick=()=>download(viewed?viewed.slice(0,cursor):live);
  $('new-run').onclick=()=>switchLive([],'Fresh world ready. Undo restores the previous run for this session.');
  $('undo-run').onclick=()=>{if(archived)switchLive(archived,'Previous run restored. Undo again swaps between these two runs.');};
  $('restore').onclick=()=>{const r=readSaved();if(r.actions)switchLive(r.actions,r.message);else{render();say('Saved run',r.message);}};
  $('import').onchange=async event=>{
    const file=event.target.files[0];if(!file)return;
    try {if(file.size>500000)throw new Error('Use a lab JSON file under 500 KB.');const r=Q.unpack(await file.text());switchLive(r.actions,'Imported run reconstructed from its actions. Undo restores your previous run.');}
    catch(error){say('Import rejected',error.message,'blocked');}
    event.target.value='';
  };
  $('sound').onclick=async()=>{
    try {
      if(!soundEnabled){const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)throw new Error();audio ||= new Audio();await audio.resume();}
      soundEnabled=!soundEnabled;$('sound').textContent=`Sound: ${soundEnabled?'on':'off'}`;$('sound').setAttribute('aria-pressed',String(soundEnabled));cue('info');
    }catch{$('session-note').textContent='Audio unavailable. Every consequence also has visible feedback.';}
  };
  let lastPad=[];
  function padFrame() {
    let pad;
    try { pad=navigator.getGamepads?.()?.find(p=>p?.connected); }
    catch { lastPad=[];requestAnimationFrame(padFrame);return; }
    if(pad){
      const down=pad.buttons.map(b=>b.pressed), pressed=i=>down[i]&&!lastPad[i];
      const controls=[...document.querySelectorAll('button:not(:disabled),summary,input[type="range"]:not(:disabled),input[type="file"]')].filter(e=>e.getClientRects().length);
      if(pressed(12)||pressed(14)||pressed(13)||pressed(15)){
        const dir=(pressed(12)||pressed(14))?-1:1, at=controls.indexOf(document.activeElement);
        controls[(at+dir+controls.length)%controls.length]?.focus();
      }
      if(pressed(0)&&controls.includes(document.activeElement))document.activeElement.click();
      lastPad=down;
    }else lastPad=[];
    requestAnimationFrame(padFrame);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();render();}});
  const loaded=readSaved();if(loaded.actions){live=loaded.actions;saveLabel='Saved run loaded';}
  $('session-note').textContent=loaded.message;render();requestAnimationFrame(padFrame);
})();
