// Prove complete quest paths from fresh notebook facts, using actual dialogue transactions.
// Body/ability/companion situations are explicit preview conditions; quest facts are never staged.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { loadBank } from './bank-loader.mjs';
import './engine.js';
const { bank }=await loadBank();
const { Runner, initial, matches, get, set, questView }=DialogueCore;
const clone=value=>JSON.parse(JSON.stringify(value));
const domains={form:['torso','standing'],wing:[false,true],heart:[false,true],companion:['none','francis','nose','lilith'],'jank.enabled':[false,true],'jank.closeHeroPop':[false,true],'jank.looseCartWheels':[false,true]};
const report={scope:'Actual complete quest transactions from fresh facts, plus declared consequences and migration',quests:[],status:'PASS'};
const routes=[],branchRoutes=[],allEdges=new Set();let sceneRuns=0;
assert.equal(new Set(bank.quests.map(q=>q.id)).size,bank.quests.length,'Unique quest IDs');

function sceneRoutes(scene,state){
  const key=(node,s)=>node+':'+JSON.stringify(s.flags),graph=new Map(),start=key(scene.entry,state);
  graph.set(start,{node:scene.entry,state:clone(state),path:[],edges:[]});const queue=[start];
  for(let i=0;i<queue.length;i++){
    const item=graph.get(queue[i]),node=scene.nodes[item.node];if(node.end)continue;
    for(const [index,choice] of node.choices.entries())if(matches(item.state,choice.when)){
      const next=clone(item.state);for(const effect of choice.effects||[])set(next,effect.path,effect.value);
      const dest=key(choice.to,next);item.edges.push({index,dest});
      if(!graph.has(dest)){graph.set(dest,{node:choice.to,state:next,path:[...item.path,index],edges:[]});queue.push(dest);}
    }
    assert.ok(queue.length<1000,scene.id+' graph budget');
  }
  const exits=new Map([...graph].filter(([,item])=>scene.nodes[item.node].end).map(([k])=>[k,[]]));
  let changed=true;while(changed){changed=false;for(const [k,item] of graph){if(exits.has(k))continue;const edge=item.edges.find(e=>exits.has(e.dest));if(edge){exits.set(k,[edge.index,...exits.get(edge.dest)]);changed=true;}}}
  assert.equal(exits.size,graph.size,scene.id+' every node can finish');
  const found=new Map();for(const item of graph.values())for(const edge of item.edges){const path=[...item.path,edge.index,...exits.get(edge.dest)];found.set(path.join(','),path);}
  return [...found.values()];
}

