import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { FrameScheduler } from '../core/scheduler.mjs';
import { QualityPolicy, backingSize } from '../core/quality.mjs';
import { comparePolicies, comparisonCSV } from '../replay/replay.mjs';
import { labPath } from '../scripts/paths.mjs';

// Bounded, explicitly invoked questions. No test runner, hook or browser access.
const checks = [];
const near = (a,b) => assert.ok(Math.abs(a-b)<.005, `${a} != ${b}`);
const receipt = { evidence: 'Synthetic Node clock/model checks; no browser, GPU or device', checks };

const cadence = comparePolicies({scenario:'steady',refreshHz:90,seed:1337,durationMs:6000});
const sixty = cadence.results.find(r=>r.mode==='fixed60'), adaptive = cadence.results.find(r=>r.mode==='adaptive');
assert.equal(sixty.summary.frames,361);assert.equal(adaptive.summary.frames,271);
assert.deepEqual(Object.keys(sixty.summary.cadenceHistogram).sort(),['1 refreshes','2 refreshes']);
assert.deepEqual(Object.keys(adaptive.summary.cadenceHistogram),['2 refreshes']);
assert.ok(cadence.deterministic);
checks.push({question:'Does a 90 Hz panel expose 60 Hz alternation while adaptive holds 45 Hz, with equal fixed ticks?',passed:true,fixed60:sixty.summary.cadenceHistogram,adaptive45:adaptive.summary.cadenceHistogram,ticks:adaptive.summary.simTicks});

const mixed = comparePolicies({scenario:'mixed',refreshHz:60,seed:1337,durationMs:30000});
assert.ok(mixed.deterministic);
assert.equal(JSON.stringify(mixed),JSON.stringify(comparePolicies({trace:mixed.trace})));
for(const result of mixed.results){
  const s=result.summary;assert.ok(s.maxSteps<=5);assert.ok(s.canonicalMatch);
  assert.ok(s.hiddenMs>0);assert.ok(s.droppedMs>300);
  near(s.activeMs,s.simTicks*1000/60+s.droppedMs+s.boundaryDiscardMs+s.remainderMs);
}
const clock=new FrameScheduler();clock.advance(100);clock.advance(125);const rollback=clock.advance(90);
assert.equal(rollback.steps,0);assert.equal(clock.clockResets,1);assert.ok(rollback.alpha>=0&&rollback.alpha<1);
clock.setVisible(false,90);clock.advance(30000);clock.setVisible(true,30000);
assert.equal(clock.advance(30000).steps,0);
checks.push({question:'Can the exported trace repeat exactly with bounded stall debt, complete active-time accounting and no hidden catchup?',passed:true,trace:mixed.trace.hash,ticks:mixed.results[0].summary.simTicks,checksum:mixed.results[0].summary.checksum,droppedMs:mixed.results[0].summary.droppedMs,hiddenMs:mixed.results[0].summary.hiddenMs,boundaryDiscardMs:mixed.results[0].summary.boundaryDiscardMs});

const quality=new QualityPolicy({profile:'balanced'});
const transitions=[];let previous=quality.level;
for(let now=0;now<=5000;now+=1000/60){const q=quality.observe({nowMs:now,cpuMs:24,callbackMs:1000/60});if(q.level!==previous){transitions.push({at:now,level:q.level});previous=q.level;}}
assert.equal(quality.level,3);assert.equal(quality.targetHz,30);
assert.equal(transitions.length,2);assert.ok(transitions[1].at-transitions[0].at>=1999);
quality.suspend();const before=quality.level;quality.observe({nowMs:60000,cpuMs:1,callbackMs:1000/60});assert.equal(quality.level,before);
for(let now=60016.667;now<67000;now+=1000/60)quality.observe({nowMs:now,cpuMs:1,callbackMs:1000/60});assert.equal(quality.level,before);
for(let now=67000;now<70000;now+=1000/60)quality.observe({nowMs:now,cpuMs:1,callbackMs:1000/60});assert.equal(quality.level,before-1);
const size=backingSize(2208,1840,3,quality.snapshot());assert.ok(size.width*size.height<=quality.snapshot().pixelBudget);assert.ok(size.pixelRatio<=quality.snapshot().maxDpr);
checks.push({question:'Does sustained pressure lower detail with dwell, pause avoid instant recovery and backing pixels obey the handheld cap?',passed:true,transitions,afterRecovery:quality.snapshot().name,backingSize:size,pixelCap:quality.snapshot().pixelBudget});

await mkdir(labPath('evidence'),{recursive:true});
const sourceFiles=['core/scheduler.mjs','core/quality.mjs','replay/replay.mjs','verification/timing-replay.mjs'];
receipt.sources=await Promise.all(sourceFiles.map(async path=>({path,sha256:createHash('sha256').update(await readFile(labPath(path))).digest('hex')})));
receipt.node=process.version;receipt.createdAt=new Date().toISOString();
await writeFile(labPath('evidence/timing-replay.json'),JSON.stringify(receipt,null,2)+'\n');
await writeFile(labPath('evidence/mixed-60hz-1337.json'),JSON.stringify(mixed)+'\n');
await writeFile(labPath('evidence/mixed-60hz-1337.csv'),comparisonCSV(mixed));
await writeFile(labPath('evidence/steady-90hz-1337.json'),JSON.stringify(cadence)+'\n');
console.log(JSON.stringify({passed:checks.length,trace:mixed.trace.hash,results:mixed.results.map(r=>({mode:r.mode,...r.summary}))},null,2));
