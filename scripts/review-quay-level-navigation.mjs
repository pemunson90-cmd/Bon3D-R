import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(import.meta.url)(process.env.LAB_PLAYWRIGHT);
const artifact=new URL('../build/Bon3D-R-Quay-Levels-Parcels-20261202.html',import.meta.url),out=new URL('../docs/qa/quay-level-read/',import.meta.url);
const {afterFinalContinue:e}=JSON.parse(await readFile(new URL('../docs/qa/campaign-wave-journey.json',import.meta.url)));
const seed={schemaVersion:1,checkpointId:'cp_crypt',boneIds:e.bones,skillIds:[],defeatedBossIds:e.friends,unlockedStationIds:['stationA','stationB','central','crypt'],collectedIds:['quay_bookrest_fragment'],loreIds:[],tutorialIds:[],flags:['rail_unlocked',...e.postalFlags,'wood_quay_walk','latch:crypt_book_scale'],sliceComplete:true,form:'upright',maxHealth:4,playTime:240};
const prior={'quay-ledger-stair-20261202.bon3dr.save.v1':JSON.stringify(seed),'quay-ledger-stair-20261202.bon3dr.save.bak':JSON.stringify({...seed,playTime:239}),'bon3dr.save.v1':'personal sentinel'};
const browser=await chromium.launch({channel:'chrome'});const r={};
try{const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}});const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',q=>{if(/^https?:/.test(q.url()))requests.push(q.url());});await page.addInitScript(prior=>{for(const [k,v] of Object.entries(prior))if(localStorage.getItem(k)===null)localStorage.setItem(k,v);},prior);
const url=new URL(artifact);url.searchParams.set('gl','1');await page.goto(url.href);await page.getByRole('button',{name:'Continue',exact:true}).click();await page.waitForTimeout(600);
await page.evaluate(()=>{const h=window.__bon3dr;h.drive(true);const p=h.game.player;
window.idle=(n=30)=>{for(let i=0;i<n;i++)h.stepRaw({mx:0,mz:0});h.tick(1/60);};window.snap=()=>({pos:{...p.pos},feet:p.pos.y-p.r,grounded:p.grounded,health:p.health,prompt:h.game.prompt?.label});
window.walk=(x,z)=>{for(let i=0;i<720;i++){const dx=x-p.pos.x,dz=z-p.pos.z,d=Math.hypot(dx,dz);if(d<.17&&p.grounded){window.idle();return window.snap();}h.stepRaw({mx:dx/Math.max(1,d),mz:dz/Math.max(1,d)});if(i%20===0)h.tick(1/60);}throw Error('walk '+x+','+z+' '+JSON.stringify(window.snap()));};});
r.entry=await page.evaluate(()=>{window.walk(188,-61);window.walk(179,-60.5);const h=window.__bon3dr;h.cam.yaw=Math.PI;h.cam.pitch=.04;h.adv(3);window.idle(120);return window.snap();});
await page.waitForTimeout(3500);
for(const [name,width,height] of [['wide',1280,720],['compact',812,375]]){await page.setViewportSize({width,height});await page.waitForTimeout(300);await page.evaluate(()=>window.__bon3dr.tick(1/60));await page.waitForTimeout(200);await page.screenshot({path:fileURLToPath(new URL('after-vantage-'+name+'.png',out))});}
r.stairApproach=await page.evaluate(()=>[[176.5,-68],[176.5,-78],[174.7,-78],[174.7,-66],[171.8,-66],[171.8,-79.5],[176.5,-79.5]].map(([x,z])=>window.walk(x,z)));
r.lift=await page.evaluate(()=>{const h=window.__bon3dr;for(const [x,z] of [[171.8,-79.5],[171.8,-66],[174.7,-66],[174.7,-78],[176.5,-78],[176.5,-68.6],[184.6,-68.6],[184.6,-75.7]])window.walk(x,z);const entrance=h.game.prompt?.label;if(!entrance?.includes('counting'))throw Error('wrong entrance '+entrance);h.stepRaw({mx:0,mz:0,interact:true});window.idle(60);window.walk(505,354);window.walk(505,340.8);const lift=h.game.prompt?.label;if(!lift?.includes('book lift'))throw Error('wrong lift '+lift);h.stepRaw({mx:0,mz:0,interact:true});window.idle(90);return {entrance,lift,...window.snap()};});assert.ok(Math.abs(r.lift.feet-9)<.02);
r.return=await page.evaluate(()=>{const h=window.__bon3dr;window.walk(181.2,-79.5);h.stepRaw({mx:0,mz:0,interact:true});window.idle(90);return [[171.8,-79.5],[171.8,-66],[174.7,-66],[174.7,-78],[176.5,-78],[176.5,-68],[179,-60.5]].map(([x,z])=>window.walk(x,z));});
r.sourceSlotsUntouched=await page.evaluate(prior=>Object.entries(prior).every(([k,v])=>localStorage.getItem(k)===v),prior);assert.ok(r.sourceSlotsUntouched);
assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);r.errors=errors;r.externalRequests=requests;r.artifact=fileURLToPath(artifact);r.sha256=createHash('sha256').update(await readFile(artifact)).digest('hex');r.method='Offline Chrome WebGL2, actual Continue, synthetic prior save, production motor walks from Crypt station through both entrances and actual interior book lift; camera yaw/pitch chosen for matched vantage, no fixed camera or teleports in route.';await writeFile(new URL('navigation.json',out),JSON.stringify(r,null,2));console.log(JSON.stringify({lift:r.lift,return:r.return.at(-1),hash:r.sha256}));
}finally{await browser.close();}
