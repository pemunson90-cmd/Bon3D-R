(() => {
  'use strict';
  const { Runner, VERSION, explain, matches, get, initial, allFlags, questView } = DialogueCore;
  const bank = DIALOGUE_BANK, runner = new Runner(bank), STORAGE = 'bon3dr.dialogue.fieldbook.v4', LEGACY_STORAGE = 'bon3dr.dialogue.fieldbook.v3';
  const $ = id => document.getElementById(id);
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const regions = [
    ['mourning-wood','Mourning Wood','Roots & reputations','An ancient forest arguing about what it means to grow. Neighbours live above, below and occasionally inside one another.','The tree that holds the town','#a9c78a','forest'],
    ['necropolis','Necropolis','The city that never wakes','Crooked streets, impossible rents and somebody always keeping the late shift. A grand hub with room for ordinary lives.','The last train under a tired moon','#c0b5dd','city'],
    ['scareground','Scareground','Occupational hazards','The ghosts are bored. The staff are trying. Somewhere between the midway and the maintenance tunnel, amusement has become a serious business.','The wheel at the end of the shift','#e2b18b','park'],
    ['dead-sea','Dead Sea Resort','No breath required','Cloudy beaches, an absent artificial sun and a housing crisis with excellent sea views. Buoyancy is a problem; breathing is not.','Vacancies above the waterline','#86c6cb','sea'],
    ['heights','Bone Chilling Heights','A long way down','Snow quiets the mountain without settling its arguments. Read the wind, mind the ice and listen to people who live up here.','Shelter before the next ridge','#aecddd','mountain'],
    ['de-nile','De Nile','Please retain your receipt','Tombs shift. Forms multiply. The people keeping the desert running would appreciate it if eternity came with proper breaks.','The paperwork outlasts the pyramid','#debf7d','desert'],
    ['industrial','The Industrial Reanimation','Some assembly required','Conveyors, magnets and monsters who have opinions about their working parts. The factory makes more than spare limbs.','A light left on for the late crew','#c4cc8a','factory'],
    ['bone-appetit','Bone Appétit','Stock & society','A culinary civilisation where dinner is public life and a skeleton needs to establish a few boundaries with the kitchen.','Service starts with a warm window','#e6ac94','kitchen'],
    ['great-beyond','The Great Beyond','Between here and elsewhere','Observatories, celestial islands and a border office trying to file the infinite. Even out here, someone has to put the chairs away.','One small desk under all those stars','#b7b3df','stars']
  ].map(([id,name,tag,description,landmark,color,art]) => ({id,name,tag,description,landmark,color,art}));
  let regionId = 'necropolis', npcId = bank.npcs.find(n => n.id === 'morrow')?.id || bank.npcs[0]?.id;
  let storageOK = true, noticeTimer, freshArmed = false;
  try { const raw = localStorage.getItem(STORAGE) || localStorage.getItem(LEGACY_STORAGE); if (raw) runner.restore(JSON.parse(raw)); } catch { storageOK = false; }
  function notice(message) { $('notice').textContent = message; clearTimeout(noticeTimer); noticeTimer = setTimeout(() => { $('notice').textContent = ''; }, 5500); }
  function persist() {
    try { localStorage.setItem(STORAGE, JSON.stringify(runner.save())); storageOK = true; } catch { storageOK = false; }
    $('storage').textContent = storageOK ? 'Notebook autosaves in this browser only. Export for a durable copy.' : 'Browser storage unavailable. Export your notebook before closing.';
  }
  function portrait(npc) {
    const color = /^#[0-9a-f]{6}$/i.test(npc?.color || '') ? npc.color : '#c4cb9b';
    const motif = npc?.motif;
    let body = '<path d="M19 55V28Q20 11 35 11Q51 11 51 28V55L44 51L39 55L32 51L26 55Z"/>';
    if (motif === 'tree') body = '<path d="M29 58V32L13 26L18 20L31 24L25 7L37 3L42 23L54 14L60 23L42 34V58Z"/>';
    if (motif === 'bat') body = '<path d="M31 28L6 15L12 46L26 37L30 58H40L44 37L59 46L64 15L39 28L42 12L34 19L27 12Z"/>';
    if (motif === 'ring') body = '<circle cx="35" cy="33" r="22" fill="none" stroke="currentColor" stroke-width="11"/><path d="M21 53L17 62M49 53L54 62" fill="none" stroke="currentColor" stroke-width="6"/>';
    if (motif === 'crab') body = '<ellipse cx="35" cy="37" rx="19" ry="15"/><path d="M18 35L8 23L2 26L7 14L16 22M52 35L62 23L68 26L63 14L54 22M20 48L10 57M50 48L60 57" fill="none" stroke="currentColor" stroke-width="5"/>';
    if (motif === 'robot' || motif === 'monster') body = '<rect x="16" y="15" width="38" height="43" rx="7"/><path d="M11 25H5V40H11M59 25H65V40H59"/><path d="M24 10V17M46 10V17" stroke="currentColor" stroke-width="5"/>';
    if (motif === 'mummy') body = '<path d="M17 58V28Q17 6 35 6Q54 6 54 28V58Z"/><path d="M19 21L52 15M18 35L54 29M18 49L54 43" stroke="#283037" stroke-width="4"/>';
    if (motif === 'chef') body = '<path d="M19 57V27H51V57Z"/><path d="M16 27V18Q4 2 25 6Q35-4 45 6Q66 2 54 18V27Z"/>';
    if (motif === 'star') body = '<path d="M35 3L43 23L65 25L48 40L54 62L35 50L16 62L22 40L5 25L27 23Z"/>';
    return `<svg class="portrait" viewBox="0 0 70 70" aria-hidden="true" style="color:${color}"><g fill="currentColor">${body}</g><path d="M27 30V36M43 30V36" stroke="#172127" stroke-width="4" stroke-linecap="round"/></svg>`;
  }
  function art(region) {
    let shapes = '';
    const buildings = Array.from({length:11}, (_,i) => { const x=i*78-16,y=92+(i*31%70);return `<path d="M${x} 250V${y}L${x+27} ${y-26}L${x+58} ${y}V250Z" fill="${i%2?'#283a43':'#30444b'}"/><path d="M${x+15} ${y+19}h8v13h-8ZM${x+35} ${y+39}h8v13h-8Z" fill="${region.color}" opacity=".65"/>`; }).join('');
    if (region.art === 'city') shapes = buildings+'<path d="M0 247Q370 180 800 238" fill="none" stroke="#879280" stroke-width="7"/><path d="M0 261Q370 194 800 252" fill="none" stroke="#718175" stroke-width="3"/>';
    if (region.art === 'forest') shapes = '<path d="M0 240Q110 133 270 211Q450 143 800 227V300H0Z" fill="#355046"/>'+[90,245,420,620,745].map((x,i)=>`<path d="M${x-9} 257L${x-5} 84H${x+9}L${x+20} 257Z" fill="#455044"/><ellipse cx="${x}" cy="${85+i%2*22}" rx="${i===2?115:72}" ry="${i===2?85:65}" fill="${i%2?'#435d49':'#365144'}"/><path d="M${x-8} 173h25v29h-25Z" fill="${region.color}" opacity=".7"/>`).join('');
    if (region.art === 'park') shapes = '<circle cx="550" cy="132" r="85" fill="none" stroke="#69777b" stroke-width="5"/>'+Array.from({length:10},(_,i)=>{const a=i*Math.PI/5,x=550+85*Math.cos(a),y=132+85*Math.sin(a);return `<path d="M550 132L${x} ${y}" stroke="#52676f" stroke-width="2"/><rect x="${x-7}" y="${y-4}" width="14" height="17" rx="3" fill="${region.color}"/>`;}).join('')+'<path d="M510 259L550 132L592 259M0 195Q155 89 305 193T800 180" fill="none" stroke="#6d7c78" stroke-width="6"/><path d="M95 240L159 123L226 240Z" fill="#926f64"/><path d="M159 123L158 240H196Z" fill="#b58b79"/>';
    if (region.art === 'sea') shapes = '<path d="M0 156Q300 139 800 163V300H0Z" fill="#365b63"/><path d="M0 240Q310 177 800 255V300H0Z" fill="#897e65"/>'+[176,206,235].map(y=>`<path d="M0 ${y}Q210 ${y-19} 400 ${y}T800 ${y}" fill="none" stroke="#77a3a5" stroke-width="2" opacity=".5"/>`).join('')+'<path d="M603 200L614 54H636L649 200Z" fill="#c6b89b"/><path d="M603 58L626 36L649 58Z" fill="#647a7b"/><path d="M617 68H634V89H617Z" fill="#d6ca89"/><path d="M123 236V163M66 163Q123 85 180 163Z" fill="#c5a687" stroke="#c5a687" stroke-width="4"/>';
    if (region.art === 'mountain') shapes = '<path d="M-30 267L155 46L326 267L518 28L835 267Z" fill="#5b7581"/><path d="M83 132L155 46L220 131L178 114L154 137L131 108Z M425 113L518 28L616 111L558 99L528 128L487 90Z" fill="#c0d0ce"/><path d="M0 263Q300 175 800 256V300H0Z" fill="#8ca5aa"/><path d="M365 244V190L407 160L451 190V244Z" fill="#475b60"/><path d="M390 202H412V230H390Z" fill="#e4c78e"/>';
    if (region.art === 'desert') shapes = '<path d="M0 230Q220 130 440 224T800 215V300H0Z" fill="#877458"/><path d="M247 222L405 55L568 222Z" fill="#bea27b"/><path d="M405 55L423 222H568Z" fill="#8f7d64"/><path d="M0 278Q300 211 800 262V300H0Z" fill="#a08a64"/><path d="M98 229V161H165V229M93 160H170V149H93Z" fill="#c5ac84"/><path d="M123 181H143V229H123Z" fill="#343d3f"/>';
    if (region.art === 'factory') shapes = '<path d="M57 253V153L130 115V153L206 115V153L280 115V253Z M360 250V145H620V250Z" fill="#465655"/><path d="M403 147V70H427V147M550 147V44H582V147" fill="#67736a"/><path d="M428 63Q474 23 520 48M582 33Q627 7 692 30" fill="none" stroke="#849184" stroke-width="15" opacity=".25"/>'+[93,159,224,390,460,530].map(x=>`<rect x="${x}" y="174" width="24" height="32" fill="${region.color}" opacity=".65"/>`).join('')+'<path d="M0 260H800M0 272H800" stroke="#94a08b" stroke-width="4"/>';
    if (region.art === 'kitchen') shapes = '<path d="M90 255V97Q120 67 150 97V255M190 255V64Q240 10 290 64V255M380 255V123H666V255Z" fill="#584f49"/><path d="M371 123L523 62L675 123Z" fill="#b28873"/><path d="M438 247V165Q466 130 495 165V247M550 247V165Q579 130 608 165V247" fill="#d1a384"/><path d="M193 88H287M100 136H140" stroke="#9e8b70" stroke-width="8"/><path d="M0 272Q380 228 800 269" stroke="#857c69" stroke-width="16"/>';
    if (region.art === 'stars') shapes = '<path d="M86 153L208 137L280 165L186 223ZM380 229L493 203L595 231L480 285ZM588 110L699 96L757 121L671 164Z" fill="#53576e"/><path d="M128 150V105Q128 47 186 47Q244 47 244 105V150Z" fill="#72758a"/><path d="M117 106H255M187 48V102" stroke="#b1b0bb" stroke-width="5"/><path d="M446 219V178H507V219M440 177H512" fill="#9690a3" stroke="#bdb3ba" stroke-width="3"/><path d="M269 168Q350 102 424 213M586 221Q573 150 616 129" fill="none" stroke="#9e9ab0" stroke-dasharray="3 9" stroke-width="2"/>';
    const stars = Array.from({length:23},(_,i)=>`<circle cx="${(i*137+31)%800}" cy="${(i*43+19)%160}" r="${i%3===0?1.6:1}" fill="#d6d5bd" opacity=".5"/>`).join('');
    return `<svg viewBox="0 0 800 300" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#1a2932"/><stop offset="1" stop-color="#3a4a4e"/></linearGradient></defs><rect width="800" height="300" fill="url(#sky)"/>${stars}<circle cx="700" cy="56" r="24" fill="${region.color}" opacity=".7"/>${shapes}<path d="M0 293Q400 247 800 288V300H0Z" fill="#1b2b30"/></svg>`;
  }
  function bodyArt() {
    return `<svg viewBox="0 0 150 90"><ellipse cx="75" cy="82" rx="44" ry="5" fill="#0c1317"/><g fill="none" stroke="#dcd5ba" stroke-width="4" stroke-linecap="round" transform="translate(0 ${runner.state.form==='torso'?18:0})"><path d="M75 13V49M56 20Q75 8 94 20M56 30Q75 18 94 30M58 40Q75 28 92 40M63 49Q75 60 87 49"/>${runner.state.form==='standing'?'<path d="M66 54L62 77H53M84 54L88 77H97"/>':''}${runner.state.wing?'<path d="M91 25L125 8L112 40L97 32" stroke="#9cafb9"/>':''}</g>${runner.state.heart?'<path d="M70 32Q61 21 75 26Q89 21 80 32L75 37Z" fill="#d79791"/>':''}</svg>`;
  }
  function render() {
    const region = regions.find(r => r.id === regionId), npc = bank.npcs.find(n => n.id === npcId);
    document.documentElement.style.setProperty('--accent', region.color);
    $('regions').innerHTML = regions.map((r,i) => { const ns = bank.npcs.filter(n => n.region === r.id); return `<button class="region-button ${region.id===r.id?'active':''}" data-region="${r.id}" aria-pressed="${region.id===r.id}" ${runner.active?'disabled':''}><span class="number">${String(i+1).padStart(2,'0')}</span><span><strong>${esc(r.name)}</strong><small>${ns.length} residents · ${bank.scenes.filter(s=>ns.some(n=>n.id===s.npc)).length} exchanges</small></span></button>`; }).join('');
    $('place-title').textContent = region.name; $('place-tag').textContent = region.tag; $('place-description').textContent = region.description;
    $('region-number').textContent = `ATLAS / ${String(regions.indexOf(region)+1).padStart(2,'0')}`; $('landscape').innerHTML = art(region); $('landmark').textContent = region.landmark;
    $('npc-list').innerHTML = bank.npcs.filter(n=>n.region===regionId).map(n => `<button class="npc ${n.id===npcId?'active':''}" data-npc="${esc(n.id)}" aria-pressed="${n.id===npcId}" ${runner.active?'disabled':''}>${portrait(n)}<span><strong>${esc(n.name)}</strong><small>${esc(n.role)}</small></span></button>`).join('') || '<p class="empty">No residents authored in this checkpoint yet.</p>';
    $('coverage').textContent = `${runner.seen.length} / ${bank.scenes.length} exchanges completed`; $('progress').max = bank.scenes.length || 1; $('progress').value = runner.seen.length;
    $('form').value=runner.state.form; $('wing').checked=runner.state.wing; $('heart').checked=runner.state.heart; $('companion').value=runner.state.companion;
    for(const key of ['enabled','closeHeroPop','looseCartWheels']) $('jank-'+key).checked=runner.state.jank[key];
    $('condition-controls').disabled=Boolean(runner.active); $('reset').disabled=Boolean(runner.active); $('import-button').disabled=Boolean(runner.active);
    $('flags').innerHTML=(npc?.flags || []).map(f=>`<label class="toggle" title="${esc(f.description)}"><input type="checkbox" data-flag="${esc(f.id)}" ${get(runner.state,'flags.'+f.id)?'checked':''}> ${esc(f.label)}</label>`).join('') || '<p class="small muted">No local facts for this resident.</p>';
    $('condition-lock').textContent=runner.active?'Conditions are held for this exchange. Finish or leave to restage.':'';
    $('body-preview').innerHTML=bodyArt();
    renderQuests(); renderDialogue(npc); renderArchive(); renderJournal(); persist();
  }
  function renderQuests() {
    const quests=(bank.quests || []).filter(q=>q.region===regionId);
    $('quest-count').textContent=`${quests.filter(q=>questView(q,runner.state).status==='complete').length} / ${quests.length} settled`;
    $('quest-list').innerHTML=quests.map(q=>{
      const view=questView(q,runner.state),stage=view.stage;
      const scenes=(stage?.scenes||[]).map(id=>bank.scenes.find(s=>s.id===id)).filter(Boolean);
      const activeRelations=q.flags.filter(f=>f.kind==='relationship'&&get(runner.state,'flags.'+f.id));
      return `<article class="quest-card ${view.status==='complete'?'settled':''}"><div class="quest-kicker">${view.status==='complete'?'SETTLED / DRAFT OUTCOME':view.status==='active'?'OPEN OBLIGATION':'STAGED FACTS CONFLICT'}</div><h4>${esc(q.title)}</h4><p>${esc(q.summary)}</p>${stage?`<div class="quest-step"><b>${esc(stage.title)}</b><p>${esc(stage.description)}</p></div>`:''}${view.outcome?`<div class="quest-outcome"><b>${esc(view.outcome.title)}</b><p>${esc(view.outcome.text)}</p></div>`:''}${view.status==='conflict'?'<p class="reason">These manually staged facts do not describe one clear step. Reset this quest or inspect its facts.</p>':''}${activeRelations.length?`<div class="relation-list">${activeRelations.map(f=>`<span title="${esc(f.description)}">${esc(f.label)}</span>`).join('')}</div>`:''}<div class="quest-actions">${scenes.map(s=>{const why=explain(runner.state,s.when);return `<button data-quest-start="${esc(s.id)}" ${runner.active||why.length?'disabled':''}>${esc(bank.npcs.find(n=>n.id===s.npc).name)} · ${esc(s.title)}</button>${why.length?`<p class="small reason">${esc(why.join(' · '))}</p>`:''}`;}).join('')}</div><details class="quest-tools"><summary>Compare this quest's draft paths</summary><p class="small muted">Restart only this quest to try another outcome. Other quests and the original conversations are kept. Manual fact controls below are for writing experiments.</p><button class="quiet" data-quest-reset="${esc(q.id)}" ${runner.active?'disabled':''}>Restart this quest's notebook state</button>${q.flags.map(f=>`<label class="toggle" title="${esc(f.description)}"><input type="checkbox" data-quest-flag="${esc(f.id)}" ${get(runner.state,'flags.'+f.id)?'checked':''} ${runner.active?'disabled':''}>${esc(f.label)}${f.kind==='relationship'?' · relationship':''}</label>`).join('')}</details></article>`;
    }).join('') || '<p class="small muted">No quest drafts in this checkpoint for this destination.</p>';
  }
  function relationships(npc) {
    const facts=allFlags(bank).filter(f=>f.kind==='relationship'&&f.owner===npc.id&&get(runner.state,'flags.'+f.id));
    return facts.length?`<div class="relation-list" aria-label="Relationship consequences">${facts.map(f=>`<span title="${esc(f.description)}">${esc(f.label)}</span>`).join('')}</div>`:'';
  }
  function renderDialogue(npc) {
    if(!npc){$('dialogue').innerHTML='<p class="empty">Choose a destination with residents.</p>';return;}
    const active=runner.active,node=runner.node(),scene=runner.scene(),available=runner.eligible(npc.id);
    const header=`<div class="speaker-row">${portrait(npc)}<div><h3>${esc(node?.speaker || npc.name)}</h3><small>${esc(npc.role)}</small></div></div>`;
    if(!active){
      $('dialogue').innerHTML=header+`<div class="scene-title">${available.length?'An exchange is available':'A familiar face'}</div><p class="line">${esc(available[0]?.title || 'Stay a moment.')}</p><p class="small muted">${esc(npc.voice)}</p>${relationships(npc)}<button class="primary" data-action="talk">${available.length?'Start conversation':'Hear a passing remark'}</button><div class="dialogue-bottom"><small>${available.length} available drafts, including repeatable quest offers. ${runner.candidates(npc.id).length} total for this resident. Choices and notebook facts remain local.</small></div>`;return;
    }
    const choices=runner.choices();
    $('dialogue').innerHTML=header+`<div class="scene-title">${esc(scene?.title || 'Passing remark')} ${active.reread?' / EDITORIAL REREAD':''}</div><p class="line ${node.speaker==='Stage'?'stage-line':''}">${esc(node.text)}</p><div class="choices">${node.end?'<button class="primary" data-action="finish">Finish exchange <span aria-hidden="true">↗</span></button>':choices.map(c=>`<button class="choice" data-choice="${c.index}" ${!c.available?'disabled':''}><span class="key">${c.index+1}</span><span class="choice-text">${esc(c.text)}${c.reasons.length?`<small>${esc(c.reasons.join(' · '))}</small>`:''}${active.reread&&c.effects?.length?'<small>Reread: notebook facts will not change.</small>':''}</span></button>`).join('')}</div><div class="dialogue-bottom"><small>${active.reread?'Editorial reread. Does not consume a scene or change facts.':'Finish to commit this exchange. Leaving rolls back its local facts.'}</small><button class="quiet" data-action="abort">Leave exchange</button></div>`;
    if(runner.active&&!runner.node().end&&!runner.choices().some(c=>c.available)){
      $('dialogue').innerHTML='<p class="small reason">These staged facts leave no response here. Leave the exchange and restart this quest, or use its fact controls to restore the chosen method.</p>'+$('dialogue').innerHTML;
    }
  }
  function renderArchive() {
    const query=$('search').value.toLowerCase().trim();
    const scenes=bank.scenes.filter(s=>query?JSON.stringify(s).toLowerCase().includes(query)||JSON.stringify(bank.npcs.find(n=>n.id===s.npc)).toLowerCase().includes(query):s.npc===npcId);
    $('scene-list').innerHTML=scenes.map(s=>{
      const npc=bank.npcs.find(n=>n.id===s.npc),reason=explain(runner.state,s.when),seen=runner.seen.includes(s.id);
      return `<article class="scene-card"><h4>${esc(s.title)} <span class="muted">/ ${esc(npc.name)}</span></h4><p>${esc(s.intent)}</p><p>${seen?'Completed':reason.length?'Waiting for conditions':'Available'} · ${Object.keys(s.nodes).length} nodes · priority ${s.priority}</p>${reason.length?`<p class="reason">${esc(reason.join(' · '))}</p>`:''}<button data-reread="${esc(s.id)}" ${runner.active||reason.length?'disabled':''}>Reread under current conditions</button>${reason.length?`<button data-stage="${esc(s.id)}" ${runner.active?'disabled':''}>Stage required conditions</button>`:''}<details><summary>Inspect branch text</summary>${Object.entries(s.nodes).map(([id,n])=>`<p><b>${esc(id)}</b>: ${esc(n.text)}</p>${(n.choices||[]).map(c=>`<p class="small">${esc(c.text)} → ${esc(c.to)}${c.when?.length?' · '+esc(c.when.map(r=>r.path+' '+r.op+' '+r.value).join(', ')):''}${c.effects?.length?' · sets '+esc(c.effects.map(e=>e.path+'='+e.value).join(', ')):''}</p>`).join('')}`).join('')}</details></article>`;
    }).join('') || '<p class="empty">No matching drafts.</p>';
  }
  function renderJournal() {
    $('event-count').textContent=`${runner.transcript.length} recorded events`;
    $('journal-lines').innerHTML=runner.transcript.slice(-70).reverse().map(e=>`<div class="journal-entry"><b>${esc(e.type)}${e.speaker?' / '+esc(e.speaker):''}</b><div>${esc(e.text||e.scene||e.id||JSON.stringify(e.patch||{}))}</div>${e.effects?.length?`<span class="muted">${esc(e.effects.map(f=>f.path+' = '+f.value).join(', '))}</span>`:''}</div>`).join('') || '<p class="empty">Your conversations will leave a trail here.</p>';
  }
  function focusConversation() { const el=$('dialogue').querySelector('button:not(:disabled)'); el?.focus({preventScroll:true}); }
  document.addEventListener('click',event=>{
    const b=event.target.closest('button'); if(!b||b.disabled)return;
    if(b.dataset.region){regionId=b.dataset.region;npcId=bank.npcs.find(n=>n.region===regionId)?.id;render();}
    if(b.dataset.npc){npcId=b.dataset.npc;render();}
    if(b.dataset.questStart){const scene=bank.scenes.find(s=>s.id===b.dataset.questStart);if(!scene||runner.active)return;npcId=scene.npc;regionId=bank.npcs.find(n=>n.id===npcId).region;runner.start(scene.id);render();$('conversation').scrollIntoView({block:'center'});focusConversation();}
    if(b.dataset.questReset){runner.resetQuest(b.dataset.questReset);render();notice('This quest is ready for another path. Other notebook progress is preserved.');}
    if(b.dataset.action){const a=b.dataset.action;if(a==='talk')runner.talk(npcId);if(a==='finish')runner.finish();if(a==='abort')runner.abort();render();focusConversation();}
    if(b.dataset.choice!==undefined){runner.choose(Number(b.dataset.choice));render();focusConversation();}
    if(b.dataset.reread){const scene=bank.scenes.find(s=>s.id===b.dataset.reread);npcId=scene.npc;regionId=bank.npcs.find(n=>n.id===npcId).region;runner.start(scene.id,true);render();$('conversation').scrollIntoView({block:'center'});focusConversation();}
    if(b.dataset.stage){
      const scene=bank.scenes.find(s=>s.id===b.dataset.stage),patch={};
      for(const rule of scene.when||[]){if(rule.op!=='ne')patch[rule.path]=rule.value;else if(typeof rule.value==='boolean')patch[rule.path]=!rule.value;else {const opts=rule.path==='form'?['torso','standing']:['none','francis','nose','lilith'];patch[rule.path]=opts.find(v=>v!==rule.value);}}
      runner.configure(patch);npcId=scene.npc;regionId=bank.npcs.find(n=>n.id===npcId).region;$('preset').value='custom';render();notice('Required conditions staged and logged. Use Reread to exercise this draft.');
    }
  });
  for(const key of ['form','wing','heart','companion']) $(key).addEventListener('change',()=>{runner.configure({[key]:['wing','heart'].includes(key)?$(key).checked:$(key).value});$('preset').value='custom';render();});
  for(const key of ['enabled','closeHeroPop','looseCartWheels']) $('jank-'+key).addEventListener('change',()=>{runner.configure({['jank.'+key]:$('jank-'+key).checked});$('preset').value='custom';render();});
  $('flags').addEventListener('change',e=>{if(e.target.dataset.flag){runner.configure({['flags.'+e.target.dataset.flag]:e.target.checked});render();}});
  $('quest-list').addEventListener('change',e=>{if(e.target.dataset.questFlag&&!runner.active){runner.configure({['flags.'+e.target.dataset.questFlag]:e.target.checked});render();}});
  $('modern').addEventListener('click',()=>{runner.configure({'jank.enabled':false,'jank.closeHeroPop':false,'jank.looseCartWheels':false});$('preset').value='custom';render();});
  $('preset').addEventListener('change',()=>{
    const p=$('preset').value;if(p==='custom')return;
    const s=initial();s.form=p==='arrival'?'torso':'standing';s.wing=['wing','heart','jank'].includes(p);s.heart=['heart','jank'].includes(p);s.jank={enabled:p==='jank',closeHeroPop:p==='jank',looseCartWheels:p==='jank'};
    runner.configure({form:s.form,wing:s.wing,heart:s.heart,companion:s.companion,'jank.enabled':s.jank.enabled,'jank.closeHeroPop':s.jank.closeHeroPop,'jank.looseCartWheels':s.jank.looseCartWheels});render();notice('Situation changed. Existing local facts and reading history are preserved.');
  });
  $('search').addEventListener('input',renderArchive);
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||!runner.active)return;
    if(e.key==='Escape'){e.preventDefault();runner.abort();render();focusConversation();}
    else if(/^[1-9]$/.test(e.key)){e.preventDefault();runner.choose(Number(e.key)-1);render();focusConversation();}
    else if(e.key==='Enter'&&runner.node()?.end&&e.target.tagName!=='BUTTON'){e.preventDefault();runner.finish();render();focusConversation();}
  });
  function download(name,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  $('export-notebook').addEventListener('click',()=>download('bon3dr-dialogue-notebook.json',JSON.stringify(runner.save(),null,2),'application/json'));
  $('export-transcript').addEventListener('click',()=>download('bon3dr-dialogue-transcript.txt','Bon3D/R dialogue drafts, not canon\n'+VERSION+'\n\n'+runner.transcript.map(e=>`${e.sequence}. ${e.type}${e.speaker?' / '+e.speaker:''}: ${e.text||e.scene||e.id||JSON.stringify(e.patch||{})}${e.effects?.length?' | '+JSON.stringify(e.effects):''}`).join('\n\n'),'text/plain'));
  $('import-button').addEventListener('click',()=>$('import-file').click());
  $('import-file').addEventListener('change',async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>12000000)throw new Error('Notebook exceeds the 12 MB import limit.');const data=JSON.parse(await f.text());runner.restore(data);$('preset').value='custom';render();notice('Notebook restored. No game save was read or written.');}catch(error){notice('Import declined: '+error.message);}finally{e.target.value='';}});
  $('reset').addEventListener('click',()=>{
    if(!freshArmed){freshArmed=true;$('reset').textContent='Confirm fresh notebook';notice('Export first if you want to keep this notebook. Click again to reset.');setTimeout(()=>{freshArmed=false;$('reset').textContent='Start a fresh notebook';},7000);return;}
    const fresh=new Runner(bank);runner.restore(fresh.save());freshArmed=false;$('reset').textContent='Start a fresh notebook';$('preset').value='custom';render();notice('Fresh notebook started. Draft content is unchanged.');
  });
  render();
})();
