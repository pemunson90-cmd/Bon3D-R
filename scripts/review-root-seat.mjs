import assert from 'node:assert/strict';

// Optional instrumentation for the existing offline forest journey. Session storage
// survives its Continue checks and belongs only to this disposable browser page.
export async function observeCues(page) {
  await page.waitForFunction(() => !!window.__bon3dr);
  await page.evaluate(() => {
    const {audio, game} = window.__bon3dr;
    const original = audio.sfx.bind(audio);
    audio.sfx = (id, gain) => {
      original(id, gain);
      if (!['heart', 'unlock', 'root_seat'].includes(id)) return;
      const log = JSON.parse(sessionStorage.getItem('root-cues') || '[]');
      log.push({id, gain, zone:game.zone, flags:[...game.flags].filter(f => f.startsWith('wood_')).sort(),
        walks:game.level.rootWalks.map(w => w.col.on), running:audio.running,
        rootSource:id === 'root_seat' && [...audio.effects.keys()].some(s => s.buffer === audio.rootSeat)});
      sessionStorage.setItem('root-cues', JSON.stringify(log));
    };
  });
}

// Capture real Chrome Web Audio render quanta on a parallel, silent meter branch.
async function mixProbe() {
  const {audio} = window.__bon3dr;
  const ctx = audio.ctx;
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  // A script processor lets this test tap an opaque file origin without loading
  // a worklet module. Its output buffer stays silent; the game still owns playback.
  const node = ctx.createScriptProcessor(1024, 1, 1);
  audio.output.node.connect(node); node.connect(ctx.destination);
  let rows = [];
  node.onaudioprocess = event => {
    const data = event.inputBuffer.getChannelData(0);
    let peak = 0, sum = 0;
    for (const x of data) { peak = Math.max(peak, Math.abs(x)); sum += x*x; }
    rows.push({time:ctx.currentTime, peak, sum, n:data.length});
  };
  function summary(from, until) {
    const selected = rows.filter(r => r.time >= from && r.time < until);
    if (!selected.length) throw Error('No output samples captured');
    const frames = selected.reduce((n,r) => n+r.n, 0);
    return {peak:Math.max(...selected.map(r=>r.peak)), rms:Math.sqrt(selected.reduce((n,r)=>n+r.sum,0)/frames), frames};
  }
  async function waitAudio(target) {
    const deadline = performance.now() + 5000;
    while ((!rows.length || rows.at(-1).time < target) && performance.now() < deadline) await delay(25);
    if (!rows.length || rows.at(-1).time < target) throw Error('Audio output clock stalled');
  }
  async function play({sfx = 0.8, music = 0, heart = false, distance = 1, cut = false} = {}) {
    audio.setVolumes(music, sfx, 0);
    await delay(300);
    rows = [];
    const start = ctx.currentTime;
    if (heart) audio.sfx('heart');
    audio.sfx('root_seat', distance);
    if (cut) { await delay(110); audio.setVolumes(0, 0, 0); }
    await waitAudio(start + 1.15);
    return {body:summary(start,start+0.85), seat:summary(start+0.49,start+0.65),
      tail:summary(start+0.91,start+1.14)};
  }
  try {
    // The route may just have triggered the Receiving checkpoint jingle.
    audio.setVolumes(0,0,0); await waitAudio(ctx.currentTime + 0.18);
    const full = await play();
    const half = await play({sfx:0.4});
    const distant = await play({distance:0.4});
    const muted = await play({sfx:0});
    const cut = await play({cut:true});
    const mix = await play({heart:true,music:0.7});
    audio.setVolumes(0,0.8,0); await delay(300);
    audio.sfx('root_seat');
    const hideStart = ctx.currentTime;
    await waitAudio(hideStart + 0.15);
    const beforeHide = summary(hideStart,hideStart+0.14);
    const playingAtHide = [...audio.effects.keys()].some(s => s.buffer === audio.rootSeat);
    audio.suspend(); await delay(350);
    const hiddenState = ctx.state;
    audio.resume(); await ctx.resume(); await delay(150);
    const resumed = ctx.currentTime;
    await waitAudio(resumed+0.4);
    return {sampleRate:ctx.sampleRate, bufferRate:audio.rootSeat.sampleRate, duration:audio.rootSeat.duration,
      full,half,distant,muted,cut,mix,beforeHide,playingAtHide,hiddenState,resumedState:ctx.state,
      afterResume:summary(resumed,resumed+0.38),trackedEffects:audio.effects.size};
  } finally {
    audio.output.node.disconnect(node); node.disconnect(); node.onaudioprocess = null;
    audio.setVolumes(0.7,0.8,0.8);
  }
}

export async function check(page, baseline, alternate) {
  const log = await page.evaluate(() => JSON.parse(sessionStorage.getItem('root-cues') || '[]'));
  const responses = log.filter(e => e.id !== 'heart');
  // Seed, sluice or dry plant, forest growth, crown, city growth.
  const expected = ['unlock','unlock',baseline?'unlock':'root_seat','unlock',baseline?'unlock':'root_seat'];
  assert.deepEqual(responses.map(e=>e.id), expected);
  assert.deepEqual(responses.map(e=>e.walks), [[false,false],[false,false],[true,false],[true,false],[true,true]]);
  assert.ok(responses.every(e=>e.running), 'Web Audio was running for each response');
  if (!baseline) assert.ok(responses.filter(e=>e.id==='root_seat').every(e=>e.rootSource));
  // The extra pulse at the completed city planter must still have dispatched Heart On.
  assert.equal(log.at(-1).id,'heart');
  const mix = baseline || alternate ? undefined : await page.evaluate(mixProbe);
  if (mix) {
    assert.ok(mix.duration <= 1 && mix.full.body.rms > 0.005 && mix.full.seat.peak > 0.08);
    assert.ok(mix.half.body.rms < 0.8*mix.full.body.rms && mix.half.body.rms > 0);
    assert.ok(mix.distant.body.rms < mix.half.body.rms && mix.distant.body.rms > 0);
    assert.equal(mix.full.tail.peak, 0); assert.equal(mix.muted.body.peak, 0);
    assert.ok(mix.cut.body.peak > 0.01); assert.equal(mix.cut.seat.peak, 0); assert.ok(mix.mix.body.peak > 0.08 && mix.mix.body.peak < 1);
    assert.ok(mix.beforeHide.peak > 0.01); assert.equal(mix.playingAtHide, true); assert.equal(mix.hiddenState,'suspended');
    assert.equal(mix.resumedState,'running'); assert.equal(mix.afterResume.peak,0); assert.equal(mix.trackedEffects,0);
  }
  return {responses,heartPulses:log.length-responses.length,mix};
}
