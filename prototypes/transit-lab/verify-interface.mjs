import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import vm from 'node:vm';
import {createHash} from 'node:crypto';

// A deliberately small DOM adapter, not a browser. It exercises the actual packed
// click/change/keyboard handlers and rendered strings, without layout or rendering.
const html=await readFile(new URL('./build/Franken-Line.html',import.meta.url),'utf8');
const script=html.match(/<script>([\s\S]*)<\/script>/)?.[1];
assert.ok(script,'offline script is present');
assert.ok(!/<(?:script|link|img|iframe)[^>]+(?:src|href)\s*=/i.test(html),'artifact must not reference external assets');
assert.ok(!/\b(?:fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|indexedDB)\b/.test(script),'artifact must not request network or access saves/storage');
assert.ok(!/^import /m.test(script),'file-open build must have no module imports');
const decode=s=>s.replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
let controls=[],active=null,download=null,blob=null;
const listeners={};
function parse(markup){
  controls=[];
  for(const match of markup.matchAll(/<(button|select|g)\b([^>]*)>([\s\S]*?)<\/\1>/g)){
    const tag=match[1],raw=match[2],attrs={};
    for(const a of raw.matchAll(/([\w-]+)="([^"]*)"/g))attrs[a[1]]=decode(a[2]);
    if(tag==='g'&&!attrs['data-action'])continue;
    const node={tag,id:attrs.id||'',dataset:{action:attrs['data-action'],id:attrs['data-id']},attrs,disabled:/\sdisabled(?:\s|$)/.test(raw),text:decode(match[3].replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim(),inner:match[3],
      focus(){active=this;},closest(){return this;},matches(sel){return sel==='g[data-action]'&&tag==='g'&&!!this.dataset.action;}};
    controls.push(node);
  }
}
const app={_html:'',set innerHTML(s){this._html=s;parse(s);},get innerHTML(){return this._html;},addEventListener(type,fn){listeners[type]=fn;},querySelectorAll(){return controls;},querySelector(){return controls.find(x=>x.tag==='button'&&x.attrs.class?.split(' ').includes('primary'));}};
const document={getElementById(id){return id==='app'?app:controls.find(n=>n.id===id);},createElement(){return {click(){download={filename:this.download,url:this.href};}};}};
const context=vm.createContext({document,Blob:class{constructor(parts){blob=parts.join('');}},URL:{createObjectURL(){return 'blob:local-synthetic';},revokeObjectURL(){}},setTimeout(fn){fn();}});
new vm.Script(script,{filename:'Franken-Line.html:inline'}).runInContext(context);
const result={scope:'Packaged HTML through a minimal synthetic DOM adapter. No browser, pixels, layout, real input device, or audio verification.',artifactSha256:createHash('sha256').update(html).digest('hex'),checks:[],actions:[]};
function check(name,fn){fn();result.checks.push({name,ok:true});console.log('PASS '+name);}
function click(type,id=''){
  const n=controls.find(c=>c.tag==='button'&&c.dataset.action===type&&c.dataset.id===id);
  assert.ok(n,`button ${type}/${id} must exist`);assert.ok(!n.disabled,`button ${type}/${id} must be enabled`);
  listeners.click({target:n});result.actions.push({type,id});
}
function pin(id){const node=controls.find(n=>n.id==='destination');assert.ok(!node.disabled);node.value=id;listeners.change({target:node});result.actions.push({type:'target',id});}
function contains(text){assert.ok(app.innerHTML.includes(text),'rendered interface should contain: '+text);}
function leg(edge,{alight=true}={}){click('select',edge);click('board');click('arrive');if(alight)click('alight');}
check('offline bundle boots with truthful initial guidance',()=>{contains('Read station board');contains('Connection not yet on your card');contains('Session memory only');contains('01<small>/ 10 stamps');});
check('board and same-service continuation match next-stop signs',()=>{
  click('inspect');contains('Toward Mourning Wood');contains('Next: Necropolis');click('select','H-0');contains('Boarding check');click('board');contains('Next stop<strong>Necropolis');
  assert.equal(controls.find(n=>n.id==='destination').disabled,true);
  click('arrive');contains('Doors open<strong>Necropolis');click('continue');contains('Next stop<strong>Mourning Wood');click('arrive');click('alight');contains('The long way round');contains('02<small>/ 10 stamps');
});
check('discovery, hub transfer and actual shortcut return work through controls',()=>{
  click('inspect');assert.ok(controls.find(n=>n.dataset.action==='open'&&n.dataset.id==='K1').disabled);
  leg('H-1');click('inspect');contains('Toward De Nile');contains('Next: Scareground');leg('C-0');click('inspect');contains('A useful return');
  click('open','K1');contains('Open both ways');click('select','K1-0');contains('Next stop: <strong>Mourning Wood');click('board');click('arrive');click('alight');contains('Above the timetable');
});
check('wrong departure is warned before boarding and can be recovered by riding back',()=>{
  leg('H-1');pin('beyond');click('select','F-0');contains('This differs from your route card');click('board');contains('UNINTENDED ROUTE / SAFE RECOVERY');click('arrive');click('alight');contains('Your destination is still The Great Beyond');click('recover');contains('Take F toward Necropolis');
  leg('F-0');leg('A-0',{alight:false});click('continue');click('arrive');click('alight');contains('Dinner connection');assert.ok(!app.innerHTML.includes('UNINTENDED ROUTE / SAFE RECOVERY'));
});
check('missing a requested stop retains the target and supplies a signed return',()=>{
  pin('necro');leg('A-1',{alight:false});click('continue');click('arrive');click('alight');pin('scare');leg('C-0',{alight:false});click('continue');click('arrive');click('alight');contains('Your destination is still Scareground');click('recover');contains('Take C toward Necropolis. Next stop: Scareground');leg('C-1');
});
check('passport, keyboard destination action and explicit local export agree with journeys',()=>{
  click('view','passport');contains('STAMPE');contains('Canopy branch: OPEN');
  click('view','network');const mapStop=controls.find(n=>n.tag==='g'&&n.dataset.id==='sea');assert.ok(mapStop);let prevented=false;listeners.keydown({target:mapStop,key:'Enter',preventDefault(){prevented=true;}});assert.ok(prevented);contains('Take C toward De Nile. Next stop: Dead Sea Resort');
  click('export');assert.equal(download.filename,'franken-line-journey.json');const record=JSON.parse(blob);assert.equal(record.target,'sea');assert.ok(record.opened.includes('K1'));assert.ok(record.history.some(x=>x.line==='K1'));assert.ok(record.visited.includes('industry'));assert.ok(record.visited.includes('beyond'));assert.ok(record.visited.includes('sea'));assert.ok(!record.visited.includes('heights'),'passing a station should not stamp it');result.exportedRecord=record;
});
check('session reset requires an explicit confirmation and cancel preserves stamps',()=>{
  click('reset');contains('Clear this session');click('cancel-reset');contains('Canopy branch');click('reset');click('confirm-reset');contains('Connection not yet on your card');contains('01<small>/ 10 stamps');assert.ok(!app.innerHTML.includes('UNINTENDED ROUTE / SAFE RECOVERY'));
});
await mkdir(new URL('./evidence/',import.meta.url),{recursive:true});
await writeFile(new URL('./evidence/interface-results.json',import.meta.url),JSON.stringify(result,null,2)+'\n');
console.log(`Packaged interface verification: ${result.checks.length} passed; ${result.actions.length} ordinary UI actions.`);
