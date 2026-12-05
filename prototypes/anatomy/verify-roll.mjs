import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {COURSES, KITS} from './courses.mjs';
import {createLab, FIXED_DT, stepLab} from './model.mjs';

const round = n => Number(n.toFixed(3));
const speed = p => round(Math.hypot(p.vx, p.vz));
function run(mode, upright = false, flat = false) {
  const course = structuredClone(COURSES.find(c => c.id === 'roll-' + mode));
  if (flat) {
    // Match the length, controls and hatch clearance, removing only the descent.
    course.spawn.y = 0;
    for (const platform of course.platforms.slice(0,2)) {platform.y = 0; platform.slopeX = 0;}
    course.rings[0].y = .7;
  }
  const lab = createLab(course, KITS.find(k => k.id === course.kit));
  let foldTick, clearance, minimum = Infinity;
  const samples = [];
  const sample = label => samples.push({label, time: round(lab.time), x: round(lab.p.x),
    y: round(lab.p.y), z: round(lab.p.z), speed: speed(lab.p), form: lab.p.form});
  for (let tick = 0; tick < 1800 && !lab.finished; tick++) {
    const p = lab.p;
    if (foldTick === undefined && p.x >= 3) { foldTick = tick; sample('entry'); }
    const elapsed = tick - foldTick;
    const hold = !upright && elapsed >= 0 && elapsed < 132;
    const side = upright && p.x >= 5 && p.x < 33;
    const input = {mx: 1, mz: upright ? Math.max(-1, Math.min(1, (side ? 4.5 : 0) - p.z)) : 0,
      form: !upright && elapsed === 0, charge: hold};
    if (elapsed === 132) sample(upright ? 'matched time' : 'before release');
    stepLab(lab, input);
    if (hold) minimum = Math.min(minimum, speed(p));
    if (p.x >= 24 && !samples.some(s => s.label === 'foot of slope')) sample('foot of slope');
    if (p.x >= 29 && clearance === undefined) {clearance = p.z; sample('hatch center');}
    if (p.x >= 36 && !samples.some(s => s.label === 'runout')) sample('runout');
  }
  assert.ok(lab.finished && !lab.falls, mode + ' route');
  assert.ok(upright ? clearance > 3 : Math.abs(clearance) < .1);
  sample('finish');
  return {mode, profile: flat ? 'level control' : 'descent', route: upright ? 'upright outside' : 'folded center', holdTicks: upright ? 0 : 132,
    minimumHeldSpeed: upright ? null : minimum, samples, events: lab.sequence};
}
const brake = run('brake'), carry = run('carry'), legs = run('carry', true);
assert.ok(brake.minimumHeldSpeed < .1 && carry.minimumHeldSpeed > 5);
assert.ok(carry.samples.find(s => s.label === 'foot of slope').speed > carry.samples[0].speed);
assert.ok(carry.samples.at(-1).time < legs.samples.at(-1).time);
const level = run('carry',false,true);
const atFoot = r => r.samples.find(s => s.label === 'foot of slope').speed;
assert.ok(atFoot(carry) > atFoot(level));
const result = {dt: FIXED_DT, input: 'Forward from spawn. At x >= 3 fold and hold REV for 132 ticks, release while continuing forward. Upright takes outer lane.', runs: [brake, carry, legs, level]};
writeFileSync(new URL('./evidence/roll-comparison.json', import.meta.url), JSON.stringify(result, null, 2)+'\n');
for (const r of result.runs) console.log(r.mode, r.route, r.minimumHeldSpeed, r.samples);
