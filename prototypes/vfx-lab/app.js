(function () {
  'use strict';
  const C=VFXCore,R=VFXRender,$=id=>document.getElementById(id),s=C.createState();
  let style='marrow',reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches,intensity=1,paused=false;
  let cue={kind:'bonk',label:C.LABELS.bonk,duration:.85},cueAge=0,lastEvent=0,last=0;
  let runMeta=null,recorded=false,previewPlaying=true,listKey='';
  const history=[],results=[];
  const held=new Set(),pointers=new Map(),contexts=[];
  $('build').textContent=C.BUILD;
  C.STYLES.forEach(v=>{const b=document.createElement('button');b.textContent=v.name;b.dataset.style=v.id;b.setAttribute('aria-pressed',String(v.id===style));b.onclick=()=>setStyle(v.id);$('styles').append(b);
    const card=document.createElement('article');card.className='compare-card';card.innerHTML=`<h3>${v.name}</h3><p>${v.tag}</p><canvas width="320" height="210" aria-label="${v.name} effect preview"></canvas><p class="effect-spec"></p>`;$('compare').append(card);contexts.push({ctx:card.querySelector('canvas').getContext('2d'),id:v.id,spec:card.querySelector('.effect-spec')});});
  function selectCue(next){cue=next;cueAge=0;previewPlaying=true;}
  function sampleCue(kind){
    if(kind!=='simultaneous')return {kind,label:C.LABELS[kind],duration:C.DURATIONS[kind]};
    return C.composeCue([{kind:'safe',label:'DANGER CLEAR',start:0,batch:'sample',priority:0},{kind:'poke',label:'POKE HIT',start:0,batch:'sample',priority:1,dx:-1,dy:0},{kind:'reward',label:'+1 SYNC SEAL',start:0,batch:'sample',priority:2}]);
  }
  ['bonk','poke','miss','blocked','ready','interact','danger','dangerActive','reward','lateDodge','nearMiss','simultaneous'].forEach(kind=>{
    const b=document.createElement('button');b.textContent={bonk:'Bonk impact',poke:'Poke hit',miss:'Poke miss',blocked:'Poke blocked',ready:'Ready',interact:'Activated',danger:'Warning',dangerActive:'Danger active',reward:'Reward',lateDodge:'Late dodge',nearMiss:'Near miss',simultaneous:'3 simultaneous cues'}[kind];
    b.onclick=()=>selectCue(sampleCue(kind));$('samples').append(b);
  });
  function changedSettings(){if(runMeta&&!s.completed)runMeta.mixed=true;}
  function setStyle(id){if(style!==id)changedSettings();style=id;document.querySelectorAll('[data-style]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.style===style)));}
  function motion(){document.body.classList.toggle('reduced',reduced);$('reduced').checked=reduced;$('motionNote').textContent=reduced?'Reduced motion: fixed stamps with no decorative travel, spin or scaling. Late dodge holds 2.1s, near miss 1.7s, simultaneous lanes 3.2s. Live countdowns keep their real timings.':'Full motion: localized bursts and trails. Late dodge lasts 1.15s, near miss 0.75s, simultaneous comparison 2.8s. No camera shake or full-screen flashes.';}
  motion();$('reduced').onchange=e=>{changedSettings();reduced=e.target.checked;motion();};
  $('intensity').oninput=e=>{changedSettings();intensity=Number(e.target.value);$('intensityValue').textContent=intensity.toFixed(2)+'x';};
  function clearInput(){held.clear();pointers.clear();}
  function togglePause(){paused=!paused;previewPlaying=!paused;clearInput();$('pause').textContent=paused?'Resume':'Pause';$('pause').setAttribute('aria-pressed',String(paused));}
  $('pause').onclick=togglePause;
  $('replay').onclick=()=>{cueAge=0;previewPlaying=true;};$('scrub').oninput=e=>{if(!paused)togglePause();previewPlaying=false;cueAge=Number(e.target.value);};
  function beginRoute(kind){C.startRoute(s,kind);runMeta={style,reduced,intensity,mixed:false,routeKind:kind};recorded=false;$('target').value='open';clearInput();lastEvent=s.serial;if(paused)togglePause();$('world').focus({preventScroll:true});}
  $('route').onclick=()=>beginRoute('classic');$('extended').onclick=()=>beginRoute('extended');
  function practice(room){C.startPractice(s,room);runMeta=null;recorded=false;$('target').value='open';clearInput();lastEvent=s.serial;if(paused)togglePause();$('world').focus({preventScroll:true});}
  $('practice').onclick=()=>practice('course');$('annexPractice').onclick=()=>practice('annex');
  $('target').onchange=e=>{if(!s.route)s.targetBlocked=e.target.value==='blocked';};
  function act(name){if(!paused)C.action(s,name);}
  document.querySelectorAll('[data-action]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();act(b.dataset.action);});b.addEventListener('click',e=>{if(!e.detail)act(b.dataset.action);});});
  document.querySelectorAll('[data-move]').forEach(b=>{b.addEventListener('pointerdown',e=>{e.preventDefault();if(paused)return;b.setPointerCapture(e.pointerId);pointers.set(e.pointerId,b.dataset.move);});for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,e=>pointers.delete(e.pointerId));});
  const movement={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'};
  document.addEventListener('keydown',e=>{if(e.ctrlKey||e.altKey||e.metaKey||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)||e.target.isContentEditable)return;
    if(movement[e.code]){e.preventDefault();if(!paused)held.add(e.code);return;}
    if(e.repeat)return;const action={KeyB:'bonk',KeyJ:'poke',KeyE:'interact'}[e.code];if(action){e.preventDefault();act(action);}if(e.code==='KeyP'){e.preventDefault();togglePause();}});
  document.addEventListener('keyup',e=>held.delete(e.code));window.addEventListener('blur',()=>{clearInput();if(!paused)togglePause();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInput();if(!paused)togglePause();}});
  function input(){const dirs=new Set([...held].map(k=>movement[k]).concat([...pointers.values()]));return{x:Number(dirs.has('right'))-Number(dirs.has('left')),y:Number(dirs.has('down'))-Number(dirs.has('up'))};}
  function recordEvents(){
    const fresh=s.events.filter(e=>e.id>lastEvent);if(!fresh.length)return;
    const grouped=new Set();
    for(const e of fresh){lastEvent=e.id;if(e.batch){if(grouped.has(e.batch))continue;grouped.add(e.batch);history.unshift(C.composeCue(fresh.filter(item=>item.batch===e.batch)));}else history.unshift({...e});}
    history.length=Math.min(12,history.length);cue=C.composeCue(fresh);cueAge=0;previewPlaying=!paused;
    $('history').replaceChildren();history.forEach(e=>{const b=document.createElement('button');b.textContent=`${e.start.toFixed(1)}s / ${e.label}`;b.onclick=()=>selectCue({...e});$('history').append(b);});
  }
  function recordResult(){if(!s.completed||recorded||!runMeta)return;recorded=true;results.unshift({...runMeta,elapsed:s.elapsed,retries:s.mistakes,reads:s.trialStats.filter(t=>t.success)});results.length=Math.min(6,results.length);$('results').replaceChildren();results.forEach(r=>{const row=document.createElement('div');row.className='run-result';const name=C.STYLES.find(v=>v.id===r.style).name;row.textContent=`${r.mixed?'Mixed settings':name} / ${r.routeKind==='extended'?'10-step relay':'Classic 5'} / ${r.elapsed.toFixed(1)}s / ${r.retries} retries`;const sub=document.createElement('small');sub.textContent=`Started: ${name}, ${r.reduced?'reduced':'full'} motion, ${r.intensity.toFixed(2)}x detail`;row.append(sub);if(r.reads.length){const readings=document.createElement('small');readings.textContent=r.reads.map(t=>t.id==='late'?`Late: ${Math.round(t.exitLead*1000)}ms`:t.id==='near'?`Near: ${t.clearance.toFixed(1)} units`:'Mixer: 3 same-tick cues').join(' / ');row.append(readings);}$('results').append(row);});}
  function hud(){const ready=s.cooldown<.0001;$('actionState').textContent=ready?'POKE READY':`RECOVER ${s.cooldown.toFixed(1)}s`;$('cooldown').value=1-s.cooldown/.5;$('interactState').textContent=s.ready?'E / INTERACT READY':'INTERACT: not ready';
    if($('message').textContent!==s.message)$('message').textContent=s.message;
    $('mode').textContent=paused?'COURSE PAUSED':s.completed?'ROUTE COMPLETE':s.route?(s.routeKind==='extended'?'10-STEP RELAY / '+(s.room==='annex'?'BAY 2':'BAY 1'):'CHALLENGE ROUTE'):s.room==='annex'?'ANNEX PRACTICE':'FREE PRACTICE';$('timer').textContent=s.elapsed.toFixed(1)+'s';$('retries').textContent=s.mistakes+' retries';$('route').textContent=s.route&&s.routeKind==='classic'?'Restart classic route':'Classic route / 5 steps';$('target').disabled=s.route||s.room==='annex';
    const steps=s.route?C.getRoute(s):C.getStations(s),key=steps.map(t=>t.id).join(',');
    if(key!==listKey){listKey=key;$('routeSteps').replaceChildren();steps.forEach(t=>{const li=document.createElement('li');li.textContent=t.name;$('routeSteps').append(li);});}
    [...$('routeSteps').children].forEach((li,i)=>{const done=s.route?i<s.step:steps[i].id==='finale'?s.annexCollected:s.annexDone[steps[i].id]||false;li.className=done?'done':s.route&&i===s.step?'current':'';li.textContent=(done?'✓ ':'')+steps[i].name;});
    $('trialStatus').textContent=C.trialReadout(s);
    const transcript=(cue.events?cue.events.map(e=>e.label).join(' | '):cue.label)+(cue.detail?' / '+cue.detail:'');
    if($('cueTranscript').textContent!==transcript)$('cueTranscript').textContent=transcript;
    $('scrub').value=String(Math.min(3.5,cueAge));$('cueAge').textContent=Math.min(3.5,cueAge).toFixed(2)+'s';$('cueLabel').textContent=cue.label;}
  const ctx=$('world').getContext('2d');
  function frame(t){const dt=last?Math.min((t-last)/1000,.05):0;last=t;if(!paused)C.tick(s,dt,input());if(previewPlaying)cueAge=Math.min(3.5,cueAge+dt);recordEvents();recordResult();
    R.world(ctx,s,{style,reduced,intensity});contexts.forEach(v=>{R.sample(v.ctx,cue,cueAge,v.id,reduced,intensity);const plan=C.effectPlan(cue.kind,v.id,reduced,intensity);v.spec.textContent=`${plan.duration.toFixed(2)}s cue / ${cue.events?'3 reserved lanes':plan.particles+' detail budget'} / ${reduced?'static':'animated'}`;});hud();requestAnimationFrame(frame);}
  requestAnimationFrame(frame);
})();
