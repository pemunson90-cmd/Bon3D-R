import {requireReviewedLaunch} from './test-applicability.mjs';
requireReviewedLaunch(import.meta.url);
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(import.meta.url)(process.env.LAB_PLAYWRIGHT || 'C:/Users/Archi/AppData/Local/Temp/bon3d-wave-review/node_modules/playwright-core');
const artifact=process.env.BON3D_ARTIFACT || 'Bon3D-R-Connected-Playtest-20261202.html';
const out=new URL('../docs/qa/connected-review/air/'+(process.env.AIR_RUN || Date.now())+'/',import.meta.url);
await mkdir(new URL('../docs/qa/connected-review/air/',import.meta.url),{recursive:true});await mkdir(out);
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-webgpu']});
const errors=[],requests=[],observations=[];
try {
  async function open(wing,arrival=false) {
    const page=await browser.newPage({offline:true,viewport:{width:1100,height:740}});
    page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
    await page.addInitScript(({wing,arrival})=>{
      const key='industrial-air-20261202.bon3dr.save.v1';if(localStorage.getItem(key))return;
      const d={schemaVersion:1,checkpointId:arrival?'cp_yard':'cp_industrial_press',boneIds:['ribcage','pelvis','lumbar','sword','legs',...(wing?['wing']:[])],skillIds:[],defeatedBossIds:['francis',...(wing?['bat']:[])],unlockedStationIds:['stationA','stationB'],collectedIds:[],loreIds:[],tutorialIds:[],flags:['rail_unlocked','gong_arena',...(arrival?[]:['industrial_rotor','industrial_clutch','industrial_service','industrial_yard_freight'])],sliceComplete:false,form:'upright',maxHealth:4,playTime:500};
      localStorage.setItem(key,JSON.stringify(d));localStorage.setItem('industrial-air-20261202.bon3dr.save.bak',JSON.stringify({...d,playTime:499}));
    },{wing,arrival});
    const entry=new URL('../build/'+artifact,import.meta.url);if(process.argv.includes('--gl'))entry.searchParams.set('gl','1');
    await page.goto(entry.href);
    page.old=await page.evaluate(()=>[localStorage.getItem('industrial-air-20261202.bon3dr.save.v1'),localStorage.getItem('industrial-air-20261202.bon3dr.save.bak')]);
    await resume(page);return page;
  }
  async function resume(page) {
    await page.getByRole('button',{name:'Continue',exact:true}).click();
    await page.evaluate(()=>{
      const h=window.__bon3dr,g=h.game,p=g.player;h.drive(true);
      const step=(a={})=>h.stepRaw({mx:0,mz:0,...a});
      const idle=(n=20)=>{for(let i=0;i<n;i++)step();h.tick(1/30);};
      window.air={step,idle,
        walk(x,z){for(let i=0;i<1200;i++){const dx=x-p.pos.x,dz=z-p.pos.z,d=Math.hypot(dx,dz);if(d<.22&&p.grounded){idle(10);return;}step({mx:dx/Math.max(1,d),mz:dz/Math.max(1,d)});if(i%15===0)h.tick(1/30);}throw Error('Walk blocked '+JSON.stringify(p.pos)+' to '+[x,z]);},
        use(s){if(!g.prompt?.label.includes(s))throw Error('Expected '+s+' got '+g.prompt?.label);step({interact:true});idle(2);},
        flyCourse(){for(let i=0;i<600&&g.activity;i++){const def=g.level.activities.find(a=>a.id===g.activity.id),t=def.stages[g.activity.stage].pos;const dx=t.x-p.pos.x,dz=t.z-p.pos.z,d=Math.hypot(dx,dz);step({mx:dx/Math.max(1,d),mz:dz/Math.max(1,d),jumpHeld:true});if(i%12===0)h.tick(1/30);}if(!g.flags.has('industrial_airflow'))throw Error('Course failed '+JSON.stringify({pos:p.pos,glide:p.gliding,run:g.activity}));},
        lift(){step({mz:1,jump:true,jumpHeld:true});let top=p.pos.y;for(let i=0;i<180;i++){step({mz:1,jumpHeld:true});top=Math.max(top,p.pos.y);if(p.pos.z>30.5)break;}for(let i=0;i<240;i++){step({mx:Math.max(-1,Math.min(1,(619-p.pos.x)*2-p.vel.x*.8)),mz:Math.max(-1,Math.min(1,(32-p.pos.z)*2-p.vel.z*.8))});if(p.grounded)break;}h.tick(1/30);return top;},
        state(){return {pos:{...p.pos},feet:p.pos.y-p.r,health:p.health,grounded:p.grounded,gliding:p.gliding,inUpdraft:p.inUpdraft,flags:[...g.flags],activity:g.activity,checkpoint:g.checkpointId,zone:g.zone,favors:g.localFavors(),renderer:h.gfx.info.backend};},
      };idle();
    });
  }
  async function obs(page,name){const s=await page.evaluate(()=>air.state());observations.push({name,...s});console.log(name,JSON.stringify(s));return s;}
  async function shot(page,name){await page.evaluate(()=>{for(let i=0;i<60;i++)window.__bon3dr.tick(.04);});await page.waitForTimeout(500);await page.screenshot({path:fileURLToPath(new URL(name+'.png',out))});}
  const arrival=await open(false,true);
  await arrival.evaluate(()=>{air.walk(38,27);air.walk(35,32);air.walk(35,35);air.use('Visit Industrial');});
  assert.equal((await obs(arrival,'Natural first arrival through Yard doorway')).zone,'industrial');
  await shot(arrival,'arrival');
  await arrival.setViewportSize({width:390,height:844});await shot(arrival,'arrival-portrait');
  await arrival.close();
  const first=await open(false);
  await first.evaluate(()=>{air.walk(631,29);air.use('Wing inspection');});
  assert.equal((await obs(first,'First visit: no Wing, no challenge start')).activity,null);
  await shot(first,'first-visit');
  await first.evaluate(()=>{air.walk(619,24);air.step({jump:true,jumpHeld:true});for(let i=0;i<150;i++)air.step({jumpHeld:true});});
  const dry=await obs(first,'First visit: fan inactive');assert.equal(dry.inUpdraft,false);assert.ok(dry.feet< -2.9);
  assert.deepEqual(await first.evaluate(()=>[localStorage.getItem('industrial-air-20261202.bon3dr.save.v1'),localStorage.getItem('industrial-air-20261202.bon3dr.save.bak')]),first.old);
  await first.close();
  const page=await open(true);
  await page.evaluate(()=>{air.walk(631,29);air.use('Wing inspection');air.walk(625,26);air.idle(150);});
  let s=await obs(page,'Revisit: failed glide lands safely and resets');assert.equal(s.activity,null);assert.ok(!s.flags.includes('industrial_airflow'));assert.ok(s.feet< -2.9);
  assert.equal(s.health,4);
  await page.evaluate(()=>{air.walk(608,21);air.walk(604,21);air.walk(604,10);air.walk(606,11);air.use('Take maintenance passage');air.walk(631,29);window.__bon3dr.drive(false);});
  await page.keyboard.press('e');
  await page.waitForFunction(()=>window.__bon3dr.game.activity?.id==='industrial_wing_inspection');
  await page.evaluate(()=>{window.__bon3dr.drive(true);air.flyCourse();});
  s=await obs(page,'Revisit: inspection success starts fan');assert.ok(s.flags.includes('industrial_airflow'));assert.equal(s.favors,0);await shot(page,'fan-started');
  // Drop safely, then use the new physical ascent from the old recovery floor.
  await page.evaluate(()=>{air.idle(240);air.walk(619,21);air.step({mz:1,jump:true,jumpHeld:true});let top=-99;for(let i=0;i<180;i++){air.step({mz:1,jumpHeld:true});top=Math.max(top,window.__bon3dr.game.player.pos.y);if(window.__bon3dr.game.player.pos.z>30.5)break;}window.fanTop=top;});
  s=await obs(page,'Powered fan raises player from catch floor');assert.ok((await page.evaluate(()=>window.fanTop))>4.4);await shot(page,'fan-ascent');
  await page.evaluate(()=>{for(let i=0;i<240;i++){const p=window.__bon3dr.game.player;air.step({mx:Math.max(-1,Math.min(1,(619-p.pos.x)*2-p.vel.x*.8)),mz:Math.max(-1,Math.min(1,(32-p.pos.z)*2-p.vel.z*.8))});if(p.grounded)break;}});
  s=await obs(page,'Ascent lands on existing upper belt');assert.ok(s.feet>3.9 && s.grounded);
  await page.reload();await resume(page);
  s=await obs(page,'Reload retains permanent fan');assert.ok(s.flags.includes('industrial_airflow'));assert.equal(s.activity,null);
  await page.evaluate(()=>{air.walk(639,35);air.use('Return with');air.use('Visit Industrial');});
  assert.equal((await obs(page,'Existing departure and arrival retained')).zone,'industrial');await shot(page,'earned-return');
  const reloadTop=await page.evaluate(()=>{air.idle(30);air.walk(608,8);air.walk(608,18);air.walk(619,21);return air.lift();});
  s=await obs(page,'Reloaded fan still reaches upper belt');assert.ok(reloadTop>4.4 && s.grounded && s.feet>3.9);await shot(page,'reload-ascent');
  assert.deepEqual(await page.evaluate(()=>[localStorage.getItem('industrial-air-20261202.bon3dr.save.v1'),localStorage.getItem('industrial-air-20261202.bon3dr.save.bak')]),page.old);
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  const bytes=await readFile(new URL('../build/'+artifact,import.meta.url));
  await writeFile(new URL('receipt.json',out),JSON.stringify({artifact,sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length,fixtures:'Isolated old industrial saves, without and with earned Wing. No grants or teleports after Continue.',observations,pageErrors:errors,webRequests:requests,oldSlotsUnchanged:true},null,2));
}finally{await browser.close();}
