import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const {chromium}=createRequire(import.meta.url)(process.env.LAB_PLAYWRIGHT);
const after=process.argv.includes('--after'),artifact=new URL('../build/'+(after?'Bon3D-R-Quay-Readable-Poke-20261202.html':'Bon3D-R-Quay-Input-Parity-20261202.html'),import.meta.url);
const out=new URL('../docs/qa/quay-readable-poke/',import.meta.url);await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome'}),rows=[];
try {for(const [name,width,height] of [['compact',812,375],['portrait',390,844],['wide',1280,720]]) {
 const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,offline:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('bon3dr.save.v1',JSON.stringify({schemaVersion:1,checkpointId:'cp_town',boneIds:['ribcage','pelvis','sword','legs'],skillIds:[],defeatedBossIds:['francis'],unlockedStationIds:['stationA'],collectedIds:[],loreIds:[],tutorialIds:[],flags:['rail_unlocked'],sliceComplete:false,form:'upright',maxHealth:4,playTime:160})));
 const url=new URL(artifact);url.searchParams.set('gl','1');await page.goto(url.href);await page.getByRole('button',{name:'Continue',exact:true}).tap();
 await page.evaluate(()=>{const h=window.__bon3dr;h.gfx.renderer.setAnimationLoop(null);h.tp(30,.4,0,Math.PI/2);h.input.clearPresses();for(let i=0;i<300;i++)h.tick(1/60);});await page.waitForTimeout(550);
 async function capture(state){
  const m=await page.evaluate(()=>{const el=document.querySelector('.poke-meter'),css=getComputedStyle(el),r=el.getBoundingClientRect();return {text:el.textContent,font:css.fontSize,lineHeight:css.lineHeight,color:css.color,background:css.backgroundImage,backgroundColor:css.backgroundColor,rect:r.toJSON(),progress:css.getPropertyValue('--poke-ready'),buttons:[...document.querySelectorAll('.t-btn')].filter(e=>getComputedStyle(e).display!=='none').map(e=>({label:e.textContent,font:getComputedStyle(e).fontSize,rect:e.getBoundingClientRect().toJSON()})),thrustCd:window.__bon3dr.game.player.thrustCd,queued:window.__bon3dr.game.player.pokeQueued};});
  if(after){assert.ok(parseFloat(m.font)>=16);assert.ok(m.rect.right<=width&&m.rect.bottom<=height);}
  rows.push({viewport:name,state,...m});await page.screenshot({path:fileURLToPath(new URL((after?'after-':'before-')+name+'-'+state+'.png',out))});
 }
 await capture('ready');await page.locator('.b-attack').tap();await page.evaluate(()=>window.__bon3dr.tick(1/60));await capture('recovering');
 await page.evaluate(()=>{for(let i=0;i<24;i++)window.__bon3dr.tick(1/60);});await page.locator('.b-attack').tap();await page.evaluate(()=>window.__bon3dr.tick(1/60));await capture('queued');
 assert.equal(rows.at(-1).text,'POKE QUEUED');assert.ok(rows.at(-1).queued);
 await page.evaluate(()=>{for(let i=0;i<70;i++)window.__bon3dr.tick(1/60);});await capture('ready-again');assert.deepEqual(errors,[]);await page.close();
}}finally{await browser.close();}
await writeFile(new URL(after?'after.json':'before.json',out),JSON.stringify({artifact:fileURLToPath(artifact),sha256:createHash('sha256').update(await readFile(artifact)).digest('hex'),rows},null,2));console.log(rows.map(r=>({viewport:r.viewport,state:r.state,font:r.font,text:r.text,rect:r.rect})));
