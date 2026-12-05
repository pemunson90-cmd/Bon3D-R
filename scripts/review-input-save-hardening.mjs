import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const {chromium}=createRequire(import.meta.url)('C:/Users/Archi/AppData/Local/Temp/bon3d-wave-review/node_modules/playwright-core');
const artifact='Bon3D-R-Input-Save-Hardening-20261202-01.html';
const out=new URL('../docs/qa/input-save-hardening-20261202/',import.meta.url);await mkdir(out);
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu']});
const errors=[],requests=[];
try{
 const context=await browser.newContext({offline:true,viewport:{width:1100,height:740}});
 await context.addInitScript(()=>{
  window.syntheticPad={id:'Synthetic pad',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
  Object.defineProperty(navigator,'getGamepads',{value:()=>[window.syntheticPad]});
  const key='industrial-readability-20261202.bon3dr.save.v1';if(localStorage.getItem(key))return;
  localStorage.setItem(key,JSON.stringify({schemaVersion:1,checkpointId:'cp_industrial',boneIds:['ribcage','pelvis','lumbar','sword','legs'],skillIds:[],defeatedBossIds:['francis'],unlockedStationIds:['stationA'],collectedIds:[],loreIds:[],tutorialIds:[],flags:['rail_unlocked'],sliceComplete:false,form:'upright',maxHealth:4,playTime:123}));
 });
 async function open(){const p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});await p.goto(new URL('../build/'+artifact,import.meta.url).href);await p.getByRole('button',{name:'Continue',exact:true}).click();await p.evaluate(()=>window.__bon3dr.drive(true));return p;}
 const first=await open(),second=await open();
 assert.equal(await first.evaluate(()=>{const g=window.__bon3dr.game;g.flags.add('synthetic_newer');return g.save();}),true);
 const key='industrial-readability-20261202.bon3dr.save.v1';
 const saved=await first.evaluate(k=>localStorage.getItem(k),key);
 assert.equal(await second.evaluate(()=>{const g=window.__bon3dr.game;g.flags.add('synthetic_stale');return g.save();}),false);
 assert.equal(await first.evaluate(k=>localStorage.getItem(k),key),saved);
 const warning=await second.evaluate(()=>window.__bon3dr.game.events.find(e=>e.t==='toast'&&e.text?.includes('Another tab'))?.text);assert.ok(warning);
 await second.reload();await second.getByRole('button',{name:'Continue',exact:true}).click();await second.evaluate(()=>window.__bon3dr.drive(true));
 assert.equal(await second.evaluate(()=>{const g=window.__bon3dr.game;return g.flags.has('synthetic_newer')&&g.save();}),true);
 await second.keyboard.down('w');await second.keyboard.down('Space');
 await second.setViewportSize({width:740,height:800});
 await second.waitForTimeout(150);
 assert.deepEqual(await second.evaluate(()=>{const i=window.__bon3dr.input;i.poll(1/60,1);const s=i.sim(0,1);return [s.mx,s.mz,s.jump,s.jumpHeld];}),[0,0,false,false]);
 await second.keyboard.up('Space');await second.keyboard.up('w');
 const pad=await second.evaluate(()=>{
  const i=window.__bon3dr.input,p=window.syntheticPad;p.axes[1]=-1;p.buttons[0]={pressed:true,value:1};i.poll(1/60,1);window.dispatchEvent(new Event('resize'));i.poll(1/60,1);
  const stopped=i.sim(0,1);p.axes[1]=0;p.buttons[0]={pressed:false,value:0};i.poll(1/60,1);p.axes[1]=-1;p.buttons[0]={pressed:true,value:1};i.poll(1/60,1);const resumed=i.sim(0,1);
  p.axes[1]=0;p.buttons[0]={pressed:false,value:0};return {stopped,resumed};
 });assert.equal(pad.stopped.mz,0);assert.equal(pad.stopped.jump,false);assert.equal(pad.resumed.jump,true);assert.equal(pad.resumed.mz,1);
 const bytes=await readFile(new URL('../build/'+artifact,import.meta.url));assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 await writeFile(new URL('receipt.json',out),JSON.stringify({artifact,sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,checks:['two real offline tabs sharing only synthetic storage','newer save protected from stale tab','conflict warning','reload resumes saving newer progress','actual viewport resize cancels keyboard holds/edge','synthetic pad waits for neutral then resumes'],warning,errors,requests,hardwareTested:false},null,2));
}finally{await browser.close();}
