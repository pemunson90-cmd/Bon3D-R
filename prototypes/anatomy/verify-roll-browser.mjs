import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const {chromium} = require(process.env.LAB_PLAYWRIGHT || '../../node_modules/.lab-browser/node_modules/playwright-core');
const browser = await chromium.launch({channel:process.env.LAB_BROWSER || 'msedge',headless:true});
try {
  const page = await browser.newPage({viewport:{width:1024,height:650}});
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(new URL('Bon3D-R-Anatomy-Lab.html',import.meta.url).href);
  await page.waitForFunction(()=>!!window.anatomyLab || !document.querySelector('#error').hidden);
  assert.ok(await page.locator('#error').isHidden(),await page.locator('#error').textContent());
  assert.equal(await page.locator('#course-select').inputValue(),'roll-brake');
  const runs = [];
  for(const mode of ['brake','carry']) {
    await page.selectOption('#course-select','roll-'+mode);
    await page.click('#pause');
    await page.keyboard.down('w');
    await page.waitForFunction(()=>window.anatomyLab.state.p.x>=2.5);
    await page.keyboard.press('c');
    await page.keyboard.down('Shift');
    if(mode==='brake') await page.waitForFunction(()=>window.anatomyLab.state.p.charge>=.99);
    else await page.waitForFunction(()=>window.anatomyLab.state.p.x>=16);
    await page.keyboard.up('Shift');
    await page.waitForSelector('#results:visible',{timeout:60000});
    await page.keyboard.up('w');
    const result = await page.evaluate(()=>{
      const {course,metrics,falls,finishTime,sequence,p} = window.anatomyLab.state;
      return {id:course.id,metrics,falls,finishTime,form:p.form,moves:sequence.map(e=>e.event),
        resultVisible:!document.querySelector('#results').hidden,webgl2:!!document.querySelector('#game').getContext('webgl2')};
    });
    assert.ok(result.resultVisible && result.webgl2 && !result.falls);
    assert.equal(result.form,'torso');
    assert.ok(result.moves.includes(mode==='brake'?'rev':'coast'));
    assert.match(await page.locator('#results-body').innerText(), /LATEST CHUTE RUNS/);
    runs.push(result);
    await page.click('#again');
  }
  await page.click('#help');
  await page.getByRole('link',{name:'Open the separate Poke timing bench'}).click();
  await page.waitForFunction(()=>!!window.pokeReplay);
  await page.keyboard.press('f');
  await page.waitForFunction(()=>document.querySelector('#counts0').textContent.includes('hit 1'));
  assert.match(await page.locator('#counts1').innerText(),/start 1/);
  assert.deepEqual(errors,[]);
  const evidence = {entry:'Bon3D-R-Anatomy-Lab.html',browser:browser.version(),syntheticKeyboard:true,runs,linkedPokeFirstHit:true,errors};
  await writeFile(new URL('evidence/roll-browser.json',import.meta.url),JSON.stringify(evidence,null,2)+'\n');
  console.log(JSON.stringify(evidence));
} finally {await browser.close();}
