import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(import.meta.url)(process.env.LAB_PLAYWRIGHT);
const artifact=new URL('../build/Bon3D-R-Quay-Readable-Poke-20261202.html',import.meta.url);
const {afterFinalContinue:e}=JSON.parse(await readFile(new URL('../docs/qa/campaign-wave-journey.json',import.meta.url)));
const seed={schemaVersion:1,checkpointId:'cp_tributary',boneIds:e.bones,skillIds:[],defeatedBossIds:e.friends,unlockedStationIds:['stationA','stationB','central','crypt'],collectedIds:[],loreIds:[],tutorialIds:[],flags:['rail_unlocked','latch_gate',...e.postalFlags,'wood_crown','wood_seed','wood_planted','wood_water','wood_root_walk'],sliceComplete:true,form:'upright',maxHealth:4,playTime:240};
const prior={'quay-input-parity-20261202.bon3dr.save.v1':JSON.stringify(seed),'quay-input-parity-20261202.bon3dr.save.bak':JSON.stringify({...seed,playTime:239}),'tributary.bon3dr.save.v1':'preserved forest sentinel','bon3dr.save.v1':'preserved campaign sentinel'};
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
 await page.waitForTimeout(500);await page.screenshot({path:fileURLToPath(new URL('../docs/qa/quay-readable-poke/return-compact.png',import.meta.url))});
 await page.keyboard.down('w');try{await page.waitForFunction(()=>window.__bon3dr.game.player.pos.x<178,null,{timeout:10000});}finally{await page.keyboard.up('w');}
 const walked=await page.evaluate(()=>{const h=window.__bon3dr;h.drive(true);h.adv(.5);return {...h.game.player.pos};});assert.ok(walked.x<178&&walked.z>-68&&walked.z<-62);
 const glide=await page.evaluate(()=>{const h=window.__bon3dr;h.tp(143,6.1,-86,Math.PI/2,.36);h.stepRaw({mx:1,mz:0,jump:true,jumpHeld:true});let glided=false;
  for(let i=0;i<240;i++){h.stepRaw({mx:h.game.player.pos.x<155?1:0,mz:0,jumpHeld:true});glided ||= h.game.player.gliding;if(i%6===0)h.tick(1/60);}
  const p=h.game.player;return {pos:{...p.pos},feet:p.pos.y-p.r,grounded:p.grounded,glided};});
 assert.ok(glide.glided&&glide.grounded&&Math.abs(glide.feet-4.2)<.02,JSON.stringify(glide));
 const originals=await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(prior));assert.deepEqual(originals,prior);
 await page.reload();await page.getByRole('button',{name:'Continue',exact:true}).tap();
 const continued=await page.evaluate(()=>({checkpoint:window.__bon3dr.game.checkpointId,flags:[...window.__bon3dr.game.flags]}));assert.ok(continued.flags.includes('wood_crown'));
 const layouts=[];
 for(const [label,width,height] of [['compact',812,375],['portrait',390,844],['wide',1280,720]]) {
  await page.setViewportSize({width,height});
  await page.evaluate(()=>{const h=window.__bon3dr;h.drive(true);h.adv(3);h.ui.toast('Wet soil, nothing growing. Across the water is Receiving roof. The timber landing serves Mourning Wood.','sys');h.tick(1/60);});
  await page.waitForTimeout(350);
  const layout=await page.evaluate(()=>{const el=document.querySelector('.poke-meter'),c=getComputedStyle(el),r=el.getBoundingClientRect(),toast=document.querySelector('.toast.sys'),tr=toast.getBoundingClientRect();
   const ctx=document.createElement('canvas').getContext('2d');ctx.font=c.font;const glyph=ctx.measureText('Ag');
   return {text:el.textContent,font:c.fontSize,glyphBody:glyph.actualBoundingBoxAscent+glyph.actualBoundingBoxDescent,rect:r.toJSON(),toast:tr.toJSON(),buttons:[...document.querySelectorAll('.t-btn')].filter(b=>b.getBoundingClientRect().width>0).map(b=>{const q=b.getBoundingClientRect();return {label:b.textContent,rect:q.toJSON(),hit:document.elementFromPoint(q.x+q.width/2,q.y+q.height/2)?.closest('.t-btn')===b};})};});
  assert.ok(layout.rect.right<=width);assert.ok(layout.rect.bottom<=height);
  const a=layout.rect,b=layout.toast;assert.ok(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom,JSON.stringify(layout));
  assert.ok(layout.buttons.every(b=>b.hit));layouts.push({label,...layout});
  await page.screenshot({path:fileURLToPath(new URL('../docs/qa/quay-readable-poke/layout-'+label+'.png',import.meta.url))});
 }
 await page.setViewportSize({width:812,height:375});
 const withoutPoke=await page.evaluate(()=>{const h=window.__bon3dr;h.app.newGame();h.tick(1/60);return {hidden:document.querySelector('.poke-meter').classList.contains('hide'),toastTop:getComputedStyle(document.querySelector('.toasts')).top};});
 assert.ok(withoutPoke.hidden);assert.ok(Math.abs(parseFloat(withoutPoke.toastTop)-111.8)<.1);
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 await writeFile(new URL('../docs/qa/quay-readable-poke/navigation.json',import.meta.url),JSON.stringify({artifact:fileURLToPath(artifact),sha256:createHash('sha256').update(await readFile(artifact)).digest('hex'),arrival,keyboardForward:walked,originalRoofGlide:{setup:'Debug placement on original dispatch roof; production jump/glide inputs across gap',...glide},continued,sourceSlotsByteIdentical:true,layouts,withoutPoke,errors,requests},null,2));
 console.log('Final return heading, keyboard forward, original roof glide, review import and untouched source slots passed.');
}finally{await browser.close();}