for(const quest of bank.quests){
  assert.ok(quest.outcomes.length>=2,quest.id+' meaningful alternatives');
  assert.ok(new Set(quest.npcs).size>=2,quest.id+' involves different people');
  assert.equal(new Set(quest.stages.map(s=>s.id)).size,quest.stages.length,quest.id+' unique stage IDs');
  assert.equal(new Set(quest.outcomes.map(o=>o.id)).size,quest.outcomes.length,quest.id+' unique outcome IDs');
  assert.ok(quest.flags.some(f=>f.kind==='relationship'),quest.id+' relationship consequences');
  for(const f of quest.flags)if(f.kind==='relationship')assert.ok(quest.npcs.includes(f.owner),quest.id+' relationship owner');
  const scenes=bank.scenes.filter(s=>s.quest===quest.id);
  const declared=new Set(quest.flags.map(f=>'flags.'+f.id));
  const requiredEdges=new Set(),rules=[];
  for(const stage of quest.stages){assert.ok(stage.scenes.length);for(const id of stage.scenes)assert.ok(scenes.some(s=>s.id===id),quest.id+' stage scene '+id);rules.push(...stage.when);}
  for(const outcome of quest.outcomes)rules.push(...outcome.when);
  for(const scene of scenes){
    assert.ok(quest.npcs.includes(scene.npc),scene.id+' participant');rules.push(...(scene.when||[]));
    for(const [id,node] of Object.entries(scene.nodes))for(const [i,c] of (node.choices||[]).entries()){
      requiredEdges.add(`${scene.id}:${id}:${i}`);rules.push(...(c.when||[]));
      for(const e of c.effects||[])assert.ok(declared.has(e.path),scene.id+' changes only its own quest facts');
    }
  }
  for(const rule of rules){assert.ok(['eq','ne'].includes(rule.op),quest.id+' supported condition');if(rule.path.startsWith('flags.')){assert.ok(declared.has(rule.path),quest.id+' independent quest prerequisite');assert.equal(typeof rule.value,'boolean');}else{assert.ok(domains[rule.path]?.includes(rule.value),quest.id+' condition domain');}}
  const conditions=[...new Set(rules.map(r=>r.path).filter(p=>!p.startsWith('flags.')))];
  const starts=[];function situations(i,s){if(i===conditions.length){starts.push(clone(s));return;}const p=conditions[i];assert.ok(domains[p],p);for(const value of domains[p]){set(s,p,value);situations(i+1,s);}}situations(0,initial());
  const reachedOutcomes=new Map(),reachedEdges=new Map(),reachedStages=new Set();let states=0;
  for(const start of starts){
    const rootRunner=new Runner(bank);rootRunner.state=clone(start);
    const queue=[{save:rootRunner.save(),steps:[]}],visited=new Set();
    const sig=save=>JSON.stringify([quest.flags.map(f=>get(save.state,'flags.'+f.id)),save.seen.filter(id=>scenes.some(s=>s.id===id)).sort()]);visited.add(sig(queue[0].save));
    for(let i=0;i<queue.length;i++){
      const current=queue[i],view=questView(quest,current.save.state);states++;
      assert.notEqual(view.status,'conflict',quest.id+' no conflicting or uncovered stage after committed play');
      if(view.status==='complete'){
        assert.equal(scenes.filter(s=>matches(current.save.state,s.when)).length,0,quest.id+' completed steps cannot be re-granted by ordinary Talk');
        if(!reachedOutcomes.has(view.outcome.id))reachedOutcomes.set(view.outcome.id,{quest:quest.id,outcome:view.outcome.id,situation:start,steps:current.steps,finalFlags:current.save.state.flags});
        const roundtrip=new Runner(bank);roundtrip.restore(current.save);assert.equal(questView(quest,roundtrip.state).outcome.id,view.outcome.id,'Outcome persists');
        continue;
      }
      reachedStages.add(view.stage.id);
      assert.ok(scenes.filter(s=>matches(current.save.state,s.when)).every(s=>view.stage.scenes.includes(s.id)),quest.id+' ordinary Talk and quest board agree on the current step');
      const available=view.stage.scenes.map(id=>scenes.find(s=>s.id===id)).filter(s=>matches(current.save.state,s.when));
      assert.ok(available.length,quest.id+' current task has a playable scene');
      for(const scene of available)for(const choices of sceneRoutes(scene,current.save.state)){
        const run=new Runner(bank);run.restore(current.save);assert.ok(run.start(scene.id));
        const traversed=[];for(const index of choices){const edge=`${scene.id}:${run.active.nodeId}:${index}`;assert.ok(run.choose(index));traversed.push(edge);}
        assert.ok(run.finish());sceneRuns++;
        const steps=[...current.steps,{scene:scene.id,npc:scene.npc,choices}];
        for(const edge of traversed)if(!reachedEdges.has(edge)){reachedEdges.set(edge,{quest:quest.id,edge,situation:start,steps});allEdges.add(edge);}
        const save=run.save(),key=sig(save);
        if(!visited.has(key)){visited.add(key);queue.push({save,steps});}
      }
      assert.ok(queue.length<3000,quest.id+' bounded reachable quest states');
    }
  }
  for(const outcome of quest.outcomes)assert.ok(reachedOutcomes.has(outcome.id),quest.id+' unreachable outcome '+outcome.id);
  for(const stage of quest.stages)assert.ok(reachedStages.has(stage.id),quest.id+' unreachable stage '+stage.id);
  for(const edge of requiredEdges)assert.ok(reachedEdges.has(edge),quest.id+' unreachable choice from fresh facts '+edge);
  // At least one full outcome must be reachable with the starting torso and no abilities.
  assert.ok([...reachedOutcomes.values()].some(r=>r.situation.form==='torso'&&!r.situation.wing&&!r.situation.heart&&r.situation.companion==='none'),quest.id+' default-body route');
  const sample=[...reachedOutcomes.values()][0],reset=new Runner(bank);reset.state=clone(sample.situation);
  for(const step of sample.steps){assert.ok(reset.start(step.scene));for(const i of step.choices)reset.choose(i);reset.finish();}
  reset.state.flags.morrow_route=true;const otherSeen=reset.seen.filter(id=>!scenes.some(s=>s.id===id));assert.ok(reset.resetQuest(quest.id));assert.equal(reset.state.flags.morrow_route,true);assert.deepEqual(reset.seen,otherSeen);assert.equal(questView(quest,reset.state).status,'active');
  report.quests.push({id:quest.id,region:quest.region,scenes:scenes.length,outcomes:reachedOutcomes.size,stages:reachedStages.size,choices:reachedEdges.size,bodySituations:starts.length,reachableNotebookStates:states});
  routes.push(...reachedOutcomes.values());
  branchRoutes.push(...reachedEdges.values());
}
assert.ok(bank.quests.length>=21,'Expanded atlas quest floor');
for(const region of new Set(bank.npcs.map(n=>n.region)))assert.ok(bank.quests.filter(q=>q.region===region).length>=2,region+' quest depth');
const oldHtml=await readFile(new URL('./checkpoints/pre-expansion-20261201-v03/fieldbook-v03.html',import.meta.url),'utf8');
const oldBank=JSON.parse(oldHtml.match(/globalThis\.DIALOGUE_BANK=([\s\S]*?);<\/script>/)[1]);
for(const oldScene of oldBank.scenes)assert.deepEqual(bank.scenes.find(s=>s.id===oldScene.id),oldScene,'Original scene preserved '+oldScene.id);
for(const oldNpc of oldBank.npcs){const n=bank.npcs.find(n=>n.id===oldNpc.id);for(const bark of oldNpc.barks)assert.deepEqual(n.barks.find(b=>b.id===bark.id),bark,'Original bark preserved');}
const migrated=new Runner(bank),v3={...new Runner(bank).save(),version:'dialogue-fieldbook-0.3.0',state:{...initial(),flags:{morrow_route:true}},seen:['morrow_arrival']};migrated.restore(v3);assert.equal(migrated.state.flags.morrow_route,true);assert.ok(migrated.seen.includes('morrow_arrival'));assert.equal(migrated.save().version,'dialogue-fieldbook-0.4.0');
report.totalQuests=bank.quests.length;report.outcomes=routes.length;report.newChoiceWitnesses=allEdges.size;report.actualSceneTransactions=sceneRuns;report.preservedOriginalScenes=oldBank.scenes.length;report.migration='v0.3 notebook facts and history retained';
await writeFile(new URL('./evidence/quest-verification.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
await writeFile(new URL('./evidence/quest-outcome-paths.json',import.meta.url),JSON.stringify(routes,null,2)+'\n');
await writeFile(new URL('./evidence/quest-branch-witnesses.json',import.meta.url),JSON.stringify(branchRoutes,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
