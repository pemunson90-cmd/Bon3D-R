// Scope this replay to the new expedition using an isolated post-opening save fixture.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)(process.env.LAB_PLAYWRIGHT || 'playwright-core');
const file = new URL('../build/Bon3D-R-Mourning-Wood.html', import.meta.url);
const output = process.env.TRIBUTARY_SCREENS;
if (output) await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.LAB_BROWSER || 'chrome', args: ['--enable-unsafe-webgpu'] });
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, offline: true });
  const errors = [], requests = [], observations = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()); });
  await page.goto(file.href);
  // This reproduces the campaign receipt's earned anatomy and city permit at the Crypt stop.
  // All forest progress starts empty. Never read or write a personal browser profile.
  const receipt = JSON.parse(await readFile(new URL('../docs/qa/campaign-wave-journey.json', import.meta.url)));
  const earned = receipt.afterFinalContinue;
  await page.evaluate(earned => localStorage.setItem('bon3dr.save.v1', JSON.stringify({
    schemaVersion:1, checkpointId:'cp_crypt', boneIds:earned.bones, skillIds:[], defeatedBossIds:earned.friends,
    unlockedStationIds:['stationA','stationB','central','crypt'], collectedIds:[], loreIds:[], tutorialIds:[],
    flags:['rail_unlocked','latch_gate',...earned.postalFlags], sliceComplete:true, form:'upright', maxHealth:4, playTime:240,
  })), earned);

  async function resume() {
    await page.reload();
    await page.getByRole('button',{name:'Continue',exact:true}).click();
    await page.evaluate(() => {
      const h = window.__bon3dr, g = h.game, p = g.player;
      h.drive(true);
      const step = (input = {}) => h.stepRaw({mx:0,mz:0,...input});
      function idle(n) { for(let i=0;i<n;i++) step(); h.tick(1/30); }
      window.trail = {
        walk(x,z) {
          for(let n=0;n<720;n++) {
            const dx=x-p.pos.x, dz=z-p.pos.z, d=Math.hypot(dx,dz);
            if(d<0.23 && p.grounded) {idle(18); return;}
            const scale=Math.max(1,d);
            step({mx:dx/scale,mz:dz/scale}); if(n%16===0) h.tick(1/30);
          }
          throw Error('Walk stopped at '+JSON.stringify(p.pos)+' going to '+[x,z]+' in '+g.mode);
        },
        use(label) {
          if(!g.prompt?.label.includes(label)) throw Error('Expected '+label+' at '+JSON.stringify(p.pos)+' got '+g.prompt?.label);
          step({interact:true}); idle(35);
        },
        pulse() {idle(75); step({ability:true}); idle(15);},
        state() {return {zone:g.zone, checkpoint:g.checkpointId, feet:+(p.pos.y-p.r).toFixed(2), x:+p.pos.x.toFixed(2),
          flags:[...g.flags].filter(f=>f.startsWith('wood_')).sort(), walks:g.level.rootWalks.map(w=>w.col.on),
          grounded:p.grounded, renderer:h.gfx.info.backend};},
      };
      idle(30);
    });
  }
  const evaluate = fn => page.evaluate(fn);
  async function observe(name) { const s=await evaluate(()=>trail.state()); observations.push({name,...s}); return s; }
  async function shot(name) { if(output) await page.evaluate(()=>{for(let i=0;i<115;i++) window.__bon3dr.tick(.05);});
    if(output) await page.waitForTimeout(1000);
    if(output) await page.screenshot({path:join(output,name+'.jpg'),type:'jpeg',quality:86}); }
  await resume();
  await evaluate(()=>{trail.walk(175.3,-64.2);trail.walk(175.4,-69);trail.walk(176.5,-82.5);trail.pulse();});
  assert.deepEqual((await observe('Dry quay before the trip')).walks,[false,false]);
  await shot('tributary-quay-before');
  await evaluate(()=>{trail.walk(176.6,-66.5);trail.walk(189,-66.5);trail.use('timber run');});
  assert.equal((await observe('Approached from the Crypt')).zone,'tributary');
  await shot('tributary-arrival');
  // Pull the gate first, then leave the page mid-puzzle to exercise partial progress.
  await evaluate(()=>{trail.walk(313,-180);trail.pulse();});
  assert.deepEqual((await observe('Wet bed without seed')).flags,['wood_water']);
  await resume();
  assert.deepEqual((await observe('Water retained on Continue')).flags,['wood_water']);
  await evaluate(()=>{trail.walk(299,-175.2);trail.pulse();trail.walk(311,-168);trail.pulse();});
  assert.deepEqual((await observe('Nursery grew')).walks,[true,false]);
  await evaluate(()=>{trail.walk(313.4,-168);trail.walk(322.5,-168);});
  const mid=await observe('On the grown creek crossing');
  assert.ok(mid.grounded && mid.feet>1.1 && mid.feet<2);
  await shot('tributary-crossing');
  await evaluate(()=>{trail.walk(333.2,-168);trail.walk(337,-168);trail.pulse();trail.walk(333,-168);trail.walk(313,-168);trail.walk(293,-168);trail.walk(291,-170);trail.use('Return to the Financial Crypt');});
  const back=await observe('Back at Financial Crypt with crown seed'); assert.ok(back.flags.includes('wood_crown'));assert.equal(back.zone,'financial');
  await evaluate(()=>{trail.walk(176.5,-66.5);trail.walk(176.5,-82.5);trail.pulse();});
  assert.deepEqual((await observe('Second root grew in the old quay')).walks,[true,true]);
  await resume();
  assert.deepEqual((await observe('Both crossings retained on Continue')).walks,[true,true]);
  await evaluate(()=>{trail.walk(176.5,-66.5);trail.walk(177.5,-82.5);trail.walk(166.8,-82.5);});
  const over=await observe('Walking over canal from the Crypt bank'); assert.ok(over.grounded && over.feet>1.8 && over.feet<2.6);
  await shot('tributary-quay-after');
  await evaluate(()=>{trail.walk(156.2,-82.5);trail.walk(155.3,-83.9);});
  const roof=await observe('Receiving roof reached on foot'); assert.ok(roof.grounded && roof.feet>=4.1);
  assert.deepEqual(errors,[]); assert.deepEqual(requests,[]);
  console.log(JSON.stringify({artifact:fileURLToPath(file).split(/[\\/]/).pop(),sha256:createHash('sha256').update(await readFile(file)).digest('hex'),
    entry:'Continue from a synthetic post-opening Crypt save in offline Chrome. Walking and Heart On via fixed-step inputs. No forest flags prefilled.',observations,errors,requests},null,2));
} finally { await browser.close(); }
