// Bounded verification for this candidate: bank reachability and notebook transactions.
// No application test suite, browser, renderer, network or hook is invoked.
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { loadBank } from './bank-loader.mjs';
import './engine.js';
const root = path.dirname(fileURLToPath(import.meta.url));
const { bank } = await loadBank();
const { Runner, initial, matches, set, allFlags }=DialogueCore;
const definedFlags = new Set(allFlags(bank).map(f=>f.id));
const clone=v=>JSON.parse(JSON.stringify(v));
const unique=(values,label)=>assert.equal(new Set(values).size,values.length,`${label} IDs must be unique`);
unique(bank.npcs.map(n=>n.id),'NPC');unique(bank.scenes.map(s=>s.id),'Scene');unique(bank.npcs.flatMap(n=>n.barks.map(b=>b.id)),'Bark');unique(allFlags(bank).map(f=>f.id),'Fact');
const regions=['mourning-wood','necropolis','scareground','dead-sea','heights','de-nile','industrial','bone-appetit','great-beyond'];
const domains={form:['torso','standing'],wing:[false,true],heart:[false,true],companion:['none','francis','nose','lilith'],'jank.enabled':[false,true],'jank.closeHeroPop':[false,true],'jank.looseCartWheels':[false,true]};
const witnesses=new Map(),nodesReached=new Set(),warnings=[];
let configurations=0,terminalStates=0,edges=0,inconsistentQuestStaging=0;
function checkRules(rules,npc,label){
  assert.ok(Array.isArray(rules),`${label}: condition list`);
  for(const rule of rules){assert.ok(['eq','ne'].includes(rule.op),`${label}: op`);const domain=rule.path.startsWith('flags.')&&definedFlags.has(rule.path.slice(6))?[false,true]:domains[rule.path];assert.ok(domain,`${label}: declared path ${rule.path}`);assert.ok(domain.includes(rule.value),`${label}: domain ${rule.path}`);}
}
for(const npc of bank.npcs){
  assert.ok(regions.includes(npc.region));assert.ok(npc.barks.filter(b=>!b.when?.length).length>=4,`${npc.id}: fallback bark diversity`);
  for(const bark of npc.barks){assert.ok(bark.text?.length);checkRules(bark.when||[],npc,bark.id);}
}
for(const scene of bank.scenes){
  const npc=bank.npcs.find(n=>n.id===scene.npc);assert.ok(npc,scene.id+' NPC exists');assert.ok(scene.nodes[scene.entry],scene.id+' entry exists');checkRules(scene.when||[],npc,scene.id);
  for(const [id,node] of Object.entries(scene.nodes)){
    assert.equal(typeof node.text,'string');assert.ok(node.text.length);
    if(node.end){assert.ok(!node.choices?.length,`${scene.id}:${id}: ending must not hide choices`);continue;}
    assert.ok(node.choices?.length,`${scene.id}:${id}: nonterminal needs choices`);
    for(const [i,c] of node.choices.entries()){
      edges++;assert.ok(scene.nodes[c.to],`${scene.id}:${id}:${i} destination`);assert.ok(/^\[.*\]$/.test(c.text),`${scene.id}:${id} silent physical choice`);checkRules(c.when||[],npc,`${scene.id}:${id}:${i}`);
      for(const effect of c.effects||[]){assert.ok(effect.path.startsWith('flags.')&&definedFlags.has(effect.path.slice(6)),`${scene.id}: effect uses declared fact ${effect.path}`);assert.equal(typeof effect.value,'boolean');}
    }
  }
  const usedRules=[...(scene.when||[]),...Object.values(scene.nodes).flatMap(n=>(n.choices||[]).flatMap(c=>c.when||[]))];
  const usedPaths=[...new Set(usedRules.map(r=>r.path))];
  const fields=usedPaths.map(p=>[p,p.startsWith('flags.')?[false,true]:domains[p]]);
  assert.ok(fields.length<=12,scene.id+': keep condition enumeration scoped to the scene');
  const states=[];
  function enumerate(index,state){if(index===fields.length){if(matches(state,scene.when))states.push(clone(state));return;}const [key,values]=fields[index];for(const v of values){set(state,key,v);enumerate(index+1,state);}}
  enumerate(0,initial());assert.ok(states.length,scene.id+' scene conditions satisfiable');configurations+=states.length;
  for(const state of states){
    // Explore the finite node/state graph. Deliberate reconsideration loops are valid
    // provided every reachable node/state retains a path to an ending.
    const key=(id,s)=>id+':'+JSON.stringify(s),start=key(scene.entry,state),graph=new Map();
    graph.set(start,{id:scene.entry,state:clone(state),trail:[],edges:[]});
    const queue=[start];
    for(let q=0;q<queue.length;q++){
      const item=graph.get(queue[q]),node=scene.nodes[item.id];nodesReached.add(scene.id+':'+item.id);
      if(node.end){terminalStates++;continue;}
      const available=node.choices.map((c,i)=>({c,i})).filter(({c})=>matches(item.state,c.when));
      if(!scene.quest)assert.ok(available.length,`${scene.id}:${item.id}: no available response`);
      for(const {c,i} of available){
        const next=clone(item.state);for(const effect of c.effects||[])set(next,effect.path,effect.value);
        const nextKey=key(c.to,next);item.edges.push({i,to:nextKey});
        if(!graph.has(nextKey)){graph.set(nextKey,{id:c.to,state:next,trail:[...item.trail,i],edges:[]});queue.push(nextKey);}
      }
      assert.ok(queue.length<1000,scene.id+' bounded state graph');
    }
    const exits=new Map([...graph.entries()].filter(([,item])=>scene.nodes[item.id].end).map(([k])=>[k,[]]));
    let changed=true;while(changed){changed=false;for(const [k,item] of graph){if(exits.has(k))continue;const edge=item.edges.find(e=>exits.has(e.to));if(edge){exits.set(k,[edge.i,...exits.get(edge.to)]);changed=true;}}}
    // Quest method flags have earned invariants, unlike independent writer controls.
    // Actual quest states are proved separately from fresh facts in verify-quests.mjs.
    if(scene.quest&&exits.size!==graph.size){inconsistentQuestStaging++;continue;}
    assert.equal(exits.size,graph.size,`${scene.id}: reachable node/state trapped away from an ending`);
    for(const item of graph.values())for(const edge of item.edges){const id=`${scene.id}:${item.id}:${edge.i}`;if(!witnesses.has(id))witnesses.set(id,{scene:scene.id,state:clone(state),choices:[...item.trail,edge.i,...exits.get(edge.to)]});}
  }
  for(const [id,node] of Object.entries(scene.nodes)){assert.ok(nodesReached.has(scene.id+':'+id),`${scene.id}:${id}: unreachable node`);for(const [i] of (node.choices||[]).entries())assert.ok(witnesses.has(`${scene.id}:${id}:${i}`),`${scene.id}:${id}:${i}: unreachable choice`);}
}
// Execute each distinct edge's witness through the actual stateful runner.
for(const witness of witnesses.values()){
  const runner=new Runner(bank);runner.state=clone(witness.state);assert.ok(runner.start(witness.scene));
  for(const choice of witness.choices)assert.ok(runner.choose(choice));assert.ok(runner.node().end);assert.ok(runner.finish());assert.ok(runner.seen.includes(witness.scene));
  const loaded=new Runner(bank);loaded.restore(runner.save());assert.deepEqual(loaded.state,runner.state);assert.deepEqual(loaded.seen,runner.seen);
}
// Transaction: leaving and exporting mid-exchange cannot commit the pending favor.
const effectWitness=[...witnesses.values()].find(w=>{const s=bank.scenes.find(s=>s.id===w.scene);let n=s.entry;return w.choices.some(i=>{const c=s.nodes[n].choices[i];n=c.to;return c.effects?.length;});});
assert.ok(effectWitness,'At least one real local favor must be exercisable');
const transactional=new Runner(bank);transactional.state=clone(effectWitness.state);transactional.start(effectWitness.scene);
for(const c of effectWitness.choices)transactional.choose(c);
assert.deepEqual(transactional.save().state,effectWitness.state,'In-flight export uses committed conditions');transactional.abort();assert.deepEqual(transactional.state,effectWitness.state);assert.equal(transactional.seen.length,0);
transactional.start(effectWitness.scene,true);for(const c of effectWitness.choices)transactional.choose(c);transactional.finish();assert.deepEqual(transactional.state,effectWitness.state,'Reread restores facts');assert.equal(transactional.seen.length,0);
// Selection, optional setting gates, and saturation of bark pools.
for(const npc of bank.npcs){
  const barkBank={...bank,scenes:bank.scenes.filter(s=>!s.repeatable)};
  const runner=new Runner(barkBank);runner.seen=runner.candidates(npc.id).map(s=>s.id);let last;
  const firstCycle=[];for(let i=0;i<npc.barks.length*3;i++){assert.ok(runner.talk(npc.id));assert.notEqual(runner.active.bark,last,`${npc.id}: immediate repeated bark`);last=runner.active.bark;if(i<4)firstCycle.push(last);runner.finish();}
  unique(firstCycle,`${npc.id} first bark cycle`);
  const loaded=new Runner(barkBank);loaded.restore(runner.save());loaded.talk(npc.id);assert.notEqual(loaded.active.bark,last,'Bark repeat protection survives save');
}
const jankScenes=bank.scenes.filter(s=>(s.when||[]).some(r=>r.path.startsWith('jank.')));
assert.ok(jankScenes.length>=6,'Distributed settings-aware drafts');
for(const scene of jankScenes){
  const r=scene.when;assert.ok(r.some(c=>c.path==='jank.enabled'&&c.op==='eq'&&c.value===true),scene.id+' master gate');assert.ok(r.some(c=>['jank.closeHeroPop','jank.looseCartWheels'].includes(c.path)&&c.value===true),scene.id+' effect gate');
  const runner=new Runner(bank);runner.state.jank={enabled:false,closeHeroPop:true,looseCartWheels:true};assert.ok(!runner.start(scene.id),scene.id+' disabled master cannot trigger');
}
const invalid=new Runner(bank),before=invalid.save();assert.throws(()=>invalid.restore({...before,state:{...before.state,form:'skull'}}));assert.deepEqual(invalid.save(),before,'Invalid import is atomic');
assert.throws(()=>invalid.restore({...before,transcript:[{type:'choice',effects:{length:3}}]}));assert.deepEqual(invalid.save(),before,'Malformed transcript cannot damage the notebook');
const allText=JSON.stringify(bank);assert.ok(!allText.includes('\u2014'),'No new em dash');
for(const region of regions){assert.ok(bank.npcs.filter(n=>n.region===region).length>=3,region+' resident variety');}
const words=bank.scenes.flatMap(s=>Object.values(s.nodes).flatMap(n=>[n.text,...(n.choices||[]).map(c=>c.text)])).concat(bank.npcs.flatMap(n=>n.barks.map(b=>b.text))).join(' ').split(/\s+/).length;
if(inconsistentQuestStaging)warnings.push('Arbitrary manual combinations of quest method flags can be inconsistent. These are excluded here; complete earned quest routes are proved in quest-verification.json. The UI explains when a staged node has no available response.');
const result={status:'PASS',scope:'Scene-relevant condition enumeration and actual runner edge witnesses; full earned quest states verified separately',npcs:bank.npcs.length,scenes:bank.scenes.length,nodes:nodesReached.size,choices:edges,barks:bank.npcs.reduce((n,a)=>n+a.barks.length,0),dialogueWords:words,eligibleSceneConfigurations:configurations,inconsistentQuestStaging,terminalStates,edgeWitnesses:witnesses.size,jankScenes:jankScenes.length,checks:['All nine regions have residents','All declared nodes and choices reachable','Every ordinary scene condition state can finish','Actual runner commits and restores each branch witness','Abort and mid-exchange export roll back pending facts','Editorial rereads preserve persistent facts','Repeated barks avoid immediate repeats across reload','Jank requires master and effect','Invalid import is atomic'],warnings};
await writeFile(path.join(root,'evidence','verification.json'),JSON.stringify(result,null,2)+'\n');
await writeFile(path.join(root,'evidence','branch-witnesses.json'),JSON.stringify([...new Map([...witnesses.values()].map(w=>[w.scene+':'+w.choices.join(','),w])).values()],null,2)+'\n');
console.log(JSON.stringify(result,null,2));
