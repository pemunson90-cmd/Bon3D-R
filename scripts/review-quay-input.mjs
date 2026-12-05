import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(import.meta.url)(process.env.LAB_PLAYWRIGHT);
const after=process.argv.includes('--after');
const artifact=new URL('../build/'+(process.env.INPUT_ARTIFACT || (after?'Bon3D-R-Quay-Input-Parity-20261202.html':'Bon3D-R-Quay-Return-Final-20261202.html')),import.meta.url);
const out=new URL(process.env.INPUT_OUTPUT || '../docs/qa/quay-input/',import.meta.url);await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome'});const rows=[];
try {
for(const scenario of ['touch','keyboard','pad','touch-to-pad','keyboard-to-touch','pad-to-keyboard',...(after?['touch-hold','keyboard-hold','pad-hold','keyboard-outside','keyboard-spam','keyboard-late','keyboard-pause']:[])]) {
 if(process.env.INPUT_SCENARIOS && !process.env.INPUT_SCENARIOS.split(',').includes(scenario))continue;
 const page=await browser.newPage({offline:true,hasTouch:true,viewport:{width:960,height:640}});const errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
 await page.addInitScript(()=>{
  localStorage.setItem('bon3dr.save.v1',JSON.stringify({schemaVersion:1,checkpointId:'cp_town',boneIds:['ribcage','pelvis','sword','legs'],skillIds:[],defeatedBossIds:['francis'],unlockedStationIds:['stationA'],collectedIds:[],loreIds:[],tutorialIds:[],flags:['rail_unlocked'],sliceComplete:false,form:'upright',maxHealth:4,playTime:160}));
  window.pad={connected:true,id:'Scripted standard pad',index:0,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
  Object.defineProperty(navigator,'getGamepads',{value:()=>[window.pad]});window.domEvents=[];
  for(const type of ['keydown','pointerdown','pointermove','pointerup','pointercancel'])document.addEventListener(type,e=>domEvents.push({type,code:e.code,pointer:e.pointerType,id:e.pointerId,target:e.target.className,trusted:e.isTrusted}),true);
 });
 const url=new URL(artifact);url.searchParams.set('gl','1');await page.goto(url.href);await page.getByRole('button',{name:'Continue',exact:true}).tap();
 await page.evaluate(()=>{const h=window.__bon3dr;h.gfx.renderer.setAnimationLoop(null);h.app.settings.autoCam=false;h.tp(30,.4,0,Math.PI/2);h.input.releaseAll();h.input.clearPresses();h.tick(1/60);
  window.rows=[];window.n=0;const orig=h.game.step.bind(h.game);h.game.step=(dt,inp)=>{orig(dt,inp);rows.push({tick:n,attack:inp.attack,mx:inp.mx,mz:inp.mz,look:h.input.lookX,device:h.input.device,queued:h.game.player.pokeQueued,cd:h.game.player.thrustCd,thrust:h.game.player.thrustCd===.5,mode:h.game.mode});};
 });
 const cdp=await page.context().newCDPSession(page);let contacts=[];
 async function touch(type,points){const sent=type==='touchEnd'?contacts.filter(p=>!points.some(q=>q.id===p.id)):points;contacts=points;await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:sent});}
 const pos=await page.evaluate(()=>{const b=document.querySelector('.b-attack').getBoundingClientRect();return {id:3,x:b.x+b.width/2,y:b.y+b.height/2};});
 const move={id:1,x:100,y:400},look={id:2,x:510,y:180};
 const device=scenario.split('-')[0];
 const presses=scenario.endsWith('hold')?[0]:scenario.endsWith('outside')?[0,24]:scenario.endsWith('late')?[0,30]:scenario.endsWith('spam')?[0,25,28,30]:[0,25];
 const releases=scenario.endsWith('hold')?[90]:presses.map(t=>t+1);
 if(device==='touch'){await touch('touchStart',[move]);await touch('touchMove',[{...move,y:350}]);await touch('touchStart',[{...move,y:350},look]);}
 if(device==='keyboard'){await page.keyboard.down('w');await page.locator('#game').click({position:{x:400,y:180}});await page.waitForFunction(()=>!!document.pointerLockElement);}
 if(device==='pad')await page.evaluate(()=>{pad.axes=[0,-.7,.25,0];});
 for(let tick=0;tick<96;tick++){
  if(presses.includes(tick)){
   if(device==='touch')await touch('touchStart',[...contacts,pos]);
   if(device==='keyboard')await page.keyboard.down('f');
   if(device==='pad')await page.evaluate(()=>{pad.buttons[2]={pressed:true,value:1};});
  }
  if(releases.includes(tick)){
   if(device==='touch')await touch('touchEnd',contacts.filter(p=>p.id!==3));
   if(device==='keyboard')await page.keyboard.up('f');
   if(device==='pad')await page.evaluate(()=>{pad.buttons[2]={pressed:false,value:0};});
  }
  if(tick===27&&scenario==='keyboard-pause')await page.keyboard.press('Escape');
  if(tick===28&&scenario==='keyboard-pause')await page.getByRole('button',{name:'Resume',exact:true}).click();
  if(tick===40&&scenario==='keyboard-hold')await page.keyboard.down('f');
  if(tick===27){
   if(scenario==='touch')await touch('touchMove',contacts.map(p=>p.id===2?{...p,x:p.x+15}:p));
   if(scenario==='keyboard')await page.mouse.move(530,190);
   if(scenario==='touch-to-pad')await page.evaluate(()=>{pad.axes[2]=.5;});
   if(scenario==='keyboard-to-touch')await touch('touchStart',[look]);
   if(scenario==='pad-to-keyboard')await page.keyboard.down('d');
  }
  if(tick===28&&scenario==='keyboard-to-touch')await touch('touchMove',[{...look,x:look.x+15}]);
  await page.evaluate(t=>{n=t;window.__bon3dr.tick(1/60);},tick);
 }
 const result=await page.evaluate(()=>({samples:rows,events:domEvents,pos:window.__bon3dr.game.player.pos}));
 const starts=result.samples.filter(r=>r.thrust).map(r=>r.tick),edges=result.samples.filter(r=>r.attack).map(r=>r.tick);
 await writeFile(new URL((after?'after':'before')+'-latest-probe.json',out),JSON.stringify({scenario,starts,edges,...result},null,2));
 assert.deepEqual(edges,presses);
 if(presses.includes(25))assert.ok(result.samples.find(r=>r.tick===25).queued);
 const oneOnly=scenario.endsWith('hold')||scenario.endsWith('outside')||scenario.endsWith('pause');
 if(after)assert.deepEqual(starts,oneOnly?[0]:[0,31]);
 else assert.deepEqual(starts,scenario.includes('-')?[0]:[0,31]);
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 rows.push({scenario,starts,edges,...result,errors,requests});
 await page.screenshot({path:fileURLToPath(new URL((after?'after-':'before-')+scenario+'.png',out))});await page.close();
}
}finally{await browser.close();}
await writeFile(new URL(after?'after.json':'before.json',out),JSON.stringify({artifact:fileURLToPath(artifact),sha256:createHash('sha256').update(await readFile(artifact)).digest('hex'),clock:'Production frame loop at controlled 60 Hz; trusted touch/keyboard/mouse events; scripted navigator.getGamepads state, not physical hardware.',rows},null,2));
console.log(rows.map(r=>({scenario:r.scenario,starts:r.starts,edges:r.edges})));
