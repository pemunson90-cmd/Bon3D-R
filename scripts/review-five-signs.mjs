import {requireReviewedLaunch} from './test-applicability.mjs';
requireReviewedLaunch(import.meta.url);
// Compare ordinary gameplay cameras on the same walk in two local standalones.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';

const { chromium } = createRequire(import.meta.url)(process.env.LAB_PLAYWRIGHT || 'playwright-core');
const baseline = process.argv.includes('--baseline');
const gl = process.argv.includes('--gl');
const manual = process.argv.includes('--play');
assert.ok(!(baseline && gl), 'Use --baseline for the original keyboard comparison, or --gl for the compact candidate.');
const artifact = baseline ? 'Bon3D-R-Mourning-Wood.html' : 'Bon3D-R-Five-Feature-Review-20261202.html';
const url = new URL('../build/' + artifact, import.meta.url);
if (gl) url.searchParams.set('gl', '1');
const receipts = new URL('../docs/qa/campaign-wave-journey.json', import.meta.url);
const { afterFinalContinue: earned } = JSON.parse(await readFile(receipts, 'utf8'));
const browser = await chromium.launch({channel: 'chrome', headless: !manual, args: ['--enable-unsafe-webgpu']});
const errors = [], requests = [];
try {
  const viewport = gl ? {width: 812, height: 375} : {width: 960, height: 640};
  const page = await browser.newPage({viewport, offline: true, hasTouch: gl, isMobile: gl});
  const cdp = gl ? await page.context().newCDPSession(page) : null;
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', req => { if (/^https?:/.test(req.url())) requests.push(req.url()); });
  const seed = JSON.stringify({schemaVersion: 1, checkpointId: 'cp_crypt', boneIds: earned.bones,
    skillIds: [], defeatedBossIds: earned.friends, unlockedStationIds: ['stationA','stationB','central','crypt'],
    collectedIds: [], loreIds: [], tutorialIds: [], flags: ['rail_unlocked','latch_gate',...earned.postalFlags],
    sliceComplete: true, form: 'upright', maxHealth: 4, playTime: 240});
  const prior = {'bon3dr.save.v1': seed, 'bon3dr.save.bak': seed};
  if (gl && !baseline) {
    const forest = JSON.parse(seed);
    forest.flags.push('wood_water');
    prior['tributary.bon3dr.save.v1'] = JSON.stringify(forest);
    prior['tributary.bon3dr.save.bak'] = JSON.stringify({...forest, playTime: 235});
    prior['tributary.profile.ready'] = '1';
  }
  await page.addInitScript(slots => {
    for (const [key, value] of Object.entries(slots)) localStorage.setItem(key, value);
  }, prior);
  await page.goto(url.href);
  const resume = page.getByRole('button', {name: 'Continue', exact: true});
  if (gl) await resume.tap();
  else await resume.click();
  if (manual) {
    console.log('Ready at Financial Crypt in an isolated profile. Press Enter in this terminal or close the game window to finish.');
    try { await Promise.race([once(process.stdin, 'data'), page.waitForEvent('close', {timeout: 0})]); }
    finally { process.stdin.pause(); }
  } else await roundTrip(page, viewport, cdp, prior);
} finally { await browser.close(); }

async function roundTrip(page, viewport, cdp, prior) {
  const samples = [];
  async function snap(name, doorId) {
    const sample = await page.evaluate(id => {
      const { game, gfx } = window.__bon3dr;
      const p = game.player.pos, d = game.level.doors.find(d => d.id === id);
      return {pos: [p.x, p.y, p.z], distance: Math.hypot(d.at.x-p.x, d.at.z-p.z),
        prompt: game.prompt?.label ?? null, zone: game.zone, renderer: gfx.info.backend};
    }, doorId);
    samples.push({name,...sample});
    assert.ok(sample.distance >= 5 && !/timber run|Return to the Financial Crypt/.test(sample.prompt ?? ''), JSON.stringify(sample));
    assert.equal(sample.renderer, gl ? 'WebGL2 (fallback)' : 'WebGPU');
    const dir = new URL('../docs/qa/screens/', import.meta.url);
    const prefix = baseline ? 'before-' : gl ? 'touch-' : 'after-';
    const path = fileURLToPath(new URL('five-feature-timber-' + prefix + name + '.jpg', dir));
    await page.screenshot({path, type:'jpeg', quality:90});
  }
  async function holdUntil(key, predicate) {
    if (cdp) {
      const x = viewport.width * 0.18, y = viewport.height * 0.53;
      await cdp.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[{x, y}]});
      await cdp.send('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:[{
        x: x + (key === 'd' ? 80 : 0), y: y + (key === 'w' ? -80 : key === 's' ? 80 : 0)
      }]});
    } else await page.keyboard.down(key);
    try { await page.waitForFunction(predicate, null, {timeout: 18000}); }
    finally {
      if (cdp) await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
      else await page.keyboard.up(key);
    }
  }
  async function board(label, zone) {
    const prompt = await page.evaluate(() => window.__bon3dr.game.prompt?.label);
    assert.equal(prompt, label);
    if (gl) await page.locator('.b-interact').tap();
    else await page.keyboard.press('e');
    await page.waitForFunction(expected => window.__bon3dr.game.zone === expected, zone);
  }
  // Face the bank from the railway platform. Let the initial zone banner clear.
  await page.waitForTimeout(3300);
  await holdUntil('w', () => window.__bon3dr.game.player.pos.z < -59.7);
  await page.waitForTimeout(300);
  await snap('station', 'wood_in');
  await holdUntil('w', () => window.__bon3dr.game.prompt?.label.includes('timber run'));
  await board('Take the timber run to Mourning Wood', 'tributary');

  // Walk out along the nursery path, turn around with the normal recenter control.
  await holdUntil('w', () => window.__bon3dr.game.player.pos.x > 305);
  await holdUntil('s', () => window.__bon3dr.game.player.pos.x < 303.0);
  await page.waitForTimeout(300);
  if (gl) await page.locator('.b-cam').tap();
  else await page.keyboard.press('v');
  await page.waitForTimeout(350);
  await holdUntil('w', () => window.__bon3dr.game.player.pos.x < 298);
  await page.waitForTimeout(300);
  await snap('nursery', 'wood_out');

  await holdUntil('w', () => window.__bon3dr.game.player.pos.x < 295.3);
  await holdUntil('d', () => window.__bon3dr.game.player.pos.z < -169.25);
  await holdUntil('w', () => window.__bon3dr.game.prompt?.label.includes('Return to the Financial Crypt'));
  await board('Return to the Financial Crypt', 'financial');
  const returned = await page.evaluate(() => window.__bon3dr.game.checkpointId);
  assert.equal(returned, 'cp_crypt');
  for (const [key, value] of Object.entries(prior)) {
    assert.equal(await page.evaluate(k => localStorage.getItem(k), key), value, key);
  }
  if (!baseline) {
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('feature-review-20261202.bon3dr.save.v1')));
    assert.equal(saved.checkpointId, 'cp_crypt');
    assert.equal(saved.flags.includes('wood_water'), gl);
  }
  assert.deepEqual(errors, []); assert.deepEqual(requests, []);
  console.log(JSON.stringify({artifact, viewport, input: gl ? 'emulated touch' : 'keyboard', samples, returned, priorSlotsCompared: Object.keys(prior), errors, requests}, null, 2));
}
