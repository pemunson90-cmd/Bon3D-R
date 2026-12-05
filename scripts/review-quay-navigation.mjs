import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(import.meta.url)(process.env.LAB_PLAYWRIGHT);
const artifact=new URL('../build/Bon3D-R-Quay-Return-Final-20261202.html',import.meta.url);
const {afterFinalContinue:e}=JSON.parse(await readFile(new URL('../docs/qa/campaign-wave-journey.json',import.meta.url)));
const seed={schemaVersion:1,checkpointId:'cp_tributary',boneIds:e.bones,skillIds:[],defeatedBossIds:e.friends,unlockedStationIds:['stationA','stationB','central','crypt'],collectedIds:[],loreIds:[],tutorialIds:[],flags:['rail_unlocked','latch_gate',...e.postalFlags,'wood_crown','wood_seed','wood_planted','wood_water','wood_root_walk'],sliceComplete:true,form:'upright',maxHealth:4,playTime:240};
const prior={'feature-review-20261202.bon3dr.save.v1':JSON.stringify(seed),'feature-review-20261202.bon3dr.save.bak':JSON.stringify({...seed,playTime:239}),'tributary.bon3dr.save.v1':'preserved forest sentinel','bon3dr.save.v1':'preserved campaign sentinel'};
const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage({offline:true,viewport:{width:812,height:375},hasTouch:true,isMobile:true});const errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
 await page.addInitScript(prior=>{for(const [k,v] of Object.entries(prior))if(localStorage.getItem(k)===null)localStorage.setItem(k,v);},prior);
 const url=new URL(artifact);url.searchParams.set('gl','1');await page.goto(url.href);await page.getByRole('button',{name:'Continue',exact:true}).tap();
 const arrival=await page.evaluate(()=>{const h=window.__bon3dr;h.drive(true);const p=h.game.player;
  function walk(x,z){for(let i=0;i<600;i++){const dx=x-p.pos.x,dz=z-p.pos.z,d=Math.hypot(dx,dz);if(d<.2){for(let k=0;k<30;k++)h.stepRaw({mx:0,mz:0});return;}h.stepRaw({mx:dx/Math.max(1,d),mz:dz/Math.max(1,d)});h.tick(1/60);}throw Error('walk');}
  window.quayWalk=walk;walk(291,-170);if(!h.game.prompt?.label.includes('Return to'))throw Error('Return missing');h.stepRaw({mx:0,mz:0,interact:true});for(let i=0;i<150;i++){h.stepRaw({mx:0,mz:0});h.tick(1/60);}h.drive(false);return {pos:{...p.pos},yaw:h.cam.yaw,flags:[...h.game.flags]};});
 assert.ok(Math.abs(arrival.yaw+Math.PI/2)<.01);assert.ok(arrival.flags.includes('wood_crown'));
 await page.waitForTimeout(500);await page.screenshot({path:fileURLToPath(new URL('../docs/qa/quay-return/final-return-compact.png',import.meta.url))});
 await page.keyboard.down('w');try{await page.waitForFunction(()=>window.__bon3dr.game.player.pos.x<178,null,{timeout:10000});}finally{await page.keyboard.up('w');}
 const walked=await page.evaluate(()=>{const h=window.__bon3dr;h.drive(true);h.adv(.5);return {...h.game.player.pos};});assert.ok(walked.x<178&&walked.z>-68&&walked.z<-62);
 const glide=await page.evaluate(()=>{const h=window.__bon3dr;h.tp(143,6.1,-86,Math.PI/2,.36);h.stepRaw({mx:1,mz:0,jump:true,jumpHeld:true});let glided=false;
  for(let i=0;i<240;i++){h.stepRaw({mx:h.game.player.pos.x<155?1:0,mz:0,jumpHeld:true});glided ||= h.game.player.gliding;if(i%6===0)h.tick(1/60);}
  const p=h.game.player;return {pos:{...p.pos},feet:p.pos.y-p.r,grounded:p.grounded,glided};});
 assert.ok(glide.glided&&glide.grounded&&Math.abs(glide.feet-4.2)<.02,JSON.stringify(glide));
 const originals=await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(prior));assert.deepEqual(originals,prior);
 await page.reload();await page.getByRole('button',{name:'Continue',exact:true}).tap();
 const continued=await page.evaluate(()=>({checkpoint:window.__bon3dr.game.checkpointId,flags:[...window.__bon3dr.game.flags]}));assert.ok(continued.flags.includes('wood_crown'));
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 await writeFile(new URL('../docs/qa/quay-return/final-navigation.json',import.meta.url),JSON.stringify({artifact:fileURLToPath(artifact),sha256:createHash('sha256').update(await readFile(artifact)).digest('hex'),arrival,keyboardForward:walked,originalRoofGlide:{setup:'Debug placement on original dispatch roof; production jump/glide inputs across gap',...glide},continued,sourceSlotsByteIdentical:true,errors,requests},null,2));
 console.log('Final return heading, keyboard forward, original roof glide, review import and untouched source slots passed.');
}finally{await browser.close();}
