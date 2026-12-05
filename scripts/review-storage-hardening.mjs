import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(import.meta.url)('C:/Users/Archi/AppData/Local/Temp/bon3d-wave-review/node_modules/playwright-core');
const artifact='Bon3D-R-Storage-Hardening-20261202-01.html';
const out=new URL('../docs/qa/storage-hardening-20261202/',import.meta.url);await mkdir(out);
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu']});
const errors=[],requests=[];
try{
 const page=await browser.newPage({offline:true,viewport:{width:1100,height:740}});
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
 await page.addInitScript(()=>{if(localStorage.getItem('synthetic.seeded'))return;localStorage.setItem('synthetic.seeded','1');localStorage.setItem('industrial-readability-20261202.profile.ready','1');localStorage.setItem('bon3dr.settings.v1',JSON.stringify({music:.23,sens:1.7}));});
 await page.goto(new URL('../build/'+artifact,import.meta.url).href);await page.waitForFunction(()=>!!window.__bon3dr);
 assert.equal(await page.evaluate(()=>window.__bon3dr.game.hasSave()),false);
 await page.evaluate(()=>{
  const h=window.__bon3dr;h.app.settings.music=.61;h.app.applySettings();
  const d={schemaVersion:1,checkpointId:'cp_industrial',boneIds:['ribcage','pelvis','lumbar','sword','legs'],skillIds:[],defeatedBossIds:['francis'],unlockedStationIds:['stationA','stationB'],collectedIds:[],loreIds:[],tutorialIds:[],flags:['rail_unlocked'],sliceComplete:false,form:'upright',maxHealth:4,playTime:123};
  localStorage.setItem('industrial-air-20261202.bon3dr.save.v1',JSON.stringify(d));
 });
 await page.reload();await page.getByRole('button',{name:'Continue',exact:true}).click();
 let state=await page.evaluate(()=>({checkpoint:window.__bon3dr.game.checkpointId,music:window.__bon3dr.app.settings.music,base:localStorage.getItem('bon3dr.settings.v1')}));
 assert.equal(state.checkpoint,'cp_industrial');assert.equal(state.music,.61);assert.equal(state.base,JSON.stringify({music:.23,sens:1.7}));
 await page.screenshot({path:fileURLToPath(new URL('late-import-continue.png',out))});
 const owned=await page.evaluate(()=>{const k='industrial-readability-20261202.bon3dr.save.v1';const before=localStorage.getItem(k);const d=JSON.parse(before);d.checkpointId='cp_yard';d.playTime=999;localStorage.setItem('industrial-air-20261202.bon3dr.save.v1',JSON.stringify(d));return before;});
 await page.reload();await page.waitForFunction(()=>!!window.__bon3dr);
 assert.equal(await page.evaluate(()=>localStorage.getItem('industrial-readability-20261202.bon3dr.save.v1')),owned);
 assert.equal(await page.evaluate(()=>window.__bon3dr.app.settings.music),.61);
 await page.getByRole('button',{name:'Continue',exact:true}).click();assert.equal(await page.evaluate(()=>window.__bon3dr.game.checkpointId),'cp_industrial');
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 const bytes=await readFile(new URL('../build/'+artifact,import.meta.url));
 await writeFile(new URL('receipt.json',out),JSON.stringify({artifact,sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,checks:['empty preview with historical ready marker','source appeared after first boot','reload exposes Continue and loads factory checkpoint','preview settings persist without changing base settings','later changed source does not overwrite owned preview'],state,errors,requests,isolatedSyntheticProfile:true},null,2));
}finally{await browser.close();}
