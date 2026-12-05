import {requireReviewedLaunch} from './test-applicability.mjs';
requireReviewedLaunch(import.meta.url);
// Open the packed file in a fresh, offline Chrome profile using a locally installed playwright-core.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire, stripTypeScriptTypes } from 'node:module';

const artifact = new URL('../build/Bon3D-R-Campaign.html', import.meta.url);
const tapeFile = new URL('../tapes/route.json', import.meta.url);
const tape = JSON.parse(await readFile(tapeFile, 'utf8'));
const sha256 = createHash('sha256').update(await readFile(artifact)).digest('hex');
const reader = stripTypeScriptTypes(await readFile(new URL('../tests/replay-browser.ts', import.meta.url), 'utf8'));
const { chromium } = createRequire(import.meta.url)(process.env.LAB_PLAYWRIGHT || 'playwright-core');
const browser = await chromium.launch({ channel: process.env.LAB_BROWSER || 'chrome' });

try {
  const page = await browser.newPage({ offline: true, viewport: { width: 980, height: 640 } });
  const errors = [], requests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()); });
  await page.goto(artifact.href);

  async function startReader(resuming) {
    await page.waitForFunction(() => Boolean(window.__bon3dr));
    await page.evaluate(async ({ reader, tape, resuming }) => {
      const url = URL.createObjectURL(new Blob([reader], { type: 'text/javascript' }));
      try { window.campaignReview = await import(url); }
      finally { URL.revokeObjectURL(url); }
      window.campaignReview.loadEntries('route', tape, !resuming);
      if (resuming) window.campaignReview.fresh();
    }, { reader, tape, resuming });
  }

  await startReader(false);
  let result, reloads = 0;
  const deadline = Date.now() + 4 * 60_000;
  do {
    assert.ok(Date.now() < deadline, 'Timed out playing the route');
    result = await page.evaluate(() => window.campaignReview.go(1000, 60, Infinity, action => {
      const label = action === 'newGame' ? 'New Game' : 'Continue';
      const button = document.querySelector(`[role="button"][aria-label="${label}"]`);
      if (!button) throw new Error(`Missing title action ${label}`);
      button.click();
    }));
    assert.equal(result.diverged, null);
    assert.deepEqual(result.errors, []);
    if (result.needReload) {
      reloads++;
      await page.reload();
      await startReader(true);
    }
  } while (!result.done);

  assert.ok(result.events.includes('complete'), 'Opening results never appeared');
  await page.reload();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  const restored = await page.evaluate(() => {
    const { game, gfx } = window.__bon3dr;
    return { renderer: gfx.info.backend, complete: game.sliceComplete, mode: game.mode,
      friends: [...game.defeated].sort(), checkpoint: game.checkpointId };
  });
  assert.equal(restored.complete, true);
  assert.equal(restored.mode, 'play');
  assert.deepEqual(restored.friends, ['bat', 'francis', 'lilith']);
  assert.equal(restored.checkpoint, 'cp_threshold');
  assert.deepEqual(errors, []);
  assert.deepEqual(requests, []);
  console.log(JSON.stringify({ sha256, steps: result.steps, frames: result.frames, reloads, restored, errors, requests }, null, 2));
} finally {
  await browser.close();
}
