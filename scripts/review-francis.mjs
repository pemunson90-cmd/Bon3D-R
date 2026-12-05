// Open the Yard save in a disposable Chrome profile for a keyboard, controller or touch review.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)(process.env.LAB_PLAYWRIGHT || 'playwright-core');
const check = process.argv.includes('--check');
const file = process.argv.includes('--baseline') ? 'Bon3D-R-Mourning-Wood.html' : 'Bon3D-R-Francis-Charge.html';
const url = new URL('../build/' + file, import.meta.url);
if (process.argv.includes('--gl')) url.searchParams.set('gl', '1');
const slots = JSON.parse(await readFile(new URL('../docs/qa/francis-yard-save.json', import.meta.url), 'utf8'));
const browser = await chromium.launch({ channel: process.env.LAB_BROWSER || 'chrome', headless: check });
try {
  const page = await browser.newPage({ offline: true, viewport: { width: 900, height: 640 } });
  await page.addInitScript(seed => {
    if (sessionStorage.yardReviewStarted) return;
    for (const [key, value] of Object.entries(seed)) localStorage.setItem(key, value);
    sessionStorage.yardReviewStarted = '1';
  }, slots);
  await page.goto(url.href);
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  const arrival = await page.evaluate(() => {
    const { game, gfx } = window.__bon3dr;
    return { checkpoint: game.checkpointId, form: game.player.form, friends: [...game.defeated], renderer: gfx.info.backend };
  });
  assert.equal(arrival.checkpoint, 'cp_yard');
  assert.equal(arrival.form, 'torso');
  assert.deepEqual(arrival.friends, []);
  console.log(file, arrival);
  if (!check) await page.waitForEvent('close', { timeout: 0 });
} finally {
  await browser.close();
}
