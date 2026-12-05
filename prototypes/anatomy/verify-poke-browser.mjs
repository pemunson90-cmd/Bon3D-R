import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const {chromium} = require(process.env.LAB_PLAYWRIGHT || '../../node_modules/.lab-browser/node_modules/playwright-core');
const browser = await chromium.launch({channel: process.env.LAB_BROWSER || 'msedge',headless:true});
try {
  const page = await browser.newPage({hasTouch:true});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(new URL('Bon3D-R-Poke-Bench.html',import.meta.url).href);
  await page.waitForFunction(()=>!!window.pokeReplay);
  async function run(name, presses, target='ahead', touch=false) {
    await page.selectOption('#target',target);
    await page.locator('h1').click();
    await page.evaluate(()=>window.pokeReplay.begin());
    for(let t=0;t<72;t++) {
      if(presses.includes(t)) {
        if(touch) await page.locator('.b-attack').tap();
        else await page.keyboard.press('f');
      }
      await page.evaluate(()=>window.pokeReplay.tick());
    }
    const lanes = await page.evaluate(()=>window.pokeReplay.read());
    for(const lane of lanes) assert.deepEqual(lane.events.filter(e=>e.event==='registered').map(e=>e.tick),presses);
    return {name,presses,target,device:touch?'emulated touch':'keyboard',lanes};
  }
  const ticks = (lane,event) => lane.events.filter(e=>e.event===event).map(e=>e.tick);
  const cases = [];
  // Probe each candidate with a fresh first attack to find the actual first legal tick.
  let ready;
  for (let t=29;t<=32;t++) {
    const probe = await run('readiness probe',[0,t]);
    if(ticks(probe.lanes[0],'start').length===2){ready=t;break;}
  }
  assert.ok(ready);
  for (const delta of [-7,-6,-1,0,1]) {
    const r = await run('ready '+delta,[0,ready+delta]);
    assert.deepEqual(ticks(r.lanes[0],'start'),delta<0?[0]:[0,ready+delta]);
    assert.deepEqual(ticks(r.lanes[1],'start'),delta< -6?[0]:[0,ready+Math.max(0,delta)]);
    for(const lane of r.lanes) {
      const starts = ticks(lane,'start'), hits=ticks(lane,'hit');
      assert.equal(starts.length,hits.length);
      assert.ok(hits[0]>starts[0] && hits.every((time,i)=>time>=starts[i]));
    }
    cases.push(r);
  }
  const miss = await run('off-axis touch',[0,ready-1],'wide',true);
  assert.equal(ticks(miss.lanes[1],'start').length,2);
  assert.deepEqual(miss.lanes.map(l=>ticks(l,'hit')), [[],[]]);
  cases.push(miss);
  const burst = await run('repeated edges',[0,ready-4,ready-2,ready]);
  assert.deepEqual(ticks(burst.lanes[1],'start'),[0,ready]);
  cases.push(burst);
  assert.deepEqual(errors,[]);
  await page.evaluate(()=>window.pokeReplay.end());
  const report = {entry:'Bon3D-R-Poke-Bench.html',browser:browser.version(),fixedHz:60,bufferTicks:6,readyTick:ready,cases};
  await writeFile(new URL('./evidence/poke-comparison.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
  for (const r of cases) console.log(r.name,r.lanes.map(l=>({start:ticks(l,'start'),hit:ticks(l,'hit')})));
} finally {await browser.close();}
