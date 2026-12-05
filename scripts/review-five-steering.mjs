import {requireReviewedLaunch} from './test-applicability.mjs';
requireReviewedLaunch(import.meta.url);
// Offline A/B of one rolling jump on the Dead End street. No personal save or browser profile.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.LAB_PLAYWRIGHT || 'playwright-core');
const baseline = process.argv.includes('--baseline');
const file = baseline ? 'Bon3D-R-Mourning-Wood.html' : 'Bon3D-R-Five-Feature-Review-20261202.html';
const entry = new URL('../build/' + file, import.meta.url);
if (process.argv.includes('--gl')) entry.searchParams.set('gl', '1');
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-webgpu'] });
try {
  const page = await browser.newPage({ offline: true, hasTouch: true, viewport: { width: 840, height: 540 } });
  const errors = [], requests = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { if (/^https?:/.test(r.url())) requests.push(r.url()); });
  await page.addInitScript(() => {
    localStorage.setItem('bon3dr.save.v1', JSON.stringify({
      schemaVersion: 1, checkpointId: 'cp_town', boneIds: ['ribcage','pelvis','sword','legs'],
      skillIds: [], defeatedBossIds: ['francis'], unlockedStationIds: ['stationA'],
      collectedIds: [], loreIds: [], tutorialIds: [], flags: ['rail_unlocked'],
      sliceComplete: false, form: 'torso', maxHealth: 4, playTime: 160,
    }));
    window.pad = { connected: true, axes: [0,0,0,0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
    Object.defineProperty(navigator, 'getGamepads', { value: () => [window.pad] });
    window.contacts = [];
    document.addEventListener('pointermove', e => { if (e.pointerType === 'touch') window.lastMove = [e.clientX,e.clientY]; }, true);
    document.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch' && e.isTrusted) window.contacts.push(e.target.closest('.t-zone,.t-btn')?.className || 'page');
    }, true);
  });
  await page.goto(entry.href);
  await page.getByRole('button', { name: 'Continue', exact: true }).tap();
  await page.evaluate(async () => {
    const h = window.__bon3dr;
    await h.gfx.renderer.setAnimationLoop(null);
    h.app.settings.autoCam = false;
    // Let the arrival banner finish before photographing the jump.
    for (let i = 0; i < 55; i++) h.tick(0.1);
    window.ticks = n => { for (let i = 0; i < n; i++) h.tick(1 / 60); };
    window.sample = () => {
      const p = h.game.player;
      return { x:p.pos.x, z:p.pos.z, y:p.pos.y, vx:p.vel.x, vz:p.vel.z, grounded:p.grounded,
        yaw:p.yaw, stick:h.input.moveX, device:h.input.device, form:p.form, mode:h.game.mode };
    };
  });
  const cdp = await page.context().newCDPSession(page);
  async function touch(type, touchPoints) {
    await cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    if (type === 'touchMove') {
      const { x, y } = touchPoints[0];
      await page.waitForFunction(([x,y]) => window.lastMove && Math.hypot(lastMove[0]-x,lastMove[1]-y)<0.01, [x,y]);
    }
  }
  const tick = n => page.evaluate(n => ticks(n), n);
  const sample = () => page.evaluate(() => sample());
  const setPad = (x, y, jump) => page.evaluate(([x,y,jump]) => {
    pad.axes[0] = x; pad.axes[1] = y; pad.buttons[0] = { pressed: jump, value: Number(jump) };
  }, [x,y,jump]);
  const rows = [];
  for (const device of ['touch', 'pad']) {
    for (const strength of [0, 0.025, 0.25, 1]) {
      await page.evaluate(() => {
        const h = window.__bon3dr;
        h.input.clearPresses();
        h.tp(33, 0.7, 0, Math.PI / 2);
        h.cam.snapBehind(Math.PI / 2);
        ticks(1);
      });
      let move, jump, radius;
      if (device === 'touch') {
        ({ move, jump, radius } = await page.evaluate(() => {
          const rect = document.querySelector('.b-jump').getBoundingClientRect();
          return { move:{ id:1, x:110, y:330 }, jump:{ id:2, x:rect.x+rect.width/2, y:rect.y+rect.height/2 },
            radius:62*(parseFloat(getComputedStyle(document.querySelector('#touch')).getPropertyValue('--ts')) || 1) };
        }));
        await touch('touchStart',[move]);
        await touch('touchMove',[{ ...move, y:move.y-radius-2 }]);
      } else await setPad(0,-1,false);
      await tick(30);
      const run = await sample();
      assert.ok(run.grounded && Math.abs(run.vx - 6.5) < 0.01, JSON.stringify(run));
      if (device === 'touch') await touch('touchStart',[{ ...move, y:move.y-radius-2 },jump]);
      else await setPad(0,-1,true);
      await tick(1);
      const launch = await sample();
      assert.ok(!launch.grounded && launch.form === 'torso' && launch.mode === 'play', JSON.stringify(launch));
      if (device === 'touch') {
        const offset = strength ? radius * (0.12 + 0.88 * strength) : 0;
        await touch('touchMove',[{ ...move, x:move.x+offset },jump]);
      } else await setPad(strength ? 0.2 + strength * 0.75 : 0,0,true);
      await tick(12);
      const apex = await sample();
      assert.equal(apex.device, device);
      assert.ok(!apex.grounded && Math.abs(apex.stick - strength) < 0.002, JSON.stringify({strength,apex}));
      if (process.env.TORSO_AIR_SCREEN && device === 'touch' && strength === 0.25) {
        await page.screenshot({ path:process.env.TORSO_AIR_SCREEN, type:'jpeg', quality:88 });
      }
      if (device === 'touch') await touch('touchEnd',[]);
      else await setPad(0,0,false);
      const landing = await page.evaluate(() => {
        for (let i=0;i<45;i++) { ticks(1); if (sample().grounded) return sample(); }
        throw Error('Missed landing');
      });
      rows.push({ device, strength, side12:apex.z-launch.z, forwardSpeed12:apex.vx,
        sideAtLanding:landing.z-launch.z, facingTurn:Math.abs(apex.yaw-launch.yaw) });
    }
  }
  for (const device of ['touch','pad']) {
    const [neutral,fine,quarter,full] = rows.filter(r => r.device === device);
    assert.ok(Math.abs(neutral.side12) < 1e-6 && full.side12 > 0.1);
    assert.ok(Math.abs(full.side12 - 0.122565) < 0.00001);
    assert.ok(Math.abs(full.forwardSpeed12 - 5.368629) < 0.00001);
    assert.ok(Math.abs(full.sideAtLanding - 0.480833) < 0.00001);
    const ratio = quarter.side12/full.side12;
    assert.ok(baseline ? ratio > 0.95 : ratio > 0.15 && ratio < 0.35, JSON.stringify(rows));
    assert.ok(baseline ? fine.side12 < 1e-6 : fine.side12 > 0 && fine.side12 < quarter.side12);
  }
  // Leave the chase camera at its normal setting for an ordinary keyboard roll and jump.
  await page.evaluate(() => {
    const h = window.__bon3dr;
    h.app.settings.autoCam = true;
    h.tp(33,0.7,0,Math.PI/2);
  });
  await page.keyboard.down('w');
  await tick(30);
  await page.keyboard.down('Space');
  await tick(1);
  await page.keyboard.up('w');
  await page.keyboard.down('d');
  await tick(12);
  const keyboard = await sample();
  assert.ok(keyboard.device === 'kbm' && !keyboard.grounded && keyboard.vz > 1 && keyboard.vx > 5);
  await page.keyboard.up('d');
  await page.keyboard.up('Space');
  await tick(36);
  assert.ok((await sample()).grounded);
  const info = await page.evaluate(() => ({ renderer:window.__bon3dr.gfx.info.backend,
    moveTouches:contacts.filter(c=>c.includes('t-move')).length, jumpTouches:contacts.filter(c=>c.includes('b-jump')).length }));
  assert.equal(info.moveTouches, 4); assert.equal(info.jumpTouches, 4);
  assert.deepEqual(errors, []); assert.deepEqual(requests, []);
  console.log(JSON.stringify({ file, ...info, rows, keyboardLanding:true, errors, requests }, null, 2));
} finally { await browser.close(); }
