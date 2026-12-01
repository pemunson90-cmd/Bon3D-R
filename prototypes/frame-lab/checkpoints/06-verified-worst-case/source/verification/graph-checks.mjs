import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { drawFrameGraph } from '../ui/frame-graph.mjs';
import { labPath } from '../scripts/paths.mjs';

function stubCanvas(width = 320, height = 180) {
  const calls = [];
  const context = {};
  for (const name of ['setTransform', 'clearRect', 'fillRect', 'beginPath', 'moveTo', 'lineTo', 'closePath', 'fill', 'stroke', 'fillText', 'setLineDash']) context[name] = (...args) => calls.push({ name, args });
  context.measureText = text => ({ width: text.length * 6 });
  return { clientWidth: width, clientHeight: height, width: 0, height: 0, calls, getContext: type => type === '2d' ? context : null };
}
const cases = [];
function check(name, fn) {
  try { cases.push({ name, passed: true, observations: fn() }); }
  catch (error) { cases.push({ name, passed: false, error: error.stack }); }
}
check('Phone DPR geometry, timing references and unclipped spike evidence', () => {
  const canvas = stubCanvas();
  const graph = drawFrameGraph(canvas, { pixelRatio: 2, targetMs: 25, rangeMs: 60, samples: [
    { nowMs: 0, intervalMs: 16.7, cpuMs: 3 }, { nowMs: 16.7, intervalMs: 80, cpuMs: 42 }, { nowMs: 33.4, intervalMs: null, cpuMs: 4 },
  ] });
  assert.equal(canvas.width, 640); assert.equal(canvas.height, 360); assert.equal(graph.references.length, 3);
  assert.ok(graph.references.some(reference => reference.target && reference.valueMs === 25));
  assert.equal(graph.clippedSpikes.length, 1); assert.equal(graph.clippedSpikes[0].valueMs, 80); assert.equal(graph.clippedSpikes[0].y, graph.plot.y);
  assert.ok(canvas.calls.some(call => call.name === 'fillText' && call.args[0] === '1 clipped spike'));
  assert.ok(canvas.calls.some(call => call.name === 'setLineDash' && call.args[0].length));
  assert.ok(canvas.calls.some(call => call.name === 'fillText' && call.args[0] === 'ms'));
  assert.ok(graph.plot.x + graph.plot.width <= canvas.clientWidth); assert.ok(graph.plot.y + graph.plot.height <= canvas.clientHeight);
  return { cssSize: [320, 180], backingSize: [canvas.width, canvas.height], referencesMs: graph.references.map(reference => reference.valueMs), spikeMs: graph.clippedSpikes[0].valueMs, clipIndicatorDrawn: true };
});
check('Recorded window and nearest scrub cursor preserve source values', () => {
  const canvas = stubCanvas(700, 220);
  const samples = Array.from({ length: 101 }, (_, index) => ({ timestampMs: index * 100, renderIntervalMs: index === 51 ? 125 : 16.7, cpuMs: index % 5 + 1 }));
  const graph = drawFrameGraph(canvas, { samples, endMs: 6000, windowMs: 2000, cursorMs: 5123, rangeMs: 60 });
  assert.equal(graph.domain.startMs, 4000); assert.equal(graph.domain.endMs, 6000); assert.equal(graph.sampleCount, 21);
  assert.equal(graph.cursor.index, 51); assert.equal(graph.cursor.nowMs, 5100); assert.equal(graph.cursor.values[0].valueMs, 125);
  assert.ok(graph.cursor.x >= graph.plot.x && graph.cursor.x <= graph.plot.x + graph.plot.width);
  assert.equal(graph.clippedSpikes.length, 1);
  const empty = drawFrameGraph(stubCanvas(), { samples: [], cursorMs: 10 }); assert.equal(empty.cursor, null); assert.equal(empty.sampleCount, 0);
  return { windowMs: [graph.domain.startMs, graph.domain.endMs], visibleSamples: graph.sampleCount, nearestTimestampMs: graph.cursor.nowMs, nearestSourceIndex: graph.cursor.index, preservedValueMs: graph.cursor.values[0].valueMs, emptyStateHandled: true };
});
check('Bounded dense traces retain isolated spikes and explicit series', () => {
  const samples = Array.from({ length: 20000 }, (_, index) => ({ nowMs: index, intervalMs: index === 19937 ? 140 : 16, cpuMs: 2 }));
  const canvas = stubCanvas(360, 180);
  const graph = drawFrameGraph(canvas, { samples, maxSamples: 1024, maxPoints: 120, windowMs: 10000 });
  assert.equal(graph.inspectedSamples, 1024); assert.equal(graph.truncatedSamples, 18976); assert.ok(graph.drawnPoints <= 240);
  assert.ok(graph.clippedSpikes.some(spike => spike.nowMs === 19937 && spike.valueMs === 140));
  const explicit = drawFrameGraph(stubCanvas(), { samples: [], cursorMs: 50, series: [{ label: 'Latency model', color: '#8bd4b0', points: [{ x: 0, y: 12 }, { x: 50, y: 24 }, { x: 100, y: null }] }] });
  assert.equal(explicit.cursor.nowMs, 50); assert.equal(explicit.cursor.values[0].valueMs, 24);
  for (const call of canvas.calls) for (const argument of call.args) if (typeof argument === 'number') assert.ok(Number.isFinite(argument));
  return { inspectedSamples: graph.inspectedSamples, omittedSourceSamples: graph.truncatedSamples, drawnPoints: graph.drawnPoints, isolatedSpikeRetained: true, explicitSeriesCursorMs: explicit.cursor.nowMs, finiteCanvasCoordinates: true };
});
const source = await readFile(labPath('ui', 'frame-graph.mjs'));
const receipt = {
  generatedAt: new Date().toISOString(), passed: cases.every(result => result.passed),
  evidence: 'Synthetic Canvas2D draw-call and returned geometry checks in Node. No browser, raster output, screenshot, rendered legibility or device display was observed.',
  sourceSHA256: createHash('sha256').update(source).digest('hex'), cases,
};
await mkdir(labPath('evidence'), { recursive: true });
await writeFile(labPath('evidence', 'graph-checks.json'), `${JSON.stringify(receipt, null, 2)}\n`);
console.log(JSON.stringify(receipt, null, 2));
if (!receipt.passed) process.exitCode = 1;
