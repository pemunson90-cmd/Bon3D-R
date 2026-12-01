// Scripted adapter checks with a small fake DOM. No browser, layout or device claims.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import vm from 'node:vm';
import './core.js';
const Q=globalThis.QuestLab, root=new URL('./',import.meta.url);
const source=await readFile(new URL('app.js',root),'utf8');
const html=await readFile(new URL('index.html',root),'utf8');
const KEY='bon3dr.prototype.quest-lab.v1',checks=[];
function boot(entries=[],{denied=false,full=false}={}) {
  const nodes=new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(([,id])=>[id,{id,textContent:'',innerHTML:'',disabled:false,dataset:{},parentElement:{dataset:{}},setAttribute(){}}]));
  const handlers={},saved=new Map(entries),accesses=[],intervals=new Map();let nextTimer=0;
  const localStorage={
    getItem(k){accesses.push(k);if(denied)throw new Error('Storage denied');return saved.get(k)??null;},
    setItem(k,v){accesses.push(k);if(denied||full)throw new Error('Storage full');saved.set(k,v);},
  };
  const context=vm.createContext({
    QuestLab:Q,console,localStorage,window:{},navigator:{},
    document:{getElementById(id){assert.ok(nodes.has(id),`Missing ${id}`);return nodes.get(id);},addEventListener(type,fn){handlers[type]=fn;},querySelector(){return null;},activeElement:null},
    requestAnimationFrame(){},setInterval(fn){const n=++nextTimer;intervals.set(n,fn);return n;},clearInterval(n){intervals.delete(n);},setTimeout(){},
  });
  vm.runInContext(source,context);
  const click=(kind,value)=>handlers.click({target:{closest(){return {dataset:{[kind]:value}};}}});
  const press=id=>{assert.equal(nodes.get(id).disabled,false,`${id} is disabled`);return nodes.get(id).onclick();};
  return {nodes,saved,accesses,click,press,intervals};
}
const check=(question,fn)=>{fn();checks.push({question,result:'PASS'});};
check('Does the app boot and apply world actions through its actual event adapter?',()=>{
  const u=boot([['bon3dr.save.v1','untouched-campaign']]);
  assert.equal(u.nodes.get('location').textContent,'Workshop');
  u.click('move','cache');u.click('work','gear');u.click('move','mechanism');u.click('work','fit');
  assert.equal(u.nodes.get('favor-count').textContent,`1 / ${Q.QUESTS.length}`);
  assert.match(u.nodes.get('scene-caption').textContent,/Far landing/);
  assert.match(u.nodes.get('world').innerHTML,/CARETAKER/);
  assert.equal(Q.unpack(u.saved.get(KEY)).state.flags.has('quest_lab_gate_done'),true);
  assert.equal(u.saved.get('bon3dr.save.v1'),'untouched-campaign');
  assert.ok(u.accesses.every(k=>k.startsWith(KEY)));
});
check('Do preview stepping, autoplay and return leave the live saved run unchanged?',()=>{
  const u=boot();u.click('move','cache');const before=u.saved.get(KEY);
  u.click('route','ordered');u.press('replay-play');
  const advance=[...u.intervals.values()][0];for(let i=0;i<Q.SCENARIOS[0].actions.length;i++)advance();
  assert.equal(u.intervals.size,0);assert.equal(u.nodes.get('favor-count').textContent,`3 / ${Q.QUESTS.length}`);
  assert.equal(u.saved.get(KEY),before);u.press('replay-resume');
  assert.equal(u.nodes.get('location').textContent,'Parts rack');assert.equal(u.nodes.get('favor-count').textContent,`0 / ${Q.QUESTS.length}`);
});
check('Can a replay prefix become live and undo restore the preceding run?',()=>{
  const u=boot();u.click('move','cache');const before=u.saved.get(KEY);
  u.click('route','world-first');for(let i=0;i<4;i++)u.press('replay-next');u.press('replay-fork');
  assert.equal(Q.count(Q.unpack(u.saved.get(KEY)).state),1);
  u.press('undo-run');assert.equal(u.saved.get(KEY),before);
  u.press('new-run');assert.equal(u.nodes.get('location').textContent,'Workshop');u.press('undo-run');assert.equal(u.saved.get(KEY),before);
});
check('Does backup recovery retain corrupt bytes, including when storage is full?',()=>{
  const good=JSON.stringify(Q.pack(Q.SCENARIOS[1].actions));
  for(const full of [false,true]){
    const u=boot([[KEY,'broken-main'],[KEY+'.bak',good]],{full});
    assert.equal(u.nodes.get('favor-count').textContent,`1 / ${Q.QUESTS.length}`);
    assert.ok([...u.saved.values()].includes('broken-main'));
    u.click('work','visit');assert.ok([...u.saved.values()].includes('broken-main'));
  }
  const u=boot([[KEY,'broken-main'],[KEY+'.bak','broken-backup']]);u.click('work','visit');
  assert.ok([...u.saved.values()].includes('broken-main'));assert.ok([...u.saved.values()].includes('broken-backup'));
});
check('Can the session play when all browser storage calls are denied?',()=>{
  const u=boot([],{denied:true});u.click('move','cache');u.click('work','gear');
  assert.equal(u.nodes.get('location').textContent,'Parts rack');assert.equal(u.nodes.get('save-status').textContent,'Export to keep');
  assert.match(u.nodes.get('inventory').innerHTML,/Carrying gear/);
});
check('Do both resource branches show their current consequences and preserve live state during preview?',()=>{
  for(const id of ['pump-first','bench-first-recovery']){
    const u=boot();u.click('move','cache');const before=u.saved.get(KEY),route=Q.SCENARIOS.find(r=>r.id===id);
    u.click('route',id);for(let n=0;n<route.actions.length;n++)u.press('replay-next');
    const s=Q.replay(route.actions).state;
    for(const c of Q.consequences(s))assert.ok(u.nodes.get('consequences').innerHTML.includes(c.value));
    assert.match(u.nodes.get('world').innerHTML,/DRAINED/);assert.match(u.nodes.get('scene-caption').textContent,/Runner:/);
    assert.equal(u.saved.get(KEY),before);u.press('replay-fork');
    assert.deepEqual(Q.snapshot(Q.unpack(u.saved.get(KEY)).state),Q.snapshot(s));
  }
});
check('Does scrubbing the recovery route restore the locked passage and resource choice before completion?',()=>{
  const u=boot(),route=Q.SCENARIOS.find(r=>r.id==='bench-first-recovery');
  u.click('route',route.id);for(let n=0;n<route.actions.length;n++)u.press('replay-next');
  assert.match(u.nodes.get('world').innerHTML,/DRAINED/);
  u.nodes.get('replay-position').value='0';u.nodes.get('replay-position').oninput();
  assert.ok(!u.nodes.get('world').innerHTML.includes('DRAINED'));
  assert.equal(u.nodes.get('favor-count').textContent,`0 / ${Q.QUESTS.length}`);
  assert.ok(!u.saved.has(KEY));
});
const u=boot();u.click('move','cache');const before=u.saved.get(KEY);
await u.nodes.get('import').onchange({target:{files:[{size:10,text:async()=>'{bad'}],value:'bad.json'}});
assert.equal(u.saved.get(KEY),before);assert.equal(u.nodes.get('feedback-title').textContent,'Import rejected');
checks.push({question:'Does a rejected import preserve the current live run?',result:'PASS'});
await mkdir(new URL('evidence/',root),{recursive:true});
const report={build:Q.BUILD,generatedAt:new Date().toISOString(),kind:'Node fake-DOM event adapter evidence only; no rendered browser, real DOM or real localStorage',checks};
await writeFile(new URL('evidence/ui-report.json',root),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
