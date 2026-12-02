// Run with LAB_PLAYWRIGHT pointing to an existing playwright-core installation.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)(process.env.LAB_PLAYWRIGHT || 'playwright-core');
const browser = await chromium.launch({ channel: process.env.LAB_BROWSER || 'chrome', headless: true });
const url = new URL('../build/Bon3D-R-Anatomy.html', import.meta.url).href;
const errors = [];
try {
  const context = await browser.newContext({ offline: true, viewport: { width: 960, height: 600 } });
  const page = await context.newPage();
  await page.exposeFunction('captureGlide', () => page.screenshot({
    path: fileURLToPath(new URL('../docs/qa/screens/anatomy-last-flight.jpg', import.meta.url)), quality: 87,
  }).then(() => true));
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(url);
  await page.getByText('New Game', { exact: true }).first().click();
  await page.waitForFunction(() => window.__bon3dr?.game.mode === 'cutscene');
  const entry = await page.evaluate(() => {
    const h = window.__bon3dr;
    return { mode: h.game.mode, gpu: h.gfx.renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL2' };
  });
  // Each route starts from an isolated post-Wing checkpoint via the real Continue menu.
  async function loadAt(checkpointId, form) {
    await page.evaluate(({ checkpointId, form }) => {
      const save = JSON.parse(localStorage.getItem('bon3dr.save.v1'));
      Object.assign(save, { checkpointId, form, boneIds: ['ribcage','pelvis','lumbar','sword','legs','wing'],
        defeatedBossIds: ['francis','bat'] });
      localStorage.setItem('bon3dr.save.v1', JSON.stringify(save));
    }, { checkpointId, form });
    await page.reload();
    await page.waitForFunction(() => window.__bon3dr);
    await page.evaluate(() => window.__bon3dr.drive(true));
    await page.getByText('Continue', { exact: true }).first().click();
    await page.evaluate(() => {
      const h = window.__bon3dr;
      window.moveTick = (input = {}) => h.stepRaw({ mx: 0, mz: 0, jump: false, jumpHeld: false, attack: false,
        interact: false, ability: false, charge: false, form: false, skip: false, railX: 0, menuY: 0, ...input });
      for (let n = 0; n < 20; n++) window.moveTick();
    });
  }

  for (const form of ['upright','torso']) {
    await loadAt('cp_commons_crest', form);
    const result = await page.evaluate(async form => {
      const h = window.__bon3dr, g = h.game, p = g.player, step = window.moveTick;
      // Align on the crest with ordinary directional inputs.
      for (let n = 0; n < 100 && p.pos.z < 36.12; n++) step({ mz: 0.65 });
      for (let n = 0; n < 20; n++) step();
      for (let n = 0; n < 80 && p.pos.x > 15.3; n++) step({ mx: -0.5 });
      for (let n = 0; n < 20; n++) step();
      const prompt = g.prompt?.label;
      step({ interact: true });
      if (!g.activity) throw Error('No flight at ' + JSON.stringify({pos:p.pos,prompt}));
      const marks = [];
      let jumps = 0;
      const stamp = (name,tick) => marks.push({ name,tick, speed:+p.speedH().toFixed(3),
        x:+p.pos.x.toFixed(2),feet:+(p.pos.y-p.r).toFixed(2),form:p.form,stage:g.activity?.stage ?? 'done' });
      let ticks = 0;
      let captured = false, renderedTick = -1;
      for (; ticks < 260 && g.activity; ticks++) {
        const t = ticks, prev = g.activity.stage, wasGliding = p.gliding;
        const drive = { mx: p.pos.x > 1.6 ? -1 : 0, jumpHeld: p.pos.x > 2.1 };
        if (jumps === 0 && p.pos.x < 12.70 && p.grounded) { drive.jump = true; jumps++; stamp('lip', t); }
        else if (jumps === 1 && !p.grounded && p.vel.y < 0.8) { drive.jump = true; jumps++; stamp('flap', t); }
        if (p.form === 'torso' && prev >= 2) { stamp('before stand',t); drive.form = true; }
        step(drive);
        if (drive.form) stamp('stood',t);
        if (!wasGliding && p.gliding) stamp('glide',t);
        if (prev !== g.activity?.stage) stamp('ring',t);
        if (t % 5 === 0 || drive.form || (!wasGliding && p.gliding)) {
          h.tick((t - renderedTick) / 60);
          renderedTick = t;
        }
        if (form === 'torso' && !captured && p.gliding && p.pos.x < 7) {
          h.tick(1 / 60);
          await window.captureGlide();
          captured = true;
        }
        if (p.pos.y < -1) break;
      }
      const finish = Array.from(document.querySelectorAll('.toast'), el => el.textContent).find(s => s.startsWith('Last Flight ('));
      return { form, prompt, ticks, marks, finish, cleared: !g.activity && g.flags.has('commons_wing_done') &&
        p.grounded && Math.abs(p.pos.x - 1.05) < 1.55, ribs:p.health, pos:p.pos };
    }, form);
    console.log(JSON.stringify(result));
    assert.ok(result.cleared);
    assert.match(result.finish, /Last Flight \(\d+\.\d\ds\)/);
    assert.ok(result.marks.some(e => e.name === 'glide'));
    assert.equal(result.prompt, form === 'torso' ? 'Replay Last Flight' : 'Try Last Flight');
  }

  await loadAt('cp_pub', 'torso');
  const hatch = await page.evaluate(() => {
    const h = window.__bon3dr, p = h.game.player, step = window.moveTick;
    function walkTo(x, z) {
      for (let i = 0; i < 240; i++) {
        const dx=x-p.pos.x, dz=z-p.pos.z, d=Math.hypot(dx,dz);
        if (d < 0.12) return;
        step({mx:dx/Math.max(d,1),mz:dz/Math.max(d,1)});
      }
      throw Error('Missed hatch approach ' + JSON.stringify(p.pos));
    }
    walkTo(344.05,352); walkTo(344.05,350);
    for (let n = 0; n < 100 && p.pos.z > 347.65; n++) step({mz:-1});
    if (p.pos.z > 347.65) throw Error('Did not enter the service hatch');
    const before = p.speedH(), z = p.pos.z;
    step({form:true,mz:-1});
    const blocked = { form:p.form, before, after:p.speedH(), z };
    let exitTicks = 1;
    while (p.pos.z > 346 && exitTicks < 60) { step({mz:-1}); exitTicks++; }
    const stayedFolded = p.form === 'torso';
    step({form:true,mz:-1}); h.tick(1/60);
    return {blocked, stayedFolded, clearForm:p.form, clearSpeed:p.speedH(), exitTicks};
  });
  assert.equal(hatch.blocked.form, 'torso'); assert.ok(hatch.stayedFolded); assert.equal(hatch.clearForm, 'upright');
  const starts = [];
  let queuedHud;
  for (let t = 0; t < 64; t++) {
    if ([0,25,28,31].includes(t)) await page.keyboard.press('f');
    const started = await page.evaluate(() => {
      const h=window.__bon3dr, p=h.game.player, cd=p.thrustCd;
      h.stepRaw(h.input.sim(0,-1));
      return p.thrustCd > cd;
    });
    if (started) starts.push(t);
    if (t === 25) queuedHud = await page.evaluate(() => {
      window.__bon3dr.tick(1 / 60);
      return { text: window.__bon3dr.ui.poke.textContent, touch: document.querySelector('.b-attack').getAttribute('aria-label') };
    });
  }
  assert.deepEqual(starts, [0,31]);
  assert.deepEqual(queuedHud,{text:'POKE QUEUED',touch:'Poke queued'});
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({entry,hatch,poke:{presses:[0,25,28,31],starts,queuedHud},errors}));
} finally { await browser.close(); }
