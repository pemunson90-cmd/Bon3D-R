import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const {chromium}=createRequire(import.meta.url)(process.env.LAB_PLAYWRIGHT);
const artifact=new URL('../build/Bon3D-R-Quay-Ledger-Stair-20261202.html',import.meta.url),out=new URL('../docs/qa/quay-ledger-stair/',import.meta.url);
const {afterFinalContinue:e}=JSON.parse(await readFile(new URL('../docs/qa/campaign-wave-journey.json',import.meta.url)));
const seed={schemaVersion:1,checkpointId:'cp_counting_roof',boneIds:e.bones.filter(x=>x!=='wing'),skillIds:[],defeatedBossIds:e.friends.filter(x=>x!=='bat'),unlockedStationIds:['stationA','stationB','central','crypt'],collectedIds:[],loreIds:[],tutorialIds:[],flags:['rail_unlocked',...e.postalFlags,'wood_quay_walk','latch:crypt_book_scale'],sliceComplete:true,form:'upright',maxHealth:4,playTime:240};
const browser=await chromium.launch({channel:'chrome'});
try{
 const page=await browser.newPage({offline:true,viewport:{width:812,height:375},hasTouch:true,isMobile:true});
 await page.addInitScript(seed=>localStorage.setItem('quay-readable-poke-20261202.bon3dr.save.v1',JSON.stringify(seed)),seed);
 const url=new URL(artifact);url.searchParams.set('gl','1');await page.goto(url.href);await page.getByRole('button',{name:'Continue',exact:true}).tap();await page.waitForTimeout(600);
 await page.evaluate(()=>{const h=window.__bon3dr;h.drive(true);h.tp(174.7,.4,-77.25,0,.36);});await page.waitForTimeout(400);
 await page.evaluate(()=>{const h=window.__bon3dr;h.drive(false);});
 await page.keyboard.down('w');try{await page.waitForFunction(()=>window.__bon3dr.game.player.pos.z>-67,null,{timeout:15000});}finally{await page.keyboard.up('w');}
 await page.waitForTimeout(500);
 const keyboard=await page.evaluate(()=>{const h=window.__bon3dr;h.drive(true);return {pos:{...h.game.player.pos},health:h.game.player.health};});
 assert.ok(keyboard.pos.y>4.4);
 await page.evaluate(()=>{const h=window.__bon3dr;h.tp(171.8,4.8,-66,Math.PI/2,.34);});await page.waitForTimeout(600);await page.screenshot({path:fileURLToPath(new URL('ledger-compact.png',out))});
 const unassisted=await page.evaluate(()=>{const h=window.__bon3dr;h.tp(171.8,9.4,-79.5,-Math.PI/2,.36);h.stepRaw({mx:-1,mz:0,jump:true,jumpHeld:true});for(let i=0;i<180;i++)h.stepRaw({mx:-1,mz:0,jumpHeld:true});return {pos:{...h.game.player.pos},collected:h.game.collected.has('quay_bookrest_fragment'),capabilities:[...h.game.player.caps]};});assert.equal(unassisted.collected,false);assert.ok(!unassisted.capabilities.includes('glide'));
 const bypass=await page.evaluate(()=>{const h=window.__bon3dr;h.tp(177.15,9.4,-79.5,Math.PI/2,.36);h.stepRaw({mx:0,mz:1,jump:true,jumpHeld:true});for(let i=0;i<23;i++)h.stepRaw({mx:0,mz:1,jumpHeld:true});for(let i=0;i<28;i++)h.stepRaw({mx:1,mz:0,jumpHeld:true});for(let i=0;i<90;i++)h.stepRaw({mx:0,mz:0});return {pos:{...h.game.player.pos},grounded:h.game.player.grounded,open:h.game.flags.has('quay_stair_open')};});
 await page.setViewportSize({width:1280,height:720});await page.evaluate(()=>{const h=window.__bon3dr;h.tp(174.7,.4,-77.25,0,.36);});await page.waitForTimeout(600);await page.screenshot({path:fileURLToPath(new URL('stair-entry-wide.png',out))});
 await page.evaluate(()=>{const h=window.__bon3dr;h.tp(171.8,9.4,-79.5,Math.PI/2,.36);});await page.waitForTimeout(500);await page.screenshot({path:fileURLToPath(new URL('roof-latch-wide.png',out))});
 assert.ok(bypass.pos.y<8&&!bypass.open);
 await page.evaluate(()=>{const h=window.__bon3dr;h.tp(181.2,9.4,-79.5,-Math.PI/2,.36);h.adv(.3);if(h.game.prompt?.label!=='Pull lever')throw Error('lever missing');h.stepRaw({mx:0,mz:0,interact:true});});
 await page.reload();await page.getByRole('button',{name:'Continue',exact:true}).tap();
 const reloadCrossing=await page.evaluate(()=>{const h=window.__bon3dr;h.drive(true);const p=h.game.player;for(const [x,z] of [[181.2,-79.5],[171.8,-79.5]]){for(let i=0;i<360;i++){const dx=x-p.pos.x,dz=z-p.pos.z,d=Math.hypot(dx,dz);if(d<.18)break;h.stepRaw({mx:dx/Math.max(1,d),mz:dz/Math.max(1,d)});}}return {open:h.game.flags.has('quay_stair_open'),pos:{...p.pos},grounded:p.grounded};});
 assert.ok(reloadCrossing.open&&reloadCrossing.grounded&&reloadCrossing.pos.x<172.1&&Math.abs(reloadCrossing.pos.y-9.4)<.02);
 const result={keyboard,unassisted,bypass,reloadCrossing,artifact:fileURLToPath(artifact),sha256:createHash('sha256').update(await readFile(artifact)).digest('hex'),method:'Offline browser, actual Continue and W key first-flight ascent; synthetic imported save without Wing, debug placement for jump probes and camera views. Camera remains production orbit, no fixed view.'};
 await writeFile(new URL('presentation.json',out),JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
}finally{await browser.close();}
