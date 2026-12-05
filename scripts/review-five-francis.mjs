import {requireReviewedLaunch} from './test-applicability.mjs';
requireReviewedLaunch(import.meta.url);
// Bounded integrated encounter check. Uses existing Bot tactics, not blind-player evidence.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createRequire,stripTypeScriptTypes} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.LAB_PLAYWRIGHT);
const botSource=stripTypeScriptTypes((await readFile(new URL('../tests/bot.ts',import.meta.url),'utf8')).replace(/^import .*;\r?\n/gm,''),{mode:'transform'});
const slots=JSON.parse(await readFile(new URL('../docs/qa/five-feature/francis-source-save.json',import.meta.url),'utf8'));
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu']});
try {
 const page=await browser.newPage({offline:true,viewport:{width:960,height:640}}),errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^http/.test(r.url()))requests.push(r.url());});
 await page.addInitScript(slots=>{if(!sessionStorage.seeded){for(const [k,v] of Object.entries(slots))localStorage.setItem(k,v);sessionStorage.seeded='1';}},slots);
 await page.goto(new URL('../build/Bon3D-R-Five-Feature-Review-20261202.html',import.meta.url).href);
 await page.getByRole('button',{name:'Continue',exact:true}).click();
 const result=await page.evaluate(async botSource=>{
  const h=window.__bon3dr,g=h.game,f=g.bosses.francis,p=g.player;h.drive(true);h.gfx.renderer.setAnimationLoop(null);
  const prelude='const hyp=Math.hypot; const emptyInput=()=>({mx:0,mz:0,jump:false,jumpHeld:false,attack:false,charge:false,interact:false,ability:false,form:false,railX:0,menuY:0,skip:false});\n';
  const url=URL.createObjectURL(new Blob([prelude+botSource],{type:'text/javascript'}));const {Bot}=await import(url);URL.revokeObjectURL(url);
  const bot=new Bot(g);let ticks=0,warning=0,visible=0,locks=0,picture=null,charge=null;const charges=[];
  bot.step=function(inp={mx:0,mz:0}){
   ticks++;const state=f.state;
   if(['dialogue','card','cutscene'].includes(g.mode))inp={mx:0,mz:0,jump:ticks%8===0};
   const before={...f.pos};h.stepRaw(inp);h.tick(1/60);this.t+=1/60;
   if(f.state==='teleCharge') {warning++;if(h.world.chargePath.visible)visible++;if(f.aimLocked){locks++;if(!picture)picture=h.gfx.renderer.domElement.toDataURL('image/png');}}
   if(state==='teleCharge'&&f.state==='charge')charge={origin:{...f.pos},predicted:f.chargeTravel,width:h.world.chargeLane.scale.x*2,steps:0};
   if(state==='charge'&&charge){charge.steps++;if(f.state!=='charge'){charges.push({...charge,actual:charge.steps*11/60,stun:f.t});charge=null;}}
  };
  const start={checkpoint:g.checkpointId,form:p.form,bones:[...g.bones],friends:[...g.defeated]};
  bot.go(38,25.4,{timeout:6});bot.settle();bot.fightFrancis(120);
  return {start,renderer:h.gfx.info.backend,ticks,warning,visible,locks,charges,health:p.health,form:p.form,friends:[...g.defeated],rail:g.flags.has('rail_unlocked'),picture};
 },botSource);
 await writeFile(new URL('../docs/qa/five-feature/screens/francis-lock.png',import.meta.url),Buffer.from(result.picture.split(',')[1],'base64'));delete result.picture;
 assert.equal(result.warning,result.visible);assert.ok(result.locks>0);assert.ok(result.friends.includes('francis'));assert.equal(result.form,'upright');assert.ok(result.rail);
 for(const c of result.charges){assert.ok(Math.abs(c.predicted-c.actual)<1e-6);assert.equal(c.width,3.4);}
 await page.reload();await page.getByRole('button',{name:'Continue',exact:true}).click();
 result.afterContinue=await page.evaluate(()=>({friends:[...__bon3dr.game.defeated],form:__bon3dr.game.player.form,rail:__bon3dr.game.flags.has('rail_unlocked')}));
 assert.ok(result.afterContinue.friends.includes('francis'));assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 console.log(JSON.stringify({...result,errors,requests},null,2));
}finally{await browser.close();}
