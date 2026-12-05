// Run the packed candidate in an ephemeral offline Chromium context.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)(process.env.LAB_PLAYWRIGHT || 'playwright-core');
const late = process.argv.includes('--late');
const baseline = process.argv.includes('--baseline');
const file = baseline ? 'Bon3D-R-Mourning-Wood.html' : 'Bon3D-R-Counting-Room.html';
const entry = new URL('../build/' + file, import.meta.url);
const sha256 = createHash('sha256').update(await readFile(entry)).digest('hex');
if (process.argv.includes('--gl')) entry.searchParams.set('gl', '1');
const { afterFinalContinue: earned } = JSON.parse(await readFile(new URL('../docs/qa/campaign-wave-journey.json', import.meta.url)));
const source = JSON.stringify({
  schemaVersion: 1, checkpointId: 'cp_crypt', boneIds: earned.bones, skillIds: [], defeatedBossIds: earned.friends,
  unlockedStationIds: ['stationA','stationB','central','crypt'], collectedIds: [], loreIds: [], tutorialIds: [],
  flags: ['rail_unlocked', ...earned.postalFlags, 'wood_seed', 'wood_planted', 'wood_water', 'wood_root_walk', 'wood_crown', ...(late ? ['wood_quay_walk'] : [])],
  sliceComplete: true, form: 'upright', maxHealth: 4, playTime: 240,
});
const browser = await chromium.launch({channel: 'chrome', args: ['--enable-unsafe-webgpu']});
try {
  const page = await browser.newPage({offline: true, hasTouch: late, viewport: late ? {width: 390, height: 844} : {width: 960, height: 640}});
  const errors = [], requests = [], observations = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { if (/^https?:/.test(r.url())) requests.push(r.url()); });
  await page.addInitScript(source => {
    for (const prefix of ['', 'tributary.']) for (const slot of ['bon3dr.save.v1', 'bon3dr.save.bak']) {
      if (!localStorage.getItem(prefix + slot)) localStorage.setItem(prefix + slot, source);
    }
  }, source);
  async function resume(reload = false) {
    if (reload) await page.reload();
    else await page.goto(entry.href);
    const button = page.getByRole('button', { name: 'Continue', exact: true });
    if (late) await button.tap();
    else await button.click();
    await page.evaluate(() => {
      const h = window.__bon3dr, g = h.game, p = g.player;
      h.drive(true);
      const step = (input = {}) => h.stepRaw({mx: 0, mz: 0, ...input});
      const idle = n => { for (let i = 0; i < n; i++) step(); h.tick(1/30); };
      window.room = {
        walk(x, z) {
          for (let i = 0; i < 720; i++) {
            const dx = x - p.pos.x, dz = z - p.pos.z, d = Math.hypot(dx,dz);
            if (d < 0.22 && p.grounded) { idle(15); return; }
            const scale = Math.max(1,d);
            step({mx: dx / scale, mz: dz / scale});
            if (i % 20 === 0) h.tick(1/30);
          }
          throw Error('Walk to ' + [x,z] + ' stopped at ' + JSON.stringify(p.pos) + ' in ' + g.mode);
        },
        use(label) {
          if (!g.prompt?.label.includes(label)) throw Error('Expected ' + label + ' got ' + g.prompt?.label);
          step({interact:true}); idle(36);
        },
        step, idle,
        state() {
          const trolley = g.blocks.find(b => b.def.id === 'crypt_book_trolley');
          return { zone: g.zone, cp: g.checkpointId, feet: +(p.pos.y-p.r).toFixed(2),
            pos: [p.pos.x,p.pos.z].map(n => +n.toFixed(2)), prompt: g.prompt?.label, docked: g.flags.has('latch:crypt_book_scale'),
            trolleyZ: trolley?.col.c.z, books: h.world.trolleyBooks?.visible, gate: g.gateAmt.counting_wicket,
            quay: g.flags.has('wood_quay_walk'), grounded: p.grounded, renderer: h.gfx.info.backend };
        }
      };
      idle(30);
    });
  }
  const walk = (x,z) => page.evaluate(([x,z]) => room.walk(x,z), [x,z]);
  const use = label => page.evaluate(label => room.use(label), label);
  async function observe(label, picture) {
    const state = await page.evaluate(() => room.state());
    observations.push({label, ...state});
    if (picture && process.env.COUNTING_SCREENS) {
      // Let travel banners, toasts and camera easing finish using regular rendered frames.
      await page.evaluate(() => { room.idle(110); for (let i = 0; i < 105; i++) window.__bon3dr.tick(0.05); });
      await page.waitForTimeout(1200);
      await page.screenshot({path: join(process.env.COUNTING_SCREENS, picture+'.jpg'), quality: 80});
    }
    return state;
  }
  await resume();
  await walk(184.6,-69.2);
  await walk(184.6,-76.34);
  const door = await observe('Under the bank colonnade', baseline ? 'counting-before' : undefined);
  if (baseline) assert.ok(!door.prompt?.includes('counting room'));
  else {
    assert.match(door.prompt,/counting room/);
    // Use the real keyboard interaction binding for entry.
    await page.evaluate(() => window.__bon3dr.drive(false));
    if (late) {
      await page.locator('.t-btn').filter({ hasText: /^ENTER$/ }).tap();
      await page.waitForFunction(() => window.__bon3dr.game.zone === 'counting');
    } else {
      await page.keyboard.down('e');
      try { await page.waitForFunction(() => window.__bon3dr.game.zone === 'counting', null, {timeout: 8000}); }
      finally { await page.keyboard.up('e'); }
    }
    await page.evaluate(() => { window.__bon3dr.drive(true); room.idle(45); });
    const first = await observe('First visit', 'counting-lobby');
    assert.equal(first.gate,0); assert.equal(first.books,false);
    if (late) {
      await walk(509.1,348);
      await use('Teller');
      const dialogue = await page.evaluate(() => window.__bon3dr.game.dialogue?.lines[0]?.text);
      assert.match(dialogue, /Books are here/);
      await page.evaluate(() => {
        for(let i=0;i<3 && window.__bon3dr.game.mode === 'dialogue';i++) {
          room.step({interact:true}); room.idle(20);
        }
      });
      await walk(505,355.8); await use('bank steps');
      assert.equal((await observe('Front door returns to the bank steps')).zone,'financial');
      await walk(184.6,-76.34); await use('counting room');
      await walk(505,347);
      await page.evaluate(() => { for(let i=0;i<100;i++) room.step({mz:-1}); room.idle(15); });
      const bars = await observe('Prior quay progress alone leaves wicket closed');
      assert.ok(bars.pos[1] > 344 && bars.gate === 0);
      await walk(505,353);
    }
    await walk(498,353); await walk(498,347.4);
    const dock = await observe('Trolley parked on scale');
    assert.ok(dock.docked && dock.gate === 1 && dock.books === late);
    await walk(502,348); await walk(505,346); await walk(505,340.9);
    if (!late) await use('book lift');
    assert.equal((await observe(late ? 'Reached loaded lift' : 'Empty lift refused')).zone,'counting');
    await walk(498,340.7); await use('quay wicket');
    assert.equal((await observe('Wicket reaches planter bank')).zone,'financial');
    if (!late) {
      await walk(176.5,-82.5);
      await page.evaluate(() => {room.step({ability:true});room.idle(45);});
      assert.ok((await observe('Grew the prior quay route')).quay);
    }
    await walk(176.5,-68.6); await walk(184.6,-68.6); await walk(184.6,-76.34); await use('counting room');
    const second = await observe('Second visit with books', 'counting-return');
    assert.ok(second.books && second.docked);
    await resume(true);
    const restored = await observe('Counting room on Continue');
    assert.ok(restored.books && restored.trolleyZ === 346 && restored.gate === 1);
    await walk(505,349); await walk(505,340.9); await use('book lift');
    const roof = await observe('Lift reached bank roof', 'counting-roof');
    assert.equal(roof.cp,'cp_counting_roof'); assert.ok(roof.grounded && roof.feet >= 9);
    if (late) {
      await resume(true);
      const savedRoof = await observe('Roof Continue');
      assert.ok(savedRoof.grounded && savedRoof.feet === 9 && savedRoof.cp === 'cp_counting_roof');
    }
    await page.evaluate(() => {
      room.walk(180.3,-82); room.step({mx:-1,jump:true,jumpHeld:true});
      let glided = false;
      for(let i=0;i<150;i++) {
        room.step({mx:-1,jumpHeld:true});
        glided ||= window.__bon3dr.game.player.gliding;
        if(i%15===0) window.__bon3dr.tick(1/30);
      }
      if(!glided) throw Error('Wing did not open on roof exit');
      room.idle(150);
    });
    const landing = await observe('Wing exit and landing');
    assert.ok(landing.grounded && landing.feet < 9 && landing.cp !== 'cp_spawn');
    const slots = await page.evaluate(() => ['', 'tributary.'].flatMap(prefix => ['bon3dr.save.v1','bon3dr.save.bak'].map(k => localStorage.getItem(prefix+k))));
    assert.ok(slots.every(slot => slot === source));
  }
  assert.deepEqual(errors,[]); assert.deepEqual(requests,[]);
  console.log(JSON.stringify({file,sha256,entry:late ? 'Isolated synthetic Crypt save with quay walk already grown, touch entry.' : 'Isolated synthetic post-crown Crypt save. Quay and bank progress start empty.',observations,errors,requests},null,2));
} finally { await browser.close(); }

