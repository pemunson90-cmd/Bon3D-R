import {requireReviewedLaunch} from './test-applicability.mjs';
requireReviewedLaunch(import.meta.url);
// Resolve whether a frozen arrival screenshot is camera fading or spawn-grace blinking.
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.LAB_PLAYWRIGHT);
const earned=JSON.parse(await readFile(new URL('../docs/qa/campaign-wave-journey.json',import.meta.url))).afterFinalContinue;
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu']});
try{
 const page=await browser.newPage({offline:true,viewport:{width:960,height:640}});
 await page.addInitScript(earned=>localStorage.setItem('bon3dr.save.v1',JSON.stringify({schemaVersion:1,checkpointId:'cp_crypt',boneIds:earned.bones,skillIds:[],defeatedBossIds:earned.friends,unlockedStationIds:['stationA','stationB','central','crypt'],collectedIds:[],loreIds:[],tutorialIds:[],flags:['rail_unlocked',...earned.postalFlags],sliceComplete:true,form:'upright',maxHealth:4,playTime:240})),earned);
 await page.goto(new URL('../build/Bon3D-R-Five-Feature-Review-20261202.html',import.meta.url).href);
 await page.getByRole('button',{name:'Continue',exact:true}).click();
 const before=await page.evaluate(()=>{const h=__bon3dr;h.drive(true);h.gfx.renderer.setAnimationLoop(null);h.tp(184.6,0.4,-76.34);h.stepRaw({mx:0,mz:0,interact:true});for(let i=0;i<36;i++){h.stepRaw({mx:0,mz:0});h.tick(1/60);}return {invuln:h.game.player.invuln,visible:h.world.player.root.visible,opacity:h.world.player.fadeMaterials[0].opacity};});
 const after=await page.evaluate(()=>{const h=__bon3dr;for(let i=0;i<150;i++){h.stepRaw({mx:0,mz:0});h.tick(1/60);}return {invuln:h.game.player.invuln,visible:h.world.player.root.visible,opacity:h.world.player.fadeMaterials[0].opacity,zone:h.game.zone};});
 await page.waitForTimeout(1200);
 await page.screenshot({path:new URL('../docs/qa/five-feature/screens/bank-settled.png',import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1').replaceAll('%20',' ')});
 assert.equal(after.zone,'counting');assert.equal(after.visible,true);assert.equal(after.opacity,1);
 console.log(JSON.stringify({setup:'Debug placement at bank entrance only. Ordinary interaction and 150 normal simulation/render frames after arrival.',before,after},null,2));
}finally{await browser.close();}
