import {requireReviewedLaunch} from './test-applicability.mjs';
requireReviewedLaunch(import.meta.url);
// Bounded offline product journey. A disposable post-Francis fixture supplies only prior progress.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
const {chromium}=createRequire(import.meta.url)(process.env.LAB_PLAYWRIGHT || 'C:/Users/Archi/AppData/Local/Temp/bon3d-wave-review/node_modules/playwright-core');
const artifact=process.env.BON3D_ARTIFACT || 'Bon3D-R-Connected-Playtest-20261202.html';
const file=new URL('../build/'+artifact,import.meta.url);
const gl=process.argv.includes('--gl'); if(gl) file.searchParams.set('gl','1');
const out=new URL('../docs/qa/connected-review/industrial/'+(process.env.INDUSTRIAL_RUN || `${gl?'webgl':'webgpu'}-${Date.now()}`)+'/',import.meta.url);
await mkdir(new URL('../docs/qa/connected-review/industrial/',import.meta.url),{recursive:true});
await mkdir(out);
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu']});
const errors=[],requests=[],observations=[];
try {
  const page=await browser.newPage({viewport:{width:1100,height:740},offline:true});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
  await page.addInitScript(()=>{
    if(localStorage.getItem('bon3dr.save.v1'))return;
    const d={schemaVersion:1,checkpointId:'cp_yard',boneIds:['ribcage','pelvis','lumbar','sword','legs'],skillIds:[],defeatedBossIds:['francis'],unlockedStationIds:['stationA'],collectedIds:[],loreIds:[],tutorialIds:[],flags:['rail_unlocked','gong_arena'],sliceComplete:false,form:'upright',maxHealth:4,playTime:240};
    localStorage.setItem('bon3dr.save.v1',JSON.stringify(d));
    localStorage.setItem('bon3dr.save.bak',JSON.stringify({...d,playTime:239}));
  });
  await page.goto(file.href);
  const source=await page.evaluate(()=>[localStorage.getItem('bon3dr.save.v1'),localStorage.getItem('bon3dr.save.bak')]);
  async function resume(reload=false){
    if(reload) await page.reload();
    await page.getByRole('button',{name:'Continue',exact:true}).click();
    await page.evaluate(()=>{
      const h=window.__bon3dr,g=h.game,p=g.player; h.drive(true);
      const step=(input={})=>h.stepRaw({mx:0,mz:0,...input});
      const idle=(n=20)=>{for(let i=0;i<n;i++)step();h.tick(1/30);};
      window.route={
        walk(x,z){for(let n=0;n<1200;n++){
          const dx=x-p.pos.x,dz=z-p.pos.z,d=Math.hypot(dx,dz);
          if(d<.23&&p.grounded){idle(10);return;}
          const scale=Math.max(1,d);step({mx:dx/scale,mz:dz/scale});if(n%16===0)h.tick(1/30);
        }throw Error('Walk to '+[x,z]+' stopped '+JSON.stringify(p.pos)+' mode '+g.mode);},
        use(label){if(!g.prompt?.label.includes(label))throw Error('Expected '+label+' got '+g.prompt?.label+' at '+JSON.stringify(p.pos));step({interact:true});idle(40);},
        form(f){if(p.form!==f){step({form:true});idle();}if(p.form!==f)throw Error('Cannot become '+f);},
        idle,step,
        state(){return {pos:{...p.pos},feet:p.pos.y-p.r,grounded:p.grounded,form:p.form,checkpoint:g.checkpointId,zone:g.zone,flags:[...g.flags].filter(f=>f.startsWith('industrial_')).sort(),renderer:h.gfx.info.backend,prompt:g.prompt?.label};},
      };idle();
    });
  }
  const run=fn=>page.evaluate(fn);
  async function observe(name){const s=await run(()=>route.state());observations.push({name,...s});console.log(name,JSON.stringify(s));return s;}
  async function shot(name){await run(()=>{for(let i=0;i<90;i++)window.__bon3dr.tick(.04);});await page.waitForTimeout(800);await page.screenshot({path:fileURLToPath(new URL(name+'.png',out))});}
  await resume();
  await run(()=>{route.walk(38,27);route.walk(35,32);route.walk(35,35);route.use('Visit Industrial');});
  assert.equal((await observe('Offline entry from Yard')).zone,'industrial');await shot('arrival');
  if(process.argv.includes('--boundaries')) {
    await run(()=>window.__bon3dr.drive(false));
    await page.keyboard.press('c');
    await page.waitForFunction(()=>window.__bon3dr.game.player.form==='torso');
    await page.keyboard.press('c');
    await page.waitForFunction(()=>window.__bon3dr.game.player.form==='upright');
    await run(()=>window.__bon3dr.drive(true));
    await observe('Browser keyboard folded and stood at arrival');
    await run(()=>{route.walk(608,8);route.walk(608,18);});
    assert.ok((await observe('Missed belt landed safely in catch floor')).feet < -2.9);
    await run(()=>{route.walk(604,21);route.walk(604,10);});
    assert.ok((await observe('Catch ramp returned to loading floor')).feet > -.1);
  }
  await run(()=>{route.walk(602,6);route.use('Return to Francis');});
  assert.equal((await observe('Unfinished puzzle permits return')).zone,'yard');
  await run(()=>{route.use('Visit Industrial');route.walk(613,8);for(let i=0;i<100;i++)route.step({mx:1});});
  const blocked=await observe('Standing rejected by sizing hood');assert.ok(blocked.pos.x<616);
  await run(()=>{route.form('torso');route.walk(633,8);route.use('Seat body');});
  assert.ok((await observe('Torso drove the machine')).flags.includes('industrial_rotor'));await shot('drive');
  if(process.argv.includes('--boundaries')) {
    await run(()=>{route.walk(633,13);for(let i=0;i<180;i++)route.step({mx:-1});});
    assert.ok((await observe('Return duct resisted torso before clutch')).pos.x>629);
  }
  await resume(true);
  assert.ok((await observe('Partial puzzle survived real reload')).flags.includes('industrial_rotor'));
  await run(()=>{route.form('torso');route.walk(633,8);route.walk(635,12);route.form('upright');route.walk(635,30);route.walk(635,32);route.use('Release magnetic');});
  assert.ok((await observe('Release bench fitted clutch')).flags.includes('industrial_clutch'));await shot('release');
  // The same powered return belt carries the standing body but allows folded upstream travel.
  await run(()=>{route.form('torso');route.walk(603,32);});
  await observe('Fast return belt reached west balcony');await shot('return-belt');
  await run(()=>route.walk(635,32));
  assert.ok((await observe('Clutch enabled upstream torso travel')).pos.x>634);
  await run(()=>{route.walk(639,35);route.use('Return with');route.walk(35,34);route.walk(41,34);route.walk(44,33);route.use('Fit freight');});
  assert.ok((await observe('Old Yard gained freight route')).flags.includes('industrial_yard_freight'));await shot('yard-payoff');
  await run(()=>route.use('Ride repaired'));
  assert.equal((await observe('Freight reached existing Works')).checkpoint,'cp_stationB');
  await resume(true);
  assert.ok((await observe('Works reload retained unlock')).flags.includes('industrial_yard_freight'));
  await run(()=>{route.walk(15,-48.4);route.use('Ride freight back');});
  assert.equal((await observe('Freight return reached Yard')).zone,'yard');
  if(process.argv.includes('--rediscovery')) {
    await run(()=>{route.walk(41,34);route.walk(35,35);route.use('Visit Industrial');route.form('torso');route.walk(633,8);route.walk(633,13);route.walk(621.2,13);});
    await observe('Rediscovered inside catch against return belt');await shot('inside-catch');
    await run(()=>window.__bon3dr.drive(false));
    await page.keyboard.press('e');
    await page.waitForFunction(()=>window.__bon3dr.game.flags.has('industrial_service'),null,{timeout:3000});
    await run(()=>{window.__bon3dr.drive(true);route.walk(633,13);route.walk(633,8);route.walk(604,8);route.walk(606,11);route.use('Take maintenance passage');});
    assert.equal((await observe('Optional passage reached upper bench')).checkpoint,'cp_industrial_press');
    await resume(true);
    assert.ok((await observe('Optional unlock survived reload')).flags.includes('industrial_service'));
    await run(()=>{route.walk(640,29);route.use('Take maintenance passage');});
    assert.equal((await observe('Optional passage returned to loading floor')).checkpoint,'cp_industrial');await shot('rediscovery-return');
  }
  assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('bon3dr.save.v1'),localStorage.getItem('bon3dr.save.bak')]),source);
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  const bytes=await readFile(new URL('../build/'+artifact,import.meta.url));
  await writeFile(new URL('receipt.json',out),JSON.stringify({artifact,sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,fixture:'Post-Francis, no new region flags. No teleports or grants after Continue.',observations,pageErrors:errors,webRequests:requests,sourceSlotsUnchanged:true},null,2));
} catch(e){console.error(e);throw e;} finally{await browser.close();}
