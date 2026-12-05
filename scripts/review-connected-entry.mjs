import {requireReviewedLaunch} from './test-applicability.mjs';
requireReviewedLaunch(import.meta.url);
// Final arrival composition plus real boot/settings boundary. Synthetic source progress only.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const {chromium}=createRequire(import.meta.url)(process.env.LAB_PLAYWRIGHT);
const out=new URL('../docs/qa/connected-review/final-entry/',import.meta.url);await mkdir(out,{recursive:true});
const file=new URL('../build/Bon3D-R-Connected-Playtest-20261202.html',import.meta.url);file.searchParams.set('gl','1');
const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage({offline:true,viewport:{width:1100,height:740}}),errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^http/.test(r.url()))requests.push(r.url());});
 await page.goto(file.href);await page.waitForFunction(()=>!!window.__bon3dr);
 assert.equal(await page.getByRole('button',{name:'Continue',exact:true}).count(),0);
 const source=await page.evaluate(()=>{
  __bon3dr.app.settings.music=.23;__bon3dr.app.applySettings();
  const d={schemaVersion:1,checkpointId:'cp_yard',boneIds:['ribcage','pelvis','lumbar','sword','legs'],skillIds:[],defeatedBossIds:['francis'],unlockedStationIds:['stationA'],collectedIds:[],loreIds:[],tutorialIds:[],flags:['rail_unlocked','gong_arena'],sliceComplete:false,form:'upright',maxHealth:4,playTime:240};
  const raw=JSON.stringify(d);localStorage.setItem('tributary.bon3dr.save.v1',raw);localStorage.setItem('bon3dr.settings.v1','sentinel common settings');return raw;
 });
 await page.reload();await page.getByRole('button',{name:'Continue',exact:true}).click();
 const restored=await page.evaluate(()=>({music:__bon3dr.app.settings.music,cp:__bon3dr.game.checkpointId,settings:localStorage.getItem('bon3dr.settings.v1')}));
 assert.equal(restored.cp,'cp_yard');assert.equal(restored.music,.23);assert.equal(restored.settings,'sentinel common settings');
 await page.evaluate(()=>{
  const h=__bon3dr,p=h.game.player;h.drive(true);
  window.walk=(x,z)=>{for(let i=0;i<1200;i++){const dx=x-p.pos.x,dz=z-p.pos.z,d=Math.hypot(dx,dz);if(d<.23&&p.grounded)return;h.stepRaw({mx:dx/Math.max(1,d),mz:dz/Math.max(1,d)});if(i%16===0)h.tick(1/30);}throw Error('Arrival blocked');};
  walk(38,27);walk(35,32);walk(35,35);
  if(!h.game.prompt?.label.includes('Visit Industrial'))throw Error('Missing factory door');
  h.stepRaw({mx:0,mz:0,interact:true});for(let i=0;i<150;i++){h.stepRaw({mx:0,mz:0});h.tick(1/60);}
 });
 await page.waitForTimeout(1200);await page.screenshot({path:fileURLToPath(new URL('arrival-wide.png',out))});
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(700);await page.screenshot({path:fileURLToPath(new URL('arrival-portrait.png',out))});
 const arrival=await page.evaluate(()=>({zone:__bon3dr.game.zone,source:localStorage.getItem('tributary.bon3dr.save.v1'),identity:document.title,renderer:__bon3dr.gfx.info.backend}));assert.equal(arrival.zone,'industrial');assert.equal(arrival.source,source);
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 await writeFile(new URL('receipt.json',out),JSON.stringify({sha256:createHash('sha256').update(await readFile(file)).digest('hex'),lateImportAfterEmptyBoot:true,isolatedSettingsPersisted:true,restored,arrival:{...arrival,source:'verified byte-identical'},errors,requests},null,2));
}finally{await browser.close();}
