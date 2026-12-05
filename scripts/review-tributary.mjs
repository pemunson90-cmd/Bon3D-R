// Scope this replay to the new expedition using an isolated post-opening save fixture.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)(process.env.LAB_PLAYWRIGHT || 'playwright-core');
const audition = process.argv.includes('--audition');
const rootAudio = (audition || process.argv.includes('--root-audio')) ? await import('./review-root-seat.mjs') : null;
const baseline = process.argv.includes('--baseline');
const file = new URL(rootAudio && !baseline ? '../build/Bon3D-R-Root-Seat-Audio.html' : '../build/Bon3D-R-Mourning-Wood.html', import.meta.url);
const alternate = !audition && process.argv.includes('--seed-first');
const entry = new URL(file);
if (alternate) entry.searchParams.set('gl','1');
const output = process.env.TRIBUTARY_SCREENS;
if (output) await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.LAB_BROWSER || 'chrome', headless:!audition,
  ignoreDefaultArgs:audition ? ['--mute-audio'] : undefined, args: ['--enable-unsafe-webgpu'] });
async function review() {
  const page = await browser.newPage({ viewport: { width: 960, height: 640 }, offline: true });
  const errors = [], requests = [], observations = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()); });
  // This reproduces the campaign receipt's earned anatomy and city permit at the Crypt stop.
  // All forest progress starts empty. Never read or write a personal browser profile.
  const receipt = JSON.parse(await readFile(new URL('../docs/qa/campaign-wave-journey.json', import.meta.url)));
  const earned = receipt.afterFinalContinue;
  await page.addInitScript(earned => {
    if (localStorage.getItem('bon3dr.save.v1')) return;
    const source = JSON.stringify({
    schemaVersion:1, checkpointId:'cp_crypt', boneIds:earned.bones, skillIds:[], defeatedBossIds:earned.friends,
    unlockedStationIds:['stationA','stationB','central','crypt'], collectedIds:[], loreIds:[], tutorialIds:[],
    flags:['rail_unlocked','latch_gate',...earned.postalFlags], sliceComplete:true, form:'upright', maxHealth:4, playTime:240,
    });
    localStorage.setItem('bon3dr.save.v1', source);
    localStorage.setItem('bon3dr.save.bak', JSON.stringify({...JSON.parse(source), playTime:239}));
  }, earned);
  await page.goto(entry.href);
  const oldSlots=await page.evaluate(()=>['bon3dr.save.v1','bon3dr.save.bak'].map(k=>localStorage.getItem(k)));

  async function resume() {
    await page.reload();
    if (rootAudio) await rootAudio.observeCues(page);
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
  if (alternate) {
    // Fall into the still-open creek, find the downstream timber ramp and walk out.
    await evaluate(()=>{trail.walk(315,-168);trail.walk(323,-168);});
    const creek = await observe('Missed crossing landed on the creek bed');
    assert.ok(creek.grounded && creek.feet < -2.8);
    await evaluate(()=>{trail.walk(324,-158.5);trail.walk(315,-158.5);trail.walk(299,-175.2);window.__bon3dr.drive(false);});
    await page.keyboard.down('q');
    try { await page.waitForFunction(()=>window.__bon3dr.game.flags.has('wood_seed'),null,{timeout:5000}); }
    finally { await page.keyboard.up('q'); }
    await evaluate(()=>{window.__bon3dr.drive(true);trail.walk(311,-168);trail.pulse();});
    assert.deepEqual((await observe('Planted before watering')).walks,[false,false]);
    await resume();
    assert.deepEqual((await observe('Dry planted bed restored')).flags,['wood_planted','wood_seed']);
    await evaluate(()=>{trail.walk(313,-180);trail.pulse();trail.walk(313.4,-168);});
    assert.deepEqual((await observe('Sluice watered an existing plant')).walks,[true,false]);
  } else {
  // Pull the gate first, then leave the page mid-puzzle to exercise partial progress.
  await evaluate(()=>{trail.walk(313,-180);trail.pulse();});
  assert.deepEqual((await observe('Wet bed without seed')).flags,['wood_water']);
  await resume();
  assert.deepEqual((await observe('Water retained on Continue')).flags,['wood_water']);
  await evaluate(()=>{trail.walk(299,-175.2);trail.pulse();trail.walk(311,-168);});
  if (audition) {
    await evaluate(() => window.__bon3dr.drive(false));
    console.log('At the watered nursery bed with a seed. Press Q to grow the crossing. Close the browser when finished.');
    await page.waitForEvent('close', {timeout:0});
    return;
  }
  await evaluate(()=>trail.pulse());
  assert.deepEqual((await observe('Nursery grew')).walks,[true,false]);
  }
  await evaluate(()=>{trail.walk(313.4,-168);trail.walk(322.5,-168);});
  const mid=await observe('On the grown creek crossing');
  assert.ok(mid.grounded && mid.feet>1.1 && mid.feet<2);
  await shot('tributary-crossing');
  await evaluate(()=>{trail.walk(333.2,-168);trail.walk(337,-168);trail.pulse();trail.walk(333,-168);trail.walk(313,-168);trail.walk(293,-168);trail.walk(291,-170);trail.use('Return to the Financial Crypt');});
  const back=await observe('Back at Financial Crypt with crown seed'); assert.ok(back.flags.includes('wood_crown'));assert.equal(back.zone,'financial');
  await evaluate(()=>{trail.walk(176.5,-66.5);trail.walk(176.5,-82.5);trail.pulse();});
  assert.deepEqual((await observe('Second root grew in the old quay')).walks,[true,true]);
  if (rootAudio) await evaluate(() => trail.pulse());
  await resume();
  assert.deepEqual((await observe('Both crossings retained on Continue')).walks,[true,true]);
  await evaluate(()=>{trail.walk(176.5,-66.5);trail.walk(177.5,-82.5);trail.walk(166.8,-82.5);});
  const over=await observe('Walking over canal from the Crypt bank'); assert.ok(over.grounded && over.feet>1.8 && over.feet<2.6);
  await shot('tributary-quay-after');
  await evaluate(()=>{trail.walk(156.2,-82.5);trail.walk(155.3,-83.9);});
  const roof=await observe('Receiving roof reached on foot'); assert.ok(roof.grounded && roof.feet>=4.1);
  const original=await page.evaluate(()=>['bon3dr.save.v1','bon3dr.save.bak'].map(k=>localStorage.getItem(k)));
  assert.deepEqual(original,oldSlots);
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('tributary.bon3dr.save.v1')));
  assert.ok(saved.flags.includes('wood_quay_walk'));
  const audio = rootAudio ? await rootAudio.check(page, baseline, alternate) : undefined;
  assert.deepEqual(errors,[]); assert.deepEqual(requests,[]);
  console.log(JSON.stringify({artifact:fileURLToPath(file).split(/[\\/]/).pop(),sha256:createHash('sha256').update(await readFile(file)).digest('hex'),
    priorCampaignSlotsByteIdentical:true, order:alternate?'seed first':'water first', audio, entry:'Continue from a synthetic post-opening Crypt save in offline Chrome. Walking and Heart On via fixed-step inputs. No forest flags prefilled.',observations,errors,requests},null,2));
}
try { await review(); } finally { await browser.close(); }
