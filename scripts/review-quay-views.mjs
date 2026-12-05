import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(import.meta.url)(process.env.LAB_PLAYWRIGHT);
const out=new URL('../docs/qa/quay-return/',import.meta.url);await mkdir(out,{recursive:true});
const {afterFinalContinue:e}=JSON.parse(await readFile(new URL('../docs/qa/campaign-wave-journey.json',import.meta.url)));
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu']});
const receipt=[];
try { for(const version of ['before','after']) for(const size of ['compact','wide']) {
 const page=await browser.newPage({viewport:size==='compact'?{width:812,height:375}:{width:1440,height:900},hasTouch:size==='compact',isMobile:size==='compact',offline:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(e=>localStorage.setItem('bon3dr.save.v1',JSON.stringify({schemaVersion:1,checkpointId:'cp_crypt',boneIds:e.bones,skillIds:[],defeatedBossIds:e.friends,unlockedStationIds:['stationA','stationB','central','crypt'],collectedIds:[],loreIds:[],tutorialIds:[],flags:['rail_unlocked','latch_gate',...e.postalFlags],sliceComplete:true,form:'upright',maxHealth:4,playTime:240})),e);
 const name=version==='before'?'Five-Feature-Review':'Quay-Return';
 const url=new URL('../build/Bon3D-R-'+name+'-20261202.html',import.meta.url);if(size==='compact')url.searchParams.set('gl','1');
 await page.goto(url.href);if(size==='compact') await page.getByRole('button',{name:'Continue',exact:true}).tap(); else await page.getByRole('button',{name:'Continue',exact:true}).click();
 await page.evaluate(()=>{
  const h=window.__bon3dr;h.drive(true);const p=h.game.player;
  function walk(x,z){for(let i=0;i<720;i++){const dx=x-p.pos.x,dz=z-p.pos.z,d=Math.hypot(dx,dz);if(d<.2)return;h.stepRaw({mx:dx/Math.max(1,d),mz:dz/Math.max(1,d)});h.tick(1/60);}throw Error('walk');}
  walk(176.5,-66.5);walk(176.5,-82.5);
  for(let i=0;i<240;i++){h.stepRaw({mx:0,mz:0});h.tick(1/60);}
 });
 await page.waitForTimeout(500);
 await page.screenshot({path:fileURLToPath(new URL(version+'-'+size+'.png',out))});
 receipt.push({version,size,...await page.evaluate(()=>{const h=window.__bon3dr;return {pos:h.game.player.pos,yaw:h.cam.yaw,pitch:h.cam.pitch,renderer:h.gfx.info.backend,prompt:h.game.prompt?.label,walks:h.game.level.rootWalks.map(w=>w.col.on)}}),errors});
 if(version==='after') {
  const camera=await page.evaluate(()=>{
   const h=window.__bon3dr,c=h.cam,g=h.game;
   const opts={sens:1,invertY:false,invertX:false,auto:true,lock:false,shakeScale:0,dist:5};
   c.update(g,.6,0,1/60,opts,0,false);const manual=c.yaw;
   for(let i=0;i<240;i++)c.update(g,0,0,1/60,opts,0,false);
   const held=c.yaw;
   c.update(g,0,0,1/60,opts,0,true);const recentered=c.yaw;
   for(let i=0;i<240;i++)c.update(g,0,0,1/60,opts,0,false);
   return {manual,held,recentered,afterRecenter:c.yaw};
  });
  assert.ok(Math.abs(camera.manual-camera.held)<.001);assert.ok(Math.abs(camera.recentered-camera.afterRecenter)<.001);
  receipt.push({size,camera});
 }
 assert.deepEqual(errors,[]);await page.close();
}}finally{await browser.close();}
await writeFile(new URL('views.json',out),JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt,null,2));
